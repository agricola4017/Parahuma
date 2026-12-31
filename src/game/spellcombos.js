// Combos worked off Q and E.
//   CLOTHESLINE      VON slams SNIP's wire: it snaps and lashes its whole length
//   SNAKE EYES       VON slams RIG's die: it rolls a 6 and the blast runs down the crack
//   RETURN TO SENDER VON throws a foe SNIP just yanked, back through the others
//   TUMBLER          SNIP stitches through a die and drags it along behind her
//   ALL IN           VON's gauntlet scoops RIG's bullets and bursts them where it lands
//   SEWN SHUT        SNIP stitches slammed foes together: hurt one, hurt all
//   HEMLINE          RIG stakes along SNIP's stitch: enemy shots there join the bet
//   CAT'S CRADLE     SNIP yanks a die round the room, VON's slam sets it off, double size
import { angleBetween, circleHitsArc, clampVal, distBetween } from '../engine/math.js';
import { pushPointOutOfBlocks } from '../engine/physics.js';
import { makeSlug } from './entities.js';
import { comboName, lightUlt } from './combos.js';
import { ARENA } from './world.js';

export const CLOTHESLINE_WIRE = 2.2; // the wire waits longer for a partner (1.0s without the combo)
const CLOTHESLINE_DMG = 18;
const SNAKE_DMG = 14;
const SNAKE_STEP = 46;
const YANK_WINDOW = 1.4;
const SENDER_DMG = 16; // on the foe thrown
const SENDER_PASS_DMG = 26; // on each foe it flies through
const SENDER_SPEED = 330;
const TUMBLE_SECONDS = 1.3;
const TUMBLE_SPEED = 420;
const TUMBLE_DMG = 22;
const LAUNCH_WINDOW = 1.4;
const SEWN_SECONDS = 4;
const SEWN_DMG = 14;
const HEM_REACH = 22;
export const HEM_DMG = 18;
export const HEM_CAP = 12; // bullets the doubled bet may hold (6 without)
const HEM_MOST = 6; // enemy shots one bet can take in
const CRADLE_SECONDS = 3;
const CRADLE_SPEED = 330;
const CRADLE_DMG = 44;
const CRADLE_RADIUS = 84; // twice a jackpot's 42

function segDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = dx * dx + dy * dy;
  const t = len < 1e-4 ? 0 : clampVal(((px - x0) * dx + (py - y0) * dy) / len, 0, 1);
  return Math.hypot(px - x0 - dx * t, py - y0 - dy * t);
}

const alive = (e) => (e.hp > 0 || e.isDummy) && !e.hidden;

function strike(sim, e, dmg, angle, kb, payoff, extra = {}) {
  sim.damageEnemy(e, dmg, Math.cos(angle) * kb, Math.sin(angle) * kb, {
    col: '#ffcb47', crit: true, direct: true, dmgClass: 'payoff', payoff, poise: 15, tearPage: true,
    srcX: e.x - Math.cos(angle) * 10, srcY: e.y - Math.sin(angle) * 10, ...extra
  });
}

// A round blast; true if it caught anyone.
function blast(sim, x, y, radius, dmg, payoff) {
  let hit = false;
  for (const e of sim.enemies.slice()) {
    if (!alive(e) || distBetween(x, y, e.x, e.y) > radius + e.r) continue;
    hit = true;
    strike(sim, e, dmg, angleBetween(x, y, e.x, e.y), 165, payoff);
  }
  sim.j.addBurst('mineExplosion', x, y, 0.34, radius / 42);
  sim.j.addRing(x, y, radius, '#ffcb47', 0.3);
  return hit;
}

// ---- VON's slam lands -------------------------------------------------------

export function onSlam(sim, dl, rad, x1, y1) {
  const p = sim.player;
  if (sim.hasComboUnlocked('cats_cradle')) {
    for (const die of sim.dice.filter((d) => d.cradle && !d.cracked)) cradleBlast(sim, die);
  }
  if (sim.hasComboUnlocked('snake_eyes')) {
    const on = sim.dice.filter((d) => !d.cracked && !d.cradle && !d.drag &&
      (distBetween(p.x, p.y, d.x, d.y) <= rad + d.r || segDist(d.x, d.y, p.x, p.y, x1, y1) <= d.r + 14));
    for (const die of on) snakeEyes(sim, die, dl.aim);
  }
  if (sim.hasComboUnlocked('clothesline')) {
    for (let i = sim.tethers.length - 1; i >= 0; i--) {
      const t = sim.tethers[i];
      if (!t.activeWire) continue;
      const near = (x, y, reach) => segDist(x, y, t.x0, t.y0, t.x1, t.y1) <= reach;
      if (near(p.x, p.y, 34) || near((p.x + x1) / 2, (p.y + y1) / 2, 14) || near(x1, y1, 14)) {
        sim.tethers.splice(i, 1);
        clothesline(sim, t);
      }
    }
  }
}

function clothesline(sim, t) {
  const a = angleBetween(t.x0, t.y0, t.x1, t.y1);
  const near = (o, reach) => segDist(o.x, o.y, t.x0, t.y0, t.x1, t.y1) <= reach;
  let hit = false;
  for (const e of sim.enemies.slice()) {
    if (!alive(e) || !near(e, e.r + 18)) continue;
    hit = true;
    // thrown off to whichever side of the wire they were on
    const side = Math.sin(angleBetween(t.x0, t.y0, e.x, e.y) - a) >= 0 ? 1 : -1;
    strike(sim, e, CLOTHESLINE_DMG, a + side * Math.PI / 2, 190, 'clothesline', { bleed: 1 });
  }
  for (const tr of sim.traps) if (tr.detonateTimer < 0 && near(tr, tr.r + 10)) sim.fx.queueTrapDetonation(tr, true, 0.05);
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e' || s.heavy || s.isSoloist || !near(s, s.r + 14));
  for (let k = 0; k <= 4; k++) {
    const x = t.x0 + (t.x1 - t.x0) * (k / 4);
    const y = t.y0 + (t.y1 - t.y0) * (k / 4);
    sim.j.addSlash(x, y, a + (k % 2 ? 1 : -1), 22, 1.4, '#ff3d9a', 0.24, true);
  }
  sim.j.addBeam(t.x0, t.y0, t.x1, t.y1, '#ffffff', 0.22);
  comboName(sim, (t.x0 + t.x1) / 2, (t.y0 + t.y1) / 2, 'CLOTHESLINE!', '#ff3d9a');
  if (hit) sim.registerPayoff('clothesline', 'snip');
}

function snakeEyes(sim, die, aim) {
  die.face = 6;
  sim.fx.crackLoadedDie(die, true, sim.enemies, sim.slugs, sim.traps,
    (e, d, kx, ky, o) => sim.damageEnemy(e, d, kx, ky, o), null, sim.splitSeen, sim.run.relics);
  sim.dice.splice(sim.dice.indexOf(die), 1);
  comboName(sim, die.x, die.y, 'SNAKE EYES!', '#5ee0a8');
  sim.registerPayoff('snake_eyes', 'rig');
  for (let k = 1; k <= 2; k++) {
    const b = ARENA.bounds;
    sim.chain.push({
      t: 0.1 * k,
      x: clampVal(die.x + Math.cos(aim) * SNAKE_STEP * k, b.x + 6, b.x + b.w - 6),
      y: clampVal(die.y + Math.sin(aim) * SNAKE_STEP * k, b.y + 6, b.y + b.h - 6)
    });
  }
}

function cradleBlast(sim, die) {
  sim.dice.splice(sim.dice.indexOf(die), 1);
  die.cracked = true;
  blast(sim, die.x, die.y, CRADLE_RADIUS, CRADLE_DMG, 'cats_cradle');
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e' || s.isSoloist || distBetween(die.x, die.y, s.x, s.y) > CRADLE_RADIUS);
  sim.j.addRing(die.x, die.y, CRADLE_RADIUS - 18, '#ff3d9a', 0.45);
  sim.j.bump(5, 0.06);
  comboName(sim, die.x, die.y, "CAT'S CRADLE!", '#ffffff');
  lightUlt(sim);
  sim.registerPayoff('cats_cradle', 'rig');
}

// Whoever the slam threw is loose enough to be sewn.
export function markLaunched(sim, foes) {
  for (const e of foes) e.launchedUntil = sim.time + LAUNCH_WINDOW;
}

// ---- SNIP -------------------------------------------------------------------

// Q: a die in the Garrote's cone is what gets hooked, if the aim is at least as close to it as to a foe.
export function yankDie(sim, aim, range, target) {
  if (!sim.hasComboUnlocked('cats_cradle')) return null;
  const p = sim.player;
  const off = (o) => Math.abs(Math.atan2(Math.sin(angleBetween(p.x, p.y, o.x, o.y) - aim), Math.cos(angleBetween(p.x, p.y, o.x, o.y) - aim)));
  const most = target ? off(target) + 0.05 : Infinity;
  const die = sim.dice.find((d) => !d.cracked && !d.cradle && off(d) <= most &&
    circleHitsArc(d.x, d.y, d.r + 10, p.x, p.y, aim, range, 0.72));
  if (!die) return null;
  const a = aim + 2.2;
  die.cradle = { t: CRADLE_SECONDS, vx: Math.cos(a) * CRADLE_SPEED, vy: Math.sin(a) * CRADLE_SPEED, trail: [{ x: die.x, y: die.y }] };
  Object.assign(die, { drag: null, parked: true, flight: 0, vx: 0, vy: 0, highRoller: false, life: CRADLE_SECONDS });
  sim.j.floatText(die.x, die.y - 18, 'WHIPPED!', '#ff3d9a', 0.6, { kind: 'word' });
  return die;
}

export function markYanked(sim, e) {
  e.yankedUntil = sim.time + YANK_WINDOW;
}

// E: dice the stitch passes through are dragged along.
export function tumbleDice(sim, x0, y0, x1, y1) {
  if (!sim.hasComboUnlocked('tumbler')) return;
  for (const die of sim.dice) {
    if (die.cracked || die.cradle || segDist(die.x, die.y, x0, y0, x1, y1) > die.r + 18) continue;
    die.drag = { t: TUMBLE_SECONDS, hit: new Set() };
    Object.assign(die, { parked: true, flight: 0, vx: 0, vy: 0, highRoller: false, life: TUMBLE_SECONDS + 1 });
  }
}

// Snapping back is a second pass for a dragged die.
export function retumble(sim) {
  for (const die of sim.dice) {
    if (!die.drag) continue;
    die.drag.hit.clear();
    die.drag.t = Math.max(die.drag.t, 0.6);
  }
}

// E: two or more slammed foes on the stitch are sewn together.
export function sewLaunched(sim, x0, y0, x1, y1) {
  if (!sim.hasComboUnlocked('sewn_shut')) return;
  const mx = (x0 + x1) / 2;
  const my = (y0 + y1) / 2;
  const group = sim.enemies.filter((e) => alive(e) && e.launchedUntil > sim.time &&
    (segDist(e.x, e.y, x0, y0, x1, y1) <= e.r + 18 || distBetween(mx, my, e.x, e.y) <= 36 + e.r));
  if (group.length < 2) return;
  const link = { group, until: sim.time + SEWN_SECONDS }; // one link, shared by all of them
  for (const e of group) {
    e.launchedUntil = 0;
    e.sewn = link;
  }
  comboName(sim, mx, my, 'SEWN SHUT!', '#ff3d9a');
  sim.registerPayoff('sewn_shut', 'von');
  // the stitching itself, not passed along
  for (const e of group) strike(sim, e, SEWN_DMG, angleBetween(mx, my, e.x, e.y), 0, 'sewn_shut', { sewn: true, bleed: 1 });
}

// From damageEnemy: what one sewn foe takes, the rest take too. A boss takes half of it.
export function shareSewn(sim, e, dmg) {
  const link = e.sewn;
  if (!link || link.until <= sim.time || dmg <= 0) return;
  for (const o of link.group) {
    if (o === e || !sim.enemies.includes(o) || !alive(o) || o.sewn !== link) continue;
    sim.j.addBeam(e.x, e.y, o.x, o.y, '#ff3d9a', 0.14);
    sim.damageEnemy(o, o.isBoss ? Math.ceil(dmg / 2) : dmg, 0, 0, {
      col: '#ff3d9a', silent: true, sewn: true, dmgClass: 'payoff', ignorePaper: true
    });
  }
}

// ---- RIG: Double or Nothing along a fresh stitch ----------------------------

export function hemBullets(sim) {
  const p = sim.player;
  const at = p.stitchAnchor;
  if (!at || !(at.timer > 0) || !sim.hasComboUnlocked('hemline')) return [];
  const caught = sim.slugs.filter((s) => s.team === 'e' && !s.heavy && !s.isSoloist &&
    segDist(s.x, s.y, at.x, at.y, at.ex, at.ey) <= HEM_REACH + s.r).slice(0, HEM_MOST);
  if (!caught.length) return [];
  const mine = caught.map((old) => {
    const s = makeSlug({ x: old.x, y: old.y, vx: 0, vy: 0, team: 'p', dmg: HEM_DMG, col: '#ffcb47', hanging: true, life: 3.4 });
    s.hangPhase = 'hover';
    s.hem = true;
    sim.j.spark(s.x, s.y, '#ff3d9a', 5, 46, 0.2);
    return s;
  });
  sim.slugs = sim.slugs.filter((s) => !caught.includes(s));
  sim.slugs.push(...mine);
  sim.j.addBeam(at.x, at.y, at.ex, at.ey, '#ffcb47', 0.3);
  comboName(sim, p.x, p.y, 'HEMLINE!', '#ffcb47');
  sim.registerPayoff('hemline', 'snip');
  return mine;
}

// ---- VON: Dismissed ---------------------------------------------------------

// A yanked foe in reach: thrown back through the others. True if it took the cast.
export function returnToSender(sim, aim) {
  if (!sim.hasComboUnlocked('return_sender')) return false;
  const p = sim.player;
  const e = sim.enemies.find((o) => !o.isBoss && alive(o) && o.yankedUntil > sim.time && distBetween(p.x, p.y, o.x, o.y) <= 80);
  if (!e) return false;
  e.yankedUntil = 0;
  if (sim.web?.e === e) sim.web = null;
  strike(sim, e, SENDER_DMG, aim, 0, 'return_sender', { stun: 0.65 });
  e.hurl = { t: 0.5, vx: Math.cos(aim) * SENDER_SPEED, vy: Math.sin(aim) * SENDER_SPEED, hit: new Set([e.id]), paid: false };
  sim.j.floatText(p.x, p.y - 19, 'RETURN TO SENDER!', '#dfa43a', 0.7, { kind: 'word' });
  sim.sfx.boost();
  return true;
}

// Is there a staked bet, with bullets on the line the gauntlet would fly?
export function canGoAllIn(sim, aim, reach) {
  const p = sim.player;
  if (!p.stakeState || !sim.hasComboUnlocked('all_in')) return false;
  const x1 = p.x + Math.cos(aim) * reach;
  const y1 = p.y + Math.sin(aim) * reach;
  return sim.slugs.some((s) => s.team === 'p' && s.hanging && segDist(s.x, s.y, p.x, p.y, x1, y1) <= 24 + s.r);
}

// Each step of a scooping gauntlet: take up bullets, then burst them where it stops.
export function scoop(sim, bm) {
  if (bm.phase !== 'back') {
    const got = sim.slugs.filter((s) => s.team === 'p' && s.hanging && distBetween(bm.x, bm.y, s.x, s.y) <= 24 + s.r);
    if (got.length) {
      bm.scooped += got.length;
      sim.slugs = sim.slugs.filter((s) => !got.includes(s));
    }
  }
  if (bm.phase === 'out' || bm.burst) return;
  bm.burst = true;
  const n = Math.min(6, bm.scooped);
  if (!n) return;
  const hit = blast(sim, bm.x, bm.y, 46, 10 + 6 * n, 'all_in');
  for (let k = 0; k < n; k++) {
    const a = bm.angle + (k / n) * Math.PI * 2;
    sim.slugs.push(makeSlug({ x: bm.x, y: bm.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, team: 'p', dmg: 6, col: '#ffcb47', life: 0.7, comped: true }));
  }
  comboName(sim, bm.x, bm.y, 'ALL IN!', '#ffcb47');
  if (hit) sim.registerPayoff('all_in', 'rig');
}

// ---- every step -------------------------------------------------------------

export function updateSpellCombos(sim, dt) {
  const p = sim.player;
  for (let i = sim.chain.length - 1; i >= 0; i--) {
    const c = sim.chain[i];
    if ((c.t -= dt) > 0) continue;
    sim.chain.splice(i, 1);
    blast(sim, c.x, c.y, 34, SNAKE_DMG, 'snake_eyes');
    sim.sfx.slam();
  }

  for (const die of sim.dice) {
    if (die.drag) drag(sim, die, dt);
    else if (die.cradle) whip(sim, die, dt);
  }

  for (const e of sim.enemies.slice()) {
    if (e.sewn && e.sewn.until <= sim.time) e.sewn = null;
    const h = e.hurl;
    if (!h) continue;
    h.t -= dt;
    const to = pushPointOutOfBlocks(e.x + h.vx * dt, e.y + h.vy * dt, e.r, ARENA.bounds, ARENA.pillars);
    const blocked = Math.hypot(to.x - e.x, to.y - e.y) < Math.hypot(h.vx, h.vy) * dt * 0.5;
    e.x = to.x; e.y = to.y; e.vx = 0; e.vy = 0;
    for (const o of sim.enemies.slice()) {
      if (h.hit.has(o.id) || !alive(o) || distBetween(e.x, e.y, o.x, o.y) > e.r + o.r + 8) continue;
      h.hit.add(o.id);
      strike(sim, o, SENDER_PASS_DMG, Math.atan2(h.vy, h.vx), 190, 'return_sender');
      sim.j.bump(3.4, 0.03);
      sim.sfx.fistHit();
      if (!h.paid) {
        h.paid = true;
        comboName(sim, o.x, o.y, 'RETURN TO SENDER!', '#ffcb47');
        sim.registerPayoff('return_sender', 'snip');
      }
    }
    if (blocked || h.t <= 0) e.hurl = null;
  }
}

function drag(sim, die, dt) {
  const p = sim.player;
  const d = die.drag;
  d.t -= dt;
  const gap = distBetween(die.x, die.y, p.x, p.y);
  if (gap > p.r + 4) {
    const a = angleBetween(die.x, die.y, p.x, p.y);
    const move = Math.min(TUMBLE_SPEED * dt, gap - p.r - 4);
    die.x += Math.cos(a) * move; die.y += Math.sin(a) * move;
    die.lastAngle = a;
  }
  for (const e of sim.enemies.slice()) {
    if (d.hit.has(e.id) || !alive(e) || distBetween(die.x, die.y, e.x, e.y) > e.r + die.r + 5) continue;
    d.hit.add(e.id);
    strike(sim, e, TUMBLE_DMG, die.lastAngle ?? 0, 130, 'tumbler');
    sim.sfx.dice(1);
    if (!d.paid) {
      d.paid = true;
      comboName(sim, die.x, die.y, 'TUMBLER!', '#5ee0a8');
      sim.registerPayoff('tumbler', 'rig');
    }
  }
  die.life = d.t + 1;
  if (d.t <= 0) { die.drag = null; die.life = 3; } // left where she dropped it
}

function whip(sim, die, dt) {
  const c = die.cradle;
  c.t -= dt;
  const b = ARENA.bounds;
  die.x += c.vx * dt; die.y += c.vy * dt;
  let turned = false;
  if (die.x - die.r < b.x || die.x + die.r > b.x + b.w) { die.x = clampVal(die.x, b.x + die.r, b.x + b.w - die.r); c.vx *= -1; turned = true; }
  if (die.y - die.r < b.y || die.y + die.r > b.y + b.h) { die.y = clampVal(die.y, b.y + die.r, b.y + b.h - die.r); c.vy *= -1; turned = true; }
  for (const box of ARENA.pillars) {
    const vx = die.vx = c.vx;
    const vy = die.vy = c.vy;
    if (sim.physics.resolveCircleAABB(die, box, false)) {
      // turn away off whichever face it met
      if (die.x < box.x || die.x > box.x + box.w) c.vx = -vx; else c.vy = -vy;
      turned = true;
    }
  }
  die.vx = 0; die.vy = 0;
  if (turned) {
    c.trail.push({ x: die.x, y: die.y });
    if (c.trail.length > 5) c.trail.shift();
    sim.sfx.dice(1);
  }
  die.life = c.t + 0.1;
  if (c.t <= 0) { die.cradle = null; die.life = 3; }
}
