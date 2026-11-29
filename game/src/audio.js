// Sound effects, synthesized with WebAudio — no audio files, no network.
// Everything is a short oscillator or filtered-noise burst, created on
// the first user gesture so browsers allow it.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      o.connect(g).connect(this.ctx.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    } catch { /* sound is decoration; a failure never stops the game */ }
  }

  noise(dur, vol, freq) {
    if (!this.ctx || this.muted) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * dur);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = freq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(f).connect(g).connect(this.ctx.destination);
      src.start(t);
    } catch { /* see above */ }
  }

  swing() { this.noise(0.09, 0.12, 1800); }
  hit() { this.noise(0.12, 0.3, 900); this.tone(140, 0.1, 'square', 0.16, 60); }
  heavyHit() { this.noise(0.2, 0.4, 600); this.tone(90, 0.18, 'square', 0.24, 40); }
  block() { this.tone(320, 0.07, 'triangle', 0.18, 220); this.noise(0.05, 0.1, 3000); }
  jump() { this.tone(280, 0.12, 'sine', 0.1, 520); }
  ko() { this.noise(0.5, 0.4, 400); this.tone(70, 0.5, 'sawtooth', 0.22, 30); }
  round() { this.tone(440, 0.09, 'square', 0.14); this.tone(660, 0.16, 'square', 0.14); }
  special() { this.tone(180, 0.3, 'sawtooth', 0.2, 900); this.noise(0.3, 0.3, 2400); }
}
