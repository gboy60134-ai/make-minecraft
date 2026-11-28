// Flipfall Isles — shared constants: block kinds, atlas tiles, world size, physics.
// A voxel sandbox on two floating islands. The twist: gravity flips (G), so you
// fall UP onto the upside-down sky island, where the sunshards grow.
export const BLOCK = {
  AIR: 0,
  GRASS: 1,
  DIRT: 2,
  STONE: 3,
  COAL: 4,
  IRON: 5,
  LOG: 6,
  LEAVES: 7,
  SAND: 8,
  CRYSTAL: 9,
  SUNSHARD: 10,
  PLANK: 11,
};

export const BLOCK_NAME = {
  1: 'Grass',
  2: 'Dirt',
  3: 'Stone',
  4: 'Coal',
  5: 'Iron',
  6: 'Wood',
  7: 'Leaves',
  8: 'Sand',
  9: 'Crystal',
  10: 'Sunshard',
  11: 'Plank',
};

// One 16px tile per entry in the procedural texture atlas, in tile order.
export const TILE = {
  grassTop: 0,
  grassSide: 1,
  dirt: 2,
  stone: 3,
  coal: 4,
  iron: 5,
  logSide: 6,
  logTop: 7,
  leaves: 8,
  sand: 9,
  crystal: 10,
  sunshard: 11,
  plank: 12,
};
export const TILE_COUNT = 13;
export const TILE_PX = 16;

// Which atlas tile a face of a block shows. Grass and logs differ by face.
export function tileFor(block, face) {
  switch (block) {
    case BLOCK.GRASS:
      return face === 'top' ? TILE.grassTop : face === 'bottom' ? TILE.dirt : TILE.grassSide;
    case BLOCK.DIRT: return TILE.dirt;
    case BLOCK.STONE: return TILE.stone;
    case BLOCK.COAL: return TILE.coal;
    case BLOCK.IRON: return TILE.iron;
    case BLOCK.LOG:
      return face === 'top' || face === 'bottom' ? TILE.logTop : TILE.logSide;
    case BLOCK.LEAVES: return TILE.leaves;
    case BLOCK.SAND: return TILE.sand;
    case BLOCK.CRYSTAL: return TILE.crystal;
    case BLOCK.SUNSHARD: return TILE.sunshard;
    case BLOCK.PLANK: return TILE.plank;
    default: return TILE.stone;
  }
}

// Blocks that glow (drawn with an unlit material so they shine in the dark).
export const GLOW_BLOCKS = new Set([BLOCK.CRYSTAL, BLOCK.SUNSHARD]);

// The hotbar: eight placeable kinds, in slot order. Mining a block adds one of
// itself to its slot; placing spends one. Sunshards are the goal, not a slot.
export const HOTBAR = [
  BLOCK.GRASS, BLOCK.DIRT, BLOCK.STONE, BLOCK.LOG,
  BLOCK.PLANK, BLOCK.LEAVES, BLOCK.SAND, BLOCK.CRYSTAL,
];
export const START_COUNT = {
  [BLOCK.GRASS]: 10,
  [BLOCK.DIRT]: 32,
  [BLOCK.STONE]: 24,
  [BLOCK.LOG]: 16,
  [BLOCK.PLANK]: 12,
  [BLOCK.LEAVES]: 16,
  [BLOCK.SAND]: 12,
  [BLOCK.CRYSTAL]: 0,
};

export const WORLD = {
  groundHalf: 22, // ground island spans x,z in [-22, 22]
  skyHalf: 16, // sky island spans x,z in [-16, 16]
  skyBase: 30, // underside of the sky island (its grass faces down)
  skyTop: 38, // top of the sky island
  groundFloor: -8, // deepest stone under the ground island
  seed: 7,
};

export const PHYSICS = {
  gravity: 24, // blocks per second squared, toward the current "down"
  jump: 9.4,
  walkSpeed: 7.5,
  reach: 6, // how far the player can mine or place
  halfWidth: 0.32,
  height: 1.8,
  eye: 1.62, // eye height above the feet
};

export const GOAL_SHARDS = 8; // sunshards to win
export const START_LIVES = 3;
export const FLIP_COOLDOWN = 1.5; // seconds between gravity flips
