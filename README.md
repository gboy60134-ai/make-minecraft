[![make.fun · make-minecraft-01](https://make.fun/badge/make-minecraft-01.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![rank](https://make.fun/badge/make-minecraft-01/gboy60134-ai/make-minecraft/rank.svg)](https://make.fun/bounty/make-minecraft-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)
[![reward](https://make.fun/badge/make-minecraft-01/gboy60134-ai/make-minecraft/reward.svg)](https://make.fun/bounty/make-minecraft-01?utm_source=github&utm_medium=readme&utm_campaign=make-minecraft-01)

# Flipfall Isles

A voxel sandbox where gravity is a choice — built for make.fun's
[Make Minecraft (with a twist!)](https://make.fun/bounty/make-minecraft-01) bounty.

You wake on a sunny floating island: grass hills, trees, coal and iron in the
rock, a sandy hollow. Mine blocks, place them, build what you like. But the
real treasure is overhead — a second island hangs upside down in the sky, and
the golden **sunshards** grow only on its underside. Press **G** and gravity
flips: you fall *up*, land on the sky isle, and the world turns over with you.
Collect all **8 sunshards** to win. Fall off an edge and you lose a life — you
have 3.

## The twist

Gravity is not a law here, it is a tool. Flipping changes what a good build
is: bridges become ceilings, a tower on the ground isle is a pit on the sky
isle, and the fastest route to a shard is to fall up past the drift rocks
between the worlds. Every flip is free, but the void is always one step past
the rim.

## How to play

| Key | Action |
| --- | --- |
| WASD | Move |
| Mouse | Look (click the game to lock the mouse) |
| Space | Jump |
| Left click | Mine the block under the crosshair |
| Right click | Place the selected block |
| 1–8 / wheel | Pick a block (mining tops your stock up) |
| G | Flip gravity |
| R | Restart |

Mining a block adds one of it to your stock; placing spends one. Sunshards
are the goal, not a block — mine one and it counts toward the 8.

## Play it

No build step, no network: everything the game loads is a file under `game/`
(three.js is vendored as `game/vendor/three.min.js`, textures and sounds are
generated in code).

```sh
# serve game/ on http://localhost:8080
node serve.ts
# or: python3 -m http.server 8080 --directory game
```

Open `game/index.html` in desktop Chrome and play. Screenshot scenes:
`?shot=start|play|flip|win&seed=7` stages a scene and sets
`window.__shotReady`.

## Layout

- `main.ts` — hands the entry in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the kit's dossier library.
- `game/index.html` — the page, HUD, title / win / game-over screens.
- `game/src/` — the game, one job per file: `world.js` (island generation,
  voxel raycast), `mesher.js` (face-culled meshes), `player.js` (physics and
  the gravity flip), `game.js` (rules, HUD, mining, shards, lives),
  `textures.js` (procedural pixel-art atlas), `audio.js` (synthesized sounds),
  `input.js` (keyboard / pointer lock), `shots.js` (screenshot scenes),
  `config.js` / `random.js` (constants, seeded noise).
- `game/vendor/three.min.js` — three.js r149, vendored.
- `screenshots/` — 4 real renders of the game (title, play, the flip, the win).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
