// Drawing for Sovereign Barrage: the violet twin and the storm of fists from both sides.
import { PUNCH_SECONDS } from '../game/fury.js';
import { ARENA } from '../game/world.js';
import { PAL } from './palette.js';
import { pxEllipse, pxEllipseRing, pxLine, pxRect } from './pixels.js';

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
}

// Under the fighters: the room dims, and coloured floor marks say who is where and who is caught.
export function drawFuryStage(ctx, sim) {
  const p = sim.player;
  if (!(p.barrageTicks > 0)) return;
  const b = ARENA.bounds;
  pxRect(ctx, b.x, b.y, b.w, b.h, 'rgba(8,4,16,0.55)');
  pxEllipse(ctx, p.x, p.y + 8, 15, 7, 'rgba(255,203,71,0.55)');
  const c = sim.furyClone;
  if (!c) return;
  pxEllipse(ctx, c.x, c.y + 8, 15, 7, 'rgba(157,92,255,0.7)');
  const t = sim.furyTarget;
  if (!t) return;
  pxLine(ctx, p.x, p.y + 8, t.x, t.y + 8, '#ffcb47', 2);
  pxLine(ctx, t.x, t.y + 8, c.x, c.y + 8, '#9d5cff', 2);
  pxEllipseRing(ctx, t.x, t.y + 6, t.r + 9, Math.round((t.r + 9) * 0.6), '#ffffff', 3, Math.floor(sim.time * 24));
}

export function drawFuryFists(renderer, ctx, sim) {
  const gloves = renderer.sprites.chars.gauntlets.punch;
  for (const f of sim.furyPunches || []) {
    const k = f.t / PUNCH_SECONDS;
    const go = Math.min(1, k * 1.8); // out fast, then it sits on the hit for a moment
    const x = f.x + (f.tx - f.x) * go;
    const y = f.y - 2 + (f.ty - f.y) * go;
    const col = f.twin ? '#9d5cff' : '#ffcb47';
    pxLine(ctx, f.x, f.y - 2, x, y, col, 5);
    pxLine(ctx, f.x, f.y - 2, x, y, '#ffffff', 1);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.scale(1.25, 1.25);
    renderer._drawGauntlet(ctx, gloves[0], 0, 0, f.angle);
    ctx.restore();
    if (go >= 1) {
      for (let i = 0; i < 6; i++) {
        const a = f.angle + (i - 2.5) * 0.55;
        pxLine(ctx, x + Math.cos(a) * 9, y + Math.sin(a) * 9, x + Math.cos(a) * 17, y + Math.sin(a) * 17, i % 2 ? col : PAL.parchmentHi, 2);
      }
    }
  }
}
