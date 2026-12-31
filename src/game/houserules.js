// HOUSE RULES: a boss stops the fight and makes you play their way, or pay for it.
// Lord Panning: STOP THE PRESSES. Walls of newsprint cross the stage; cut the flimsy red part and get through.
// Miss Cue: RETURN TO SENDER. Nothing hurts her but her own shots sent back.
import { angleBetween, distBetween } from '../engine/math.js';
import { ARENA } from './world.js';
import { makeSlug } from './entities.js';

const RULE_FIRST = 12;
const RULE_EVERY = 24;
const RULE_AT_ACT_BREAK = 5; // first one of phase 2 comes quickly

export const WALL_HALF = 5;
export const FLIMSY_H = 38;
const WALL_COUNT = [2, 3];
const WALL_SPEED = [54, 68];
const WALL_WARN = [1.5, 1.1];
const RIG_SHREDS = 3; // RIG has no blade: this many bullets chew a way through

const SEND_NEED = [5, 7];
const SEND_TIME = [10, 11];
const SEND_EVERY = [0.95, 0.75];
const SEND_WARN = 1.3;

export function ruleActive(sim) {
  return !!sim.houseRule;
}

// Failing a rule can't be parried, dashed or blinked through.
function punish(sim, boss, x, y) {
  const p = sim.player;
  p.ctrActive = 0;
  p.iframes = 0;
  sim.hurtPlayer(boss.phase === 2 ? 3 : 2, x, y, boss, null);
}

function banner(sim, text, sub, col, secs) {
  sim.stageBanner = { text, sub, timer: secs, max: secs, col, pri: 3 };
}

function canStart(sim, boss) {
  if (sim.disarm || sim.curse || sim.stageTransition || !sim.started) return false;
  if (boss.hidden || boss.invulnTimer > 0 || boss.stunTimer > 0 || boss.exposedTimer > 0) return false;
  return boss.state === (boss.bossId === 'misscue' ? 'mark_idle' : 'reading');
}

function newWall(sim, rule) {
  const b = ARENA.bounds;
  const i = rule.phase - 1;
  // the first comes from the far side of the player, then they alternate
  const dir = rule.wall ? -rule.wall.dir : (sim.player.x < b.x + b.w / 2 ? -1 : 1);
  const lo = b.y + 2;
  const span = b.h - FLIMSY_H - 4;
  let gy = lo + Math.random() * span;
  if (rule.wall && Math.abs(gy - rule.wall.gy) < 40) gy = lo + ((gy - lo + span / 2) % span);
  rule.wall = {
    x: dir < 0 ? b.x + b.w - WALL_HALF : b.x + WALL_HALF,
    dir, gy, open: false, shreds: 0, hit: false,
    warn: WALL_WARN[i], warnMax: WALL_WARN[i], side: 0,
    slow: !rule.wall && rule.slowFirst // the very first sweep of a fight, to show the trick
  };
  sim.sfx.playTone(220, 180, 0.12, 'square', 0.07);
}

function start(sim, boss) {
  const kind = boss.bossId === 'misscue' ? 'return' : 'presses';
  const rule = { kind, boss, phase: boss.phase, t: 0 };
  sim.houseRule = rule;
  boss.state = 'rule';
  boss.telegraph = null;
  boss.danmakuActive = false;
  boss.vx = 0; boss.vy = 0;
  boss.paperUp = false;
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e');
  if (kind === 'presses') {
    boss.spellTitle = 'STOP THE PRESSES';
    banner(sim, 'STOP THE PRESSES!', 'CUT THROUGH THE RED PRINT', '#ff3b3b', 2.2);
    rule.left = WALL_COUNT[boss.phase - 1];
    rule.slowFirst = !boss.pressSeen;
    boss.pressSeen = true;
    newWall(sim, rule);
  } else {
    boss.spellTitle = 'RETURN TO SENDER';
    rule.need = SEND_NEED[boss.phase - 1];
    rule.got = new Set();
    rule.time = SEND_TIME[boss.phase - 1];
    rule.shotT = SEND_WARN;
    rule.volley = 0;
    banner(sim, 'RETURN TO SENDER!', `SEND ${rule.need} SHOTS BACK OR PAY`, '#ff6cb4', 2.2);
  }
  sim.j.addRing(boss.x, boss.y, 46, '#ff6cb4', 0.5);
  sim.sfx.curtainRise();
}

export function endRule(sim) {
  const rule = sim.houseRule;
  if (!rule) return;
  sim.houseRule = null;
  const boss = rule.boss;
  boss.ruleCd = RULE_EVERY;
  boss.spellTitle = null;
  if (rule.kind === 'return') sim.slugs = sim.slugs.filter((s) => !s.sender);
  if (boss.state === 'rule') {
    boss.state = boss.bossId === 'misscue' ? 'mark_idle' : 'reading';
    boss.stateTimer = 1.2;
  }
}

// Surviving the rule leaves the boss open.
function reward(sim, rule, label) {
  const boss = rule.boss;
  endRule(sim);
  boss.state = 'exposed';
  boss.stateTimer = 2.6;
  boss.exposedTimer = 2.6;
  sim.j.floatText(boss.x, boss.y - 24, label, '#ffcb47', 1.1, { kind: 'word' });
  sim.sfx.bossBreak();
}

function updatePresses(sim, rule, dt) {
  const p = sim.player;
  const b = ARENA.bounds;
  const w = rule.wall;
  if (w.warn > 0) {
    w.warn -= dt;
    w.side = Math.sign(p.x - w.x) || -w.dir;
    return;
  }
  w.x += w.dir * WALL_SPEED[rule.phase - 1] * (w.slow ? 0.65 : 1) * dt;

  // RIG shreds it with bullets
  if (!w.open) {
    for (const s of sim.slugs) {
      if (s.team !== 'p' || s.hanging || s.life <= 0) continue;
      if (Math.abs(s.x - w.x) > WALL_HALF + s.r + 2 || s.y < w.gy || s.y > w.gy + FLIMSY_H) continue;
      s.life = 0;
      w.shreds++;
      sim.j.spark(s.x, s.y, '#f2e5c6', 5, 50, 0.2);
      if (w.shreds >= RIG_SHREDS) { tear(sim, w); break; }
    }
  }

  const side = Math.sign(p.x - w.x);
  const crossed = w.side !== 0 && side !== 0 && side !== w.side;
  const touching = Math.abs(p.x - w.x) <= WALL_HALF + 2;
  const through = w.open && p.y > w.gy - 2 && p.y < w.gy + FLIMSY_H + 2;
  if (!w.hit && !through && (crossed || touching)) {
    w.hit = true;
    sim.j.floatText(p.x, p.y - 28, 'FRONT PAGE!', '#ff3b3b', 0.9, { kind: 'word' });
    punish(sim, rule.boss, w.x, p.y);
  }
  if (side !== 0) w.side = side;

  if (sim.houseRule !== rule) return;
  if (w.x < b.x - 4 || w.x > b.x + b.w + 4) {
    rule.left--;
    if (rule.left > 0) newWall(sim, rule);
    else reward(sim, rule, 'OUT OF INK!');
  }
}

function tear(sim, w) {
  w.open = true;
  const cy = w.gy + FLIMSY_H / 2;
  sim.j.spark(w.x, cy, '#f2e5c6', 16, 90, 0.4);
  sim.j.floatText(w.x, cy - 10, 'TORN!', '#ffcb47', 0.8, { kind: 'word' });
  sim.sfx.pageTear();
}

// Called for every blade or fist arc.
export function cutRuleWall(sim, ox, oy, angle, radius, spread) {
  const rule = sim.houseRule;
  if (!rule || rule.kind !== 'presses') return;
  const w = rule.wall;
  if (w.open || w.warn > 0) return;
  const cy = Math.max(w.gy, Math.min(w.gy + FLIMSY_H, oy));
  if (distBetween(ox, oy, w.x, cy) > radius + WALL_HALF + 4) return;
  let diff = angleBetween(ox, oy, w.x, cy) - angle;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  if (Math.abs(diff) <= spread + 0.5) tear(sim, w);
}

function sendVolley(sim, rule) {
  const boss = rule.boss;
  const p = sim.player;
  const aim = angleBetween(boss.x, boss.y, p.x, p.y);
  const violetAt = rule.volley % 2 ? (rule.phase === 2 ? [-1, 1] : [0]) : [];
  rule.volley++;
  for (let i = -1; i <= 1; i++) {
    const a = aim + i * 0.3;
    const violet = violetAt.includes(i);
    const s = makeSlug({
      x: boss.x + Math.cos(a) * 14, y: boss.y + Math.sin(a) * 14,
      vx: Math.cos(a) * 82, vy: Math.sin(a) * 82,
      r: 3.6, team: 'e', dmg: 1, col: violet ? '#a855f7' : '#e8432e', life: 5, heavy: violet
    });
    s.sender = true;
    sim.slugs.push(s);
  }
  sim.sfx.shot();
}

function updateReturn(sim, rule, dt) {
  const boss = rule.boss;
  rule.shotT -= dt;
  if (rule.shotT <= 0) {
    rule.shotT = SEND_EVERY[rule.phase - 1];
    sendVolley(sim, rule);
  }
  // RIG has no blade: shooting a red one turns it around
  for (const s of sim.slugs) {
    if (!s.sender || s.team !== 'e' || s.heavy) continue;
    const hit = sim.slugs.find((q) => q.team === 'p' && !q.sender && !q.hanging && q.life > 0 && distBetween(q.x, q.y, s.x, s.y) <= q.r + s.r + 3);
    if (!hit || sim.getActivePersona().id !== 'rig') continue;
    hit.life = 0;
    s.team = 'p'; s.col = '#5ee0a8'; s.dmg = 10; s.life = 2;
    s.hitIds.clear();
    sim.j.spark(s.x, s.y, '#5ee0a8', 6, 50, 0.22);
    sim.sfx.ricochet(2);
  }
  // anything sent back finds its sender
  for (const s of sim.slugs) {
    if (s.team !== 'p' || !(s.sender || s.returnId != null)) continue;
    const speed = Math.max(220, Math.hypot(s.vx, s.vy));
    const a = angleBetween(s.x, s.y, boss.x, boss.y);
    s.vx = Math.cos(a) * speed; s.vy = Math.sin(a) * speed;
    s.hanging = false; s.hangPhase = 'none';
    s.life = Math.max(s.life, 0.4);
  }
  rule.time -= dt;
  if (rule.time <= 0) {
    const p = sim.player;
    sim.j.addBeam(boss.x, boss.y, p.x, p.y, '#ff3d9a', 0.35);
    sim.j.floatText(p.x, p.y - 28, 'MISSED YOUR CUE!', '#ff3b3b', 0.9, { kind: 'word' });
    punish(sim, boss, boss.x, boss.y); // before the rule ends, so the death screen can name it
    endRule(sim);
  }
}

// Returns true when the hit bounces off and should be ignored.
export function ruleBlocksDamage(sim, e, opts) {
  const rule = sim.houseRule;
  if (!rule || rule.kind !== 'return' || e !== rule.boss) return false;
  if (opts.returnId == null) {
    if (!opts.silent && !(rule.boundAt > sim.time - 0.4)) {
      rule.boundAt = sim.time;
      sim.j.floatText(e.x, e.y - 18, 'BOUNCES OFF!', '#ff6cb4', 0.6, { kind: 'word' });
      sim.sfx.whiff();
    }
    return true;
  }
  if (!rule.got.has(opts.returnId)) {
    rule.got.add(opts.returnId);
    sim.j.floatText(e.x, e.y - 26, `${Math.min(rule.got.size, rule.need)}/${rule.need}`, '#ffcb47', 0.8, { kind: 'word' });
  }
  return false;
}

export function updateHouseRule(sim, dt) {
  const rule = sim.houseRule;
  if (rule) {
    const boss = rule.boss;
    // dead, broken, or moved on to the next act: the rule is off
    if (!sim.enemies.includes(boss) || boss.hp <= 0 || boss.stunTimer > 0 || boss.state !== 'rule') return endRule(sim);
    rule.t += dt;
    if (rule.kind === 'presses') updatePresses(sim, rule, dt);
    else {
      updateReturn(sim, rule, dt);
      if (sim.houseRule === rule && rule.got.size >= rule.need) reward(sim, rule, 'RETURNED!');
    }
    return;
  }
  const boss = sim.enemies.find((e) => e.isBoss && e.hp > 0 && (e.bossId === 'panning' || e.bossId === 'misscue'));
  if (!boss || !sim.started) return;
  if (boss.phase === 2 && !boss.ruleActTwo) {
    boss.ruleActTwo = true;
    boss.ruleCd = RULE_AT_ACT_BREAK;
  }
  boss.ruleCd = (boss.ruleCd ?? RULE_FIRST) - dt;
  if (boss.ruleCd <= 0 && canStart(sim, boss)) start(sim, boss);
}
