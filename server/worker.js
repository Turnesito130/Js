export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") return Response.json({ service: "JS Game Rooms", status: "ok", version: 1 });
    const match = url.pathname.match(/^\/room\/([A-Z0-9]{4,8})$/i);
    if (!match) return new Response("JS Game Rooms. Use /room/CODE or /api/health.", { status: 404 });
    if (request.headers.get("Upgrade") !== "websocket") return new Response("WebSocket upgrade required", { status: 426 });
    const id = env.GAME_ROOMS.idFromName(match[1].toUpperCase());
    return env.GAME_ROOMS.get(id).fetch(request);
  }
};

export class GameRoom {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.sessions = new Map(); }
  async fetch(request) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    server.accept();
    const playerId = crypto.randomUUID();
    this.sessions.set(playerId, server);
    const saved = await this.ctx.storage.get("snapshot") || { game: null, players: [], updatedAt: Date.now() };
    server.send(JSON.stringify({ type: "welcome", playerId, snapshot: saved }));
    this.broadcast({ type: "player:joined", playerId, players: this.sessions.size }, playerId);
    server.addEventListener("message", event => this.onMessage(playerId, event.data));
    const close = () => {
      this.sessions.delete(playerId);
      this.broadcast({ type: "player:left", playerId, players: this.sessions.size });
    };
    server.addEventListener("close", close);
    server.addEventListener("error", close);
    return new Response(null, { status: 101, webSocket: client });
  }
  async onMessage(playerId, raw) {
    if (typeof raw !== "string" || raw.length > 20000) return;
    let message; try { message = JSON.parse(raw); } catch { return; }
    if (!message || typeof message.type !== "string") return;
    const allowed = new Set(["racing:state", "conquest:action", "conquest:state", "chat", "save"]);
    if (!allowed.has(message.type)) return;
    if (message.type === "save") {
      const data = JSON.stringify(message.payload || {});
      if (data.length > 100000) return;
      await this.ctx.storage.put("snapshot", { game: message.game || null, data: message.payload, updatedAt: Date.now(), savedBy: playerId });
      this.send(playerId, { type: "save:ok", updatedAt: Date.now() });
      return;
    }
    const outgoing = { type: message.type, playerId, payload: message.payload || {}, sentAt: Date.now() };
    this.broadcast(outgoing, playerId);
    if (message.type === "conquest:state") {
      const current = await this.ctx.storage.get("snapshot") || {};
      await this.ctx.storage.put("snapshot", { ...current, game: "conquest", data: message.payload || {}, updatedAt: Date.now() });
    }
  }
  send(id, data) { const ws = this.sessions.get(id); if (ws) { try { ws.send(JSON.stringify(data)); } catch {} } }
  broadcast(data, except) {
    const raw = JSON.stringify(data);
    for (const [id, ws] of this.sessions) if (id !== except) { try { ws.send(raw); } catch { this.sessions.delete(id); } }
  }
}