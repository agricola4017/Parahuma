// Drawing for SNIP's CUT TO PATTERN: tailor's chalk threads, pins at the knots, and the shape to be cut.
import { patternLines } from '../game/pattern.js';
import { PAL } from './palette.js';
import { pxLine, pxRect } from './pixels.js';

export function drawPattern(ctx, sim) {
  const p = sim.player;
  const pts = sim.threadPoints;
  if (!(p.pattern > 0) || !pts || !pts.length) return;
  const hurry = p.pattern < 1 && Math.floor(sim.time * 14) % 2 === 0;
  if (pts.length >= 3) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,61,154,0.16)';
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
    ctx.closePath();
    ctx.fill('evenodd');
    ctx.restore();
  }
  const lines = patternLines(pts);
  lines.forEach(([a, b], i) => {
    const closing = pts.length >= 3 && i === lines.length - 1;
    ctx.save();
    ctx.setLineDash(closing ? [2, 4] : [6, 3]);
    ctx.lineDashOffset = -sim.time * 24;
    ctx.strokeStyle = hurry ? '#ffffff' : (closing ? '#ff9ac8' : '#ff3d9a');
    ctx.lineWidth = closing ? 1 : 2;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    ctx.restore();
  });
  for (const q of pts) {
    pxLine(ctx, q.x, q.y, q.x + 3, q.y - 7, '#f2e5c6', 1);
    pxRect(ctx, q.x + 2, q.y - 9, 3, 3, PAL.ink);
    pxRect(ctx, q.x + 3, q.y - 8, 1, 1, '#ffcb47');
  }
  // the line still paying out behind him
  const last = pts[pts.length - 1];
  pxLine(ctx, last.x, last.y, p.x, p.y, 'rgba(255,154,200,0.5)', 1);
}
