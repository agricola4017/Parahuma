// Drawing for SNIP's CUT TO PATTERN: the trailing thread, the shape it would cut, and who is caught in it.
import { patternCatches } from '../game/pattern.js';
import { PAL } from './palette.js';
import { pxLine, pxRect } from './pixels.js';

export function drawPattern(ctx, sim) {
  const p = sim.player;
  const pts = sim.threadPoints;
  if (!(p.pattern > 0) || !pts || !pts.length) return;
  const hurry = p.pattern < 1 && Math.floor(sim.time * 14) % 2 === 0;
  const start = pts[0];
  if (pts.length >= 3) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,61,154,0.16)';
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fill('evenodd');
    ctx.restore();
  }
  ctx.save();
  ctx.strokeStyle = hurry ? '#ffffff' : '#ff3d9a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  ctx.lineTo(p.x, p.y);
  ctx.stroke();
  // dashed: where the shape would close if pulled now
  ctx.setLineDash([2, 4]);
  ctx.lineWidth = 1;
  ctx.strokeStyle = '#ff9ac8';
  ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(start.x, start.y); ctx.stroke();
  ctx.restore();
  pxLine(ctx, start.x, start.y, start.x + 3, start.y - 7, '#f2e5c6', 1);
  pxRect(ctx, start.x + 2, start.y - 9, 3, 3, PAL.ink);
  pxRect(ctx, start.x + 3, start.y - 8, 1, 1, '#ffcb47');
  // scissor marks on everyone the pull would catch
  for (const e of patternCatches(sim)) {
    const y = e.y - e.r - 7 + Math.round(Math.sin(sim.time * 10));
    pxLine(ctx, e.x - 4, y - 4, e.x + 2, y + 1, '#ffffff', 1);
    pxLine(ctx, e.x + 4, y - 4, e.x - 2, y + 1, '#ffffff', 1);
    pxRect(ctx, e.x - 4, y + 1, 3, 3, '#ff3d9a');
    pxRect(ctx, e.x + 1, y + 1, 3, 3, '#ff3d9a');
  }
}
