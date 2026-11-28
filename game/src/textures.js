// Flipfall Isles — the look: every block texture is drawn once on a canvas at
// load, pixel by pixel from the seeded random, so the game ships no image files
// and every block is the game's own art. One row of 13 tiles, 16 pixels each.
import { TILE, TILE_COUNT, TILE_PX } from './config.js';
import { mulberry32 } from './random.js';

// Fill a tile with a base colour, then speckle it with lighter and darker dots.
function speckleTile(ctx, tile, base, dots, rng) {
  const x0 = tile * TILE_PX;
  ctx.fillStyle = base;
  ctx.fillRect(x0, 0, TILE_PX, TILE_PX);
  for (const [color, count, size] of dots) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i += 1) {
      const px = x0 + Math.floor(rng() * TILE_PX);
      const py = Math.floor(rng() * TILE_PX);
      ctx.fillRect(px, py, size, size);
    }
  }
}

function drawAtlas(seed) {
  const rng = mulberry32(seed * 31 + 11);
  const canvas = document.createElement('canvas');
  canvas.width = TILE_COUNT * TILE_PX;
  canvas.height = TILE_PX;
  const ctx = canvas.getContext('2d');

  speckleTile(ctx, TILE.grassTop, '#62b144', [['#4c9a33', 60, 1], ['#7cc95a', 50, 1], ['#3f8a2a', 24, 1]], rng);
  // Grass side: dirt below, a ragged green lip on top.
  speckleTile(ctx, TILE.grassSide, '#7a5230', [['#5f3d22', 46, 1], ['#96683d', 36, 1]], rng);
  ctx.fillStyle = '#62b144';
  for (let x = 0; x < TILE_PX; x += 1) {
    const depth = 3 + Math.floor(rng() * 3);
    ctx.fillRect(TILE.grassSide * TILE_PX + x, 0, 1, depth);
  }
  speckleTile(ctx, TILE.dirt, '#7a5230', [['#5f3d22', 60, 1], ['#96683d', 44, 1], ['#4e3018', 20, 1]], rng);
  speckleTile(ctx, TILE.stone, '#8a8d90', [['#6f7276', 52, 1], ['#a2a5a8', 40, 1], ['#5c5f62', 22, 1]], rng);
  // Coal and iron: stone with ore blobs.
  speckleTile(ctx, TILE.coal, '#8a8d90', [['#6f7276', 40, 1], ['#a2a5a8', 28, 1]], rng);
  ctx.fillStyle = '#1d1d20';
  for (const [bx, by, w, h] of [[2, 3, 4, 3], [10, 9, 4, 4], [5, 11, 3, 3]]) ctx.fillRect(TILE.coal * TILE_PX + bx, by, w, h);
  speckleTile(ctx, TILE.iron, '#8a8d90', [['#6f7276', 40, 1], ['#a2a5a8', 28, 1]], rng);
  ctx.fillStyle = '#d8a077';
  for (const [bx, by, w, h] of [[3, 2, 4, 3], [9, 10, 4, 3], [11, 3, 3, 4]]) ctx.fillRect(TILE.iron * TILE_PX + bx, by, w, h);
  // Log side: vertical bark stripes. Log top: growth rings.
  const lx = TILE.logSide * TILE_PX;
  ctx.fillStyle = '#6b4a2a';
  ctx.fillRect(lx, 0, TILE_PX, TILE_PX);
  for (let x = 0; x < TILE_PX; x += 2) {
    ctx.fillStyle = rng() < 0.5 ? '#54371d' : '#7d5a35';
    ctx.fillRect(lx + x, 0, 1, TILE_PX);
  }
  const tx = TILE.logTop * TILE_PX;
  ctx.fillStyle = '#a97d4e';
  ctx.fillRect(tx, 0, TILE_PX, TILE_PX);
  ctx.strokeStyle = '#7d5a35';
  ctx.lineWidth = 1;
  for (const r of [7, 5, 3]) {
    ctx.beginPath();
    ctx.arc(tx + 8, 8, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#54371d';
  ctx.fillRect(tx + 7, 7, 2, 2);
  speckleTile(ctx, TILE.leaves, '#2f7a26', [['#256320', 70, 1], ['#46a03a', 44, 1], ['#1d4d18', 26, 2]], rng);
  speckleTile(ctx, TILE.sand, '#e3d29a', [['#cbb877', 52, 1], ['#f2e6b8', 40, 1]], rng);
  // Crystal: deep teal with bright glints. Sunshard: amber with a hot core.
  const cx = TILE.crystal * TILE_PX;
  const gradC = ctx.createLinearGradient(cx, 0, cx, TILE_PX);
  gradC.addColorStop(0, '#7fe8e0');
  gradC.addColorStop(1, '#1d7f8f');
  ctx.fillStyle = gradC;
  ctx.fillRect(cx, 0, TILE_PX, TILE_PX);
  ctx.fillStyle = '#d8fffb';
  for (const [bx, by] of [[3, 4], [10, 10], [12, 3]]) ctx.fillRect(cx + bx, by, 2, 2);
  const sx = TILE.sunshard * TILE_PX;
  const gradS = ctx.createRadialGradient(sx + 8, 8, 1, sx + 8, 8, 11);
  gradS.addColorStop(0, '#fff3b0');
  gradS.addColorStop(0.45, '#f5b81e');
  gradS.addColorStop(1, '#a86a08');
  ctx.fillStyle = gradS;
  ctx.fillRect(sx, 0, TILE_PX, TILE_PX);
  ctx.fillStyle = '#fffbe0';
  ctx.fillRect(sx + 7, 7, 2, 2);
  // Plank: pale wood with board seams.
  const px = TILE.plank * TILE_PX;
  ctx.fillStyle = '#c9a06a';
  ctx.fillRect(px, 0, TILE_PX, TILE_PX);
  ctx.fillStyle = '#8a6a3e';
  for (const y of [3, 7, 11, 15]) ctx.fillRect(px, y, TILE_PX, 1);
  ctx.fillStyle = '#a9824f';
  for (let i = 0; i < 22; i += 1) ctx.fillRect(px + Math.floor(rng() * TILE_PX), Math.floor(rng() * TILE_PX), 2, 1);
  return canvas;
}

// The atlas as a crisp pixel texture, plus a soft radial glow sprite texture
// used for the floating glints above sunshards and crystals.
export function makeAtlasTexture(seed) {
  const texture = new THREE.CanvasTexture(drawAtlas(seed));
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function makeGlowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.28)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
