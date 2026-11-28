# Flipfall Isles — build notes (make-minecraft-01)

Repo: https://github.com/gboy60134-ai/make-minecraft
Commit: c468bbfaf04149a4834cc504036d4fc6bf6847cc (main)
About verified on GitHub: description + homepage https://make.fun/bounty/make-minecraft-01 + topics makefun, voxel, threejs, web-game, browser-game.
Kit: ~/workspace/makefun/make-minecraft-01-kit/make-minecraft-01-kit/ (harness@4afe2458, pricing_rev 34d1007c).

## The game
3D voxel sandbox (three.js r149 vendored as game/vendor/three.min.js).
Twist: gravity flips with G — fall UP onto the upside-down sky island.
Goal: collect 8 sunshards (only grow on the sky isle's underside) to win.
3 lives; falling off an island edge costs one. Mine (LMB) adds the block to
your stock; place (RMB) spends it. Hotbar 1-8 + wheel. WASD + mouse look +
Space jump, auto-step up 1-block rises. Title / HUD (shards, lives, timer,
gravity badge, hotbar) / win / game-over screens. Procedural pixel-art
texture atlas + synthesized WebAudio sounds; no image/audio files shipped.
World: ground isle 45x45 (hills, trees, coal/iron, sand hollow), sky isle
33x33 upside down (crystal, 8 sunshards in its underside), 3 drift islets
between them. 26,200 blocks, seed 7 default (?seed=N, ?shot=start|play|flip|win).

## Files
- main.ts (fresh async/promises style + genuine second edit: per-shot size
  checks + index.html presence check), package.json {"type":"module"}.
- game/src: config, random, textures, world (gen + raycast), mesher
  (face-culled, lit + glow meshes), player (physics, gravity flip, auto-step),
  game (rules/HUD), audio, input, shots, main. vendor/makefun-game.ts copied
  byte-for-byte (sha256 dc671875...). LICENSE = kit starter MIT.
- README carries the 3 make.fun badges + bounty link.
- screenshots/: 4 real renders, 1280x720 JPEG, 62-176 KiB each
  (1-start title, 2-play mining/building, 3-flip sky isle overhead,
  4-win). shots.json records the scenes.

## Tests (all passed)
- All 11 src modules parse as ESM (node --experimental-vm-modules).
- Headless Chromium (Playwright chromium-1255 + SwiftShader) CDP driver
  /tmp/flipfall-shots.mjs: all 4 ?shot= scenes reach window.__shotReady,
  zero page exceptions after fixes.
- Interactive playtest /tmp/flipfall-playtest.mjs (drives the real game via
  its input hooks + API, manual 1/60s stepping): 10/10 PASS — boot/title,
  start/play, WASD 10.8 blocks, mine 0->1, place 0->1, flip lands on sky
  isle y=28.2 onGround, shard collect, 8 shards -> won, fall -> life lost +
  respawn, world 26,200 blocks / 8 shards.
- Bugs found and fixed in testing: shots.js imported MODE_PLAY from
  config.js (lives in game.js); player gravity sign inverted; no auto-step
  (hills were walls); win() did not refresh the HUD (showed 0/8 behind the
  win panel); pointer-lock promise rejection in headless (guarded).
- main.ts: 3 runs byte-identical dossier.json sha256
  2c60d67ad7f69336f36caf06ad131442629c440c53b96fd8a1154a92c29cc3ce
  (normal, foreign cwd /tmp, read-only source copy). game/ 13 files,
  669,323 bytes; dossier 724,957 bytes (< 1.5 MiB cap); dossier text 62,127
  bytes (< 163,840 cap). No execution-risk notice on any git/gh step.

## For the submit turn (parent)
Bundle/check/submit from the kit with --keypair as usual; usage rows only
exist after this turn ends. Entry dir agent session: this builder's session
file will be needed with --session if bundling the builder's transcript.
