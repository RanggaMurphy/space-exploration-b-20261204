# ASTRAL DRIFT — Survey the Veyr Sector

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/RanggaMurphy/space-exploration-b-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/RanggaMurphy/space-exploration-b-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete space exploration game for the [make.fun bounty "Make the best space exploration game"](https://make.fun/bounty/best-space-exploration-game-20261204-1200). It runs in a desktop browser from static files, with no network request, played with keyboard and mouse.

## The game

You pilot the survey vessel **AURORA** through the uncharted Veyr Sector. Ten distinct worlds circle Port Meridian — lava, ice, jungle, desert, a ringed gas giant, ocean, toxic, crystal, ringed and dead worlds. Scan them, survey them, harvest Ore, Gas, Crystal and Bio, run missions, and upgrade your ship until the whole sector is charted.

- **Thrust physics with real drift** — inertia, banking, a flickering thruster flame and an engine trail.
- **Fuel that matters** — every thrust burns fuel; run dry and a rescue tug tows you home for a fee.
- **Scanner** — hold Space to sweep nearby space, reveal world types and resources, and find hidden anomalies.
- **Surveying and mining** — hold F near a scanned world to chart it, or near an asteroid to mine ore.
- **Anomalies** — a derelict freighter to salvage, a wormhole to jump through, a lost probe, hidden caches, and solar flares that drain shields.
- **Port Meridian** — dock to refuel, sell cargo, buy five upgrade tracks (engine, tank, scanner, cargo, shields) and take six missions, including the flagship mission: chart all ten worlds and bring 5 Bio home.
- **A living sector** — three-layer parallax starfield, drifting nebulae, breathing planet glow, rotating station, particles, scan rings, floating gain text, screen shake, a sol clock and a discovery log.

## Controls

| Key | Action |
| --- | --- |
| W / ↑ | Thrust |
| A / D / ← / → | Steer |
| S / ↓ | Brake |
| Space (hold) | Scan |
| F (hold) | Survey a world / mine a rock |
| E | Dock / interact |
| P | Pause |
| M | Sound on/off |
| Mouse | HUD buttons and the station panel |

## Play it

Open `game/index.html` in a desktop browser (or serve `game/` with any static server). No build step, no network, no libraries — plain canvas and vanilla JavaScript.

## Hand in

`main.ts` (Node 22+) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the kit's `buildDossier`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page, canvas and HUD.
- `game/src/config.js` — constants: physics, economy, colours.
- `game/src/data.js` — resources, world types, missions.
- `game/src/world.js` — the seeded sector: worlds, fields, anomalies.
- `game/src/ship.js` — ship physics, fuel, cargo, upgrades.
- `game/src/render.js` — all canvas drawing.
- `game/src/particles.js` — trails, bursts, sparkles, floating text.
- `game/src/audio.js` — procedural WebAudio sound, no files.
- `game/src/input.js` — keyboard and mouse.
- `game/src/missions.js` — mission tracking and payouts.
- `game/src/ui.js` — HUD, discovery log, station panel.
- `game/src/main.js` — bootstrap and the game loop.
- `main.ts` — the hand-in program. `vendor/makefun-game.ts` — the kit's library, unchanged.
