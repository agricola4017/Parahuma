// The Playwright's art: the author, their desk things, and the tells for their attacks.
import { ARENA, WORLD_W, WORLD_H } from '../game/world.js';
import { PW_HOME, PW_READ_CUT, PW_BOMB, pwWarning, pwWarnPaths, pwWarnPoint } from '../game/playwright.js';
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
      pxRect(ctx, x + Math.cos(g) * 14, y - 24 + Math.sin(g) * 4, 2, 2, PAL.brassLight);
    }
    return;
  }
  if (boss.antiMelee) pxEllipseRing(ctx, x, y - 6, 30, 26, '#5ee0a8', 3, Math.floor(t * 12));
  // on guard, a shield ring goes up (no loose pages: they read as shots)
  if (boss.guarding) {
    const live = boss.state === 'guard';
    const col = boss.punishCd > 0 ? '#ff3b3b' : PAL.brassLight;
    pxEllipseRing(ctx, x, y - 6, 27, 23, col, live ? 0 : 2, Math.floor(t * 14));
    pxEllipseRing(ctx, x, y - 6, 29, 25, col, 3, Math.floor(t * 10));
  }
}

// The desk they were written at: a ring of loose pages and spilled ink on the floor.
export function drawPlaywrightFloor(ctx, sim) {
  const boss = sim.getBoss();
  if (!boss || boss.bossId !== 'playwright') return;
  const [x, y] = PW_HOME;
  pxEllipseRing(ctx, x, y + 4, 34, 24, '#5a4a6e', 3, 0);
}

// Before the fire walls and the violet storm: dots run out along the paths the first shots will take,
// and a ring closes on the author. The shots fly when it lands.
function drawWarning(ctx, sim, boss) {
  const scene = pwWarning(boss);
  if (!scene) return;
  const fire = scene === 'fire';
  const col = fire ? '#ff9d2e' : '#a855f7';
  const hi = fire ? '#ffcb47' : '#e9b8ff';
  const left = boss.warn / boss.warnMax;
  const last = boss.warn < 0.5 && Math.floor(sim.time * 14) % 2;
  const b = ARENA.bounds;
  const onFloor = (q) => q.x > b.x && q.x < b.x + b.w && q.y > b.y && q.y < b.y + b.h;
  const reach = Math.min(1, (1 - left) * 3) * 3.6; // the lines are fully drawn a third of the way in
  const run = Math.floor(sim.time * 12);
  for (let i = 0; i < pwWarnPaths(boss); i++) {
    for (let k = 1; k * 0.1 < reach; k++) {
      const q = pwWarnPoint(boss, i, k * 0.1);
      if (!onFloor(q)) continue;
      const lit = (k - run) % 5 === 0;
      pxRect(ctx, q.x - 1, q.y - 1, fire || lit ? 3 : 2, fire || lit ? 3 : 2, last ? '#ffffff' : lit ? hi : col);
    }
    if (!fire) continue;
    // arrows sweep off each line the way the walls will turn
    for (const t of [0.8, 1.7, 2.6]) {
      const q = pwWarnPoint(boss, i, t);
      const r = Math.hypot(q.x - boss.x, q.y - boss.y);
      const a = Math.atan2(q.y - boss.y, q.x - boss.x) + boss.way * (10 + (sim.time * 40) % 26) / r;
      const tip = { x: boss.x + Math.cos(a) * r, y: boss.y + Math.sin(a) * r };
      if (!onFloor(tip)) continue;
      const to = a + boss.way * Math.PI / 2;
      for (const wing of [2.4, -2.4]) pxLine(ctx, tip.x, tip.y, tip.x + Math.cos(to + wing) * 7, tip.y + Math.sin(to + wing) * 7, hi, 2);
    }
  }
  const ring = Math.round(16 + 44 * left);
  pxEllipseRing(ctx, boss.x, boss.y, ring, ring, last ? '#ffffff' : hi, 0, 0);
}

// Thin tells only: nothing here covers the floor or hides a shot.
export function drawPlaywrightLight(ctx, sim) {
  const boss = sim.getBoss();
  if (!boss || boss.bossId !== 'playwright') return;
  const blink = Math.floor(sim.time * 14) % 2;
  if (boss.tell) {
    // the line the next burst will take
    for (let d = 22; d < 230; d += 9) pxRect(ctx, boss.x + Math.cos(boss.tell.ang) * d, boss.y + Math.sin(boss.tell.ang) * d, 2, 2, blink ? '#ffffff' : '#ff5a4a');
  }
  drawWarning(ctx, sim, boss);
  for (const b of boss.bombs) {
    // the edge is the blast; the inner ring closes in on it as the fuse burns
    const k = 1 - b.t / PW_BOMB.fuse;
    pxEllipseRing(ctx, b.x, b.y, PW_BOMB.r, PW_BOMB.r, '#ff9d2e', 0, 0);
    pxEllipseRing(ctx, b.x, b.y, Math.max(2, Math.round(PW_BOMB.r * k)), Math.max(2, Math.round(PW_BOMB.r * k)), k > 0.7 && blink ? '#ffffff' : '#ffcb47', 0, 0);
    pxRect(ctx, b.x - 3, b.y - 3, 6, 6, '#1b1230');
    pxRect(ctx, b.x - 2, b.y - 2, 4, 4, '#ff9d2e');
  }
  if (boss.burst) pxEllipseRing(ctx, boss.x, boss.y, 16 + Math.floor(sim.time * 30) % 6, 16 + Math.floor(sim.time * 30) % 6, '#ff3b3b', 0, 0);
}

// After the victory lap the house curtain comes down over the stage.
export function drawPlaywrightCurtain(ctx, sim) {
  const f = sim.bossFall;
  if (!f || !f.finish || f.boss.bossId !== 'playwright') return;
  const k = Math.max(0, Math.min(1, (f.t - 2.6) / 2));
  if (k <= 0) return;
  const h = Math.round(WORLD_H * k * k * (3 - 2 * k));
  pxRect(ctx, 0, 0, WORLD_W, h, '#57122f');
  for (let x = 0; x < WORLD_W; x += 16) {
    pxRect(ctx, x, 0, 5, h, '#3a0a1e');
    pxRect(ctx, x + 9, 0, 2, h, '#7d1d46');
  }
  pxRect(ctx, 0, h - 4, WORLD_W, 3, '#ffcb47');
  pxRect(ctx, 0, h - 1, WORLD_W, 1, PAL.ink);
}

// Under the boss bar: phase pips and what they are doing.
export function drawPlaywrightHud(ctx, boss, who, text, note) {
  for (let i = 0; i < 2; i++) {
    const up = i >= boss.phase - 1 && !boss.lap;
    pxRect(ctx, 492 + i * 11, 65, 8, 12, up ? PAL.parchmentHi : '#2b2029');
    if (up) pxLine(ctx, 494 + i * 11, 75, 498 + i * 11, 66, '#4a3577', 1);
  }
  if (boss.stunTimer > 0) text('BROKEN', PAL.brassLight);
  else if (boss.spellTitle) text(boss.spellTitle, boss.guarding ? '#ff5a4a' : PAL.parchmentHi);
  // how well they know whoever is on stage
  const cut = Math.round((boss.read?.[who] || 0) * PW_READ_CUT * 100);
  if (cut >= 10 && !boss.lap) note(`THEY HAVE READ ${who.toUpperCase()}: -${cut}% - SWAP`, cut >= 35 ? '#ff5a4a' : '#ffcb47');
}
