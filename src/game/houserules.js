// HOUSE RULES: a boss stops the fight and makes you play their way, or pay for it.
// Lord Panning: STOP THE PRESSES. Walls of newsprint cross the stage; cut the flimsy red part and get through.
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
  sim.stageBanner = { text, sub, timer: secs, max: secs, col };
}

function canStart(sim, boss) {
  if (sim.disarm || sim.curse || sim.stageTransition || !sim.started) return false;
  if (boss.hidden || boss.invulnTimer > 0 || boss.stunTimer > 0 || boss.exposedTimer > 0) return false;
  return boss.state === 'reading';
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
    warn: WALL_WARN[i], warnMax: WALL_WARN[i], side: 0
  };
  sim.sfx.playTone(220, 180, 0.12, 'square', 0.07);
}

function start(sim, boss) {
  const rule = { kind: 'presses', boss, phase: boss.phase, t: 0 };
  sim.houseRule = rule;
  boss.state = 'rule';
  boss.telegraph = null;
  boss.danmakuActive = false;
  boss.vx = 0; boss.vy = 0;
  boss.paperUp = false;
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e');
  boss.spellTitle = 'STOP THE PRESSES';
  banner(sim, 'STOP THE PRESSES!', 'CUT THROUGH THE RED PRINT', '#ff3b3b', 2.2);
  rule.left = WALL_COUNT[boss.phase - 1];
  newWall(sim, rule);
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
  if (boss.state === 'rule') {
    boss.state = 'reading';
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
  w.x += w.dir * WALL_SPEED[rule.phase - 1] * dt;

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

export function updateHouseRule(sim, dt) {
  const rule = sim.houseRule;
  if (rule) {
    const boss = rule.boss;
    // dead, broken, or moved on to the next act: the rule is off
    if (!sim.enemies.includes(boss) || boss.hp <= 0 || boss.stunTimer > 0 || boss.state !== 'rule') return endRule(sim);
    rule.t += dt;
    updatePresses(sim, rule, dt);
    return;
  }
  const boss = sim.enemies.find((e) => e.isBoss && e.hp > 0 && e.bossId === 'panning');
  if (!boss || !sim.started) return;
  if (boss.phase === 2 && !boss.ruleActTwo) {
    boss.ruleActTwo = true;
    boss.ruleCd = RULE_AT_ACT_BREAK;
  }
  boss.ruleCd = (boss.ruleCd ?? RULE_FIRST) - dt;
  if (boss.ruleCd <= 0 && canStart(sim, boss)) start(sim, boss);
}
