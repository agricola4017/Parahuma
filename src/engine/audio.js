export class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
  }

  setEnabled(on) {
    this.enabled = !!on;
  }

  playTone(freq, endFreq, dur, type = 'square', vol = 0.045, delayMs = 0) {
    if (!this.enabled) return;
    const fire = () => {
      try {
        if (!this.ctx) {
          const Ctor = window.AudioContext || window.webkitAudioContext;
          if (!Ctor) return;
          this.ctx = new Ctor();
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(Math.max(40, freq), now);
        if (endFreq !== freq) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
        }
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur);
      } catch (_) {}
    };
    if (delayMs > 0) setTimeout(fire, delayMs);
    else fire();
  }

  slash() { this.playTone(540, 190, 0.08, 'sawtooth', 0.042); }
  shot() { this.playTone(320, 105, 0.09, 'square', 0.04); }
  card() { this.playTone(680, 310, 0.06, 'triangle', 0.04); }
  punch() { this.playTone(170, 58, 0.11, 'sawtooth', 0.06); }
  hit() { this.playTone(210, 95, 0.06, 'triangle', 0.05); }
  boost() {
    this.playTone(220, 880, 0.13, 'sawtooth', 0.055);
    this.playTone(720, 1180, 0.1, 'square', 0.035, 35);
  }
  slice() {
    this.playTone(960, 420, 0.07, 'sawtooth', 0.042);
    this.playTone(1240, 620, 0.06, 'triangle', 0.03, 28);
  }
  mine() {
    this.playTone(140, 38, 0.22, 'sawtooth', 0.075);
    this.playTone(360, 90, 0.14, 'square', 0.04);
  }
  splat() { this.playTone(130, 52, 0.12, 'triangle', 0.07); }
  counter() {
    this.playTone(720, 1120, 0.09, 'square', 0.05);
    this.playTone(1080, 1520, 0.13, 'triangle', 0.05, 50);
  }
  whiff() { this.playTone(190, 120, 0.08, 'sine', 0.035); }
  shift() { this.playTone(390, 740, 0.08, 'square', 0.038); }
  dash(chain = 0) {
    this.playTone(260 + chain * 90, 520 + chain * 130, 0.08, 'sine', 0.04);
  }
  wallKick() {
    this.playTone(420, 920, 0.08, 'square', 0.045);
    this.playTone(620, 1080, 0.06, 'triangle', 0.03, 24);
  }
  zip() {
    this.playTone(660, 1380, 0.09, 'sawtooth', 0.042);
  }
  shatter() {
    this.playTone(1240, 260, 0.14, 'sawtooth', 0.055);
    this.playTone(180, 52, 0.16, 'triangle', 0.065);
  }
  pin() {
    this.playTone(880, 240, 0.11, 'square', 0.05);
  }
  hurt() { this.playTone(145, 50, 0.16, 'sawtooth', 0.065); }
  wave() {
    this.playTone(440, 660, 0.11, 'square', 0.04);
    this.playTone(660, 880, 0.14, 'square', 0.035, 85);
  }
}
