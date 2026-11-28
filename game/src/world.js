// Flipfall Isles — the world: two voxel islands stored in dense typed arrays,
// generated from the seed with rolling terrain, trees, ore and the sky isle's
// sunshards, plus the voxel raycast the player mines and builds through.
import { BLOCK, WORLD } from './config.js';
import { fbm, hash2, mulberry32 } from './random.js';

// A block is solid when it is anything but air. Leaves count as solid: you can
// stand on a treetop and a leaf face hides the block behind it.
export function isSolid(block) {
  return block !== BLOCK.AIR;
}

class Region {
  constructor(x0, x1, y0, y1, z0, z1) {
    this.x0 = x0;
    this.x1 = x1;
    this.y0 = y0;
    this.y1 = y1;
    this.z0 = z0;
    this.z1 = z1;
    this.w = x1 - x0 + 1;
    this.h = y1 - y0 + 1;
    this.d = z1 - z0 + 1;
    this.data = new Uint8Array(this.w * this.h * this.d);
  }

  contains(x, y, z) {
    return x >= this.x0 && x <= this.x1 && y >= this.y0 && y <= this.y1 && z >= this.z0 && z <= this.z1;
  }

  index(x, y, z) {
    return (y - this.y0) * this.w * this.d + (z - this.z0) * this.w + (x - this.x0);
  }

  get(x, y, z) {
    return this.contains(x, y, z) ? this.data[this.index(x, y, z)] : BLOCK.AIR;
  }

  set(x, y, z, block) {
    if (this.contains(x, y, z)) this.data[this.index(x, y, z)] = block;
  }
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.ground = new Region(-WORLD.groundHalf, WORLD.groundHalf, WORLD.groundFloor, 6, -WORLD.groundHalf, WORLD.groundHalf);
    this.sky = new Region(-WORLD.skyHalf, WORLD.skyHalf, WORLD.skyBase, WORLD.skyTop, -WORLD.skyHalf, WORLD.skyHalf);
    this.islets = [];
    this.sunshards = [];
    this.generateGroundIsland();
    this.generateSkyIsland();
    this.generateDriftIslets();
  }

  get(x, y, z) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    if (this.ground.contains(xi, yi, zi)) return this.ground.get(xi, yi, zi);
    if (this.sky.contains(xi, yi, zi)) return this.sky.get(xi, yi, zi);
    for (const islet of this.islets) if (islet.contains(xi, yi, zi)) return islet.get(xi, yi, zi);
    return BLOCK.AIR;
  }

  set(x, y, z, block) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    if (this.ground.contains(xi, yi, zi)) this.ground.set(xi, yi, zi, block);
    else if (this.sky.contains(xi, yi, zi)) this.sky.set(xi, yi, zi, block);
    else for (const islet of this.islets) if (islet.contains(xi, yi, zi)) islet.set(xi, yi, zi, block);
  }

  // The ground island: rolling grass hills over dirt and stone, ore in the rock,
  // a sand patch, and trees. Its top is the spawn.
  generateGroundIsland() {
    const half = WORLD.groundHalf;
    const rng = mulberry32(this.seed * 7 + 3);
    for (let x = -half; x <= half; x += 1) {
      for (let z = -half; z <= half; z += 1) {
        const edge = Math.max(Math.abs(x), Math.abs(z)) / half;
        if (edge > 0.96 && hash2(x, z, this.seed + 40) < 0.6) continue; // ragged rim
        const hills = fbm(x * 0.09 + 3.3, z * 0.09 + 8.1, this.seed);
        const top = 1 + Math.round(hills * 3) - Math.round(edge * edge * 4);
        for (let y = WORLD.groundFloor; y <= top; y += 1) {
          let block = BLOCK.STONE;
          if (y === top) block = BLOCK.GRASS;
          else if (y >= top - 2) block = BLOCK.DIRT;
          else if (hash2(x, y, z * 3 + this.seed) < 0.03) block = BLOCK.COAL;
          else if (hash2(x * 5, y, z + this.seed) < 0.018) block = BLOCK.IRON;
          this.ground.set(x, y, z, block);
        }
        // A sandy hollow on one side, for a beach that is not a biome copy.
        if (fbm(x * 0.05 + 11, z * 0.05 + 2, this.seed + 9) < 0.16 && this.ground.get(x, top, z) === BLOCK.GRASS) {
          this.ground.set(x, top, z, BLOCK.SAND);
        }
      }
    }
    // Trees: a trunk and a leafy crown, planted where the ground is grass.
    for (let i = 0; i < 9; i += 1) {
      const tx = Math.floor((rng() - 0.5) * (half * 1.5));
      const tz = Math.floor((rng() - 0.5) * (half * 1.5));
      if (Math.abs(tx) < 3 && Math.abs(tz) < 3) continue; // keep the spawn clear
      let top = -99;
      for (let y = 6; y >= WORLD.groundFloor; y -= 1) {
        if (this.ground.get(tx, y, tz) === BLOCK.GRASS) { top = y; break; }
      }
      if (top < 0) continue;
      const trunk = 3 + Math.floor(rng() * 2);
      for (let y = top + 1; y <= top + trunk; y += 1) this.ground.set(tx, y, tz, BLOCK.LOG);
      for (let dx = -2; dx <= 2; dx += 1) {
        for (let dz = -2; dz <= 2; dz += 1) {
          for (let dy = 0; dy <= 1; dy += 1) {
            if (Math.abs(dx) === 2 && Math.abs(dz) === 2 && dy === 1) continue;
            if (hash2(tx + dx, top + trunk + dy, tz + dz + this.seed) < 0.2) continue;
            const cx = tx + dx;
            const cy = top + trunk + dy;
            const cz = tz + dz;
            if (this.ground.get(cx, cy, cz) === BLOCK.AIR) this.ground.set(cx, cy, cz, BLOCK.LEAVES);
          }
        }
      }
      this.ground.set(tx, top + trunk + 2, tz, BLOCK.LEAVES);
    }
  }

  // The sky island, upside down: its grass faces DOWN toward the ground isle,
  // stone above it, crystal in the rock, and eight sunshards set into the
  // underside — the only place they grow. Flip gravity to reach them.
  generateSkyIsland() {
    const half = WORLD.skyHalf;
    const rng = mulberry32(this.seed * 13 + 5);
    for (let x = -half; x <= half; x += 1) {
      for (let z = -half; z <= half; z += 1) {
        const edge = Math.max(Math.abs(x), Math.abs(z)) / half;
        if (edge > 0.94 && hash2(x, z, this.seed + 77) < 0.55) continue;
        const dome = Math.round((1 - edge * edge) * 3);
        for (let y = WORLD.skyBase; y <= WORLD.skyTop; y += 1) {
          let block = BLOCK.STONE;
          if (y === WORLD.skyBase) block = BLOCK.GRASS;
          else if (y <= WORLD.skyBase + 2) block = BLOCK.DIRT;
          else if (y > WORLD.skyTop - dome) block = BLOCK.AIR;
          else if (hash2(x, y * 2, z + this.seed) < 0.05) block = BLOCK.CRYSTAL;
          this.sky.set(x, y, z, block);
        }
      }
    }
    // Eight sunshards in the underside, spread wide so the player must explore.
    const spots = [
      [-11, -9], [10, -11], [-12, 8], [11, 10],
      [-4, -13], [5, 12], [-13, -2], [12, -3],
    ];
    for (const [sx, sz] of spots) {
      if (this.sky.get(sx, WORLD.skyBase, sz) === BLOCK.GRASS) {
        this.sky.set(sx, WORLD.skyBase, sz, BLOCK.SUNSHARD);
        this.sunshards.push([sx, WORLD.skyBase, sz]);
      }
    }
    // A few crystals hang from the underside as glowing markers.
    for (let i = 0; i < 14; i += 1) {
      const cx = Math.floor((rng() - 0.5) * half * 1.8);
      const cz = Math.floor((rng() - 0.5) * half * 1.8);
      if (this.sky.get(cx, WORLD.skyBase, cz) === BLOCK.GRASS) this.sky.set(cx, WORLD.skyBase, cz, BLOCK.CRYSTAL);
    }
  }

  // Three little drift rocks between the isles, to land on mid-flip.
  generateDriftIslets() {
    const spots = [[-9, 16, 12], [11, 15, -8], [0, 18, 2]];
    for (const [cx, cy, cz] of spots) {
      const islet = new Region(cx - 2, cx + 2, cy - 1, cy + 1, cz - 2, cz + 2);
      for (let x = cx - 2; x <= cx + 2; x += 1) {
        for (let z = cz - 2; z <= cz + 2; z += 1) {
          if (Math.abs(x - cx) === 2 && Math.abs(z - cz) === 2) continue;
          islet.set(x, cy, z, BLOCK.GRASS);
          islet.set(x, cy - 1, z, BLOCK.DIRT);
          if (Math.abs(x - cx) < 2 && Math.abs(z - cz) < 2) islet.set(x, cy + 1, z, BLOCK.STONE);
        }
      }
      this.islets.push(islet);
    }
  }

  // The highest solid block at a column, for spawning and trees.
  topAt(x, z) {
    for (let y = 6; y >= WORLD.groundFloor; y -= 1) {
      if (isSolid(this.ground.get(x, y, z))) return y;
    }
    return 0;
  }

  // Voxel traversal (Amanatides & Woo): walk the ray through the grid and return
  // the first solid block hit with the face normal, or null past maxDist.
  raycast(ox, oy, oz, dx, dy, dz, maxDist) {
    let x = Math.floor(ox);
    let y = Math.floor(oy);
    let z = Math.floor(oz);
    const stepX = dx > 0 ? 1 : -1;
    const stepY = dy > 0 ? 1 : -1;
    const stepZ = dz > 0 ? 1 : -1;
    const tDeltaX = dx === 0 ? Infinity : Math.abs(1 / dx);
    const tDeltaY = dy === 0 ? Infinity : Math.abs(1 / dy);
    const tDeltaZ = dz === 0 ? Infinity : Math.abs(1 / dz);
    let tMaxX = dx === 0 ? Infinity : (dx > 0 ? x + 1 - ox : ox - x) * tDeltaX;
    let tMaxY = dy === 0 ? Infinity : (dy > 0 ? y + 1 - oy : oy - y) * tDeltaY;
    let tMaxZ = dz === 0 ? Infinity : (dz > 0 ? z + 1 - oz : oz - z) * tDeltaZ;
    let nx = 0;
    let ny = 0;
    let nz = 0;
    let t = 0;
    for (let i = 0; i < 128; i += 1) {
      if (tMaxX < tMaxY && tMaxX < tMaxZ) {
        x += stepX;
        t = tMaxX;
        tMaxX += tDeltaX;
        nx = -stepX; ny = 0; nz = 0;
      } else if (tMaxY < tMaxZ) {
        y += stepY;
        t = tMaxY;
        tMaxY += tDeltaY;
        nx = 0; ny = -stepY; nz = 0;
      } else {
        z += stepZ;
        t = tMaxZ;
        tMaxZ += tDeltaZ;
        nx = 0; ny = 0; nz = -stepZ;
      }
      if (t > maxDist) return null;
      const block = this.get(x, y, z);
      if (isSolid(block)) return { x, y, z, nx, ny, nz, block, dist: t };
    }
    return null;
  }
}
