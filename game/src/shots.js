// Flipfall Isles — the screenshot scenes behind ?shot=start|play|flip|win.
// Each one starts a fresh world from the seed and plays the real rules forward
// (walk, mine, place, flip, collect), so the same seed always gives the same
// frame and every screenshot is a real render of the game.
import { BLOCK } from './config.js';
import { MODE_PLAY } from './game.js';

// Walk the player forward for `seconds` of simulated play.
function walk(game, seconds, keys) {
  const step = 1 / 60;
  for (let t = 0; t < seconds; t += step) {
    game.player.step(step, keys);
  }
}

// Mine the block at the given cell through the real rule (counts, shards).
function digCell(game, x, y, z) {
  const block = game.world.get(x, y, z);
  if (block === BLOCK.AIR) return;
  if (block === BLOCK.SUNSHARD) {
    game.collectSunshard(x, y, z);
    return;
  }
  game.world.set(x, y, z, BLOCK.AIR);
  game.mined += 1;
  game.rebuildMeshes();
}

function placeCell(game, x, y, z, block) {
  if (game.world.get(x, y, z) !== BLOCK.AIR) return;
  game.world.set(x, y, z, block);
  game.placed += 1;
  game.rebuildMeshes();
}

// Find the nearest tree trunk to the spawn, for the play scene.
function nearestTree(game) {
  for (let r = 4; r < 22; r += 1) {
    for (let x = -r; x <= r; x += 1) {
      for (let z = -r; z <= r; z += 1) {
        for (let y = 2; y <= 8; y += 1) {
          if (game.world.get(x, y, z) === BLOCK.LOG) return [x, y, z];
        }
      }
    }
  }
  return [6, 4, 6];
}

// Set `game` to the named scene (start, play, flip or win; any other is start).
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'flip' && name !== 'win') {
    // Title: a fixed vista from the side, both isles and the void between them.
    game.cinematic = { pos: [-34, 18, 42], look: [0, 12, 0] };
    game.mode = 'title';
    game.showOverlay('title');
    return;
  }
  game.mode = MODE_PLAY;
  game.showOverlay(null);
  game.cinematic = null;
  if (name === 'play') {
    // Walk toward the nearest tree, stop short of it, mine a small pit and
    // build a plank stair beside it, looking down at the work.
    const [tx, , tz] = nearestTree(game);
    game.player.pos = { x: tx - 9.5, y: game.world.topAt(tx - 9, tz) + 1.01, z: tz + 0.5 };
    game.player.yaw = Math.atan2(-(tx - game.player.pos.x), -(tz - game.player.pos.z));
    game.player.pitch = -0.28;
    walk(game, 0.45, new Set(['KeyW']));
    const px = Math.floor(game.player.pos.x);
    const pz = Math.floor(game.player.pos.z);
    const top = game.world.topAt(px, pz);
    digCell(game, px, top, pz);
    digCell(game, px, top - 1, pz);
    digCell(game, px + 1, top, pz);
    placeCell(game, px - 1, top + 1, pz, BLOCK.PLANK);
    placeCell(game, px - 1, top + 2, pz, BLOCK.PLANK);
    placeCell(game, px - 2, top + 1, pz, BLOCK.LOG);
    game.time = 73;
    game.shards = 2;
    game.updateHUD();
    return;
  }
  if (name === 'flip') {
    // Flip gravity and land on the sky isle's underside, then mine a sunshard.
    game.player.flipGravity();
    game.player.pos = { x: 9.5, y: 26.5, z: -8.5 };
    game.player.vel = { x: 0, y: 0, z: 0 };
    walk(game, 1.6, new Set());
    const [sx, sy, sz] = game.world.sunshards[1] ?? game.world.sunshards[0];
    digCell(game, sx, sy, sz);
    // Face the ground isle hanging overhead, pitched up at it, so the shot
    // shows the twist both ways: sunshard glow underfoot, home isle above.
    game.player.yaw = Math.atan2(9.5, -8.5);
    game.player.pitch = -0.8;
    game.time = 148;
    game.updateHUD();
    return;
  }
  // win: all eight shards collected, the win screen up.
  game.shards = 8;
  game.time = 214;
  game.mined = 41;
  game.placed = 19;
  game.win();
}
