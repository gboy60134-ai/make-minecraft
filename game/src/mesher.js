// Flipfall Isles — the mesher: turns the voxel world into two triangle meshes,
// one lit and one glowing. Only faces that touch air are emitted, so the isles
// render as a few thousand quads instead of tens of thousands of cubes.
import { BLOCK, GLOW_BLOCKS, TILE_COUNT, tileFor } from './config.js';
import { isSolid } from './world.js';

// The six faces of a unit cube, corners wound counter-clockwise from outside
// (the classic voxel table), with the UV of each corner: v=1 is the top edge,
// so a grass side's green lip lands on top of the block.
const FACES = [
  { dir: [-1, 0, 0], face: 'side', corners: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]] },
  { dir: [1, 0, 0], face: 'side', corners: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]] },
  { dir: [0, -1, 0], face: 'bottom', corners: [[1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 0, 0]] },
  { dir: [0, 1, 0], face: 'top', corners: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]] },
  { dir: [0, 0, -1], face: 'side', corners: [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]] },
  { dir: [0, 0, 1], face: 'side', corners: [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]] },
];
const CORNER_UV = [[0, 1], [0, 0], [1, 1], [1, 0]];

class MeshBuilder {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.uvs = [];
    this.indices = [];
  }

  addFace(x, y, z, faceDef, tile) {
    const ndx = this.positions.length / 3;
    const u0 = tile / TILE_COUNT;
    const u1 = (tile + 1) / TILE_COUNT;
    for (let i = 0; i < 4; i += 1) {
      const [cx, cy, cz] = faceDef.corners[i];
      this.positions.push(x + cx, y + cy, z + cz);
      this.normals.push(faceDef.dir[0], faceDef.dir[1], faceDef.dir[2]);
      const [cu, cv] = CORNER_UV[i];
      this.uvs.push(cu === 0 ? u0 : u1, cv);
    }
    this.indices.push(ndx, ndx + 1, ndx + 2, ndx + 2, ndx + 1, ndx + 3);
  }

  build() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

// Walk every cell of every region; emit each exposed face into the lit mesh or
// the glow mesh. Returns { opaque, glow } BufferGeometries (either may be empty).
export function buildWorldMeshes(world) {
  const opaque = new MeshBuilder();
  const glow = new MeshBuilder();
  const regions = [world.ground, world.sky, ...world.islets];
  for (const region of regions) {
    for (let y = region.y0; y <= region.y1; y += 1) {
      for (let z = region.z0; z <= region.z1; z += 1) {
        for (let x = region.x0; x <= region.x1; x += 1) {
          const block = region.get(x, y, z);
          if (!isSolid(block)) continue;
          const target = GLOW_BLOCKS.has(block) ? glow : opaque;
          for (const faceDef of FACES) {
            const nx = x + faceDef.dir[0];
            const ny = y + faceDef.dir[1];
            const nz = z + faceDef.dir[2];
            if (isSolid(world.get(nx, ny, nz))) continue;
            target.addFace(x, y, z, faceDef, tileFor(block, faceDef.face));
          }
        }
      }
    }
  }
  return { opaque: opaque.build(), glow: glow.build() };
}

// Count the solid blocks, for the HUD and the build log.
export function countBlocks(world) {
  let count = 0;
  for (const region of [world.ground, world.sky, ...world.islets]) {
    for (let i = 0; i < region.data.length; i += 1) if (region.data[i] !== BLOCK.AIR) count += 1;
  }
  return count;
}
