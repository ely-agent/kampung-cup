// Every sound is synthesised here, nothing is loaded: a whistle is a warbling square wave, a
// kick a short noise burst, the crowd filtered noise that swells when the ball crosses the line.

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.excitement = 0.12;
    this.crowdGain = null;
  }

  /** Browsers start audio only from a gesture: call it on the first key or click. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      this.ctx = new Ctx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      this.startCrowd();
    } catch {
      this.ctx = null;
    }
  }

  startCrowd() {
    const ctx = this.ctx;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 520;
    band.Q.value = 0.6;
    const gain = ctx.createGain();
    gain.gain.value = 0.05;
    src.connect(band).connect(gain).connect(this.master);
    src.start();
    this.crowdGain = gain;
    this.crowdBand = band;
  }

  tick(dt) {
    if (!this.crowdGain) return;
    this.excitement = Math.max(0.12, this.excitement - dt * 0.25);
    this.crowdGain.gain.value = 0.04 + this.excitement * 0.22;
    this.crowdBand.frequency.value = 480 + this.excitement * 500;
  }

  tone(freq, dur, type = 'square', vol = 0.2, slide = 0) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(this.master);
    o.start();
    o.stop(ctx.currentTime + dur + 0.02);
  }

  noise(dur, freq, vol = 0.3, q = 1) {
    if (!this.ctx || this.muted) return;
    const ctx = this.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = freq;
    band.Q.value = q;
    const g = ctx.createGain();
    g.gain.value = vol;
    src.connect(band).connect(g).connect(this.master);
    src.start();
  }

  kick(power = 1) {
    this.noise(0.06, 900, 0.25 * power, 0.8);
    this.tone(140, 0.05, 'sine', 0.15 * power, -60);
  }

  pass() {
    this.noise(0.04, 700, 0.16, 1.2);
  }

  whistle() {
    this.tone(2100, 0.18, 'square', 0.07, 200);
    setTimeout(() => this.tone(2350, 0.14, 'square', 0.06, -150), 120);
  }

  goal() {
    this.excitement = 1;
    this.tone(220, 0.7, 'sawtooth', 0.12, 120);
    this.tone(330, 0.7, 'square', 0.08, 80);
    setTimeout(() => this.tone(440, 0.5, 'sawtooth', 0.1, 160), 160);
  }

  save() {
    this.noise(0.08, 500, 0.3, 0.7);
    this.tone(90, 0.12, 'sine', 0.2, -40);
  }

  post() {
    this.tone(1200, 0.25, 'triangle', 0.18, -500);
  }

  tackle() {
    this.noise(0.07, 320, 0.28, 0.6);
  }
}
