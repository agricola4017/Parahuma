// VON's Sovereign Barrage: untouchable, with a second VON across the foe punching back the other way.
import { angleBetween, circleHitsArc, distBetween } from '../engine/math.js';
import { pushPointOutOfBlocks } from '../engine/physics.js';
import { ARENA } from './world.js';

const FURY_SEEK = 120; // how far off a foe the clone will still go after
export const FURY_CLONE_DMG = 4;
export const PUNCH_SECONDS = 0.12;
const TWIN_LAG = 0.07; // the twin answers half a beat later, so it reads one-two, one-two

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
  const punches = sim.furyPunches || (sim.furyPunches = []);
  for (let i = punches.length - 1; i >= 0; i--) if ((punches[i].t += dt) >= PUNCH_SECONDS) punches.splice(i, 1);
  if (sim.furyTwinT > 0 && (sim.furyTwinT -= dt) <= 0) twinSwing(sim);
  if (!(p.barrageTicks > 0)) {
    if (!(sim.furyTwinT > 0)) { sim.furyClone = null; sim.furyTarget = null; }
    return;
  }
  p.iframes = Math.max(p.iframes, 0.2);
  const t = furyTarget(sim, p);
  sim.furyTarget = t;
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

// One big fist per swing, from whoever threw it into the foe.
function punch(sim, x, y, angle, twin) {
  const t = sim.furyTarget;
  const reach = t ? Math.max(14, distBetween(x, y, t.x, t.y) - t.r * 0.5) : 30;
  const side = (sim.player.barrageTicks % 2 ? 5 : -5);
  (sim.furyPunches || (sim.furyPunches = [])).push({
    x: x - Math.sin(angle) * side, y: y + Math.cos(angle) * side,
    tx: x + Math.cos(angle) * reach, ty: y + Math.sin(angle) * reach, angle, twin, t: 0
  });
}

// Each barrage beat: VON swings now, the twin half a beat later.
export function furyBeat(sim, aim) {
  const p = sim.player;
  punch(sim, p.x, p.y, aim, false);
  sim.j.bump(2.2, 0);
  if (sim.furyTwinT > 0) twinSwing(sim);
  if (sim.furyClone) sim.furyTwinT = TWIN_LAG;
}

// The twin's swing knocks foes back into VON's fists.
function twinSwing(sim) {
  sim.furyTwinT = 0;
  const p = sim.player;
  const c = sim.furyClone;
  if (!c) return;
  punch(sim, c.x, c.y, c.angle, true);
  sim.sfx.punch();
  for (const e of sim.enemies.slice()) {
    if (!circleHitsArc(e.x, e.y, e.r, c.x, c.y, c.angle, 38, 1.4)) continue;
    sim.damageEnemy(e, FURY_CLONE_DMG, Math.cos(c.angle) * 150, Math.sin(c.angle) * 150, {
      move: 'von:fury', col: '#c77dff', thrown: p.barrageTicks === 0, dmgClass: 'payoff', payoff: 'barrage', poise: 4, srcX: c.x, srcY: c.y
    });
  }
}
