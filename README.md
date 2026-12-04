# VOIDLIGHT SURVEY

[![make.fun bounty](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/TBS0011/best-space-exploration-game-20261204-1200-12/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/TBS0011/best-space-exploration-game-20261204-1200-12/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

VOIDLIGHT SURVEY — pilot the survey ship SS Lumen across the Kestrel Reach: chart eight worlds, scan anomalies, and bring the log home before the fuel runs out.

## Play

```sh
python3 -m http.server 8123 --directory game
```

Then open http://localhost:8123 in a desktop browser. No build step, no network
requests — the game is plain static files under `game/`, all art drawn procedurally
on canvas and all sounds synthesized with WebAudio.

- **WASD / arrows** — thrust (the ship drifts with inertia)
- **Click** a world to lock it as your scan target
- **E** — scan a world in range (2.5 s scan ring)
- **P** — pause · **R** — restart · **M** — mute

Chart all eight worlds — Ember, Tide, Verdant, Rust, Frost, Hollow, Gilt and home
station Haven — to complete the survey. Anomalies (a derelict freighter, a signal
source, a comet) pay bonus salvage. Fuel burns while you thrust and refills at
Haven; asteroids cost 8 hull a hit. Run out of fuel or hull and the survey is lost.

## Layout

- `game/index.html` — canvas + HUD overlay
- `game/style.css` — the interface styling
- `game/src/config.js` — constants and the eight world definitions
- `game/src/random.js` — seeded RNG (mulberry32)
- `game/src/input.js` — keyboard + mouse
- `game/src/world.js` — map generation and survey state
- `game/src/ship.js` — ship physics, fuel, hull, refuelling
- `game/src/scan.js` — scanning and discoveries
- `game/src/render.js` — canvas drawing
- `game/src/hud.js` — DOM HUD, discovery log, overlays
- `game/src/audio.js` — synthesized WebAudio blips
- `game/src/main.js` — game loop, states, `?scene=` presets, `window.__game`
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes `dossier.json`

## Referral

Referral code: `n3r1v8re`

## Bounty

[best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
