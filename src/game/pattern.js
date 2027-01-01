// SNIP's CUT TO PATTERN: a thread trails him wherever he goes. Run a loop round something and it
// gets cut out on the spot; R pulls the thread tight early.
import { angleBetween, distBetween } from '../engine/math.js';

export const PATTERN_SECONDS = 5;
export const PATTERN_DASH = 1.7; // dashes reach further while drawing
const LINE_DMG = 18;
const CUT_OUT_DMG = 34;
const STITCH = 12; // a new point every this many pixels
const CLOSE = 14; // how near the old thread counts as closing the loop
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

const crosses = (a, b, c, d) => {
  const side = (p, q, r) => Math.sign((q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x));
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
};

// Lay more thread; returns the loop if this stitch just closed one.
function addPoint(sim, x, y) {
  const pts = sim.threadPoints;
  const last = pts[pts.length - 1];
  if (last && distBetween(last.x, last.y, x, y) < STITCH) return null;
  const q = { x, y };
  let loop = null;
  for (let j = 0; j < pts.length - 6 && !loop; j++) {
    if (distBetween(pts[j].x, pts[j].y, x, y) <= CLOSE || crosses(last, q, pts[j], pts[j + 1])) loop = pts.slice(j);
  }
  pts.push(q);
  if (pts.length > 80) pts.shift();
  if (loop) loop.push(q);
  return loop;
}

// Who the thread would catch if it were pulled right now.
export function patternCatches(sim) {
  const p = sim.player;
  const pts = [...(sim.threadPoints || []), { x: p.x, y: p.y }];
  const lines = patternLines(pts);
  return sim.enemies.filter((e) => e.hp > 0 && !e.hidden &&
    (inPattern(e.x, e.y, pts) || lines.slice(0, pts.length - 1).some(([a, c]) => segDist(e.x, e.y, a, c) <= e.r + REACH)));
}

export function startPattern(sim, bonus) {
  const p = sim.player;
  p.pattern = PATTERN_SECONDS;
  p.patternBonus = bonus;
  sim.threadPoints = [];
  addPoint(sim, p.x, p.y);
}

export function snapPattern(sim, loop = null) {
  const p = sim.player;
  const pts = (sim.threadPoints || []).slice();
  const last = pts[pts.length - 1];
  if (last && distBetween(last.x, last.y, p.x, p.y) > 2) pts.push({ x: p.x, y: p.y });
  const shape = loop || pts;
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
    const cutOut = inPattern(e.x, e.y, shape);
    if (!hits && !cutOut) continue;
    const dmg = (hits ? LINE_DMG : 0) + (cutOut ? CUT_OUT_DMG : 0) + (p.patternBonus || 0);
    if (cutOut) sim.j.floatText(e.x, e.y - 26, 'CUT OUT!', '#ffcb47', 0.9, { kind: 'word' });
    sim.damageEnemy(e, dmg, 0, 0, {
      ult: true, col: '#ff3d9a', crit: true, bleed: 3, dmgClass: 'payoff', payoff: 'overdrive', poise: cutOut ? 30 : 15, ignorePaper: true, tearPage: true, direct: true
    });
  }

  // the pulled thread cuts every bullet on it, violet too
  const turned = [];
  for (let i = sim.slugs.length - 1; i >= 0; i--) {
    const s = sim.slugs[i];
    if (s.team !== 'e' || !s.heavy || s.isSoloist) continue;
    const line = lines.find(([a, c]) => segDist(s.x, s.y, a, c) <= s.r + REACH);
    if (line && sim.fx.sliceSingleSlug(s, angleBetween(p.x, p.y, s.x, s.y), turned, sim.run.relics)) sim.slugs.splice(i, 1);
  }
  for (const s of turned) sim.slugs.push(s);
}

export function updatePattern(sim, dt) {
  const p = sim.player;
  if (!(p.pattern > 0)) return;
  if (sim.getActivePersona().id !== 'snip') { snapPattern(sim); return; }
  const loop = addPoint(sim, p.x, p.y);
  // closing a loop round someone cuts them out there and then
  if (loop && sim.enemies.some((e) => e.hp > 0 && !e.hidden && inPattern(e.x, e.y, loop))) return snapPattern(sim, loop);
  p.pattern -= dt;
  if (p.pattern <= 0) snapPattern(sim);
}
