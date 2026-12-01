# Emberfall Vale — a survival game

[![Bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/cloudberry08/emberfall-vale/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/cloudberry08/emberfall-vale/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Gather by day. Build before dark. Survive the wolves.

Emberfall Vale is a complete 2D survival game that runs offline in desktop
Chrome from static files — no build step, no network, no libraries. You are
a hooded survivor in a procedurally drawn vale of pines, oaks, rocks, berry
bushes and ponds. Chop wood, mine stone and pick berries; spend them on a
campfire that warms you and holds the wolves at bay, wooden walls that block
them, and a torch that carries light into the night. Hunger drains, health
follows it, and when the sun goes down the wolf pack comes hunting.

## How to play

- **WASD / arrows** — move (the camera leads you, so danger shows early)
- **E** (hold) — gather: chop wood, mine stone, pick berries
- **B** — build menu, **1 / 2 / 3** or click — campfire, wall, torch
- **F** — eat berries (+26 hunger, +6 health)
- **M** — mute, **R** — restart after game over

Survive as many nights as you can. A campfire costs 5 wood + 3 stone, a
wall 4 wood, a torch 2 wood + 1 berry — every build is wood you chose not
to spend on something else.

## Shots

- `1-day.jpg` — day overview: campfire, wall, full HUD
- `2-night.jpg` — night with four wolves circling the firelight
- `3-gather.jpg` — chopping a pine, progress ring and pickup text
- `4-build.jpg` — build menu open with campfire and walls placed

Open `?shot=day|night|gather|build` to stage any of them live.

## Structure

- `game/src/config.js` — tuning and palette
- `game/src/random.js` — seeded random, clamps, distances
- `game/src/world.js` — vale generation, ground, trees, rocks, ponds, clouds
- `game/src/player.js` — movement, the survivor sprite, hunger and health
- `game/src/gather.js` — chopping, mining, picking, progress ring
- `game/src/build.js` — campfire, wall and torch recipes and drawing
- `game/src/enemies.js` — wolf stalking, circling, chewing walls, biting
- `game/src/daynight.js` — clock, sky, sun and moon, rain, embers
- `game/src/hud.js` — health/hunger/warmth bars, inventory, build menu
- `game/src/audio.js` — procedural Web Audio sounds, no audio files
- `game/src/shots.js` — staged scenes for the four screenshots
- `game/src/main.js` — game loop, input, camera, render order

Built for the [Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) bounty on make.fun, as @cloudberry.
