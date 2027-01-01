export class JuiceSystem {
  constructor() {
    this.reset();
  }

  reset() {
    this.particles = [];
    this.floats = [];
    this.afterimages = [];
    this.slashes = [];
    this.rings = [];
    this.bursts = [];
    this.beams = [];
    this.splatMarks = [];
    this.hitstop = 0;
    this.hitstopCd = 0;
    this.shake = 0;
  }

  bump(shakeAmount = 2, hitstopSec = 0) {
    this.shake = Math.max(this.shake, shakeAmount);
    if (hitstopSec > 0 && this.hitstopCd <= 0) {
      this.hitstop = Math.max(this.hitstop, Math.min(0.032, hitstopSec));
      this.hitstopCd = 0.16;
    }
  }

  spark(x, y, col, count = 6, speed = 58, life = 0.28) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length >= 80) this.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.35 + Math.random() * 0.85);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        col,
        life: life * (0.65 + Math.random() * 0.55),
        max: life,
        size: Math.random() < 0.35 ? 2 : 1
      });
    }
  }

  floatText(x, y, text, col = '#f2e5c6', life = 0.72, opts = {}) {
    const str = String(text);
    const kind = opts.kind || (/^-?\d+!?$/.test(str) ? 'num' : 'word');
    const isCrit = !!opts.crit || str.endsWith('!');

    // Merge damage numbers per target within 0.25s so pellet sprays stay crisp
    if (kind === 'num' && opts.targetId != null && opts.amount != null) {
      for (let i = this.floats.length - 1; i >= 0; i--) {
        const f = this.floats[i];
        if (f.kind === 'num' && f.targetId === opts.targetId) {
          f.age = 0;
          f.amount += opts.amount;
          f.crit = f.crit || isCrit;
          f.text = f.crit ? `${f.amount}!` : `${f.amount}`;
          f.life = Math.max(f.life, life);
          f.max = Math.max(f.max, f.life);
          f.x = x;
          f.y = y;
          f.col = isCrit ? col : f.col;
          return;
        }
      }
    }

    // One word on screen at a time, and a fresh combo name isn't talked over (numbers never evict words)
    const cap = kind === 'num' ? 6 : 1;
    const wordy = (k) => k !== 'num';
    if (kind === 'word' && this.floats.some((f) => f.kind === 'combo' && f.age < 0.8)) return;
    let count = 0;
    let oldestIdx = -1;
    for (let i = 0; i < this.floats.length; i++) {
      if (kind === 'num' ? this.floats[i].kind === 'num' : wordy(this.floats[i].kind)) {
        if (oldestIdx === -1) oldestIdx = i;
        count++;
      }
    }
    if (count >= cap && oldestIdx !== -1) this.floats.splice(oldestIdx, 1);

    this.floats.push({
      x, y,
      vy: -28,
      text: str,
      col,
      life,
      max: life,
      age: 0,
      kind,
      targetId: opts.targetId ?? null,
      amount: opts.amount ?? null,
      crit: isCrit
    });
  }

  addAfterimage(x, y, canvas, flip = false, life = 0.18) {
    this.afterimages.push({ x, y, canvas, flip, life, max: life });
  }

  addSlash(x, y, angle, radius, halfSpread, col, life = 0.16, full = false, style = null, flipY = false) {
    this.slashes.push({ x, y, angle, radius, halfSpread, col, life, max: life, full, style, flipY });
  }

  addBurst(kind, x, y, life = 0.3, scale = 1) {
    if (this.bursts.length >= 8) this.bursts.shift();
    this.bursts.push({ kind, x, y, life, max: life, scale });
  }

  addRing(x, y, maxR, col, life = 0.26) {
    if (this.rings.length >= 8) this.rings.shift();
    this.rings.push({ x, y, maxR, col, life, max: life });
  }

  addBeam(x0, y0, x1, y1, col = '#5ee0a8', life = 0.2, w = 3) {
    if (this.beams.length >= 12) this.beams.shift();
    this.beams.push({ x0, y0, x1, y1, col, life, max: life, w });
  }

  addSplatMark(x, y, nx, ny) {
    this.splatMarks.push({ x, y, nx, ny, life: 0.45, max: 0.45 });
  }

  update(dt) {
    this.shake = Math.max(0, this.shake - dt * 19);

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const damp = Math.pow(0.08, dt);
      p.vx *= damp;
      p.vy *= damp;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.y += f.vy * dt;
      f.vy *= Math.pow(0.24, dt);
      f.age += dt;
      f.life -= dt;
      if (f.life <= 0) this.floats.splice(i, 1);
    }

    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].life -= dt;
      if (this.afterimages[i].life <= 0) this.afterimages.splice(i, 1);
    }

    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }

    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].life -= dt;
      if (this.bursts[i].life <= 0) this.bursts.splice(i, 1);
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }

    for (let i = this.splatMarks.length - 1; i >= 0; i--) {
      this.splatMarks[i].life -= dt;
      if (this.splatMarks[i].life <= 0) this.splatMarks.splice(i, 1);
    }
  }
}
