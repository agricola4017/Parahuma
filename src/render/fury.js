// Drawing for Sovereign Barrage: the violet twin and the storm of fists from both sides.
import { pxEllipse, pxEllipseRing, pxLine } from './pixels.js';

const tinted = new WeakMap();

function violetFrame(frame) {
  let c = tinted.get(frame);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = frame.width; c.height = frame.height;
  const g = c.getContext('2d');
  g.drawImage(frame, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(157,92,255,0.6)';
  g.fillRect(0, 0, c.width, c.height);
  tinted.set(frame, c);
  return c;
}

export function drawFuryClone(renderer, ctx, sim, scale) {
  const c = sim.furyClone;
  if (!c) return;
  const p = sim.player;
  const x = Math.round(c.x);
  const y = Math.round(c.y);
  const frame = violetFrame(renderer.sprites.getPlayerFrame('von', p.animState, p.animTime));
  const gloves = renderer.sprites.chars.gauntlets.punch;
  pxEllipse(ctx, x, y + 8, 10, 4, 'rgba(6,3,12,0.55)');
  pxEllipseRing(ctx, x, y, 18, 13, Math.floor(sim.time * 16) % 2 ? '#c77dff' : '#ffffff', 2, -Math.floor(sim.time * 20));
  ctx.save();
  ctx.translate(x, y + 8);
  ctx.scale(Math.cos(c.angle) < 0 ? -scale : scale, scale);
  ctx.drawImage(frame, -Math.round(frame.width / 2), -30);
  ctx.restore();
  const beat = p.punchSide ? 1 : -1;
  for (const side of [-1, 1]) {
    const reach = side === beat ? 24 : 12;
    renderer._drawGauntlet(ctx, gloves[0], x + Math.cos(c.angle) * reach - Math.sin(c.angle) * side * 7, y - 2 + Math.sin(c.angle) * reach + Math.cos(c.angle) * side * 7, c.angle);
  }
}

export function drawFuryFists(renderer, ctx, sim) {
  if (!sim.furyFists || !sim.furyFists.length) return;
  const gloves = renderer.sprites.chars.gauntlets.punch;
  ctx.save();
  for (const f of sim.furyFists) {
    ctx.globalAlpha = Math.min(0.9, f.life / 0.09);
    const bx = f.x - Math.cos(f.angle) * 16;
    const by = f.y - Math.sin(f.angle) * 16;
    pxLine(ctx, bx, by, f.x, f.y, '#ffcb47', 3);
    renderer._drawGauntlet(ctx, gloves[0], f.x, f.y, f.angle);
  }
  ctx.restore();
}
