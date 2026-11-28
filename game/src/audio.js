// Flipfall Isles — sound, synthesized live with WebAudio: no audio files ship
// with the game. Every effect is a few oscillators or a burst of filtered noise.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  // Created on the first user gesture (the Start button), as browsers require.
  unlock() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  tone(freq, dur, type, gain, slideTo) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  noiseBurst(dur, cutoff, gain) {
    if (!this.ctx || !this.enabled) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(amp).connect(this.ctx.destination);
    src.start(t0);
  }

  breakBlock() {
    this.noiseBurst(0.12, 900, 0.35);
    this.tone(140, 0.1, 'triangle', 0.2, 70);
  }

  placeBlock() {
    this.tone(320, 0.07, 'square', 0.12, 240);
    this.noiseBurst(0.05, 2000, 0.12);
  }

  denied() {
    this.tone(110, 0.12, 'sawtooth', 0.1, 90);
  }

  jump() {
    this.tone(220, 0.09, 'sine', 0.08, 330);
  }

  // The flip: a rising sweep one way, a falling sweep the other.
  flipGravity(flipped) {
    if (flipped) this.tone(180, 0.45, 'sine', 0.22, 720);
    else this.tone(720, 0.45, 'sine', 0.22, 180);
    this.noiseBurst(0.3, 1200, 0.1);
  }

  shard() {
    this.tone(880, 0.14, 'sine', 0.2);
    setTimeout(() => this.tone(1174, 0.16, 'sine', 0.2), 90);
    setTimeout(() => this.tone(1568, 0.28, 'sine', 0.18), 180);
  }

  hurt() {
    this.tone(300, 0.35, 'sawtooth', 0.18, 70);
  }

  win() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((freq, i) => setTimeout(() => this.tone(freq, 0.3, 'triangle', 0.2), i * 130));
  }

  click() {
    this.tone(600, 0.05, 'square', 0.08);
  }
}
