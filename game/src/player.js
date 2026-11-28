// Flipfall Isles — the player: a first-person body with axis-separated voxel
// collision, and the twist itself — flipGravity reverses which way is down, so
// the player falls UP onto the sky island and stands on its underside.
import { PHYSICS } from './config.js';
import { isSolid } from './world.js';

export class Player {
  constructor(world) {
    this.world = world;
    this.spawn = { x: 0.5, y: world.topAt(0, 0) + 1.01, z: 0.5 };
    this.reset();
  }

  reset() {
    this.pos = { ...this.spawn };
    this.vel = { x: 0, y: 0, z: 0 };
    this.yaw = Math.PI * 0.75;
    this.pitch = -0.08;
    this.flipped = false;
    this.onGround = false;
    this.flipTimer = 0;
  }

  // Which way gravity pulls right now: -1 is normal (down), +1 is flipped (up).
  gravitySign() {
    return this.flipped ? 1 : -1;
  }

  eyePos() {
    return {
      x: this.pos.x,
      y: this.pos.y + (this.flipped ? -PHYSICS.eye + PHYSICS.height : PHYSICS.eye),
      z: this.pos.z,
    };
  }

  // The twist: reverse gravity. The camera rolls 180 degrees (see game.js),
  // so the sky island reads as the ground under your feet.
  flipGravity() {
    if (this.flipTimer > 0) return false;
    this.flipped = !this.flipped;
    this.vel.y = 0;
    this.onGround = false;
    this.flipTimer = 1.5;
    return true;
  }

  jump() {
    if (!this.onGround) return;
    this.vel.y = -this.gravitySign() * PHYSICS.jump;
    this.onGround = false;
  }

  // One physics step: wish direction from the keys, gravity, then move and
  // collide one axis at a time so the body slides along walls and floors.
  step(dt, keys) {
    if (this.flipTimer > 0) this.flipTimer -= dt;
    const flipSign = this.flipped ? -1 : 1;
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    // Forward is where the camera looks on the ground plane; right is its
    // screen-right, which mirrors when the view is flipped upside down.
    let mx = 0;
    let mz = 0;
    if (keys.has('KeyW')) { mx += -sin; mz += -cos; }
    if (keys.has('KeyS')) { mx += sin; mz += cos; }
    if (keys.has('KeyD')) { mx += cos * flipSign; mz += -sin * flipSign; }
    if (keys.has('KeyA')) { mx += -cos * flipSign; mz += sin * flipSign; }
    const len = Math.hypot(mx, mz);
    if (len > 0) {
      mx = (mx / len) * PHYSICS.walkSpeed;
      mz = (mz / len) * PHYSICS.walkSpeed;
    }
    const accel = this.onGround ? 14 : 6;
    this.vel.x += (mx - this.vel.x) * Math.min(1, accel * dt);
    this.vel.z += (mz - this.vel.z) * Math.min(1, accel * dt);
    this.vel.y += this.gravitySign() * PHYSICS.gravity * dt;
    const maxFall = 30;
    if (this.vel.y > maxFall) this.vel.y = maxFall;
    if (this.vel.y < -maxFall) this.vel.y = -maxFall;
    this.moveAxis('x', this.vel.x * dt);
    this.moveAxis('z', this.vel.z * dt);
    this.moveAxis('y', this.vel.y * dt);
  }

  // Move along one axis, clamping the body out of any solid cell it entered.
  // Landing sets onGround when the block that stopped us is on the gravity side.
  // Walking into a one-block rise steps up onto it, the way voxel games do,
  // so hills are walkable instead of walls.
  moveAxis(axis, delta) {
    if (delta === 0) return;
    this.pos[axis] += delta;
    const hit = this._firstCollision();
    if (!hit) {
      if (axis === 'y') {
        // No block stopped the fall this step: airborne until a landing says so.
        if ((delta < 0 && this.gravitySign() === -1) || (delta > 0 && this.gravitySign() === 1)) {
          this.onGround = false;
        }
      }
      return;
    }
    const h = PHYSICS.halfWidth;
    if (axis === 'x' || axis === 'z') {
      // Step up: if the space one block up (away from gravity) is free, rise
      // onto the block instead of stopping against it.
      if (this.onGround && this._areaFree(this.pos.x, this.pos.y - this.gravitySign() * 1.01, this.pos.z)) {
        this.pos.y -= this.gravitySign() * 1.01;
        if (!this._firstCollision()) return;
        this.pos.y += this.gravitySign() * 1.01;
      }
      if (axis === 'x') {
        this.pos.x = delta > 0 ? hit.x - h - 0.001 : hit.x + 1 + h + 0.001;
        this.vel.x = 0;
      } else {
        this.pos.z = delta > 0 ? hit.z - h - 0.001 : hit.z + 1 + h + 0.001;
        this.vel.z = 0;
      }
      return;
    }
    if (delta < 0) {
      this.pos.y = hit.y + 1;
      if (this.gravitySign() === -1) this.onGround = true;
    } else {
      this.pos.y = hit.y - PHYSICS.height - 0.001;
      if (this.gravitySign() === 1) this.onGround = true;
    }
    this.vel.y = 0;
  }

  // The first solid cell the body overlaps, or null when the body is free.
  _firstCollision() {
    return this._collisionAt(this.pos.x, this.pos.y, this.pos.z);
  }

  _collisionAt(px, py, pz) {
    const h = PHYSICS.halfWidth;
    const minX = Math.floor(px - h);
    const maxX = Math.floor(px + h);
    const minY = Math.floor(py);
    const maxY = Math.floor(py + PHYSICS.height);
    const minZ = Math.floor(pz - h);
    const maxZ = Math.floor(pz + h);
    for (let y = minY; y <= maxY; y += 1) {
      for (let z = minZ; z <= maxZ; z += 1) {
        for (let x = minX; x <= maxX; x += 1) {
          if (isSolid(this.world.get(x, y, z))) return { x, y, z };
        }
      }
    }
    return null;
  }

  _areaFree(px, py, pz) {
    return this._collisionAt(px, py, pz) === null;
  }

  // True when the body overlaps any solid cell (used to refuse a placement).
  overlapsSolid(bx, by, bz) {
    const h = PHYSICS.halfWidth;
    return (
      bx + 1 > this.pos.x - h && bx < this.pos.x + h &&
      by + 1 > this.pos.y && by < this.pos.y + PHYSICS.height &&
      bz + 1 > this.pos.z - h && bz < this.pos.z + h
    );
  }
}
