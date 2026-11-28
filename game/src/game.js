// Flipfall Isles — the game: state (title, playing, won, over), the mine and
// place rules, the sunshard goal, lives, the HUD, and the camera that rolls
// upside down when gravity flips so the sky isle reads as the ground.
import {
  BLOCK, BLOCK_NAME, GOAL_SHARDS, HOTBAR, PHYSICS, START_COUNT, START_LIVES, WORLD,
} from './config.js';
import { World, isSolid } from './world.js';
import { buildWorldMeshes, countBlocks } from './mesher.js';
import { makeAtlasTexture, makeGlowTexture } from './textures.js';
import { Player } from './player.js';
import { Sfx } from './audio.js';
import { Input } from './input.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_WON = 'won';
export const MODE_OVER = 'over';

const BREAK_PARTICLES = 14;

export class Game {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.sfx = new Sfx();
    this.world = new World(WORLD.seed);
    this.player = new Player(this.world);
    this.input = new Input(renderer.domElement);
    this.mode = MODE_TITLE;
    this.shards = 0;
    this.lives = START_LIVES;
    this.time = 0;
    this.slot = 1;
    this.counts = { ...START_COUNT };
    this.mined = 0;
    this.placed = 0;
    this.toastTimer = 0;
    this.cinematic = null; // { pos, look } fixed camera for the title shot
    this._buildScene();
    this._bindInput();
    this._buildHotbar();
    this.updateHUD();
  }

  // Scene: atlas materials, the two island meshes, drifting clouds, glow
  // sprites over every sunshard and crystal, and a target highlight box.
  _buildScene() {
    const atlas = makeAtlasTexture(WORLD.seed);
    this.opaqueMat = new THREE.MeshLambertMaterial({ map: atlas });
    this.glowMat = new THREE.MeshBasicMaterial({ map: atlas });
    this.opaqueMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.opaqueMat);
    this.glowMesh = new THREE.Mesh(new THREE.BufferGeometry(), this.glowMat);
    this.scene.add(this.opaqueMesh);
    this.scene.add(this.glowMesh);
    this.rebuildMeshes();

    this.glowTexture = makeGlowTexture();
    this.glowSprites = [];
    this._refreshGlowSprites();

    const highlightGeo = new THREE.BoxGeometry(1.002, 1.002, 1.002);
    const highlightEdges = new THREE.EdgesGeometry(highlightGeo);
    this.highlight = new THREE.LineSegments(highlightEdges, new THREE.LineBasicMaterial({ color: 0xffffff }));
    this.highlight.visible = false;
    this.scene.add(this.highlight);

    // A few flat clouds drifting between the isles, for depth.
    this.clouds = [];
    const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.75 });
    for (let i = 0; i < 7; i += 1) {
      const cloud = new THREE.Mesh(new THREE.BoxGeometry(5 + i, 0.8, 4 + (i % 3) * 2, 1, 1, 1), cloudMat);
      cloud.position.set(-48 + i * 15, 10 + (i % 3) * 9, -34 + (i % 4) * 20);
      this.clouds.push(cloud);
      this.scene.add(cloud);
    }

    // Break particles: one reusable pool of small cubes, each with its own
    // material so a burst can tint it without allocating mid-frame.
    this.particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    this.particles = [];
    for (let i = 0; i < BREAK_PARTICLES; i += 1) {
      const mesh = new THREE.Mesh(this.particleGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
      mesh.visible = false;
      this.scene.add(mesh);
      this.particles.push({ mesh, vel: { x: 0, y: 0, z: 0 }, life: 0 });
    }
  }

  rebuildMeshes() {
    const { opaque, glow } = buildWorldMeshes(this.world);
    this.opaqueMesh.geometry.dispose();
    this.opaqueMesh.geometry = opaque;
    this.glowMesh.geometry.dispose();
    this.glowMesh.geometry = glow;
    this.blockCount = countBlocks(this.world);
  }

  _refreshGlowSprites() {
    for (const sprite of this.glowSprites) this.scene.remove(sprite);
    this.glowSprites = [];
    const addGlow = (x, y, z, color, scale) => {
      const mat = new THREE.SpriteMaterial({
        map: this.glowTexture, color, transparent: true, opacity: 0.75, depthWrite: false,
      });
      const sprite = new THREE.Sprite(mat);
      sprite.position.set(x + 0.5, y + 0.5, z + 0.5);
      sprite.userData.base = scale;
      sprite.scale.set(scale, scale, 1);
      this.scene.add(sprite);
      this.glowSprites.push(sprite);
    };
    for (const [sx, sy, sz] of this.world.sunshards) addGlow(sx, sy, sz, 0xffc93c, 2.6);
    for (let x = -WORLD.skyHalf; x <= WORLD.skyHalf; x += 1) {
      for (let z = -WORLD.skyHalf; z <= WORLD.skyHalf; z += 1) {
        if (this.world.sky.get(x, WORLD.skyBase, z) === BLOCK.CRYSTAL) addGlow(x, WORLD.skyBase, z, 0x59e6dc, 1.6);
      }
    }
  }

  _bindInput() {
    this.input.onMouseDown = (button) => {
      if (this.mode !== MODE_PLAY) return;
      if (button === 0) this.mine();
      else if (button === 2) this.place();
    };
    this.input.onKey = (code) => {
      if (code === 'Space') this.player.jump();
      if (code === 'KeyG') this.flipGravity();
      if (code === 'KeyR') this.restart();
      if (code.startsWith('Digit')) {
        const n = Number(code.slice(5));
        if (n >= 1 && n <= HOTBAR.length) this.selectSlot(n - 1);
      }
    };
    this.input.onWheel = (dir) => {
      this.selectSlot((this.slot + dir + HOTBAR.length) % HOTBAR.length);
    };
    this.canvas = this.renderer.domElement;
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  // ---- state ---------------------------------------------------------------

  reset(seed = WORLD.seed) {
    this.world = new World(seed);
    this.player = new Player(this.world);
    this.mode = MODE_TITLE;
    this.shards = 0;
    this.lives = START_LIVES;
    this.time = 0;
    this.slot = 1;
    this.counts = { ...START_COUNT };
    this.mined = 0;
    this.placed = 0;
    this.cinematic = null;
    this.rebuildMeshes();
    this._refreshGlowSprites();
    this.highlight.visible = false;
    this.showOverlay('title');
    this.updateHUD();
  }

  start() {
    this.sfx.unlock();
    this.sfx.click();
    this.mode = MODE_PLAY;
    this.showOverlay(null);
    this.input.lock();
    this.toast('Mine sunshards on the sky isle — press G to flip gravity!');
  }

  restart() {
    this.sfx.click();
    this.reset();
    this.start();
  }

  // ---- the twist -----------------------------------------------------------

  flipGravity() {
    if (this.mode !== MODE_PLAY) return;
    if (!this.player.flipGravity()) return;
    this.sfx.flipGravity(this.player.flipped);
    this.toast(this.player.flipped
      ? 'Gravity flipped — you are falling UP!'
      : 'Gravity flipped — back to the ground isle.');
  }

  // ---- mining and placing --------------------------------------------------

  // The block under the crosshair, or null when aiming at sky.
  aim() {
    const eye = this.player.eyePos();
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(this.camera.rotation);
    return this.world.raycast(eye.x, eye.y, eye.z, dir.x, dir.y, dir.z, PHYSICS.reach);
  }

  mine() {
    const hit = this.aim();
    if (!hit) return;
    const { x, y, z, block } = hit;
    if (block === BLOCK.SUNSHARD) {
      this.collectSunshard(x, y, z);
      return;
    }
    this.world.set(x, y, z, BLOCK.AIR);
    this.mined += 1;
    if (HOTBAR.includes(block)) this.counts[block] = (this.counts[block] ?? 0) + 1;
    this.sfx.breakBlock();
    this.burstParticles(x, y, z, block);
    this.rebuildMeshes();
    this.updateHUD();
  }

  place() {
    const hit = this.aim();
    if (!hit) return;
    const block = HOTBAR[this.slot];
    if ((this.counts[block] ?? 0) <= 0) {
      this.sfx.denied();
      this.toast(`No ${BLOCK_NAME[block]} left — mine some first!`);
      return;
    }
    const px = hit.x + hit.nx;
    const py = hit.y + hit.ny;
    const pz = hit.z + hit.nz;
    if (this.world.get(px, py, pz) !== BLOCK.AIR) return;
    if (this.player.overlapsSolid(px, py, pz)) {
      this.sfx.denied();
      return;
    }
    this.world.set(px, py, pz, block);
    this.counts[block] -= 1;
    this.placed += 1;
    this.sfx.placeBlock();
    this.rebuildMeshes();
    this.updateHUD();
  }

  collectSunshard(x, y, z) {
    this.world.set(x, y, z, BLOCK.AIR);
    this.shards += 1;
    this.sfx.shard();
    this.burstParticles(x, y, z, BLOCK.SUNSHARD);
    this._refreshGlowSprites();
    this.rebuildMeshes();
    this.updateHUD();
    if (this.shards >= GOAL_SHARDS) this.win();
    else this.toast(`Sunshard ${this.shards} of ${GOAL_SHARDS}! ${GOAL_SHARDS - this.shards} to go.`);
  }

  selectSlot(i) {
    this.slot = i;
    this.updateHUD();
  }

  // ---- losing, winning ------------------------------------------------------

  loseLife() {
    this.lives -= 1;
    this.sfx.hurt();
    this.updateHUD();
    if (this.lives <= 0) {
      this.mode = MODE_OVER;
      document.getElementById('over-shards').textContent = `${this.shards} / ${GOAL_SHARDS}`;
      this.showOverlay('over');
      this.input.unlock();
      return;
    }
    this.toast(`You fell into the void! ${this.lives} ${this.lives === 1 ? 'life' : 'lives'} left.`);
    this.player.reset();
  }

  win() {
    this.mode = MODE_WON;
    this.sfx.win();
    document.getElementById('win-time').textContent = this.formatTime(this.time);
    document.getElementById('win-mined').textContent = String(this.mined);
    document.getElementById('win-placed').textContent = String(this.placed);
    this.showOverlay('won');
    this.input.unlock();
    this.updateHUD();
  }

  // ---- per-frame ------------------------------------------------------------

  step(dt) {
    // Clouds drift; glow sprites breathe.
    const t = performance.now() / 1000;
    for (const cloud of this.clouds) {
      cloud.position.x += dt * 0.6;
      if (cloud.position.x > 55) cloud.position.x = -55;
    }
    this.glowSprites.forEach((sprite, i) => {
      const s = 1 + Math.sin(t * 2.4 + i * 1.7) * 0.18;
      sprite.scale.set(sprite.userData.base * s, sprite.userData.base * s, 1);
    });
    for (const p of this.particles) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.mesh.position.x += p.vel.x * dt;
      p.mesh.position.y += p.vel.y * dt - 4 * dt * dt;
      p.mesh.position.z += p.vel.z * dt;
      p.mesh.visible = p.life > 0;
    }
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) document.getElementById('toast').textContent = '';
    }
    if (this.mode !== MODE_PLAY) return;
    this.time += dt;
    const look = this.input.consumeLook();
    const flipSign = this.player.flipped ? -1 : 1;
    this.player.yaw -= look.dx * 0.0026 * flipSign;
    this.player.pitch -= look.dy * 0.0026 * flipSign;
    this.player.pitch = Math.max(-1.53, Math.min(1.53, this.player.pitch));
    if (this.input.keys.has('Space')) this.player.jump();
    this.player.step(dt, this.input.keys);
    // Fell off the world: off the ground isle's rim, or past the sky isle.
    if ((!this.player.flipped && this.player.pos.y < -28) || (this.player.flipped && this.player.pos.y > 72)) {
      this.loseLife();
    }
    // Target highlight under the crosshair.
    const hit = this.aim();
    if (hit) {
      this.highlight.visible = true;
      this.highlight.position.set(hit.x + 0.5, hit.y + 0.5, hit.z + 0.5);
    } else {
      this.highlight.visible = false;
    }
    this.updateHUD();
  }

  // Camera follows the player; when flipped it rolls 180 degrees so the sky
  // island looks like the ground. Cinematic mode holds a fixed vista instead.
  updateCamera() {
    if (this.cinematic) {
      this.camera.position.set(this.cinematic.pos[0], this.cinematic.pos[1], this.cinematic.pos[2]);
      this.camera.lookAt(this.cinematic.look[0], this.cinematic.look[1], this.cinematic.look[2]);
      this.camera.rotation.z = 0;
      return;
    }
    const eye = this.player.eyePos();
    this.camera.position.set(eye.x, eye.y, eye.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.player.yaw;
    this.camera.rotation.x = this.player.pitch;
    this.camera.rotation.z = this.player.flipped ? Math.PI : 0;
  }

  burstParticles(x, y, z, block) {
    const colors = {
      [BLOCK.GRASS]: 0x62b144, [BLOCK.DIRT]: 0x7a5230, [BLOCK.STONE]: 0x8a8d90,
      [BLOCK.COAL]: 0x2a2a2e, [BLOCK.IRON]: 0xd8a077, [BLOCK.LOG]: 0x6b4a2a,
      [BLOCK.LEAVES]: 0x2f7a26, [BLOCK.SAND]: 0xe3d29a, [BLOCK.CRYSTAL]: 0x59e6dc,
      [BLOCK.SUNSHARD]: 0xf5b81e, [BLOCK.PLANK]: 0xc9a06a,
    };
    let i = 0;
    for (const p of this.particles) {
      if (i >= BREAK_PARTICLES) break;
      p.mesh.visible = true;
      p.mesh.material.color.setHex(colors[block] ?? 0xffffff);
      p.mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
      const a = (i / BREAK_PARTICLES) * Math.PI * 2;
      p.vel = { x: Math.cos(a) * 2.4, y: 2 + Math.random() * 2, z: Math.sin(a) * 2.4 };
      p.life = 0.5 + Math.random() * 0.3;
      i += 1;
    }
  }

  // ---- HUD and overlays ------------------------------------------------------

  formatTime(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  toast(text) {
    document.getElementById('toast').textContent = text;
    this.toastTimer = 3.5;
  }

  showOverlay(name) {
    for (const id of ['title', 'won', 'over']) {
      document.getElementById(`overlay-${id}`).classList.toggle('hidden', id !== name);
    }
    document.getElementById('hud').classList.toggle('hidden', name === 'title');
  }

  _buildHotbar() {
    const bar = document.getElementById('hotbar');
    bar.innerHTML = '';
    HOTBAR.forEach((block, i) => {
      const slot = document.createElement('div');
      slot.className = 'slot';
      slot.id = `slot-${i}`;
      slot.innerHTML = `<span class="slot-key">${i + 1}</span><span class="slot-name">${BLOCK_NAME[block]}</span><span class="slot-count" id="count-${i}"></span>`;
      slot.addEventListener('click', () => this.selectSlot(i));
      bar.appendChild(slot);
    });
  }

  updateHUD() {
    document.getElementById('hud-shards').textContent = `★ ${this.shards} / ${GOAL_SHARDS}`;
    document.getElementById('hud-lives').textContent = '♥'.repeat(Math.max(0, this.lives)) + '♡'.repeat(Math.max(0, START_LIVES - this.lives));
    document.getElementById('hud-time').textContent = this.formatTime(this.time);
    document.getElementById('hud-gravity').textContent = this.player.flipped ? '▲ SKY — G to flip back' : '▼ GROUND — G to flip up';
    document.getElementById('hud-gravity').classList.toggle('flipped', this.player.flipped);
    document.getElementById('hud-mined').textContent = `Mined ${this.mined} · Placed ${this.placed}`;
    HOTBAR.forEach((block, i) => {
      const el = document.getElementById(`count-${i}`);
      if (el) el.textContent = String(this.counts[block] ?? 0);
      const slot = document.getElementById(`slot-${i}`);
      if (slot) slot.classList.toggle('selected', i === this.slot);
    });
  }
}
