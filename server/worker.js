const COUNTRY_BASE = {
  usa:{name:"Estados Unidos",flag:"🇺🇸",cash:920,pop:335,economy:92,industry:88,tech:94,defense:90,stability:82,territory:["Norteamérica"]},
  russia:{name:"Rusia",flag:"🇷🇺",cash:700,pop:144,economy:70,industry:84,tech:78,defense:92,stability:76,territory:["Rusia"]},
  china:{name:"China",flag:"🇨🇳",cash:910,pop:1410,economy:91,industry:98,tech:88,defense:85,stability:80,territory:["China"]},
  spain:{name:"España",flag:"🇪🇸",cash:730,pop:48,economy:73,industry:69,tech:76,defense:62,stability:84,territory:["España"]},
  uk:{name:"Reino Unido",flag:"🇬🇧",cash:840,pop:68,economy:84,industry:72,tech:87,defense:82,stability:79,territory:["Reino Unido"]},
  france:{name:"Francia",flag:"🇫🇷",cash:820,pop:68,economy:82,industry:81,tech:85,defense:84,stability:81,territory:["Francia"]}
};
const COSTS={industry:180,research:150,infrastructure:130,defense:160,campaign:250};
function freshWorld(){return {day:1,players:{},owners:{},playerKeys:{},countries:Object.fromEntries(Object.entries(COUNTRY_BASE).map(([id,c])=>[id,{...c,id,territory:[...c.territory]}])),updatedAt:Date.now()};}
export default {
  async fetch(request, env) {
    const url=new URL(request.url);
    if(url.pathname==="/api/health")return Response.json({service:"JS Game Rooms",status:"ok",version:2});
    const match=url.pathname.match(/^\/room\/([A-Z0-9]{4,8})$/i);
    if(!match)return new Response("JS Game Rooms. Use /room/CODE or /api/health.",{status:404});
    if(request.headers.get("Upgrade")!=="websocket")return new Response("WebSocket upgrade required",{status:426});
    const id=env.GAME_ROOMS.idFromName(match[1].toUpperCase());
    return env.GAME_ROOMS.get(id).fetch(request);
  }
};
export class GameRoom {
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.sessions=new Map();}
  async getWorld(){let world=await this.ctx.storage.get("world");if(!world){world=freshWorld();await this.ctx.storage.put("world",world)}if(!world.owners)world.owners={};if(!world.playerKeys)world.playerKeys={};return world;}
  async fetch(request){
    const pair=new WebSocketPair(),client=pair[0],server=pair[1];server.accept();
    const playerId=crypto.randomUUID();this.sessions.set(playerId,server);
    const world=await this.getWorld();
    server.send(JSON.stringify({type:"welcome",playerId,players:this.sessions.size,snapshot:world}));
    this.broadcast({type:"player:joined",playerId,players:this.sessions.size},playerId);
    server.addEventListener("message",e=>this.onMessage(playerId,e.data));
    const close=()=>{this.sessions.delete(playerId);this.broadcast({type:"player:left",playerId,players:this.sessions.size});};
    server.addEventListener("close",close);server.addEventListener("error",close);
    if(await this.ctx.storage.getAlarm()===null)await this.ctx.storage.setAlarm(Date.now()+1000);
    return new Response(null,{status:101,webSocket:client});
  }
  async onMessage(playerId,raw){
    if(typeof raw!=="string"||raw.length>20000)return;
    let m;try{m=JSON.parse(raw)}catch{return}if(!m||typeof m.type!=="string")return;
    if(m.type==="racing:state"){this.broadcast({type:m.type,playerId,payload:m.payload||{},sentAt:Date.now()},playerId);return}
    if(m.type==="conquest:resume"){
      const key=String(m.payload?.playerKey||"").slice(0,100),world=await this.getWorld(),id=world.playerKeys[key];
      if(key&&id&&world.countries[id]){world.players[playerId]=id;world.owners[id]=playerId;await this.ctx.storage.put("world",world);this.broadcast({type:"conquest:state",payload:world})}
      return;
    }
    if(m.type==="conquest:select"){
      const id=m.payload?.countryId,key=String(m.payload?.playerKey||"").slice(0,100);
      if(!Object.hasOwn(COUNTRY_BASE,id)){this.send(playerId,{type:"error",message:"País no válido"});return}
      const world=await this.getWorld(),owner=world.owners[id],samePlayer=key&&world.playerKeys[key]===id;
      if(owner&&owner!==playerId&&!samePlayer){this.send(playerId,{type:"error",message:"Ese país ya lo controla otro jugador"});return}
      world.players[playerId]=id;world.owners[id]=playerId;if(key)world.playerKeys[key]=id;world.updatedAt=Date.now();await this.ctx.storage.put("world",world);this.broadcast({type:"conquest:state",payload:world});return;
    }
    if(m.type==="conquest:action"){
      const world=await this.getWorld(),id=world.players[playerId],country=id&&world.countries[id];
      if(!country){this.send(playerId,{type:"error",message:"Elige un país antes de actuar"});return}
      const action=m.payload?.action,cost=Object.hasOwn(COSTS,action)?COSTS[action]:0;if(!cost){this.send(playerId,{type:"error",message:"Acción desconocida"});return}
      if(country.cash<cost){this.send(playerId,{type:"error",message:"Fondos insuficientes"});return}
      country.cash-=cost;
      if(action==="industry"){country.industry=Math.min(100,country.industry+5);country.economy=Math.min(100,country.economy+1)}
      if(action==="research")country.tech=Math.min(100,country.tech+5);
      if(action==="infrastructure"){country.economy=Math.min(100,country.economy+3);country.stability=Math.min(100,country.stability+2)}
      if(action==="defense")country.defense=Math.min(100,country.defense+4);
      if(action==="campaign"){
        const target=m.payload?.targetCountryId,enemy=world.countries[target];
        if(!Object.hasOwn(world.countries,target)||!enemy||target===id||world.owners[target]){country.cash+=cost;this.send(playerId,{type:"error",message:"El país objetivo no está disponible"});return}
        const power=country.defense+country.tech*.35+country.industry*.15,resistance=enemy.defense+enemy.stability*.2;
        const chance=Math.max(.1,Math.min(.9,(power-resistance+35)/70));
        if(Math.random()<chance){world.owners[target]=playerId;country.territory.push(enemy.name);country.economy=Math.min(100,country.economy+2);country.cash+=100;}
        else country.stability=Math.max(0,country.stability-4);
      }
      world.updatedAt=Date.now();await this.ctx.storage.put("world",world);this.broadcast({type:"conquest:state",payload:world});return;
    }
    if(m.type==="chat"){
      const message=String(m.payload?.text||"").slice(0,240);if(message)this.broadcast({type:"chat",playerId,payload:{text:message},sentAt:Date.now()});return;
    }
    if(m.type==="save"){const data=JSON.stringify(m.payload||{});if(data.length<=100000){await this.ctx.storage.put("custom-save:"+playerId,m.payload||{});this.send(playerId,{type:"save:ok",updatedAt:Date.now()})}}
  }
  async alarm(){
    if(!this.sessions.size)return;
    const world=await this.getWorld();world.day++;
    for(const [id,c] of Object.entries(world.countries)){const income=Math.max(2,c.economy*.13+c.industry*.09+c.territory.length*4);c.cash+=income;c.stability=Math.max(35,Math.min(100,c.stability+(c.economy>70?.015:-.02)));if(world.day%30===0)c.pop+=Math.max(.01,c.pop*.0007)}
    world.updatedAt=Date.now();await this.ctx.storage.put("world",world);
    if(this.sessions.size)this.broadcast({type:"conquest:state",payload:world});
    await this.ctx.storage.setAlarm(Date.now()+1000);
  }
  send(id,data){const ws=this.sessions.get(id);if(ws){try{ws.send(JSON.stringify(data))}catch{}}}
  broadcast(data,except){const raw=JSON.stringify(data);for(const [id,ws] of this.sessions){if(id===except)continue;try{ws.send(raw)}catch{this.sessions.delete(id)}}}
}