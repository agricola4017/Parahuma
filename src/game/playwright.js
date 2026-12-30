// THE PLAYWRIGHT: the author who wrote SNIP, RIG and VON. The last boss.
// Stage light (safe ring, beam walls) can't be stopped by anything: you have to be somewhere else.
// GUARD: they raise a shield and you hold your attacks, or the script punishes you.
// Act Break at half health; at zero they fall and you get a victory lap.
import { angleBetween, distBetween } from '../engine/math.js';
import { ARENA } from './world.js';
import { makeSlug } from './entities.js';

export const PW_HOME = [160, 106];
export const PW_GUARD_CHUNK = 210; // damage taken between two guards
export const PW_SHOUT = 0.75; // shield rising: hits bounce, no punishment yet
export const PW_GUARD_TIME = [3.6, 4.2];
export const PW_LAP = 8;
export const PW_ACT_BREAK = 2.8;
export const PW_WALL_HALF = 5;
export const PW_WALL_SPEED = [62, 72];
export const PW_WALL_WARN = [1.5, 1.35];
export const PW_SLOW_SPEED = 30;
const PW_GAP_HALF = [18, 16];
const PW_LIGHT_LOCKOUT = 1.0; // one stage-light hit per second at most

// Safe ring, by phase. Its outer edge moves no faster than about 60 px/s; the slowest persona walks at 76.
export const PW_RING = [
  { rIn: 30, rOut: 63, half: 0.95, omega: 0.85, warn: 1.6, live: 5.5 },
  { rIn: 34, rOut: 57, half: 0.76, omega: 1.0, warn: 1.6, live: 6.5 }
];
const PW_REVERSE_AT = 2.4;
export const PW_REVERSE_WARN = 1.0;

const PW_CYCLE = [
  ['ink', 'ring', 'pages', 'walls', 'spiral'],
  ['walls', 'ink', 'ring', 'spiral', 'ring', 'pages']
];
const PW_LINES = ['HOLD YOUR CUE!', 'NOT IN THE SCRIPT!', 'SILENCE. I AM WRITING.', 'NOT ONE MORE LINE!'];
const RED = '#e8432e';
const VIOLET = '#a855f7';

const pwWrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const pwClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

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
    ring: null, walls: [], burst: null,
    guarding: false, guardCount: 0, lastHp: 1300, sinceGuard: 0, punishCd: 0, blockedAt: -9,
    punishes: 0, lightCd: 0, lap: false, lapT: 0,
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

function pwShot(sim, x, y, angle, speed, violet = false, r = 3.2, dmg = 1) {
  sim.slugs.push(makeSlug({
    x: x + Math.cos(angle) * 14, y: y + Math.sin(angle) * 14,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    r, team: 'e', dmg, col: violet ? VIOLET : RED, life: 6, isCurtain: true, heavy: violet
  }));
}

function pwRingShots(sim, boss, count, offset, speed, violetEvery = 0, dmg = 1) {
  for (let i = 0; i < count; i++) {
    pwShot(sim, boss.x, boss.y, offset + (i / count) * Math.PI * 2, speed, violetEvery > 0 && i % violetEvery === 0, 3.2, dmg);
  }
  sim.sfx.shot();
}

/* ---------------------------------------------------------------- stage light */

// Stage light can't be parried, dashed or blinked through.
function pwLightHit(boss, sim, safeX, safeY, label) {
  const p = sim.player;
  if (boss.lightCd > 0 || sim.dead || sim.dyingTimer > 0) return;
  boss.lightCd = PW_LIGHT_LOCKOUT;
  p.ctrActive = 0;
  p.iframes = 0;
  sim.j.floatText(p.x, p.y - 28, label, '#ff3b3b', 0.9, { kind: 'word' });
  // knockback pushes toward safety
  sim.hurtPlayer(boss.phase === 2 ? 3 : 2, p.x * 2 - safeX, p.y * 2 - safeY, boss, null);
}

export function ringSafe(ring, x, y) {
  const d = Math.hypot(x - ring.cx, y - ring.cy);
  if (d < ring.rIn - 2 || d > ring.rOut + 2) return false;
  return Math.abs(pwWrap(Math.atan2(y - ring.cy, x - ring.cx) - ring.ang)) <= ring.half + 0.05;
}

export function ringCentre(ring) {
  const r = (ring.rIn + ring.rOut) / 2;
  return [ring.cx + Math.cos(ring.ang) * r, ring.cy + Math.sin(ring.ang) * r];
}

function pwStartRing(boss, sim) {
  const c = PW_RING[boss.phase - 1];
  const [cx, cy] = PW_HOME;
  const p = sim.player;
  const dir = Math.random() < 0.5 ? -1 : 1;
  // opens around wherever the player stands, a little ahead of them
  const at = distBetween(p.x, p.y, cx, cy) > 4 ? Math.atan2(p.y - cy, p.x - cx) : Math.random() * Math.PI * 2;
  boss.ring = {
    cx, cy, rIn: c.rIn, rOut: c.rOut, half: c.half, omega: c.omega, dir, ang: at + dir * 0.3,
    warn: c.warn, warnMax: c.warn, t: 0, live: c.live,
    reverseAt: boss.phase === 2 ? PW_REVERSE_AT : Infinity, reverseWarn: 0, turnedAt: 0
  };
  sim.sfx.playTone(330, 660, 0.3, 'triangle', 0.08);
}

function pwUpdateRing(boss, sim, dt) {
  const g = boss.ring;
  if (!g) return;
  if (g.warn > 0) { g.warn -= dt; return; }
  g.t += dt;
  if (g.t >= g.live) { boss.ring = null; return; }
  if (g.reverseWarn > 0) {
    g.reverseWarn -= dt;
    if (g.reverseWarn <= 0) { g.dir = -g.dir; g.turnedAt = g.t; sim.sfx.playTone(660, 330, 0.12, 'square', 0.07); }
  } else if (g.t >= g.reverseAt) {
    g.reverseAt = Infinity;
    g.reverseWarn = PW_REVERSE_WARN;
    sim.j.floatText(g.cx, g.cy - 30, 'REVERSING!', '#ffffff', 0.9, { kind: 'word' });
    sim.sfx.playTone(880, 880, 0.2, 'square', 0.07);
  }
  const ramp = Math.min(1, (g.t - g.turnedAt) / 0.7); // eases in, at the start and after a turn
  g.ang = pwWrap(g.ang + g.dir * g.omega * ramp * dt);
  const p = sim.player;
  if (!ringSafe(g, p.x, p.y)) {
    const [sx, sy] = ringCentre(g);
    pwLightHit(boss, sim, sx, sy, 'OFF YOUR MARK!');
  }
}

// A wall on one axis ('x' = an upright beam that travels sideways) with one gap in it.
function pwMakeWall(boss, axis, dir, gap, slow = false) {
  const b = ARENA.bounds;
  const i = boss.phase - 1;
  const lo = axis === 'x' ? b.x : b.y;
  const len = axis === 'x' ? b.w : b.h;
  const warn = PW_WALL_WARN[i];
  return {
    axis, dir, gap, gapHalf: PW_GAP_HALF[i], slow,
    pos: dir > 0 ? lo : lo + len,
    speed: slow ? PW_SLOW_SPEED : PW_WALL_SPEED[i],
    warn, warnMax: warn, side: 0
  };
}

// The gap's centre must fit inside the arena.
function pwGapClamp(boss, axis, v) {
  const b = ARENA.bounds;
  const h = PW_GAP_HALF[boss.phase - 1];
  return axis === 'x' ? pwClamp(v, b.y + h, b.y + b.h - h) : pwClamp(v, b.x + h, b.x + b.w - h);
}

// One wall whose gap is a short walk (25-60px) from where you stand.
export function pwSingleWall(boss, sim, axis, slow = false) {
  const p = sim.player;
  const other = axis === 'x' ? p.y : p.x;
  const off = 28 + Math.random() * 30;
  const sign = Math.random() < 0.5 ? -1 : 1;
  let gap = pwGapClamp(boss, axis, other + sign * off);
  if (Math.abs(gap - other) < 24) gap = pwGapClamp(boss, axis, other - sign * off);
  const mid = axis === 'x' ? ARENA.bounds.x + ARENA.bounds.w / 2 : ARENA.bounds.y + ARENA.bounds.h / 2;
  const me = axis === 'x' ? p.x : p.y;
  // from the far side, so there is time to get there
  const dir = me < mid ? -1 : 1;
  boss.walls.push(pwMakeWall(boss, axis, dir, gap, slow));
  sim.sfx.playTone(220, 180, 0.12, 'square', 0.07);
}

// Two walls from two sides. Both gaps meet at one spot, close enough to reach before either moves.
export function pwCrossWalls(boss, sim) {
  const p = sim.player;
  let gx = p.x;
  let gy = p.y;
  for (let tries = 0; tries < 12; tries++) {
    const a = Math.random() * Math.PI * 2;
    const d = 45 + Math.random() * 35;
    gx = pwGapClamp(boss, 'y', p.x + Math.cos(a) * d);
    gy = pwGapClamp(boss, 'x', p.y + Math.sin(a) * d);
    if (distBetween(p.x, p.y, gx, gy) >= 35) break;
  }
  const b = ARENA.bounds;
  boss.walls.push(pwMakeWall(boss, 'x', gx < b.x + b.w / 2 ? 1 : -1, gy));
  boss.walls.push(pwMakeWall(boss, 'y', gy < b.y + b.h / 2 ? 1 : -1, gx));
  sim.sfx.playTone(220, 180, 0.12, 'square', 0.07);
  sim.sfx.playTone(330, 270, 0.12, 'square', 0.05);
}

function pwUpdateWalls(boss, sim, dt) {
  const p = sim.player;
  const b = ARENA.bounds;
  for (let i = boss.walls.length - 1; i >= 0; i--) {
    const w = boss.walls[i];
    const me = w.axis === 'x' ? p.x : p.y;
    const other = w.axis === 'x' ? p.y : p.x;
    if (w.warn > 0) {
      const before = Math.ceil(w.warn / (w.warnMax / 3));
      w.warn -= dt;
      if (w.warn > 0 && Math.ceil(w.warn / (w.warnMax / 3)) < before) sim.sfx.playTone(440, 440, 0.06, 'square', 0.05);
      w.side = Math.sign(me - w.pos) || -w.dir;
      continue;
    }
    w.pos += w.dir * w.speed * dt;
    const side = Math.sign(me - w.pos);
    const crossed = w.side !== 0 && side !== 0 && side !== w.side;
    const touching = Math.abs(me - w.pos) <= PW_WALL_HALF + 2;
    const inGap = Math.abs(other - w.gap) <= w.gapHalf - 2;
    if ((crossed || touching) && !inGap) {
      const sx = w.axis === 'x' ? p.x : w.gap;
      const sy = w.axis === 'x' ? w.gap : p.y;
      pwLightHit(boss, sim, sx, sy, 'STRUCK OUT!');
    }
    if (side !== 0) w.side = side;
    const lo = w.axis === 'x' ? b.x : b.y;
    const hi = lo + (w.axis === 'x' ? b.w : b.h);
    if (w.pos < lo - 6 || w.pos > hi + 6) boss.walls.splice(i, 1);
  }
}

/* ---------------------------------------------------------------- guard */

function pwStartGuard(boss, sim) {
  boss.sinceGuard = 0;
  boss.guarding = true;
  boss.ring = null;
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
  boss.ring = null;
  boss.walls = [];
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
  pwBanner(sim, 'ACT BREAK', 'THE LIGHTS DROP. NEW DRAFT.', '#c77dff', PW_ACT_BREAK);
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
  sim.run.dmgDealt = (sim.run.dmgDealt || 0) + n;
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

function pwBegin(boss, sim, name) {
  const two = boss.phase === 2;
  boss.state = name;
  boss.sub = 0;
  boss.subTimer = 0.45;
  boss.spellTitle = null;
  if (name === 'ink') {
    boss.sub = two ? 5 : 4;
    boss.spellTitle = 'SPILLED INK';
  } else if (name === 'pages') {
    boss.sub = two ? 4 : 3;
    boss.spellTitle = 'LOOSE PAGES';
  } else if (name === 'spiral') {
    boss.stateTimer = two ? 4.2 : 3.4;
    boss.spellTitle = 'QUILL STROKES';
  } else if (name === 'ring') {
    pwStartRing(boss, sim);
    boss.subTimer = PW_RING[boss.phase - 1].warn + 0.8;
    boss.spellTitle = 'STAY IN THE LIGHT';
    pwTeach(boss, sim, 'ring', 'SPOTLIGHT!', 'STAND IN THE GOLD AND RUN WITH IT', '#ffcb47');
  } else if (name === 'walls') {
    boss.sub = 2;
    boss.subTimer = 0;
    boss.shotT = 1.8;
    boss.wallAxis = Math.random() < 0.5 ? 'x' : 'y';
    boss.spellTitle = 'STRIKE THROUGH';
    pwTeach(boss, sim, 'walls', 'BEAM WALL!', 'WALK THROUGH THE GAP. NOTHING STOPS IT', '#ff3b3b');
  }
}

function pwAim(boss, sim) {
  return angleBetween(boss.x, boss.y, sim.player.x, sim.player.y);
}

function pwUpdatePattern(boss, sim, dt) {
  const two = boss.phase === 2;
  boss.subTimer -= dt;
  if (boss.state === 'ink') {
    if (boss.subTimer > 0) return;
    if (boss.sub <= 0) { pwRest(boss, two ? 0.7 : 1.1); return; }
    boss.sub--;
    boss.subTimer = two ? 0.6 : 0.78;
    const aim = pwAim(boss, sim);
    for (let i = -2; i <= 2; i++) {
      const violet = boss.sub % 2 ? i === 0 : Math.abs(i) === 2;
      pwShot(sim, boss.x, boss.y, aim + i * 0.24, two ? 90 : 78, violet);
    }
    sim.sfx.shot();
  } else if (boss.state === 'pages') {
    if (boss.subTimer > 0) return;
    if (boss.sub <= 0) { pwRest(boss, two ? 0.8 : 1.2); return; }
    boss.sub--;
    boss.subTimer = two ? 0.75 : 0.95;
    boss.spin += 0.19;
    pwRingShots(sim, boss, two ? 22 : 18, boss.spin, two ? 66 : 56, 3);
  } else if (boss.state === 'spiral') {
    if ((boss.stateTimer -= dt) <= 0) { pwRest(boss, two ? 0.8 : 1.2); return; }
    if (boss.subTimer > 0) return;
    boss.subTimer = 0.13;
    boss.spin += two ? 0.27 : 0.24;
    const arms = two ? 3 : 2;
    boss.sub++;
    for (let i = 0; i < arms; i++) {
      pwShot(sim, boss.x, boss.y, boss.spin + (i / arms) * Math.PI * 2, two ? 72 : 64, boss.sub % 4 === 0);
    }
    if (boss.sub % 2 === 0) sim.sfx.shot();
  } else if (boss.state === 'ring') {
    if (!boss.ring) { pwRest(boss, two ? 0.7 : 1.1); return; }
    if (boss.subTimer > 0) return;
    boss.subTimer = two ? 1.0 : 1.35;
    const aim = pwAim(boss, sim);
    pwShot(sim, boss.x, boss.y, aim - 0.09, 62);
    pwShot(sim, boss.x, boss.y, aim + 0.09, 62);
    sim.sfx.shot();
  } else if (boss.state === 'walls') {
    if (two && boss.walls.length && (boss.shotT -= dt) <= 0) {
      boss.shotT = 1.5;
      pwShot(sim, boss.x, boss.y, pwAim(boss, sim), 56);
      sim.sfx.shot();
    }
    if (boss.walls.length) return;
    if (boss.sub <= 0) { pwRest(boss, two ? 0.8 : 1.2); return; }
    boss.sub--;
    if (two) pwCrossWalls(boss, sim);
    else {
      pwSingleWall(boss, sim, boss.wallAxis);
      boss.wallAxis = boss.wallAxis === 'x' ? 'y' : 'x';
    }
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
    // the slow wall keeps coming while you hold your fire
    if (two && !boss.walls.length) pwSingleWall(boss, sim, Math.random() < 0.5 ? 'x' : 'y', true);
    return;
  }
  if ((boss.subTimer -= dt) <= 0) {
    boss.subTimer = two ? 0.75 : 0.9;
    boss.spin += 0.31;
    pwRingShots(sim, boss, two ? 10 : 9, boss.spin, 46, 1); // violet only: nothing here wants a swing
  }
  if (boss.stateTimer <= 0) pwEndGuard(boss, sim);
}

export function updatePlaywright(boss, sim, dt) {
  boss.vx = 0; boss.vy = 0;
  [boss.x, boss.y] = PW_HOME;
  boss.facing = angleBetween(boss.x, boss.y, sim.player.x, sim.player.y);
  if (boss.lap) { pwUpdateLap(boss, sim, dt); return; }

  boss.lightCd = Math.max(0, boss.lightCd - dt);
  boss.punishCd = Math.max(0, boss.punishCd - dt);
  boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);
  boss.sinceGuard += Math.max(0, boss.lastHp - boss.hp);
  boss.lastHp = boss.hp;

  pwUpdateBurst(boss, sim, dt);
  pwUpdateWalls(boss, sim, dt);
  pwUpdateRing(boss, sim, dt);

  if (boss.stunTimer > 0) {
    if (boss.state !== 'stunned') {
      boss.state = 'stunned';
      boss.ring = null;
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
    // a guard's slow wall may still be crossing: only spill ink until it has gone
    if (boss.walls.length) { pwBegin(boss, sim, 'ink'); return; }
    const list = PW_CYCLE[boss.phase - 1];
    pwBegin(boss, sim, list[boss.cycleStep++ % list.length]);
    return;
  }
  pwUpdatePattern(boss, sim, dt);
}
