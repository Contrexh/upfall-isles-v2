# LEVITY — a floating voxel quarry (upfall isles)

[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/contrexh/upfall-isles-v2/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/contrexh/upfall-isles-v2/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

LEVITY is an isometric voxel sandbox with one rule bent: **the isle's altitude is its weight.** Mine
dense basalt and the island climbs; stack anything and it sinks toward the cloud sea, which rises on
its own clock. Quarry the heavy stone out from under your own feet and reach the Lantern Ring over
the isle's heart before the tide takes the keel.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. WASD walks, the left mouse button mines, the right button stacks a
block from the satchel onto the block under the cursor, and `1`–`4` choose a block kind.

## Layout

- `game/` — the whole game as static files: `index.html`, `style.css`, and ES modules under `game/src/`
  (world, player, rules, isometric renderer, procedural sound, HUD). No build step, no network request.
- `screenshots/` — renders of the game, the first by name the cover.
- `shots.json` — the staged `?shot=` scene behind each screenshot.
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`.
- `vendor/makefun-game.ts` — make.fun's dossier library, unchanged.
