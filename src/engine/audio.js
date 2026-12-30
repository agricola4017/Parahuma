export class SoundFX {
  constructor() {
    this.enabled = true;
    this.ctx = null;
    this._lastPlayed = Object.create(null);
  }

  _canPlay(key, minGapMs = 45) {
    const now = performance.now();
    if (now - (this._lastPlayed[key] || 0) < minGapMs) return false;
    this._lastPlayed[key] = now;
    return true;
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

  // Filtered white noise: the sharp crack that an oscillator can't make.
  playNoise(dur, freq, vol, delaySec = 0) {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const at = this.ctx.currentTime + delaySec;
      const buf = this.ctx.createBuffer(1, Math.ceil(this.ctx.sampleRate * dur), this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = this.ctx.createBufferSource();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      src.buffer = buf;
      filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 0.7;
      gain.gain.setValueAtTime(vol, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + dur);
      src.connect(filter); filter.connect(gain); gain.connect(this.ctx.destination);
      src.start(at);
    } catch (_) {}
  }

  fistLaunch() {
    this.playNoise(0.14, 600, 0.22);
    this.playTone(120, 340, 0.12, 'sawtooth', 0.1);
  }
  fistHit() {
    if (!this._canPlay('fistHit', 60)) return;
    this.playNoise(0.1, 900, 0.34);
    this.playTone(130, 42, 0.18, 'sawtooth', 0.14);
  }
  fistCatch() {
    this.playNoise(0.05, 2600, 0.22);
    this.playTone(520, 260, 0.08, 'square', 0.07);
  }

  clap() {
    if (!this._canPlay('clap', 80)) return;
    this.playNoise(0.05, 1500, 0.5);
    this.playNoise(0.22, 1100, 0.45, 0.018);
    this.playTone(150, 45, 0.24, 'sawtooth', 0.16);
  }

  // Core combat SFX (throttled to keep multi-hits crisp & lag-free)
  slash() { if (this._canPlay('slash', 45)) this.playTone(540, 190, 0.08, 'sawtooth', 0.042); }
  shot() { if (this._canPlay('shot', 45)) this.playTone(320, 105, 0.09, 'square', 0.04); }
  card() { this.playTone(680, 310, 0.06, 'triangle', 0.04); }
  punch() { if (this._canPlay('punch', 50)) this.playTone(170, 58, 0.11, 'sawtooth', 0.06); }
  hit() { if (this._canPlay('hit', 45)) this.playTone(210, 95, 0.06, 'triangle', 0.05); }
  boost() {
    if (!this._canPlay('boost', 55)) return;
    this.playTone(220, 880, 0.13, 'sawtooth', 0.055);
    this.playTone(720, 1180, 0.1, 'square', 0.035, 35);
  }
  slice() {
    if (!this._canPlay('slice', 50)) return;
    this.playTone(960, 420, 0.07, 'sawtooth', 0.042);
    this.playTone(1240, 620, 0.06, 'triangle', 0.03, 28);
  }
  mine() {
    if (!this._canPlay('mine', 55)) return;
    this.playTone(140, 38, 0.22, 'sawtooth', 0.075);
    this.playTone(360, 90, 0.14, 'square', 0.04);
  }
  ricochet(step = 0) {
    if (!this._canPlay(`ricochet_${step}`, 35)) return;
    this.playTone(740 + step * 180, 1180 + step * 220, 0.09, 'triangle', 0.055);
    this.playTone(980 + step * 200, 1480 + step * 200, 0.06, 'square', 0.025, 18);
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
  zip() { this.playTone(660, 1380, 0.09, 'sawtooth', 0.042); }
  shatter() {
    this.playTone(1240, 260, 0.14, 'sawtooth', 0.055);
    this.playTone(180, 52, 0.16, 'triangle', 0.065);
  }
  pin() { this.playTone(880, 240, 0.11, 'square', 0.05); }
  pageTear() {
    if (!this._canPlay('pageTear', 70)) return;
    this.playTone(1120, 420, 0.09, 'sawtooth', 0.048);
    this.playTone(1680, 740, 0.07, 'triangle', 0.036, 22);
  }
  bossBreak() {
    this.playTone(440, 110, 0.28, 'sawtooth', 0.075);
    this.playTone(330, 82, 0.34, 'square', 0.05, 45);
    this.playTone(880, 220, 0.22, 'triangle', 0.045, 110);
  }
  hurt() {
    this.playTone(520, 130, 0.07, 'square', 0.11);
    this.playTone(145, 45, 0.22, 'sawtooth', 0.14, 30);
  }
  wave() {
    this.playTone(440, 660, 0.13, 'square', 0.075);
    this.playTone(660, 880, 0.16, 'square', 0.065, 85);
  }
  discovery() {
    this.playTone(587, 784, 0.12, 'triangle', 0.11, 0);
    this.playTone(784, 988, 0.12, 'triangle', 0.10, 55);
    this.playTone(988, 1175, 0.14, 'square', 0.095, 110);
    this.playTone(1175, 1568, 0.24, 'triangle', 0.115, 165);
    this.playTone(1568, 1568, 0.2, 'square', 0.07, 165);
  }
  unlock() {
    this.playTone(392, 523, 0.14, 'sawtooth', 0.095, 0);
    this.playTone(523, 659, 0.14, 'triangle', 0.105, 70);
    this.playTone(659, 784, 0.16, 'sawtooth', 0.10, 140);
    this.playTone(784, 1046, 0.28, 'triangle', 0.115, 210);
    this.playTone(523, 1046, 0.24, 'square', 0.08, 210);
  }
  hijack(personaId = 'snip') {
    this.playTone(880, 210, 0.18, 'sawtooth', 0.12, 0);
    this.playTone(220, 1180, 0.16, 'square', 0.10, 30);
    this.playTone(622, 622, 0.24, 'sawtooth', 0.11, 90);
    this.playTone(932, 932, 0.26, 'square', 0.095, 90);
    setTimeout(() => {
      if (personaId === 'rig') this.voiceRig(true);
      else if (personaId === 'von') this.voiceVon(true);
      else this.voiceSnip(true);
    }, 120);
  }
  death() {
    this.playTone(420, 95, 0.45, 'sawtooth', 0.12, 0);
    this.playTone(1120, 280, 0.14, 'square', 0.085, 40);
    this.playTone(120, 36, 0.36, 'triangle', 0.13, 120);
    this.playTone(196, 130, 0.42, 'sawtooth', 0.09, 240);
  }
  momentumBoost() {
    if (!this._canPlay('momentumBoost', 45)) return;
    this.playTone(520, 1280, 0.12, 'triangle', 0.075, 0);
    this.playTone(880, 1560, 0.09, 'sine', 0.055, 25);
  }
  parryReady() {
    this.playTone(920, 1340, 0.09, 'triangle', 0.065, 0);
    this.playTone(1380, 1380, 0.08, 'sine', 0.045, 20);
  }
  curtainRise() {
    this.playTone(293, 440, 0.18, 'triangle', 0.07, 0);
    this.playTone(440, 587, 0.22, 'triangle', 0.075, 85);
    this.playTone(587, 880, 0.26, 'sine', 0.065, 170);
  }
  applause() {
    // a scatter of short high ticks reads as hands
    for (let i = 0; i < 4; i++) this.playTone(900 + Math.random() * 1600, 300 + Math.random() * 400, 0.025, i % 2 ? 'square' : 'sawtooth', 0.018, Math.random() * 80);
  }
  spawnPortal() {
    if (!this._canPlay('spawnPortal', 180)) return;
    this.playTone(180, 340, 0.16, 'triangle', 0.06, 0);
    this.playTone(340, 510, 0.14, 'sine', 0.05, 90);
  }

  // New spell SFX
  garrote() {
    this.playTone(880, 1460, 0.08, 'sawtooth', 0.045);
    this.playTone(520, 240, 0.1, 'triangle', 0.04, 55);
  }
  dice(bounce = 0) {
    if (!this._canPlay('dice', 40)) return;
    this.playTone(460 + bounce * 95, 620 + bounce * 80, 0.05, 'triangle', 0.048);
  }
  jackpot() {
    this.playTone(523, 659, 0.08, 'square', 0.05);
    this.playTone(659, 784, 0.08, 'square', 0.05, 60);
    this.playTone(1046, 1318, 0.16, 'triangle', 0.06, 120);
  }
  slam() {
    this.playTone(165, 42, 0.24, 'sawtooth', 0.08);
    this.playTone(300, 65, 0.18, 'triangle', 0.06, 20);
  }
  overdrive() {
    this.playTone(260, 520, 0.12, 'sawtooth', 0.055);
    this.playTone(520, 1040, 0.16, 'square', 0.05, 70);
    this.playTone(780, 1560, 0.18, 'triangle', 0.045, 130);
  }

  // Procedural persona voice soundbytes (distinct multi-syllable formant chirps!)
  voiceSnip(intense = false) {
    if (!this._canPlay('voice', 220)) return;
    const p = intense ? 1.15 : 1;
    this.playTone(640 * p, 960 * p, 0.05, 'triangle', 0.036, 0);
    this.playTone(880 * p, 620 * p, 0.05, 'sawtooth', 0.025, 55);
    this.playTone(760 * p, 1140 * p, 0.07, 'triangle', 0.038, 105);
  }
  voiceRig(intense = false) {
    if (!this._canPlay('voice', 220)) return;
    const p = intense ? 1.1 : 1;
    this.playTone(340 * p, 460 * p, 0.06, 'square', 0.03, 0);
    this.playTone(390 * p, 520 * p, 0.06, 'triangle', 0.034, 65);
    this.playTone(680 * p, 490 * p, 0.04, 'triangle', 0.026, 125);
  }
  voiceVon(intense = false) {
    if (!this._canPlay('voice', 220)) return;
    const p = intense ? 0.92 : 1;
    this.playTone(215 * p, 175 * p, 0.075, 'sawtooth', 0.042, 0);
    this.playTone(255 * p, 145 * p, 0.1, 'sawtooth', 0.04, 70);
  }
  voiceGlitch() {
    if (!this._canPlay('voiceGlitch', 160)) return;
    this.playTone(740, 210, 0.07, 'sawtooth', 0.042, 0);
    this.playTone(230, 980, 0.08, 'square', 0.036, 25);
    this.playTone(540, 1280, 0.06, 'sawtooth', 0.03, 65);
  }
}
