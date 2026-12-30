// VON's Sovereign Barrage: untouchable, with a second VON across the foe punching back the other way.
import { angleBetween, circleHitsArc, distBetween } from '../engine/math.js';
import { pushPointOutOfBlocks } from '../engine/physics.js';
import { ARENA } from './world.js';

const FURY_SEEK = 120; // how far off a foe the clone will still go after
export const FURY_CLONE_DMG = 4;

function furyTarget(sim, p) {
  let best = null;
  let bestD = FURY_SEEK;
  for (const e of sim.enemies) {
    if (e.hp <= 0 || e.hidden) continue;
    const d = distBetween(p.x, p.y, e.x, e.y) - e.r;
    if (d < bestD) { bestD = d; best = e; }
  }
  return best;
}

// Every frame: the clone holds the spot on the far side of the target, so moving steers it.
export function updateFury(sim, dt) {
  const p = sim.player;
  if (sim.furyFists) {
    for (let i = sim.furyFists.length - 1; i >= 0; i--) if ((sim.furyFists[i].life -= dt) <= 0) sim.furyFists.splice(i, 1);
  }
  if (!(p.barrageTicks > 0)) { sim.furyClone = null; return; }
  p.iframes = Math.max(p.iframes, 0.2);
  const t = furyTarget(sim, p);
  const ax = t ? t.x : p.x + Math.cos(p.aim) * 28;
  const ay = t ? t.y : p.y + Math.sin(p.aim) * 28;
  const dir = angleBetween(p.x, p.y, ax, ay);
  const gap = t ? Math.max(t.r + 14, Math.min(34, distBetween(p.x, p.y, ax, ay))) : 28;
  const spot = pushPointOutOfBlocks(ax + Math.cos(dir) * gap, ay + Math.sin(dir) * gap, p.r, ARENA.bounds, ARENA.pillars);
  const c = sim.furyClone || (sim.furyClone = { x: spot.x, y: spot.y, angle: 0 });
  const k = Math.min(1, 16 * dt);
  c.x += (spot.x - c.x) * k;
  c.y += (spot.y - c.y) * k;
  c.angle = angleBetween(c.x, c.y, ax, ay);
}

function flurry(sim, x, y, angle) {
  const fists = sim.furyFists || (sim.furyFists = []);
  for (let i = 0; i < 2; i++) {
    const reach = 10 + Math.random() * 24;
    const side = (Math.random() - 0.5) * 26;
    fists.push({
      x: x + Math.cos(angle) * reach - Math.sin(angle) * side,
      y: y + Math.sin(angle) * reach + Math.cos(angle) * side,
      angle, life: 0.13
    });
  }
}

// Each barrage beat: the clone swings too, knocking foes back into VON's fists.
export function furyBeat(sim, aim) {
  const p = sim.player;
  const c = sim.furyClone;
  flurry(sim, p.x, p.y, aim);
  sim.j.bump(1.8, 0);
  if (!c) return;
  flurry(sim, c.x, c.y, c.angle);
  sim.j.addSlash(c.x, c.y, c.angle, 36, 1.38, '#9d5cff', 0.14, false, 'vonFist', p.barrageTicks % 2 === 1);
  for (const e of sim.enemies.slice()) {
    if (!circleHitsArc(e.x, e.y, e.r, c.x, c.y, c.angle, 38, 1.4)) continue;
    sim.damageEnemy(e, FURY_CLONE_DMG, Math.cos(c.angle) * 150, Math.sin(c.angle) * 150, {
      col: '#c77dff', thrown: p.barrageTicks === 0, dmgClass: 'payoff', payoff: 'barrage', poise: 4, srcX: c.x, srcY: c.y
    });
    sim.j.spark(e.x, e.y, '#ffcb47', 5, 90, 0.2);
  }
}
