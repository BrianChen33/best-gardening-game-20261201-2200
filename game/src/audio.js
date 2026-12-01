// Sunnypatch Garden: sound.
// One job: small original sounds, all synthesised with WebAudio, no files.
// The context is created on the first player gesture, so the page never
// tries to play before the player has interacted with it.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, gain, when = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  noise(dur, gain, freq) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq || 1200;
    const amp = this.ctx.createGain();
    amp.gain.value = gain || 0.1;
    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.ctx.destination);
    src.start(t0);
  }

  click() {
    this.tone(660, 0.06, 'triangle', 0.06);
  }

  plant() {
    this.tone(300, 0.12, 'sine', 0.12);
    this.tone(180, 0.16, 'sine', 0.1, 0.07);
  }

  water() {
    this.noise(0.35, 0.12, 900);
    this.tone(520, 0.1, 'sine', 0.04, 0.05);
  }

  pick() {
    this.tone(740, 0.12, 'triangle', 0.12);
    this.tone(988, 0.18, 'triangle', 0.12, 0.09);
  }

  coin() {
    this.tone(1180, 0.1, 'square', 0.05);
    this.tone(1568, 0.22, 'square', 0.05, 0.08);
  }

  error() {
    this.tone(160, 0.18, 'sawtooth', 0.06);
  }

  dayEnd() {
    this.tone(523, 0.16, 'triangle', 0.1);
    this.tone(659, 0.16, 'triangle', 0.1, 0.12);
    this.tone(784, 0.28, 'triangle', 0.1, 0.24);
  }

  fair() {
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.11, i * 0.13));
  }
}
