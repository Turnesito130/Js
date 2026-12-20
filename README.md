# JS — Game Universe

JS is a browser-based game hub containing two independent game experiences:

- **Racing** — an arcade driving prototype with selectable environments and keyboard controls.
- **World Conquest** — a country-selection and local real-time simulation prototype.

## Run locally

Download the repository ZIP, extract it, and open `index.html` in a recent version of Chrome.

The gameplay code is self-contained. Google Fonts are optional; system fonts are used if the Chromebook is offline.

## Controls

### Racing
- W / ↑: accelerate
- S / ↓: brake
- A / ← and D / →: steer
- Choose a circuit in the right-side panel.

### World Conquest
- Choose a country and select **Crear partida**.
- The prototype advances the in-game year and stores the selected country and year in browser local storage.

## Current development status

**Milestone 0.1 — playable interface and local prototypes. This is not the finished game.**

Not implemented yet:
- Full 3D vehicle models, physics, and real 3D tracks.
- Online rooms, matchmaking, WebRTC/WebSocket networking, and shared multiplayer state.
- Persistent online accounts and cloud saves.
- Full world map with accurate country borders, territorial control, diplomacy, economy, and military simulation.

The racing scene in this milestone is a lightweight 2D canvas prototype styled to establish the driving loop. World Conquest currently uses a schematic map and local simulation. Online multiplayer requires a separately deployed server; a ZIP alone cannot host a shared game server.

## ZIP package

Every push to `main` runs the GitHub Actions workflow in `.github/workflows/package.yml` and creates a downloadable `JS-browser-build` artifact containing the browser game files.

## Project structure

```
JS/
├── index.html
├── styles.css
├── app.js
├── README.md
└── .github/workflows/package.yml
```

## Next milestones

1. Replace the canvas racing scene with optimized 3D rendering and vehicle physics.
2. Build the real world map and real-time country simulation.
3. Deploy the multiplayer server and add private rooms.
4. Add cloud persistence and reconnect/resume support.
5. Profile performance on the target Chromebook and package release ZIPs.
