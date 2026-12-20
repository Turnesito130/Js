# JS multiplayer room server

This is the Cloudflare Worker + Durable Objects server foundation for JS.

## Endpoints

- `GET /api/health` — health check.
- `WSS /room/CODE` — join a room. Codes are 4–8 alphanumeric characters.

Messages currently supported: `racing:state`, `conquest:action`, `conquest:state`, `chat`, and `save`.

## Deploy

1. Create a Cloudflare account and a Workers project.
2. Install Wrangler on a development computer (not required on the Chromebook for playing).
3. From the repository root run `npx wrangler deploy`.
4. Copy the deployed HTTPS worker URL and configure it in `multiplayer-config.js` as a WSS URL.
5. Test two separate browser sessions before inviting friends.

The worker is source code only until deployed. It is not online merely because it exists in GitHub. Authentication, rate limiting, abuse controls, reconnect recovery and authoritative racing rules are still required before public release. Neutral countries are not AI-controlled; they can be claimed or targeted by players.

## Current limitations

This foundation relays room events and persists a small room snapshot. It is not yet a complete authoritative simulation server. Never use client-supplied country, economy, score or vehicle state as trusted competitive results until server-side validation is implemented.
