// All sound is synthesized with WebAudio — no audio files, no network.
// Gentle garden chimes: pollen plinks, key arpeggios, a snail boing,
// the Sun Gate fanfare and the occasional birdsong while you play.

export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.birdTimer = 6;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") this.ctx.resume();
  }

  tone(freq, { type = "sine", dur = 0.18, gain = 0.12, delay = 0, slide = 0 } = {}) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t0 + dur);
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  step() { this.tone(190 + Math.random() * 40, { type: "triangle", dur: 0.05, gain: 0.018 }); }
  pollen(combo = 0) { this.tone(880 * Math.pow(1.059, Math.min(combo, 12)), { dur: 0.16, gain: 0.07 }); }
  dew() { this.tone(620, { dur: 0.2, gain: 0.08 }); this.tone(930, { dur: 0.28, gain: 0.08, delay: 0.09 }); }
  key() { [659, 784, 988, 1319].forEach((f, i) => this.tone(f, { type: "triangle", dur: 0.3, gain: 0.1, delay: i * 0.09 })); }
  shears() { this.tone(1400, { type: "square", dur: 0.06, gain: 0.04 }); this.tone(1100, { type: "square", dur: 0.08, gain: 0.04, delay: 0.08 }); }
  vineCut() { this.tone(500, { type: "sawtooth", dur: 0.22, gain: 0.05, slide: -320 }); }
  gateOpen() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, { type: "triangle", dur: 0.5, gain: 0.11, delay: i * 0.13 })); }
  snailBump() { this.tone(300, { dur: 0.28, gain: 0.12, slide: -180 }); }
  hint() { this.tone(1175, { dur: 0.35, gain: 0.06 }); this.tone(1568, { dur: 0.4, gain: 0.05, delay: 0.12 }); }
  denied() { this.tone(220, { type: "square", dur: 0.14, gain: 0.05 }); }
  clear() { [523, 659, 784, 1047, 1319].forEach((f, i) => this.tone(f, { type: "triangle", dur: 0.55, gain: 0.12, delay: i * 0.14 })); }
  timeUp() { [392, 330, 262].forEach((f, i) => this.tone(f, { type: "triangle", dur: 0.4, gain: 0.1, delay: i * 0.2 })); }

  birdsong(dt, playing) {
    if (!playing || !this.ctx || this.muted) return;
    this.birdTimer -= dt;
    if (this.birdTimer > 0) return;
    this.birdTimer = 5 + Math.random() * 7;
    const base = 2200 + Math.random() * 900;
    for (let i = 0; i < 3; i++) {
      this.tone(base + i * 180, { dur: 0.09, gain: 0.022, delay: i * 0.13, slide: 240 });
    }
  }
}
