// The Playwright's art and stage light: the author, their desk things, the safe ring and the beam walls.
import { ARENA } from '../game/world.js';
import { PW_HOME, PW_REVERSE_WARN, PW_WALL_HALF } from '../game/playwright.js';
import { PAL } from './palette.js';
import { makeOutlinedSprite, makeWhiteFlashSprite, pxEllipse, pxEllipseRing, pxLine, pxRect, pxTri } from './pixels.js';

const INK = '#1b1230';
const COAT = '#2c1f4a';
const COAT_HI = '#4a3577';
const HAIR = '#b9b2c9';
const HAIR_HI = '#ece8f4';
const SKIN = '#e3b791';
const SKIN_SH = '#a9735c';

let art = null;

// Built on first use: needs a document.
function pwArt() {
  if (art) return art;
  const body = makeOutlinedSprite(26, 34, (s) => {
    // long ink-dark coat, flaring to the floor
    pxTri(s, 13, 13, 3, 31, 23, 31, COAT);
    pxRect(s, 8, 15, 10, 16, COAT);
    pxRect(s, 8, 15, 2, 14, COAT_HI);
    pxRect(s, 12, 18, 2, 13, INK);
    pxRect(s, 6, 30, 14, 2, INK);
    pxRect(s, 8, 32, 4, 1, PAL.ink); pxRect(s, 14, 32, 4, 1, PAL.ink);
    // brass buttons and a spill of ink on the hem
    for (let y = 19; y <= 27; y += 4) pxRect(s, 14, y, 1, 1, PAL.brassLight);
    pxEllipse(s, 7, 28, 2, 1, INK);
    // parchment ruff
    pxRect(s, 7, 13, 12, 3, PAL.parchment);
    for (let x = 7; x < 19; x += 2) pxRect(s, x, 16, 1, 1, PAL.parchmentSh);
    // head: bald crown, side tufts, round spectacles
    pxEllipse(s, 13, 8, 5, 6, SKIN);
    pxRect(s, 10, 11, 7, 2, SKIN_SH);
    pxEllipse(s, 7, 8, 2, 4, HAIR);
    pxEllipse(s, 19, 8, 2, 4, HAIR);
    pxRect(s, 6, 6, 2, 2, HAIR_HI); pxRect(s, 19, 6, 2, 2, HAIR_HI);
    pxRect(s, 11, 3, 3, 1, '#f6d7b8');
    pxRect(s, 9, 7, 3, 3, PAL.ink); pxRect(s, 14, 7, 3, 3, PAL.ink);
    pxRect(s, 10, 8, 1, 1, '#bdf4ff'); pxRect(s, 15, 8, 1, 1, '#bdf4ff');
    pxRect(s, 12, 8, 2, 1, PAL.brassLight);
    pxRect(s, 11, 11, 5, 1, PAL.ink);
    // sleeves: one hand holds the manuscript
    pxRect(s, 4, 17, 4, 8, COAT_HI);
    pxRect(s, 2, 22, 7, 8, PAL.parchmentHi);
    for (let y = 24; y <= 28; y += 2) pxRect(s, 3, y, 5, 1, PAL.parchmentDeep);
    pxRect(s, 5, 22, 2, 2, SKIN);
    pxRect(s, 18, 17, 4, 7, COAT_HI);
  }, PAL.ink);
  // the quill is its own sprite so it can scribble
  const quill = makeOutlinedSprite(12, 24, (s) => {
    pxLine(s, 3, 20, 9, 2, PAL.parchmentSh, 1);
    pxTri(s, 9, 1, 2, 9, 6, 13, PAL.parchmentHi);
    pxTri(s, 10, 1, 11, 7, 6, 13, '#cfd6ee');
    pxRect(s, 8, 1, 3, 3, '#e8432e');
    pxLine(s, 3, 20, 2, 22, PAL.brassLight, 1);
    pxRect(s, 3, 18, 3, 3, SKIN);
  }, PAL.ink);
  const well = makeOutlinedSprite(14, 14, (s) => {
    pxEllipse(s, 7, 9, 5, 4, '#1f2a55');
    pxRect(s, 4, 3, 7, 3, '#34447e');
    pxRect(s, 3, 3, 9, 1, PAL.brassLight);
    pxRect(s, 5, 7, 2, 2, '#8ea2e8');
  }, PAL.ink);
  const down = makeOutlinedSprite(36, 20, (s) => {
    pxEllipse(s, 18, 15, 17, 4, INK);
    pxEllipse(s, 15, 11, 10, 6, COAT);
    pxRect(s, 9, 8, 10, 3, COAT_HI);
    pxRect(s, 22, 9, 4, 6, PAL.parchment);
    pxEllipse(s, 28, 11, 5, 5, SKIN);
    pxEllipse(s, 31, 8, 3, 2, HAIR);
    pxLine(s, 26, 10, 28, 12, PAL.ink, 1); pxLine(s, 28, 10, 26, 12, PAL.ink, 1);
    pxRect(s, 3, 13, 7, 3, SKIN_SH);
  }, PAL.ink);
  art = { body, quill, well, down, bodyFlash: makeWhiteFlashSprite(body), downFlash: makeWhiteFlashSprite(down) };
  return art;
}

function pwPage(ctx, x, y, turn) {
  const w = Math.max(2, Math.round(Math.abs(Math.cos(turn)) * 7));
  pxRect(ctx, x - w / 2 - 1, y - 5, w + 2, 11, PAL.ink);
  pxRect(ctx, x - w / 2, y - 4, w, 9, PAL.parchmentHi);
  if (w > 3) for (let k = -2; k <= 2; k += 2) pxRect(ctx, x - w / 2 + 1, y + k, w - 2, 1, PAL.parchmentDeep);
}

export function drawPlaywright(ctx, sim, boss) {
  const a = pwArt();
  const t = sim.time;
  const x = Math.round(boss.x);
  const y = Math.round(boss.y);
  const flash = boss.flash > 0;
  if (boss.lap) {
    pxEllipse(ctx, x, y + 9, 22, 6, 'rgba(27,18,48,0.85)');
    for (let i = 0; i < 12; i++) {
      // the manuscript comes loose and drifts down around them
      const u = (t * 0.35 + i * 0.083) % 1;
      pwPage(ctx, x + Math.cos(i * 2.4) * (22 + (i % 4) * 11) + Math.sin(t * 2 + i) * 4, y - 40 + u * 52, t * 3 + i);
    }
    const s = flash ? a.downFlash : a.down;
    ctx.drawImage(s, x - 18, y - 8);
    for (let i = 0; i < 3; i++) {
      const g = t * 4 + i * 2.1;
      pxRect(ctx, x + 10 + Math.cos(g) * 8, y - 12 + Math.sin(g) * 3, 2, 2, PAL.brassLight);
    }
    return;
  }
  const broken = boss.stunTimer > 0;
  const bob = broken ? 0 : Math.round(Math.sin(t * 2.6) * 1.2);
  pxEllipse(ctx, x, y + 12, 14, 4, 'rgba(6,3,12,0.55)');
  ctx.drawImage(a.well, x + 12, y + 1);
  if (Math.floor(t * 3) % 4 === 0) pxRect(ctx, x + 18, y - 1 - Math.floor((t * 12) % 4), 2, 2, '#34447e');
  ctx.save();
  if (boss.facing > Math.PI / 2 || boss.facing < -Math.PI / 2) { ctx.translate(x * 2, 0); ctx.scale(-1, 1); }
  ctx.drawImage(flash ? a.bodyFlash : a.body, x - 13, y - 22 + bob);
  // quill scribbles while they write, and is held high at the shout
  const writing = !broken && boss.state !== 'rest' && boss.state !== 'intro';
  const jig = writing ? Math.round(Math.sin(t * 22) * 2) : 0;
  ctx.drawImage(a.quill, x + 5 + jig, y - (boss.state === 'shout' ? 34 : 20) + bob);
  ctx.restore();
  if (broken) {
    for (let i = 0; i < 3; i++) {
      const g = t * 6 + i * 2.1;
      pwPage(ctx, x + Math.cos(g) * 14, y - 24 + Math.sin(g) * 4, g);
    }
    return;
  }
  // pages circle them; on guard they close into a shield
  const up = boss.guarding;
  const count = up ? 10 : 4;
  const rad = up ? 21 : 19;
  for (let i = 0; i < count; i++) {
    const g = t * (up ? 2.2 : 0.9) + (i / count) * Math.PI * 2;
    pwPage(ctx, x + Math.cos(g) * rad, y - 6 + Math.sin(g) * rad * 0.8, up ? 0 : g * 2);
  }
  if (up) {
    const live = boss.state === 'guard';
    const col = boss.punishCd > 0 ? '#ff3b3b' : PAL.brassLight;
    pxEllipseRing(ctx, x, y - 6, 27, 23, col, live ? 0 : 2, Math.floor(t * 14));
    pxEllipseRing(ctx, x, y - 6, 29, 25, col, 3, Math.floor(t * 10));
  }
}

/* ---------------------------------------------------------------- stage light */

function pwLights(ctx, sim, boss) {
  // Act Break: the house is dark but for two spots
  if (boss.phase !== 2 || boss.lap) return;
  const k = boss.state === 'act_break' ? 0.78 : 0.42;
  const b = ARENA.bounds;
  const p = sim.player;
  ctx.save();
  ctx.fillStyle = `rgba(4,2,12,${k})`;
  ctx.beginPath();
  ctx.rect(b.x - 12, b.y - 30, b.w + 24, b.h + 40);
  ctx.moveTo(p.x + 30, p.y);
  ctx.arc(p.x, p.y, 30, 0, Math.PI * 2);
  ctx.moveTo(boss.x + 34, boss.y - 4);
  ctx.arc(boss.x, boss.y - 4, 34, 0, Math.PI * 2);
  ctx.fill('evenodd');
  ctx.restore();
}

function pwSector(ctx, g, ang) {
  ctx.moveTo(g.cx + Math.cos(ang - g.half) * g.rOut, g.cy + Math.sin(ang - g.half) * g.rOut);
  ctx.arc(g.cx, g.cy, g.rOut, ang - g.half, ang + g.half);
  ctx.arc(g.cx, g.cy, g.rIn, ang + g.half, ang - g.half, true);
  ctx.closePath();
}

// Chevrons along the band show which way it will run.
function pwArrows(ctx, g, dir, col) {
  const r = (g.rIn + g.rOut) / 2;
  for (const off of [-0.5, 0, 0.5]) {
    const a = g.ang + off * g.half;
    const tip = a + dir * (9 / r);
    const tx = g.cx + Math.cos(tip) * r;
    const ty = g.cy + Math.sin(tip) * r;
    for (const side of [-5, 5]) {
      pxLine(ctx, g.cx + Math.cos(a) * (r + side), g.cy + Math.sin(a) * (r + side), tx, ty, col, 2);
    }
  }
}

function pwRingZone(ctx, sim, g) {
  const b = ARENA.bounds;
  const warning = g.warn > 0;
  const pulse = Math.floor(sim.time * 8) % 2;
  ctx.save();
  ctx.fillStyle = warning ? `rgba(232,50,40,${pulse ? 0.22 : 0.12})` : 'rgba(232,44,34,0.46)';
  ctx.beginPath();
  ctx.rect(b.x, b.y, b.w, b.h);
  pwSector(ctx, g, g.ang);
  ctx.fill('evenodd');
  ctx.fillStyle = 'rgba(255,226,140,0.20)';
  ctx.beginPath();
  pwSector(ctx, g, g.ang);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = warning && pulse ? '#ffffff' : '#ffcb47';
  ctx.beginPath();
  pwSector(ctx, g, g.ang);
  ctx.stroke();
  ctx.restore();
  if (g.reverseWarn > 0) {
    const flash = Math.floor((PW_REVERSE_WARN - g.reverseWarn) * 8) % 2 === 0;
    pwArrows(ctx, g, -g.dir, flash ? '#ffffff' : '#ff3b3b');
  } else {
    pwArrows(ctx, g, g.dir, warning ? '#ffffff' : '#ffcb47');
  }
}

// A span of the wall, leaving out the gap. 'x' walls are upright, 'y' walls lie flat.
function pwStrip(ctx, w, offset, width, col) {
  const b = ARENA.bounds;
  const lo = w.axis === 'x' ? b.y : b.x;
  const hi = lo + (w.axis === 'x' ? b.h : b.w);
  for (const [from, to] of [[lo, w.gap - w.gapHalf], [w.gap + w.gapHalf, hi]]) {
    if (to - from < 1) continue;
    if (w.axis === 'x') pxRect(ctx, w.pos + offset, from, width, to - from, col);
    else pxRect(ctx, from, w.pos + offset, to - from, width, col);
  }
}

function pwWall(ctx, sim, w) {
  const b = ARENA.bounds;
  const upright = w.axis === 'x';
  const h = PW_WALL_HALF;
  if (w.warn > 0) {
    // three flashes, with the gap and its path already marked
    const third = w.warnMax / 3;
    const lit = (w.warn % third) > third * 0.4;
    const reach = upright ? b.w : b.h;
    for (let d = 8; d < reach; d += 14) {
      const at = w.pos + w.dir * d;
      for (const edge of [-w.gapHalf, w.gapHalf]) {
        if (upright) pxRect(ctx, at, w.gap + edge, 6, 1, '#ffcb47');
        else pxRect(ctx, w.gap + edge, at, 1, 6, '#ffcb47');
      }
    }
    const inner = w.dir > 0 ? 0 : -h * 2;
    pwStrip(ctx, w, inner, h * 2, lit ? 'rgba(255,240,200,0.92)' : 'rgba(255,90,60,0.32)');
    for (const u of [-w.gapHalf - 14, w.gapHalf + 14]) {
      const c = w.gap + u;
      const tip = w.pos + w.dir * 22;
      const back = w.pos + w.dir * 13;
      const col = lit ? '#ffffff' : '#ff5a4a';
      if (upright) pxTri(ctx, back, c - 6, back, c + 6, tip, c, col);
      else pxTri(ctx, c - 6, back, c + 6, back, c, tip, col);
    }
    return;
  }
  const flick = Math.floor(sim.time * 20) % 2;
  pwStrip(ctx, w, -h - 4, h * 2 + 8, w.slow ? 'rgba(199,125,255,0.22)' : 'rgba(255,120,60,0.24)');
  pwStrip(ctx, w, -h, h * 2, w.slow ? '#c9a8ff' : '#ffb347');
  pwStrip(ctx, w, -2, 4, flick ? '#ffffff' : '#fff3c4');
  // gold posts frame the way through
  for (const edge of [-w.gapHalf - 2, w.gapHalf - 1]) {
    if (upright) pxRect(ctx, w.pos - h - 2, w.gap + edge, h * 2 + 4, 3, '#ffcb47');
    else pxRect(ctx, w.gap + edge, w.pos - h - 2, 3, h * 2 + 4, '#ffcb47');
  }
}

// The desk they were written at: a ring of loose pages and spilled ink on the floor.
export function drawPlaywrightFloor(ctx, sim) {
  const boss = sim.getBoss();
  if (!boss || boss.bossId !== 'playwright') return;
  const [x, y] = PW_HOME;
  pxEllipseRing(ctx, x, y + 4, 34, 24, '#5a4a6e', 3, 0);
  for (let i = 0; i < 9; i++) {
    const g = i * 2.39;
    const px = x + Math.cos(g) * (50 + (i % 3) * 26);
    const py = y + Math.sin(g) * (34 + (i % 2) * 24);
    pxRect(ctx, px, py, 7, 5, '#8c7457');
    pxRect(ctx, px + 1, py + 1, 5, 1, '#4f3f36');
    pxRect(ctx, px + 1, py + 3, 4, 1, '#4f3f36');
  }
}

export function drawPlaywrightLight(ctx, sim) {
  const boss = sim.getBoss();
  if (!boss || boss.bossId !== 'playwright') return;
  pwLights(ctx, sim, boss);
  if (boss.ring) pwRingZone(ctx, sim, boss.ring);
  for (const w of boss.walls) pwWall(ctx, sim, w);
  if (boss.burst) pxEllipseRing(ctx, boss.x, boss.y, 16 + Math.floor(sim.time * 30) % 6, 16 + Math.floor(sim.time * 30) % 6, '#ff3b3b', 0, 0);
}

// After the victory lap the house curtain comes down over the stage.
export function drawPlaywrightCurtain(ctx, sim) {
  const f = sim.bossFall;
  if (!f || !f.finish || f.boss.bossId !== 'playwright') return;
  const k = Math.max(0, Math.min(1, (f.t - 2.6) / 2));
  if (k <= 0) return;
  const h = Math.round(192 * k * k * (3 - 2 * k));
  pxRect(ctx, 0, 0, 320, h, '#57122f');
  for (let x = 0; x < 320; x += 16) {
    pxRect(ctx, x, 0, 5, h, '#3a0a1e');
    pxRect(ctx, x + 9, 0, 2, h, '#7d1d46');
  }
  pxRect(ctx, 0, h - 4, 320, 3, '#ffcb47');
  pxRect(ctx, 0, h - 1, 320, 1, PAL.ink);
}

// Under the boss bar: phase pips and what they are doing.
export function drawPlaywrightHud(ctx, boss, text) {
  for (let i = 0; i < 2; i++) {
    const up = i >= boss.phase - 1 && !boss.lap;
    pxRect(ctx, 412 + i * 11, 59, 8, 12, up ? PAL.parchmentHi : '#2b2029');
    if (up) pxLine(ctx, 414 + i * 11, 69, 418 + i * 11, 60, '#4a3577', 1);
  }
  if (boss.stunTimer > 0) text('BROKEN', PAL.brassLight);
  else if (boss.spellTitle) text(boss.spellTitle, boss.guarding ? '#ff5a4a' : PAL.parchmentHi);
}
