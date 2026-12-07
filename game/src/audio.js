// Tiny WebAudio sound effects — oscillators and filtered noise, no audio
// files. The context is created lazily on the first user gesture so the
// page never complains about autoplay.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur, vol, lowpass) {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass || 1200;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.25, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  kick() {
    this.noise(0.08, 0.3, 900);
    this.tone(120, 0.09, 'square', 0.22, 60);
  }

  pass() {
    this.tone(300, 0.06, 'square', 0.12, 220);
  }

  bounce() {
    this.tone(180, 0.05, 'square', 0.1, 120);
  }

  whistle(long) {
    this.tone(2200, long ? 0.7 : 0.18, 'square', 0.14);
    if (long) {
      setTimeout(() => this.tone(2200, 0.5, 'square', 0.14), 750);
    }
  }

  goal() {
    this.noise(1.4, 0.35, 2400);
    this.tone(523, 0.18, 'square', 0.16);
    setTimeout(() => this.tone(659, 0.18, 'square', 0.16), 160);
    setTimeout(() => this.tone(784, 0.4, 'square', 0.18), 320);
  }

  click() {
    this.tone(660, 0.05, 'square', 0.1);
  }
}
