# JS — Game Universe

JS is a browser-based game hub with two game modes.

## Play on Chromebook

1. Download and extract the latest **JS-browser-build** ZIP from the repository's Actions tab, or download the repository ZIP.
2. Keep the extracted files together in one folder.
3. Open `index.html` in Chrome.
4. An internet connection is required for the Three.js library CDN and online multiplayer. The local strategy save works in the same browser profile.

The ZIP is a browser application, not an installer. It does not require Linux, extensions or a local development server. The game uses WebGL and adapts its rendering pixel ratio to reduce GPU load.

## Current implementation

### Racing
- Three.js 3D scene with a low-poly sports car, follow camera, road loop, roadside scenery and three selectable environments.
- Keyboard controls: W/↑ accelerate, S/↓ brake, A/← and D/→ steer.
- Speed display and basic lap/time HUD.
- Multiplayer room client can relay racing position snapshots and render remote cars after the room server is deployed.

### World Conquest
- Six selectable starting countries with different initial economy, industry, technology, defense, stability and population values.
- Real-time local economy tick, income, population growth and automatic local save.
- Investment actions: industry, research, infrastructure and defense.
- Territorial campaigns against neutral, unclaimed countries, with abstract strength/resistance resolution and country ownership in online rooms. Neutral countries are not AI-controlled.
- When connected to a deployed room server, country claims, shared economic ticks and validated investment actions are synchronized between players.

### Multiplayer server foundation
- Cloudflare Worker + Durable Objects source in `server/worker.js`.
- Private room codes, WebSocket relay for racing, country claiming, server-side economy ticks, validated investment costs and room snapshots.
- Deployment configuration in `wrangler.toml`.

## Important setup for online play

The multiplayer server source is in the repository but **has not been deployed**. To activate online rooms:

1. Create a Cloudflare account and deploy this repository's Worker using Wrangler.
2. Follow `server/README.md`.
3. Put the deployed Worker URL in `multiplayer-config.js` as `window.JS_SERVER_URL`.
4. Rebuild/download the ZIP and open it on each player's device.
5. Create a room and share its code.

Until this deployment is completed, room controls will correctly report that the server is pending. Local Racing and World Conquest remain available.

## Limitations — not yet a commercial/AAA release

- The car and environment are optimized low-poly 3D, not 4K photorealistic assets.
- Racing has arcade movement and a looped road; it does not yet have a full vehicle physics model, AI opponents, damage, garage progression or multiple finished tracks.
- The world map is still a schematic illustration, not a detailed geographic map with every country and border.
- World Conquest currently has a small playable country/economy layer. Diplomacy, trade, alliances, research trees, detailed military units and a geographically accurate world map remain to be built. There are no AI-controlled countries in the current design: unclaimed countries are neutral.
- Multiplayer code is an early foundation. Before public release it needs authentication, rate limiting, reconnection, authoritative racing validation, room cleanup, persistence rules and abuse protection.
- Browser storage is local to each device. Shared server saves are not yet a complete account/cloud-save system.

## Files

- `index.html` — game hub and screens.
- `styles.css` — responsive visual design.
- `app.js` — navigation and Racing HUD.
- `racing3d.js` — Three.js driving scene.
- `conquest-engine.js` — local strategy simulation and save.
- `multiplayer-config.js` / `multiplayer-client.js` — room connection.
- `server/worker.js` — multiplayer room server.
- `wrangler.toml` — Cloudflare deployment config.

## Roadmap

1. Replace the schematic world map with accurate geographic data and interactive territories.
2. Finish the conquest layer: diplomacy, trade, alliances, deeper territory rules and country-specific events.
3. Improve Racing physics, circuit geometry, AI and vehicle selection.
4. Add account identity, server saves, reconnection and security hardening.
5. Test multiplayer with several devices and profile performance on the target Chromebook.
