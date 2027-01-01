// Marks what is waiting to be followed up: a lodged shot, a gold mine, a loaded die.
import { pxEllipseRing, pxLine } from './pixels.js';

export function drawComboReady(ctx, sim) {
  const pulse = 2 + Math.round(Math.sin(sim.time * 10));
  for (const s of sim.slugs) {
    if (!s.lodged) continue;
    const a = sim.time * 9;
    const dx = Math.cos(a) * 7;
    const dy = Math.sin(a) * 7;
    pxLine(ctx, s.x - dx, s.y - dy, s.x + dx, s.y + dy, '#ffffff', 1);
    pxLine(ctx, s.x + dy, s.y - dx, s.x - dy, s.y + dx, '#ff3d9a', 1);
    pxEllipseRing(ctx, s.x, s.y, 8 + pulse, 8 + pulse, '#ff3d9a');
  }
  for (const t of sim.traps) if (t.house) pxEllipseRing(ctx, t.x, t.y, 9 + pulse, 6 + pulse, '#ffcb47');
  for (const d of sim.dice) if (d.loaded && !d.cracked) pxEllipseRing(ctx, d.x, d.y, 10 + pulse, 10 + pulse, '#ffcb47');
}
