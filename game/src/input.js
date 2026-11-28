// Flipfall Isles — input: keyboard state, pointer-lock mouse look, and the
// click / wheel hooks the game drives mining, placing and the hotbar with.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.lookX = 0;
    this.lookY = 0;
    this.locked = false;
    this.onMouseDown = null;
    this.onKey = null;
    this.onWheel = null;
    this._bind();
  }

  _bind() {
    document.addEventListener('keydown', (event) => {
      if (['Space', 'Tab'].includes(event.code)) event.preventDefault();
      if (!event.repeat) {
        this.keys.add(event.code);
        if (this.onKey) this.onKey(event.code);
      }
    });
    document.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    document.addEventListener('pointerlockchange', () => {
      this.locked = document.pointerLockElement === this.canvas;
    });
    document.addEventListener('mousemove', (event) => {
      if (!this.locked) return;
      this.lookX += event.movementX;
      this.lookY += event.movementY;
    });
    this.canvas.addEventListener('mousedown', (event) => {
      if (!this.locked) {
        const p = this.canvas.requestPointerLock();
        if (p && p.catch) p.catch(() => {});
        return;
      }
      if (this.onMouseDown) this.onMouseDown(event.button);
    });
    this.canvas.addEventListener('wheel', (event) => {
      if (this.onWheel) this.onWheel(event.deltaY > 0 ? 1 : -1);
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.keys.clear();
    });
  }

  // Mouse-look accumulated since the last frame, then cleared.
  consumeLook() {
    const out = { dx: this.lookX, dy: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return out;
  }

  lock() {
    const p = this.canvas.requestPointerLock();
    if (p && p.catch) p.catch(() => {});
  }

  unlock() {
    if (document.pointerLockElement) document.exitPointerLock();
  }
}
