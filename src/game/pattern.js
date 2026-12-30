// SNIP's CUT TO PATTERN: dash freely, leaving thread behind, then pull it all tight at once.
// Threads that cross cut harder; whatever the shape encloses gets cut out.
import { angleBetween, clampVal, distBetween } from '../engine/math.js';
import { ARENA } from './world.js';

export const PATTERN_SECONDS = 5;
export const PATTERN_DASH = 1.7; // dashes reach further while drawing
const LINE_DMG = 16;
const CROSS_DMG = 9;
const CUT_OUT_DMG = 26;
const REACH = 7;

const segDist = (x, y, a, b) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const k = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - a.x - dx * k, y - a.y - dy * k);
};

// The thread itself, closed back to its start once it makes a shape.
export function patternLines(points) {
  const lines = [];
  for (let i = 1; i < points.length; i++) lines.push([points[i - 1], points[i]]);
  if (points.length >= 3) lines.push([points[points.length - 1], points[0]]);
  return lines;
}

export function inPattern(x, y, points) {
  if (points.length < 3) return false;
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i];
    const b = points[j];
    if ((a.y > y) !== (b.y > y) && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function addPoint(sim, x, y) {
  const pts = sim.threadPoints;
  const last = pts[pts.length - 1];
  if (last && distBetween(last.x, last.y, x, y) < 12) return;
  pts.push({ x, y });
  if (pts.length > 10) pts.shift();
  sim.j.spark(x, y, '#ff3d9a', 4, 40, 0.2);
}

export function startPattern(sim, bonus) {
  const p = sim.player;
  const b = ARENA.bounds;
  p.pattern = PATTERN_SECONDS;
  p.patternBonus = bonus;
  p.patternDashing = false;
  sim.threadPoints = [];
  // the first stitch is thrown for you, straight down the aim
  addPoint(sim, p.x, p.y);
  addPoint(sim, clampVal(p.x + Math.cos(p.aim) * 80, b.x + 4, b.x + b.w - 4), clampVal(p.y + Math.sin(p.aim) * 80, b.y + 4, b.y + b.h - 4));
}

export function snapPattern(sim) {
  const p = sim.player;
  const pts = sim.threadPoints || [];
  p.pattern = 0;
  sim.threadPoints = [];
  const lines = patternLines(pts);
  if (!lines.length) return;
  for (const [a, c] of lines) {
    sim.j.addBeam(a.x, a.y, c.x, c.y, '#ffffff', 0.2);
    sim.j.addBeam(a.x, a.y, c.x, c.y, '#ff3d9a', 0.45);
  }
  sim.j.bump(6, 0.08);
  sim.sfx.slice();
  sim.sfx.shatter();
  sim.j.floatText(p.x, p.y - 26, 'SNIP!', '#ff3d9a', 1, { kind: 'word' });

  for (const e of sim.enemies.slice()) {
    if (e.hp <= 0 || e.hidden) continue;
    const hits = lines.filter(([a, c]) => segDist(e.x, e.y, a, c) <= e.r + REACH).length;
    const cutOut = inPattern(e.x, e.y, pts);
    if (!hits && !cutOut) continue;
    const dmg = (hits ? LINE_DMG + CROSS_DMG * (hits - 1) : 0) + (cutOut ? CUT_OUT_DMG : 0) + (p.patternBonus || 0);
    if (cutOut) sim.j.floatText(e.x, e.y - 26, 'CUT OUT!', '#ffcb47', 0.9, { kind: 'word' });
    else if (hits > 1) sim.j.floatText(e.x, e.y - 26, 'CROSS STITCH!', '#ffcb47', 0.8, { kind: 'word' });
    sim.damageEnemy(e, dmg, 0, 0, {
      col: '#ff3d9a', crit: true, bleed: 3, dmgClass: 'payoff', payoff: 'overdrive', poise: cutOut ? 30 : 15, ignorePaper: true, tearPage: true, direct: true
    });
  }

  // the pulled thread cuts every bullet on it, violet too
  const turned = [];
  for (let i = sim.slugs.length - 1; i >= 0; i--) {
    const s = sim.slugs[i];
    if (s.team !== 'e' || s.isSoloist) continue;
    const line = lines.find(([a, c]) => segDist(s.x, s.y, a, c) <= s.r + REACH);
    if (line && sim.fx.sliceSingleSlug(s, angleBetween(p.x, p.y, s.x, s.y), turned, sim.run.relics)) sim.slugs.splice(i, 1);
  }
  for (const s of turned) sim.slugs.push(s);
}

export function updatePattern(sim, dt) {
  const p = sim.player;
  if (!(p.pattern > 0)) return;
  if (sim.getActivePersona().id !== 'snip') { snapPattern(sim); return; }
  // a knot where each dash starts and where it lands
  const dashing = p.dashTimer > 0;
  if (dashing !== p.patternDashing) addPoint(sim, p.x, p.y);
  p.patternDashing = dashing;
  p.pattern -= dt;
  if (p.pattern <= 0) snapPattern(sim);
}
