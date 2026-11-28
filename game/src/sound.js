// sound.js — every sound in the game is made here from oscillators and a noise buffer: the pad under
// the sky, the pick hitting each kind of stone, shards, the tide, and the two endings. No audio files.

const NOISE_SECONDS = 1;

export class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.buffer = null;
    this.muted = false;
    this.pad = null;
  }

  boot() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = typeof window !== 'undefined' ? window.AudioContext || window.webkitAudioContext : null;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.8;
    this.master.connect(this.ctx.destination);
    this.buffer = this.makeNoise();
    this.startPad();
  }

  makeNoise() {
    const length = Math.floor(this.ctx.sampleRate * NOISE_SECONDS);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.62 + white * 0.38;
      data[i] = last;
    }
    return buffer;
  }

  now() {
    return this.ctx.currentTime;
  }

  startPad() {
    const t = this.now();
    const gain = this.ctx.createGain();
    gain.gain.value = 0.055;
    gain.connect(this.master);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    filter.Q.value = 0.8;
    filter.connect(gain);

    const low = this.ctx.createOscillator();
    low.type = 'sine';
    low.frequency.value = 110;
    low.connect(filter);

    const fifth = this.ctx.createOscillator();
    fifth.type = 'triangle';
    fifth.frequency.value = 164.8;
    fifth.connect(filter);

    const air = this.ctx.createOscillator();
    air.type = 'sine';
    air.frequency.value = 220.6;
    const airGain = this.ctx.createGain();
    airGain.gain.value = 0.32;
    air.connect(airGain);
    airGain.connect(filter);

    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.07;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 0.022;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    low.start(t);
    fifth.start(t);
    air.start(t);
    lfo.start(t);
    this.pad = { low, fifth, air, lfo, filter, gain };
  }

  blip(freq, dur, options = {}) {
    if (!this.ctx) return;
    const { type = 'sine', vol = 0.18, slide = 0, delay = 0, attack = 0.005 } = options;
    const t = this.now() + delay;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(24, freq * slide), t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.03);
  }

  hiss(dur, options = {}) {
    if (!this.ctx || !this.buffer) return;
    const { vol = 0.16, freq = 1200, q = 0.9, delay = 0, sweep = 0, type = 'bandpass' } = options;
    const t = this.now() + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    filter.Q.value = q;
    if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq * sweep), t + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.03);
  }

  hit(type) {
    const hard = type === 'basalt' || type === 'emberglass';
    this.hiss(0.07, { vol: 0.1, freq: hard ? 900 : 1500, q: 0.7 });
    this.blip(hard ? 150 : 210, 0.06, { type: 'square', vol: 0.05, slide: 0.8 });
  }

  breakBlock(type) {
    const hard = type === 'basalt';
    this.hiss(hard ? 0.26 : 0.2, { vol: 0.2, freq: hard ? 620 : 1000, sweep: 0.45 });
    this.blip(hard ? 120 : 190, 0.2, { type: 'triangle', vol: 0.14, slide: 0.55 });
    if (type === 'emberglass') this.shard();
  }

  place(type) {
    const soft = type === 'pumice' ? 0.8 : 1;
    this.blip(240 * soft, 0.1, { type: 'triangle', vol: 0.12, slide: 0.62 });
    this.hiss(0.08, { vol: 0.08, freq: 700, q: 1.2 });
  }

  step() {
    this.hiss(0.05, { vol: 0.035, freq: 2100, q: 0.6 });
  }

  shard() {
    this.blip(880, 0.16, { type: 'triangle', vol: 0.14, delay: 0.02 });
    this.blip(1174, 0.2, { type: 'sine', vol: 0.12, delay: 0.11 });
    this.blip(1568, 0.28, { type: 'sine', vol: 0.1, delay: 0.2 });
  }

  deny() {
    this.blip(140, 0.12, { type: 'sawtooth', vol: 0.06, slide: 0.7 });
  }

  warn() {
    this.blip(96, 0.5, { type: 'sawtooth', vol: 0.045, attack: 0.12 });
    this.blip(144, 0.5, { type: 'sine', vol: 0.04, attack: 0.14 });
  }

  start() {
    this.blip(392, 0.3, { type: 'sine', vol: 0.1 });
    this.blip(587, 0.4, { type: 'sine', vol: 0.08, delay: 0.12 });
  }

  win() {
    const notes = [523, 659, 784, 1047, 1319];
    notes.forEach((f, i) => this.blip(f, 0.7, { type: 'sine', vol: 0.12, delay: i * 0.14 }));
    this.hiss(1.2, { vol: 0.05, freq: 3200, q: 0.4, type: 'highpass' });
  }

  lose() {
    [330, 247, 185, 123].forEach((f, i) => this.blip(f, 0.5, { type: 'triangle', vol: 0.11, delay: i * 0.16, slide: 0.85 }));
    this.hiss(0.9, { vol: 0.16, freq: 420, sweep: 0.35 });
  }

  toggle() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.8;
    return this.muted;
  }
}
