// THE PLAYWRIGHT: the author who wrote SNIP, RIG and VON. The last boss.
// A bullet fight: fast and slow shots on different paths, and a frame of them around the stage.
// GUARD: they raise a shield and you hold your attacks, or the script punishes you.
// Act Break at half health; at zero they fall and you get a victory lap.
import { angleBetween, distBetween } from '../engine/math.js';
import { ARENA } from './world.js';
import { makeSlug } from './entities.js';

export const PW_HOME = [200, 130];
export const PW_GUARD_CHUNK = 210; // damage taken between two guards
export const PW_SHOUT = 0.75; // shield rising: hits bounce, no punishment yet
export const PW_GUARD_TIME = [3.6, 4.2];
export const PW_LAP = 8;
export const PW_ACT_BREAK = 2.8;
// THE MARGINS: a frame of shots racing round the edge of the stage, peeling inward.
export const PW_MARGIN = { inset: 7, count: 52, speed: 115, grace: 1.1, live: [10, 12], every: [1.0, 0.75], peel: [50, 62] };
// TYPEWRITER: fast rings with one gap that walks round. Keep up with it.
export const PW_TYPE = { every: 0.24, count: 22, speed: 105, half: 0.44, omega: [1.05, 1.3], windup: 0.8, live: [3.6, 4.6] };

const PW_CYCLE = [
  ['ink', 'margins', 'strokes', 'commas', 'typewriter', 'margins', 'waves', 'revision'],
  ['margins', 'typewriter', 'strokes', 'margins', 'commas', 'waves', 'revision', 'ink']
];
const PW_LINES = ['HOLD YOUR CUE!', 'NOT IN THE SCRIPT!', 'SILENCE. I AM WRITING.', 'NOT ONE MORE LINE!'];
const RED = '#e8432e';
const VIOLET = '#a855f7';

const pwClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pwWrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function makePlaywright() {
  const [x, y] = PW_HOME;
  return {
    id: 9003,
    kind: 'boss',
    bossId: 'playwright',
    name: 'THE PLAYWRIGHT',
    victoryTitle: 'THE FINAL CURTAIN!',
    isBoss: true,
    isDummy: false,
    x, y, vx: 0, vy: 0, r: 10,
    hp: 1300, maxHp: 1300, phase2Hp: 650,
    poise: 130, maxPoise: 130, poiseRegenDelay: 0,
    lastPayoffKind: null, hasDerivative: false,
    phase: 1, phase2Triggered: false,
    danmakuActive: true, // bullet fight: the player's hit circle is the small one
    spellTitle: null,
    state: 'intro', stateTimer: 2.2, sub: 0, subTimer: 0,
    cycleStep: 0, spin: 0,
    margins: null, tell: null, gap: null, burst: null,
    guarding: false, guardCount: 0, lastHp: 1300, sinceGuard: 0, punishCd: 0, blockedAt: -9,
    punishes: 0, lap: false, lapT: 0,
    seen: {},
    facing: Math.PI, telegraph: null,
    invulnTimer: 0, exposedTimer: 0, stunTimer: 0, flash: 0,
    bleedStacks: 0, bleedTimer: 0, bleedTick: 0.65, splatCd: 0,
    pinTimer: 0, pinX: x, pinY: y, impaledByLance: false, isThrown: false, thrownTimer: 0,
    hitByBowling: new Set(), kbMult: 0, carveCd: 0, volleyTimer: 0, volleyHits: 0,
    cardMarkedTimer: 0, lockTurnTimer: 0
  };
}

function pwBanner(sim, text, sub, col = '#ffcb47', secs = 2) {
  sim.stageBanner = { text, sub, timer: secs, max: secs, col };
}

// Banner the first time an attack shows up, so the rule is taught once.
function pwTeach(boss, sim, key, text, sub, col) {
  if (boss.seen[key]) return;
  boss.seen[key] = true;
  pwBanner(sim, text, sub, col, 2.2);
}

// One shot. `kind` is how it moves (see _steerShot); none flies straight.
function pwShot(sim, x, y, angle, speed, violet = false, r = 3.2, dmg = 1, kind = null, extra = null) {
  const off = extra?.at ? 0 : 14;
  const s = makeSlug({
    x: x + Math.cos(angle) * off, y: y + Math.sin(angle) * off,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    r, team: 'e', dmg, col: violet ? VIOLET : RED, isCurtain: true, heavy: violet
  });
  s.life = s.maxLife = extra?.life || 6;
  s.overPillars = true; // the pattern is the obstacle; furniture doesn't eat it
  if (kind) Object.assign(s, { motion: kind, age: 0, dir: angle, speed, turn: 0, bend: 0, back: 0, warp: 0, bounced: false });
  if (extra) Object.assign(s, extra);
  sim.slugs.push(s);
  return s;
}

function pwRingShots(sim, boss, count, offset, speed, violetEvery = 0, dmg = 1) {
  for (let i = 0; i < count; i++) {
    pwShot(sim, boss.x, boss.y, offset + (i / count) * Math.PI * 2, speed, violetEvery > 0 && i % violetEvery === 0, 3.2, dmg);
  }
  sim.sfx.shot();
}

/* ---------------------------------------------------------------- the margins */

// A point `d` px clockwise round the inside edge of the stage, and which side it is on.
export function marginPoint(d) {
  const b = ARENA.bounds;
  const m = PW_MARGIN.inset;
  const w = b.w - m * 2;
  const h = b.h - m * 2;
  let u = ((d % (2 * (w + h))) + 2 * (w + h)) % (2 * (w + h));
  if (u < w) return { x: b.x + m + u, y: b.y + m, side: 0, dir: 0 };
  u -= w;
  if (u < h) return { x: b.x + m + w, y: b.y + m + u, side: 1, dir: Math.PI / 2 };
  u -= h;
  if (u < w) return { x: b.x + m + w - u, y: b.y + m + h, side: 2, dir: Math.PI };
  return { x: b.x + m, y: b.y + m + h - (u - w), side: 3, dir: -Math.PI / 2 };
}

function pwStartMargins(boss, sim) {
  const c = PW_MARGIN;
  const b = ARENA.bounds;
  const round = 2 * (b.w + b.h - c.inset * 4);
  const i = boss.phase - 1;
  const shots = [];
  for (let k = 0; k < c.count; k++) {
    const d = (k / c.count) * round;
    const at = marginPoint(d);
    shots.push(pwShot(sim, at.x, at.y, at.dir, c.speed, false, 3.2, 1, 'orbit', { at: true, d, warp: c.grace, life: c.live[i] }));
  }
  boss.margins = { shots, t: c.live[i], beat: c.grace + 0.3, n: 0 };
  pwTeach(boss, sim, 'margins', 'THE MARGINS', 'STAY OFF THE EDGES', '#ff3b3b');
  sim.sfx.playTone(220, 440, 0.3, 'square', 0.06);
}

// Every beat, one side sends every third shot straight across. The frame itself stays whole.
function pwUpdateMargins(boss, sim, dt) {
  const m = boss.margins;
  if (!m) return;
  if ((m.t -= dt) <= 0) { boss.margins = null; return; }
  if ((m.beat -= dt) > 0 || m.t < 1.5) return;
  const i = boss.phase - 1;
  m.beat = PW_MARGIN.every[i];
  const side = (m.n * 3) % 4; // top, left, bottom, right
  const comb = m.n % 3;
  m.n++;
  const inward = [Math.PI / 2, Math.PI, -Math.PI / 2, 0];
  let k = 0;
  for (const s of m.shots) {
    if (s.team !== 'e' || !sim.slugs.includes(s)) continue;
    if (marginPoint(s.d).side !== side || k++ % 3 !== comb) continue;
    pwShot(sim, s.x, s.y, inward[side], PW_MARGIN.peel[i], false, 3.2, 1, null, { at: true, life: 9 });
  }
  sim.sfx.shot();
}

/* ---------------------------------------------------------------- guard */

function pwStartGuard(boss, sim) {
  boss.sinceGuard = 0;
  boss.guarding = true;
  boss.margins = null;
  boss.tell = null;
  boss.gap = null;
  boss.burst = null;
  boss.state = 'shout';
  boss.stateTimer = PW_SHOUT;
  boss.spellTitle = 'HOLD YOUR FIRE';
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e');
  // whatever is already in the air or parked was not aimed at the shield
  for (const s of sim.slugs) if (s.team === 'p') s.preGuard = true;
  const line = PW_LINES[boss.guardCount % PW_LINES.length];
  boss.guardCount++;
  pwBanner(sim, line, 'STOP ATTACKING AND DODGE', '#ff3b3b', 2.2);
  sim.j.addRing(boss.x, boss.y, 34, '#ffcb47', PW_SHOUT);
  sim.sfx.curtainRise();
}

function pwEndGuard(boss, sim) {
  boss.guarding = false;
  boss.spellTitle = null;
  boss.lastHp = boss.hp;
  boss.sinceGuard = 0;
  pwRest(boss, 1.0);
  sim.j.floatText(boss.x, boss.y - 24, 'PAGE TURNED', '#ffcb47', 0.8, { kind: 'word' });
}

// Called for every hit on the shield. Only an attack made now counts: mines, parked
// shots, pins and bleeding that were already there just bounce.
export function playwrightGuardHit(boss, sim, opts) {
  const direct = !!(opts.melee || opts.own || opts.direct);
  if (!opts.silent && !(boss.blockedAt > sim.time - 0.4)) {
    boss.blockedAt = sim.time;
    sim.j.floatText(boss.x, boss.y - 18, 'BLOCKED', '#f2e5c6', 0.5, { kind: 'word' });
    sim.sfx.whiff();
  }
  if (!direct || boss.state !== 'guard' || boss.punishCd > 0) return;
  boss.punishCd = 1.6;
  boss.punishes++;
  boss.burst = { wait: 0.4, waves: 3, angle: angleBetween(boss.x, boss.y, sim.player.x, sim.player.y) };
  sim.j.floatText(boss.x, boss.y - 30, 'I DID NOT WRITE THAT!', '#ff3b3b', 1.3, { kind: 'word' });
  sim.j.addRing(boss.x, boss.y, 30, '#ff3b3b', 0.4);
  sim.j.bump(3.5, 0.03);
  sim.sfx.slam();
}

function pwUpdateBurst(boss, sim, dt) {
  const bu = boss.burst;
  if (!bu) return;
  if ((bu.wait -= dt) > 0) return;
  bu.wait = 0.4;
  pwRingShots(sim, boss, 20, bu.angle + bu.waves * (Math.PI / 20), 75, 1, 2);
  if (--bu.waves <= 0) boss.burst = null;
}

/* ---------------------------------------------------------------- phases */

function pwRest(boss, seconds) {
  boss.state = 'rest';
  boss.stateTimer = seconds;
  boss.spellTitle = null;
}

function pwClear(boss, sim) {
  boss.margins = null;
  boss.tell = null;
  boss.gap = null;
  boss.burst = null;
  boss.guarding = false;
  boss.spellTitle = null;
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e');
}

export function triggerPlaywrightPhase2(boss, sim) {
  pwClear(boss, sim);
  boss.phase = 2;
  boss.phase2Triggered = true;
  boss.hp = boss.phase2Hp;
  boss.lastHp = boss.hp;
  boss.sinceGuard = 0;
  boss.stunTimer = 0;
  boss.exposedTimer = 0;
  boss.poise = boss.maxPoise;
  boss.state = 'act_break';
  boss.stateTimer = PW_ACT_BREAK;
  boss.invulnTimer = PW_ACT_BREAK;
  boss.cycleStep = 0;
  pwBanner(sim, 'ACT BREAK', 'NEW DRAFT. FASTER.', '#c77dff', PW_ACT_BREAK);
  sim.j.addRing(boss.x, boss.y, 90, '#c77dff', 0.6);
  sim.j.bump(6, 0.04);
  sim.sfx.curtainRise();
}

export function startPlaywrightLap(boss, sim) {
  pwClear(boss, sim);
  boss.hp = 0;
  boss.ghostHp = 0;
  boss.lap = true;
  boss.lapT = PW_LAP;
  boss.state = 'lap';
  boss.stunTimer = 0;
  boss.exposedTimer = 0;
  boss.invulnTimer = 0;
  boss.bleedStacks = 0;
  boss.fallTime ??= sim.time; // the clock stops when they fall, not after the lap
  sim.curse = null;
  sim.disarm = null;
  sim.player.disarmed = false;
  sim.player.swapLocked = false;
  pwBanner(sim, 'VICTORY LAP!', 'THEY ARE DOWN. LET THEM HAVE IT.', '#ffcb47', 2.4);
  sim.j.spark(boss.x, boss.y, '#f2e5c6', 40, 130, 0.8);
  sim.j.bump(7, 0.05);
  sim.sfx.slam();
  sim.sfx.jackpot();
}

// A hit during the lap: full value, piling up, changes nothing but the run's numbers.
export function playwrightLapHit(sim, boss, dmg, opts) {
  const n = Math.max(1, Math.round(dmg));
  boss.flash = 0.1;
  sim.combo++;
  sim.comboTimer = 2.8;
  sim.run.maxCombo = Math.max(sim.run.maxCombo || 0, sim.combo);
  sim.creditDamage(n);
  sim.dpsLog.push({ t: sim.time, d: n });
  const col = opts.col || '#ffcb47';
  sim.j.spark(boss.x, boss.y, col, 6, 70, 0.3);
  sim.j.floatText(boss.x + (Math.random() - 0.5) * 34, boss.y - 8 - Math.random() * 18, `${n}`, col, 0.9, { kind: 'num', amount: n, crit: !!opts.crit });
  if (!opts.silent) { sim.sfx.hit(); sim.j.bump(1.2, 0); }
}

function pwUpdateLap(boss, sim, dt) {
  const p = sim.player;
  p.ammo = 8; p.reload = 0; p.reloadJam = false;
  p.heat = 0; p.overheated = false;
  if (p.pendingSwing > 0) p.chargeT = 5; // every swing is fully charged
  boss.spellTitle = `VICTORY LAP ${Math.ceil(Math.max(0, boss.lapT))}`;
  if ((boss.lapT -= dt) > 0) return;
  sim.enemies = sim.enemies.filter((e) => e !== boss);
  sim.run.kills = (sim.run.kills || 0) + 1;
  sim.run.roomsCleared = (sim.run.roomsCleared || 0) + 1;
  sim._startBossFall(boss, true, 99); // already collapsed: straight to the curtain call
}

/* ---------------------------------------------------------------- patterns */

function pwAim(boss, sim) {
  return angleBetween(boss.x, boss.y, sim.player.x, sim.player.y);
}

function pwBegin(boss, sim, name) {
  const two = boss.phase === 2;
  boss.state = name;
  boss.sub = 0;
  boss.subTimer = 0.45;
  boss.spellTitle = null;
  if (name === 'ink') {
    boss.sub = two ? 10 : 8; // slow pages and fast bolts, turn about
    boss.spellTitle = 'SPILLED INK';
  } else if (name === 'strokes') {
    boss.stateTimer = two ? 4.4 : 3.6;
    boss.spellTitle = 'QUILL STROKES';
  } else if (name === 'commas') {
    boss.sub = two ? 4 : 3;
    boss.spellTitle = 'COMMA, PAUSE';
  } else if (name === 'waves') {
    boss.stateTimer = two ? 3.8 : 3.0;
    boss.waveAim = pwAim(boss, sim);
    boss.spellTitle = 'RUNNING LINES';
  } else if (name === 'revision') {
    boss.sub = two ? 4 : 3;
    boss.spellTitle = 'REVISIONS';
  } else if (name === 'typewriter') {
    const i = boss.phase - 1;
    const dir = Math.random() < 0.5 ? -1 : 1;
    boss.gap = { ang: pwAim(boss, sim), dir, wait: PW_TYPE.windup, t: PW_TYPE.live[i], turn: two ? PW_TYPE.live[i] / 2 : -1 };
    boss.subTimer = 0;
    boss.spellTitle = 'TYPEWRITER';
    pwTeach(boss, sim, 'type', 'TYPEWRITER', 'KEEP UP WITH THE GAP', '#ffcb47');
  } else if (name === 'margins') {
    // the frame stays up while the next attacks play inside it
    pwStartMargins(boss, sim);
    pwRest(boss, 1.0);
  }
}

function pwUpdatePattern(boss, sim, dt) {
  const two = boss.phase === 2;
  boss.subTimer -= dt;
  if (boss.state === 'ink') {
    if (boss.subTimer > 0) return;
    if (boss.sub <= 0) { pwRest(boss, two ? 0.6 : 0.9); return; }
    boss.sub--;
    const aim = pwAim(boss, sim);
    if (boss.sub % 2) {
      // slow, fat pages that hang about
      boss.subTimer = two ? 0.3 : 0.4;
      for (let i = -3; i <= 3; i++) pwShot(sim, boss.x, boss.y, aim + i * 0.34, 40, false, 4.6, 1, null, { page: true, life: 7 });
      boss.tell = { ang: aim, t: 0.4 };
    } else {
      // then fast bolts down the line that was just drawn
      boss.subTimer = two ? 0.4 : 0.55;
      const at = boss.tell ? boss.tell.ang : aim;
      for (const off of two ? [-0.12, 0, 0.12] : [0]) pwShot(sim, boss.x, boss.y, at + off, two ? 205 : 180, false, 2.4, 1, null, { bolt: true });
      boss.tell = null;
    }
    sim.sfx.shot();
  } else if (boss.state === 'strokes') {
    if ((boss.stateTimer -= dt) <= 0) { pwRest(boss, two ? 0.7 : 1.0); return; }
    if (boss.subTimer > 0) return;
    boss.subTimer = two ? 0.14 : 0.17;
    boss.spin += 0.21;
    boss.sub++;
    const arms = two ? 4 : 3;
    for (let i = 0; i < arms; i++) {
      // two sets of arms bending opposite ways cross into a lattice
      const a = (i / arms) * Math.PI * 2;
      const way = boss.sub % 2 ? 1 : -1;
      pwShot(sim, boss.x, boss.y, a + boss.spin * way, two ? 78 : 68, boss.sub % 7 === 0, 3.2, 1, 'curve', { turn: way * 0.95, bend: 1.7 });
    }
    if (boss.sub % 2 === 0) sim.sfx.shot();
  } else if (boss.state === 'commas') {
    if (boss.subTimer > 0) return;
    if (boss.sub <= 0) { pwRest(boss, two ? 1.4 : 1.8); return; }
    boss.sub--;
    boss.subTimer = two ? 0.95 : 1.2;
    boss.spin += 0.37;
    const n = two ? 11 : 9;
    for (let i = 0; i < n; i++) {
      // shoot out, stop, then dart at you one after another
      pwShot(sim, boss.x, boss.y, boss.spin + (i / n) * Math.PI * 2, i % 2 ? 150 : 100, false, 3.4, 1, 'comma', { brake: 0.7, wait: 1.1 + i * 0.09, dart: two ? 175 : 150 });
    }
    sim.sfx.shot();
  } else if (boss.state === 'waves') {
    if ((boss.stateTimer -= dt) <= 0) { pwRest(boss, two ? 0.7 : 1.0); return; }
    if (boss.subTimer > 0) return;
    boss.subTimer = 0.14;
    boss.sub++;
    // the lines swing after you, slowly
    const want = pwAim(boss, sim);
    boss.waveAim += pwClamp(pwWrap(want - boss.waveAim), -0.07, 0.07);
    for (const side of [-1, 1]) pwShot(sim, boss.x, boss.y, boss.waveAim + side * 0.3, two ? 100 : 88, false, 3.2, 1, 'wave', { amp: side * (two ? 80 : 68), freq: 4.6 });
    if (boss.sub % 6 === 0) pwShot(sim, boss.x, boss.y, want, 46, true, 4.6);
    if (boss.sub % 2 === 0) sim.sfx.shot();
  } else if (boss.state === 'revision') {
    if (boss.subTimer > 0) return;
    if (boss.sub <= 0) { pwRest(boss, two ? 1.3 : 1.7); return; }
    boss.sub--;
    boss.subTimer = two ? 0.6 : 0.8;
    boss.spin += 0.16;
    const n = two ? 20 : 16;
    for (let i = 0; i < n; i++) {
      // out fast, then back through you
      pwShot(sim, boss.x, boss.y, boss.spin + (i / n) * Math.PI * 2, 135, i % 5 === 0, 3.2, 1, 'boomerang', { back: 0.95, life: 3.6 });
    }
    sim.sfx.shot();
  } else if (boss.state === 'typewriter') {
    const g = boss.gap;
    if (!g) { pwRest(boss, two ? 0.7 : 1.0); return; }
    if (g.wait > 0) { g.wait -= dt; return; }
    if ((g.t -= dt) <= 0) { boss.gap = null; return; }
    if (g.turn > 0 && g.t <= g.turn) {
      g.turn = -1;
      g.dir = -g.dir;
      sim.j.floatText(boss.x, boss.y - 28, 'BACKSPACE!', '#ffffff', 0.8, { kind: 'word' });
    }
    g.ang = pwWrap(g.ang + g.dir * PW_TYPE.omega[boss.phase - 1] * dt);
    if (boss.subTimer > 0) return;
    boss.subTimer = PW_TYPE.every;
    boss.spin += 0.13;
    for (let i = 0; i < PW_TYPE.count; i++) {
      const a = boss.spin + (i / PW_TYPE.count) * Math.PI * 2;
      if (Math.abs(pwWrap(a - g.ang)) > PW_TYPE.half) pwShot(sim, boss.x, boss.y, a, PW_TYPE.speed);
    }
    sim.sfx.shot();
  }
}

function pwUpdateGuard(boss, sim, dt) {
  const two = boss.phase === 2;
  boss.stateTimer -= dt;
  if (boss.state === 'shout') {
    if (boss.stateTimer > 0) return;
    boss.state = 'guard';
    boss.stateTimer = PW_GUARD_TIME[boss.phase - 1];
    boss.subTimer = 0.4;
    return;
  }
  if ((boss.subTimer -= dt) <= 0) {
    boss.subTimer = two ? 0.6 : 0.8;
    boss.spin += 0.31;
    boss.sub++;
    // violet only, so nothing here wants a swing: slow curls, one way then the other
    const n = two ? 11 : 9;
    for (let i = 0; i < n; i++) pwShot(sim, boss.x, boss.y, boss.spin + (i / n) * Math.PI * 2, 56, true, 3.6, 1, 'curve', { turn: boss.sub % 2 ? 0.6 : -0.6, bend: 2.2 });
    sim.sfx.shot();
  }
  if (boss.stateTimer <= 0) pwEndGuard(boss, sim);
}

export function updatePlaywright(boss, sim, dt) {
  boss.vx = 0; boss.vy = 0;
  [boss.x, boss.y] = PW_HOME;
  boss.facing = angleBetween(boss.x, boss.y, sim.player.x, sim.player.y);
  if (boss.lap) { pwUpdateLap(boss, sim, dt); return; }

  boss.punishCd = Math.max(0, boss.punishCd - dt);
  boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);
  boss.sinceGuard += Math.max(0, boss.lastHp - boss.hp);
  boss.lastHp = boss.hp;

  pwUpdateBurst(boss, sim, dt);
  pwUpdateMargins(boss, sim, dt);
  if (boss.tell && boss.state !== 'ink') boss.tell = null;

  if (boss.stunTimer > 0) {
    if (boss.state !== 'stunned') {
      boss.state = 'stunned';
      boss.gap = null;
      boss.tell = null;
      boss.spellTitle = null;
    }
    boss.stunTimer -= dt;
    if (boss.stunTimer <= 0) { boss.poise = boss.maxPoise; pwRest(boss, 0.8); }
    return;
  }
  if (boss.poiseRegenDelay > 0) boss.poiseRegenDelay -= dt;
  else if (boss.poise < boss.maxPoise) boss.poise = Math.min(boss.maxPoise, boss.poise + 4 * dt);

  if (boss.state === 'shout' || boss.state === 'guard') { pwUpdateGuard(boss, sim, dt); return; }
  if (boss.state === 'act_break') {
    if ((boss.stateTimer -= dt) <= 0) pwRest(boss, 0.4);
    return;
  }
  if (boss.state === 'intro') {
    if (!boss.seen.intro) {
      boss.seen.intro = true;
      pwBanner(sim, 'THE PLAYWRIGHT', 'I WROTE ALL THREE OF YOU', '#c77dff', 2.2);
    }
    if ((boss.stateTimer -= dt) <= 0) pwRest(boss, 0.2);
    return;
  }
  // a chunk of damage and the shield goes up
  if (boss.sinceGuard >= PW_GUARD_CHUNK) { pwStartGuard(boss, sim); return; }
  if (boss.state === 'rest') {
    if ((boss.stateTimer -= dt) > 0) return;
    const list = PW_CYCLE[boss.phase - 1];
    pwBegin(boss, sim, list[boss.cycleStep++ % list.length]);
    return;
  }
  pwUpdatePattern(boss, sim, dt);
}
