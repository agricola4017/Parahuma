// Epic foes, drawn as the stage props they are.
import { EPIC_NAMES } from '../game/epics.js';
import { pxEllipse, pxEllipseRing, pxLine, pxRect, pxStrokeRect, pxText } from './pixels.js';

const INK = '#0d0810';
const BRASS = '#dfa43a';
const GOLD = '#ffcb47';

// Where it will land or how far it will come, shown on the floor during the windup.
function warnings(ctx, sim, e) {
  if (!e.state || !e.state.endsWith('_wind')) return;
  const flash = e.stateTimer < 0.2 && Math.floor(sim.time * 20) % 2 === 0;
  const col = flash ? '#ffffff' : '#e8432e';
  const k = 1 - Math.max(0, e.stateTimer) / e.stateDur;
  const r = e.r + (e.state === 'drop_wind' ? 14 : 6);
  if (e.state === 'charge_wind' || e.state === 'crescendo_wind') {
    ctx.save();
    ctx.globalAlpha = 0.3;
    pxLine(ctx, e.x, e.y, e.tx, e.ty, col, e.r * 2);
    ctx.restore();
    pxLine(ctx, e.x, e.y, e.x + (e.tx - e.x) * k, e.y + (e.ty - e.y) * k, col, 3);
  }
  ctx.save();
  ctx.globalAlpha = 0.25;
  pxEllipse(ctx, e.tx, e.ty, Math.round(r * k), Math.round(r * 0.8 * k), col);
  ctx.restore();
  pxEllipseRing(ctx, e.tx, e.ty, r, Math.round(r * 0.8), col, 2, Math.floor(sim.time * 20));
}

function chandelier(ctx, t, x, y, c) {
  for (let cy = y - 34; cy < y - 12; cy += 4) pxRect(ctx, x - 1, cy, 2, 3, c(BRASS)); // chain
  pxEllipse(ctx, x, y - 10, 4, 3, c(GOLD));
  for (const s of [-1, 1]) {
    pxLine(ctx, x, y - 9, x + s * 17, y + 2, c(BRASS), 2);
    pxLine(ctx, x, y - 9, x + s * 9, y + 5, c(BRASS), 2);
  }
  pxEllipseRing(ctx, x, y + 2, 19, 7, c(BRASS), 2, 0);
  for (const [dx, dy] of [[-18, 1], [-9, 7], [9, 7], [18, 1], [0, -5]]) {
    pxRect(ctx, x + dx - 1, y + dy - 6, 3, 6, c('#f2e5c6'));
    const f = Math.floor(t * 9 + dx) % 2;
    pxRect(ctx, x + dx - 1, y + dy - 10 - f, 3, 4 + f, '#ff8a3a');
    pxRect(ctx, x + dx, y + dy - 9, 1, 2, '#fff0d2');
  }
  for (let i = -3; i <= 3; i++) { // crystals
    const sway = Math.round(Math.sin(t * 3 + i));
    pxRect(ctx, x + i * 5 + sway, y + 9 + (i % 2 ? 2 : 0), 2, 4, '#bdf4ff');
  }
  pxRect(ctx, x - 5, y - 2, 3, 3, '#e8432e');
  pxRect(ctx, x + 3, y - 2, 3, 3, '#e8432e');
}

function trunk(ctx, t, x, y, c, open) {
  const lid = open ? 9 : 1;
  if (open) {
    pxRect(ctx, x - 15, y - 6 - lid, 30, lid + 2, INK);
    for (let i = -13; i <= 11; i += 5) { // teeth
      pxRect(ctx, x + i, y - 6 - lid, 3, 3, '#f2e5c6');
      pxRect(ctx, x + i + 2, y - 7, 3, 3, '#f2e5c6');
    }
    pxRect(ctx, x - 8, y - 5 - Math.round(lid / 2), 3, 3, GOLD);
    pxRect(ctx, x + 6, y - 5 - Math.round(lid / 2), 3, 3, GOLD);
    pxRect(ctx, x - 2, y - 5, 5, 8 + Math.round(Math.sin(t * 12)), '#c2305a'); // tongue of costume silk
  }
  pxRect(ctx, x - 18, y - 16 - lid, 36, 11, INK);
  pxRect(ctx, x - 17, y - 15 - lid, 34, 9, c('#8a4a2a'));
  pxRect(ctx, x - 18, y - 5, 36, 19, INK);
  pxRect(ctx, x - 17, y - 4, 34, 17, c('#6e3820'));
  for (const sx of [-12, 9]) {
    pxRect(ctx, x + sx, y - 15 - lid, 3, 9, c(BRASS));
    pxRect(ctx, x + sx, y - 4, 3, 17, c(BRASS));
  }
  pxRect(ctx, x - 3, y - 3, 6, 6, c(GOLD));
  pxRect(ctx, x - 1, y - 1, 2, 3, INK);
  pxRect(ctx, x - 7, y + 6, 14, 5, c('#f2e5c6')); // luggage label
  pxRect(ctx, x - 5, y + 8, 10, 1, INK);
}

function piano(ctx, t, x, y, c, playing) {
  for (const sx of [-18, 15]) pxRect(ctx, x + sx, y + 6, 4, 11, c('#2a2030'));
  pxEllipse(ctx, x + 6, y - 2, 17, 11, INK);
  pxRect(ctx, x - 22, y - 9, 34, 18, INK);
  pxEllipse(ctx, x + 6, y - 2, 16, 10, c('#231a2b'));
  pxRect(ctx, x - 21, y - 8, 32, 16, c('#231a2b'));
  const lift = playing ? 8 + Math.round(Math.sin(t * 14) * 2) : 6;
  pxLine(ctx, x - 20, y - 10, x + 18, y - 12 - lift, c('#3d2f4a'), 3); // propped lid
  pxLine(ctx, x + 8, y - 9, x + 8, y - 12 - lift * 0.7, c(BRASS), 1);
  pxRect(ctx, x - 21, y + 1, 32, 6, '#f2e5c6'); // keys, as a grin
  for (let i = 0; i < 10; i++) {
    const down = playing && Math.floor(t * 12 + i * 3) % 5 === 0;
    pxRect(ctx, x - 20 + i * 3, y + 1, 2, down ? 5 : 3, down ? '#e8432e' : INK);
  }
  pxRect(ctx, x - 14, y - 5, 4, 3, GOLD);
  pxRect(ctx, x - 2, y - 5, 4, 3, GOLD);
  if (playing) {
    for (let i = 0; i < 3; i++) {
      const u = (t * 0.9 + i / 3) % 1;
      const nx = x - 8 + i * 12 + Math.round(Math.sin(t * 4 + i) * 3);
      const ny = y - 20 - Math.round(u * 14);
      pxRect(ctx, nx, ny, 3, 3, i % 2 ? '#a855f7' : GOLD);
      pxRect(ctx, nx + 2, ny - 5, 1, 6, i % 2 ? '#a855f7' : GOLD);
    }
  }
}

export function drawEpic(ctx, sim, e) {
  const t = sim.time;
  const c = e.flash > 0 ? () => '#ffffff' : (col) => col;
  warnings(ctx, sim, e);
  const height = e.height || 0;
  const x = Math.round(e.x);
  const ground = Math.round(e.y);
  pxEllipse(ctx, x, ground + 13, Math.max(8, 20 - Math.round(height / 4)), 5, 'rgba(6,3,12,0.55)');
  const hover = e.kind === 'chandelier' ? Math.round(Math.sin(t * 2.5) * 2) - 4 : 0;
  const y = ground - Math.round(height) + hover;
  const busy = !!e.state && e.state !== 'idle';
  // elites stand at least half again the player's height, grown from the floor
  const k = { chandelier: 1.1, trunk: 1.35, piano: 1.3 }[e.kind] || 1;
  const floor = ground + 13 - Math.round(height);
  ctx.save();
  ctx.translate(x, floor);
  ctx.scale(k, k);
  ctx.translate(-x, -floor);
  if (e.kind === 'chandelier') chandelier(ctx, t, x, y, c);
  else if (e.kind === 'trunk') trunk(ctx, t, x, y, c, busy && e.state !== 'hop' && e.state !== 'hop_wind');
  else piano(ctx, t, x, y, c, busy);
  ctx.restore();

  // its own health bar, wide enough to watch
  const w = 48;
  const top = ground - Math.round(40 * k) - Math.round(height * 0.5);
  pxRect(ctx, x - w / 2 - 1, top - 1, w + 2, 6, INK);
  pxRect(ctx, x - w / 2, top, w, 4, '#3a1620');
  const now = Math.max(0, Math.round(w * (e.hp / e.maxHp)));
  pxRect(ctx, x - w / 2, top, now, 4, '#e8432e');
  if (e.ghostHp > e.hp) pxRect(ctx, x - w / 2 + now, top, Math.min(w - now, Math.round(w * ((e.ghostHp - e.hp) / e.maxHp))), 4, '#ffffff');
  pxStrokeRect(ctx, x - w / 2 - 1, top - 1, w + 2, 6, BRASS);
  pxText(ctx, EPIC_NAMES[e.kind], x, top - 8, GOLD, INK, 'center');
}
