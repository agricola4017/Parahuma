// Marks what is waiting to be followed up: a lodged shot, a gold mine, a loaded die.
import { pxEllipseRing, pxLine } from './pixels.js';

export function drawComboReady(ctx, sim) {
  const pulse = 2 + Math.round(Math.sin(sim.time * 10));
  for (const d of sim.dice) if (d.loaded && !d.cracked) pxEllipseRing(ctx, d.x, d.y, 10 + pulse, 10 + pulse, '#ffcb47');
  const p = sim.player;
  for (const d of sim.dice) {
    if (d.drag) pxLine(ctx, p.x, p.y, d.x, d.y, '#ff3d9a', 1);
  }
  // sewn foes: one thread from each to the next
  const done = new Set();
  for (const e of sim.enemies) {
    if (!e.sewn || done.has(e.sewn)) continue;
    done.add(e.sewn);
    const group = e.sewn.group.filter((o) => o.sewn === e.sewn && sim.enemies.includes(o));
    for (let i = 1; i < group.length; i++) pxLine(ctx, group[i - 1].x, group[i - 1].y, group[i].x, group[i].y, '#ff3d9a', 1);
  }
}
