// Drawing for the boss house rules: the walls of newsprint and Miss Cue's "return to sender" mark.
import { ARENA } from '../game/world.js';
import { WALL_HALF, FLIMSY_H } from '../game/houserules.js';
import { PAL } from './palette.js';
import { pxEllipseRing, pxRect, pxText } from './pixels.js';

function drawNewsprint(ctx, x, y0, y1) {
  if (y1 <= y0) return;
  const w = WALL_HALF * 2;
  const x0 = x - WALL_HALF;
  pxRect(ctx, x0 - 1, y0, w + 2, y1 - y0, PAL.ink);
  pxRect(ctx, x0, y0, w, y1 - y0, PAL.parchment);
  for (let y = y0 + 2; y < y1 - 2; y += 4) {
    const head = Math.floor((y - ARENA.bounds.y) / 4) % 6 === 0;
    pxRect(ctx, x0 + 1, y, w - 2, head ? 2 : 1, head ? PAL.ink : PAL.parchmentDeep);
  }
}

function drawPresses(ctx, rule, t) {
  const w = rule.wall;
  const b = ARENA.bounds;
  const x = Math.round(w.x);
  const gy = Math.round(w.gy);
  const blink = Math.floor(t * 10) % 2 === 0;
  ctx.save();
  if (w.warn > 0) ctx.globalAlpha = blink ? 0.9 : 0.45;
  drawNewsprint(ctx, x, b.y, gy);
  drawNewsprint(ctx, x, gy + FLIMSY_H, b.y + b.h);
  if (!w.open) {
    // the flimsy section: red, perforated top and bottom
    ctx.fillStyle = '#ff3b3b'; // a glow round the part you can cut
    for (let i = 3; i > 0; i--) {
      ctx.save();
      ctx.globalAlpha *= (blink ? 0.2 : 0.12);
      ctx.fillRect(x - WALL_HALF - i * 4, gy - i * 3, WALL_HALF * 2 + i * 8, FLIMSY_H + i * 6);
      ctx.restore();
    }
    pxRect(ctx, x - WALL_HALF - 1, gy, WALL_HALF * 2 + 2, FLIMSY_H, PAL.ink);
    pxRect(ctx, x - WALL_HALF + 1, gy, WALL_HALF * 2 - 2, FLIMSY_H, blink ? '#ff6a55' : PAL.vermilion);
    for (let y = gy + 4; y < gy + FLIMSY_H - 3; y += 7) pxRect(ctx, x - 2, y, 4, 3, '#ffd5cc');
    for (let i = -WALL_HALF - 2; i < WALL_HALF + 2; i += 4) {
      pxRect(ctx, x + i, gy, 2, 1, '#ffffff');
      pxRect(ctx, x + i, gy + FLIMSY_H - 1, 2, 1, '#ffffff');
    }
  } else {
    for (const y of [gy, gy + FLIMSY_H - 3]) pxRect(ctx, x - WALL_HALF, y, WALL_HALF * 2, 3, PAL.vermilion);
  }
  ctx.restore();
  // which way it is coming
  if (w.warn > 0 && blink) {
    for (let y = b.y + 14; y < b.y + b.h; y += 30) {
      pxText(ctx, w.dir < 0 ? '<<' : '>>', x + w.dir * 16, y, '#ff3b3b', PAL.ink, 'center');
    }
  }
}

function drawReturn(ctx, rule, t) {
  const boss = rule.boss;
  const bx = Math.round(boss.x);
  const by = Math.round(boss.y);
  pxEllipseRing(ctx, bx, by - 2, 20, 20, Math.floor(t * 8) % 2 ? '#ff6cb4' : '#ffffff', 4, Math.floor(t * 12));
  const need = rule.need;
  const got = Math.min(rule.got.size, need);
  const wpx = need * 7 - 1;
  for (let i = 0; i < need; i++) {
    const x = bx - Math.floor(wpx / 2) + i * 7;
    pxRect(ctx, x - 1, by + 19, 8, 8, PAL.ink);
    pxRect(ctx, x, by + 20, 6, 6, i < got ? '#ffcb47' : '#3a2330');
  }
  const left = Math.max(0, rule.time) / (rule.phase === 2 ? 11 : 10);
  pxRect(ctx, bx - 22, by + 28, 44, 4, PAL.ink);
  pxRect(ctx, bx - 21, by + 29, Math.round(42 * Math.min(1, left)), 2, left < 0.3 && Math.floor(t * 8) % 2 ? '#ffffff' : '#ff3b3b');
}

export function drawHouseRule(ctx, sim) {
  const rule = sim.houseRule;
  if (!rule) return;
  if (rule.kind === 'presses') drawPresses(ctx, rule, sim.time);
  else drawReturn(ctx, rule, sim.time);
}
