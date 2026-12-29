// Synthesised rink sound, no audio files: granite rumble while a stone
// runs, the brush swish of sweeping, a hard clack on contact, and a soft
// chime when the end is scored. Everything is WebAudio, started on the
// first input so browsers allow it.
'use strict';

const RinkAudio = {
  ctx: null, master: null, rumbleGain: null, sweepGain: null, muted: false,

  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    this.rumbleGain = this.loopNoise(90, 0.0);   // low granite growl
    this.sweepGain = this.loopNoise(2400, 0.0);  // brush on pebble
  },

  loopNoise(freq, gain) {
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      brown = (brown + 0.02 * white) / 1.02;
      data[i] = freq < 500 ? brown * 3.2 : white * 0.4;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = freq < 500 ? 'lowpass' : 'bandpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(this.master);
    src.start();
    return g;
  },

  setLevels(rumble, sweep) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.rumbleGain.gain.setTargetAtTime(clamp(rumble, 0, 0.5), t, 0.08);
    this.sweepGain.gain.setTargetAtTime(clamp(sweep, 0, 0.32), t, 0.05);
  },

  clack(power) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1900 + power * 900, t);
    osc.frequency.exponentialRampToValueAtTime(640, t + 0.07);
    g.gain.setValueAtTime(0.12 + power * 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(g); g.connect(this.master);
    osc.start(t); osc.stop(t + 0.12);
  },

  chime(good) {
    if (!this.ctx || this.muted) return;
    const notes = good ? [659.25, 880, 1318.5] : [440, 349.23];
    notes.forEach((f, i) => {
      const t = this.ctx.currentTime + i * 0.13;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
      osc.connect(g); g.connect(this.master);
      osc.start(t); osc.stop(t + 0.75);
    });
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  },
};
