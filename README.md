# JS — Game Universe

A browser game hub with two games. Racing now includes local AI opponents that run on-device without a network connection. Same-Wi-Fi multiplayer remains a later milestone and is not included yet.

## Play on Chromebook

1. Download the latest **JS-browser-build** artifact from the repository Actions page, or download the repository ZIP.
2. Extract the ZIP and keep all files in one folder.
3. Open `index.html` in Chrome.
4. Racing can run offline in its 2D fallback with AI rivals and three-lap races. Enhanced 3D mode loads Three.js from a CDN and needs internet unless the library is bundled locally. World Conquest runs locally and stores its save in the browser.

No Linux, extensions, installer or local server are required. WebGL support is needed for 3D Racing. A 2D fallback remains in the app if WebGL/Three.js cannot load.

## Racing

- Three selectable environments: coast, desert and night city.
- Garage with real supercars and hypercars. The original 12 entries include model-level manufacturer sources; the 55 additions link to each brand's official site and are clearly marked pending individual model-spec verification.
- Expanded catalogue of 67 cars (12 original + 55 additions): Ferrari 296 GTB, Lamborghini Revuelto and Aventador SVJ, Mercedes-AMG ONE, Porsche 911 GT3 RS and 918 Spyder, Rimac Nevera, Bugatti Tourbillon and Chiron Super Sport, Koenigsegg Jesko Absolut, McLaren P1 and Pagani Utopia Roadster.
- Selected car changes the paint and arcade acceleration/top-speed settings when figures are present. Missing figures remain explicitly unavailable. For the 55 newly added entries, values are provisional references and require individual verification against each exact model-year manufacturer specification before being treated as definitive.
- Low-poly generic 3D car body for now (not a faithful licensed 3D model of each named vehicle), follow camera, curved road, roadside scenery and responsive rendering.
- Keyboard controls: W/↑ accelerate, S/↓ brake, A/← and D/→ steer.
- Touch controls on mobile and tablet.
- Offline bot races: choose 0, 3, 5, 7 or 11 AI opponents and easy/normal/hard pace. Bots follow the circuit locally; no Internet or server is needed. The 2D fallback also draws rivals and supports finishing a three-lap race when the 3D library is unavailable.
- Three-lap race, speed/lap/time HUD and finish result.
- Arcade handling, not a professional simulator or photorealistic 4K game.

## World Conquest

- 17 selectable countries with distinct starting economy, industry, technology, defense, stability and population.
- Interactive atlas-style territory board with selectable countries and ownership highlighting.
- Local real-time economy, daily income, population growth, stability and periodic national reports.
- Investments: industry, research, infrastructure, defense and army recruitment.
- Campaigns against neutral territories; only nearby territories can be attacked. Neutral countries are not AI-controlled.
- Automatic local save and continue in the same browser profile.

## Current honest limitations

- The atlas is a stylized strategic board, not a geographically precise world map with real borders.
- Campaign resolution is an abstract strategy calculation; there are no animated armies, diplomacy, trade, alliances or AI-controlled countries.
- Racing has arcade physics and three generated tracks. The current garage uses real technical data, but the 3D body is still a generic low-poly placeholder rather than a model-accurate vehicle; there is no advanced damage model or championship progression.
- Browser saves are local to the device/browser profile.
- Same-Wi-Fi multiplayer rooms are not implemented yet. Offline AI races work without Internet; LAN multiplayer is a separate next milestone.

## Main files

- `index.html` — game hub and screens.
- `styles.css` — responsive visual design and map.
- `app.js` — navigation and Racing HUD.
- `cars.js` — sourced real-car catalogue and technical data.
- `racing3d.js` — Three.js driving engine.
- `conquest-engine.js` — local strategy simulation and save.
- `tests/smoke.test.mjs` — automated checks for the single-player build.
