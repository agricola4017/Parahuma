import { cardHeadline } from '../game/relics.js';
import { circleHitsArc, distBetween } from '../engine/math.js';
import { BOSS_SCENE } from '../game/run.js';
import { stringHint } from '../game/strings.js';
import { drawEpic } from './epics.js';
import { WEB_SHOOT, FRENZY_SECONDS, HEAT_READY, POINT_BLANK, RIG_RANGE, RIG_EDGE_BAND, RIG_RELOAD, BOSS_THROES, BOSS_CURTAIN, ULT_COOLDOWN, COUNTER_COOLDOWN, VIOLET_COUNTER_COOLDOWN, CURSE_WARN, DASH_COOLDOWN, DASH_REACH, REFLECT_CAP, REFLECT_FLOOR } from '../game/simulation.js';
import { SETUP_RIPE_SECONDS } from '../game/entities.js';
import { getBossLOSPoint } from '../game/boss.js';
import { drawDiagramCanvas } from './diagrams.js';
import { ARENA, HUD_BAND, WORLD_H, WORLD_W } from '../game/world.js';
import { COMBO_CODEX, isCounterUnlocked, isPersonaUnlocked, isSlotUnlocked } from '../game/progression.js';
import { getRelicLevel } from '../game/relics.js';
import { PERSONAS, PERSONA_ORDER } from '../game/personas.js';
import { PAL } from './palette.js';
import { drawHouseRule } from './houserules.js';
import { drawFuryClone, drawFuryFists, drawFuryStage } from './fury.js';
import { drawDeck } from './deck.js';
import { drawPattern } from './pattern.js';
import { drawComboReady } from './combos.js';
import {
  drawPlaywright, drawPlaywrightCurtain, drawPlaywrightFloor, drawPlaywrightHud, drawPlaywrightLight
} from './playwright.js';
import {
  drawHeartPx, pxEllipse, pxEllipseRing, pxLine, pxRect, pxStrokeRect, pxText, pxTextWidth, pxTri
} from './pixels.js';

const SLASH_PIVOT_X = {
  snipLight: 9,
  snipFinisher: 9,
  rigCard: 5,
  vonFist: 6,
  vonMantleFist: 5
};

const RND_SCALE = 2;
const RND_HUD_W = WORLD_W * RND_SCALE;
const RND_HUD_H = (WORLD_H + HUD_BAND) * RND_SCALE;
const RND_HUD_FONT = 'ui-monospace, Consolas, "Courier New", monospace';

function rndHudText(ctx, str, x, y, fill = '#f2e5c6', size = 10, align = 'left', outline = '#0b0710') {
  const s = String(str);
  ctx.font = `700 ${size}px ${RND_HUD_FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (outline) {
    ctx.fillStyle = outline;
    ctx.fillText(s, rx - 1, ry);
    ctx.fillText(s, rx + 1, ry);
    ctx.fillText(s, rx, ry - 1);
    ctx.fillText(s, rx, ry + 1);
  }
  ctx.fillStyle = fill;
  ctx.fillText(s, rx, ry);
  ctx.textAlign = 'left';
}

function rndHudTextWidth(ctx, str, size = 10) {
  ctx.font = `700 ${size}px ${RND_HUD_FONT}`;
  return Math.ceil(ctx.measureText(String(str)).width);
}

// The same "2Q" keycap as the menus, for the canvas HUD. Returns its width.
function rndKeyCapWidth(ctx, num, key) {
  return rndHudTextWidth(ctx, num, 11) + (key === 'RMB' || key === 'LMB' ? 11 + rndHudTextWidth(ctx, key[0], 11) : rndHudTextWidth(ctx, key, 11)) + 9;
}

function rndKeyCap(ctx, x, y, num, key, col) {
  const w = rndKeyCapWidth(ctx, num, key);
  pxRect(ctx, x, y, w, 15, '#140d17');
  pxStrokeRect(ctx, x, y, w, 15, col);
  pxRect(ctx, x, y + 15, w, 2, col);
  rndHudText(ctx, num, x + 4, y + 2, col, 11, 'left', null);
  const kx = x + 5 + rndHudTextWidth(ctx, num, 11);
  if (key === 'RMB' || key === 'LMB') {
    // a mouse with the pressed button lit white, then L or R so the two never look alike
    pxRect(ctx, kx + 2, y + 2, 5, 1, col); pxRect(ctx, kx + 2, y + 13, 5, 1, col);
    pxRect(ctx, kx, y + 4, 1, 8, col); pxRect(ctx, kx + 8, y + 4, 1, 8, col);
    pxRect(ctx, kx + 1, y + 3, 1, 1, col); pxRect(ctx, kx + 7, y + 3, 1, 1, col);
    pxRect(ctx, kx + 1, y + 12, 1, 1, col); pxRect(ctx, kx + 7, y + 12, 1, 1, col);
    if (key === 'RMB') { pxRect(ctx, kx + 4, y + 3, 3, 5, '#ffffff'); pxRect(ctx, kx + 7, y + 4, 1, 4, '#ffffff'); }
    else { pxRect(ctx, kx + 2, y + 3, 3, 5, '#ffffff'); pxRect(ctx, kx + 1, y + 4, 1, 4, '#ffffff'); }
    pxRect(ctx, kx + 1, y + 7, 7, 1, col);
    rndHudText(ctx, key[0], kx + 11, y + 2, col, 11, 'left', null);
  } else {
    rndHudText(ctx, key, kx, y + 2, col, 11, 'left', null);
  }
  return w;
}

function rndDrawHeart2x(ctx, x, y, filled, col = '#e8432e') {
  const rows = ['.r.r.', 'rrrrr', 'rrwrr', '.rrr.', '..r..'];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < 5; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      ctx.fillStyle = filled ? (ch === 'w' ? '#fff0e6' : col) : '#2e202c';
      ctx.fillRect(Math.round(x + c * 2), Math.round(y + r * 2), 2, 2);
    }
  }
}

function rndCornerBrackets(ctx, x, y, r, col, solid) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rr = Math.round(r);
  if (solid) {
    // 3px solid corner brackets (active persona can trigger NOW!)
    pxRect(ctx, rx - rr, ry - rr, 3, 1, col);
    pxRect(ctx, rx - rr, ry - rr, 1, 3, col);
    pxRect(ctx, rx + rr - 2, ry - rr, 3, 1, col);
    pxRect(ctx, rx + rr, ry - rr, 1, 3, col);
    pxRect(ctx, rx - rr, ry + rr, 3, 1, col);
    pxRect(ctx, rx - rr, ry + rr - 2, 1, 3, col);
    pxRect(ctx, rx + rr - 2, ry + rr, 3, 1, col);
    pxRect(ctx, rx + rr, ry + rr - 2, 1, 3, col);
  } else {
    // 2px corner dots (benched persona can trigger after swap!)
    pxRect(ctx, rx - rr, ry - rr, 2, 1, col);
    pxRect(ctx, rx + rr - 1, ry - rr, 2, 1, col);
    pxRect(ctx, rx - rr, ry + rr, 2, 1, col);
    pxRect(ctx, rx + rr - 1, ry + rr, 2, 1, col);
  }
}

// The hero is drawn under art size, feet planted on the same spot.
const PLAYER_SCALE = 0.8;

function drawPadlock(ctx, x, y, col) {
  pxRect(ctx, x + 1, y, 7, 2, col);
  pxRect(ctx, x + 1, y + 2, 2, 3, col);
  pxRect(ctx, x + 6, y + 2, 2, 3, col);
  pxRect(ctx, x - 1, y + 5, 11, 8, PAL.ink);
  pxRect(ctx, x, y + 6, 9, 6, col);
  pxRect(ctx, x + 4, y + 8, 1, 2, PAL.ink);
}

export class GameRenderer {
  constructor(canvas, sprites) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.sprites = sprites;
    this.debug = false;
  }

  toggleDebug() {
    this.debug = !this.debug;
    return this.debug;
  }

  render(sim, juice, paused = false) {
    const ctx = this.ctx;
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    ctx.scale(RND_SCALE, RND_SCALE);
    if (!paused && !sim.dead && !sim.bossVictory && !(sim.run && sim.run.pendingModal) && juice.shake > 0.1) {
      ctx.translate(
        Math.round((Math.random() - 0.5) * juice.shake * 2),
        Math.round((Math.random() - 0.5) * juice.shake * 2)
      );
    }

    this._drawArena(ctx, sim.time);
    this._drawExits(ctx, sim);
    this._drawDrop(ctx, sim);
    this._drawEffectsUnder(ctx, sim, juice);
    drawPlaywrightFloor(ctx, sim);
    this._drawToysUnder(ctx, sim);
    this._drawTraps(ctx, sim);
    this._drawDice(ctx, sim);
    this._drawDeployTimers(ctx, sim);
    this._drawWeb(ctx, sim);
    this._drawRoses(ctx, sim);
    this._drawAfterimages(ctx, juice);
    this._drawNeedles(ctx, sim, 'ground');

    // Per-entity Y-sorting across pillars, enemies/boss, toys, and player (so boss never clips under pillars!)
    const drawQueue = [];
    for (const b of ARENA.pillars) {
      if (!(b.blocksLOS ?? (b.kind === 'pillar'))) continue;
      drawQueue.push({ y: b.y + b.h, draw: () => this._drawPillar(ctx, b) });
    }
    const toys = sim.toys || [];
    for (let i = 0; i < toys.length; i++) {
      const toy = toys[i];
      if (!toy || (toy.kind === 'sandbag' && toy.state === 'reset')) continue;
      drawQueue.push({ y: toy.y + 5, draw: () => this._drawToyBody(ctx, sim, toy) });
    }
    for (const e of sim.enemies) {
      drawQueue.push({ y: e.y + e.r, draw: () => this._drawSingleEnemy(ctx, sim, e) });
    }
    if (sim.furyClone) drawQueue.push({ y: sim.furyClone.y + 8, draw: () => drawFuryClone(this, ctx, sim, PLAYER_SCALE) });
    drawQueue.push({
      y: sim.player.y + 8,
      draw: () => {
        this._drawNeedles(ctx, sim, 'mantleBack');
        this._drawPlayer(ctx, sim);
        this._drawVonFlames(ctx, sim);
        this._drawNeedles(ctx, sim, 'mantleFront');
      }
    });
    drawFuryStage(ctx, sim);
    drawQueue.sort((a, b) => a.y - b.y);
    for (let i = 0; i < drawQueue.length; i++) drawQueue[i].draw();
    this._drawAimAids(ctx, sim);
    this._drawBuffs(ctx, sim);

    // Subtle behind-pillar boss silhouette outline so the critic stays readable behind cover
    const boss = sim.getBoss();
    if (boss) {
      for (const b of ARENA.pillars) {
        if (!(b.blocksLOS ?? (b.kind === 'pillar'))) continue;
        if (boss.y + boss.r < b.y + b.h &&
            boss.x + boss.r > b.x && boss.x - boss.r < b.x + b.w &&
            boss.y + boss.r > b.y - 12 && boss.y - boss.r < b.y + b.h) {
          pxEllipseRing(ctx, boss.x, boss.y, boss.r, boss.r, boss.bossId === 'misscue' ? '#63d8f2' : PAL.brassLight, 2, Math.floor(sim.time * 10));
          break;
        }
      }
    }

    drawPlaywrightLight(ctx, sim); // dark house, safe ring, beam walls: over bodies, under bullets
    this._drawSlugs(ctx, sim);
    this._drawComboBrackets(ctx, sim);
    this._drawEffectsOver(ctx, sim, juice);
    // Enemy bullets drawn LAST so nothing hides lethal shots!
    this._drawBossFall(ctx, sim);
    drawPlaywrightCurtain(ctx, sim);
    drawFuryFists(this, ctx, sim);
    drawDeck(ctx, sim);
    drawPattern(ctx, sim);
    drawComboReady(ctx, sim);
    drawHouseRule(ctx, sim);
    this._drawEnemyBullets(ctx, sim);

    if (this.debug) this._drawDebugOverlay(ctx, sim);
    // Unshaken native 640x384 floats & HUD drawn AFTER ctx.restore()!
    ctx.restore();
    ctx.imageSmoothingEnabled = false;
    pxRect(ctx, 0, WORLD_H * RND_SCALE, RND_HUD_W, HUD_BAND * RND_SCALE, PAL.ink);
    pxRect(ctx, 0, WORLD_H * RND_SCALE, RND_HUD_W, 2, '#3a2335');
    this._drawComboDamage(ctx, sim);
    this._drawFloatsHiRes(ctx, juice, sim);
    this._drawHitFlash(ctx, sim);
    if (!sim.dead && !(sim.run && sim.run.pendingModal)) this._drawPrompts(ctx, sim);
    this._drawHud(ctx, sim);
    this._drawStatus(ctx, sim);
    this._drawCheer(ctx, sim);
    this._drawShotsOnTop(ctx, sim);
    if (sim.shotIntro && !paused) this._drawShotIntro(ctx, sim);
  }

  // Everything dims except you and the shot being explained, with its path drawn to where it is headed.
  _drawShotIntro(ctx, sim) {
    const { shot: s, accent, label } = sim.shotIntro;
    const p = sim.player;
    const pulse = Math.floor(performance.now() / 260) % 2;
    ctx.save();
    ctx.scale(RND_SCALE, RND_SCALE);
    ctx.fillStyle = 'rgba(6, 3, 10, 0.68)';
    ctx.beginPath();
    ctx.rect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.moveTo(s.x + 17, s.y);
    ctx.arc(s.x, s.y, 17, 0, Math.PI * 2);
    ctx.moveTo(p.x + 18, p.y - 4);
    ctx.arc(p.x, p.y - 4, 18, 0, Math.PI * 2);
    ctx.fill('evenodd');
    const d = Math.hypot(s.vx, s.vy) || 1;
    const reach = Math.hypot(p.x - s.x, p.y - s.y);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + (s.vx / d) * reach, s.y + (s.vy / d) * reach);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(s.x, s.y, pulse ? 13 : 10, 0, Math.PI * 2);
    ctx.stroke();
    this._drawEnemyShot(ctx, sim, s);
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#0e0912';
    const ly = s.y < 34 ? s.y + 27 : s.y - 19;
    ctx.strokeText(label, s.x, ly);
    ctx.fillStyle = accent;
    ctx.fillText(label, s.x, ly);
    ctx.restore();
  }

  // Frenzy and locked swaps change how you should play right now, so they get said loudly:
  // a banner with its clock, a tint on the screen edge, and a frame on the persona tabs.
  _drawCheer(ctx, sim) {
    const c = sim.cheer;
    if (!c || c.t > 1.3 || sim.dead || (sim.run && sim.run.pendingModal)) return;
    const cols = [c.col, '#ffcb47', '#ffffff', '#5ee0a8', '#ff3d9a'];
    ctx.save();
    // paper confetti out of the spot it happened
    ctx.globalAlpha = Math.max(0, Math.min(1, (1.3 - c.t) * 2.5));
    for (let i = 0; i < 46; i++) {
      const a = i * 2.39996;
      const v = 60 + ((i * 53) % 130);
      const x = c.x * RND_SCALE + Math.cos(a) * v * c.t;
      const y = c.y * RND_SCALE + Math.sin(a) * v * c.t - 90 * c.t + 170 * c.t * c.t;
      const flip = Math.floor(c.t * 14 + i) % 2;
      pxRect(ctx, x, y, flip ? 5 : 2, flip ? 2 : 5, cols[i % cols.length]);
    }
    // its name, small, by your character
    const p = sim.player;
    rndHudText(ctx, c.name, p.x * RND_SCALE, p.y * RND_SCALE - 66 - Math.min(8, c.t * 30), c.t < 0.2 ? '#ffffff' : c.col, 12, 'center', PAL.ink);
    ctx.restore();
  }

  _drawStatus(ctx, sim) {
    const p = sim.player;
    if (sim.dead || sim.dyingTimer > 0 || (sim.run && sim.run.pendingModal)) return;
    const pulse = 0.5 + 0.5 * Math.sin(sim.time * 10);
    const rows = [];
    if (sim.inFrenzy()) {
      rows.push({ label: 'FRENZY!', col: '#ffcb47', frac: p.frenzyTimer / FRENZY_SECONDS });
      // a pulsing gold rim just inside the walls, where the eye already is
      const bd = ARENA.bounds;
      const x0 = bd.x * RND_SCALE, y0 = bd.y * RND_SCALE, bw = bd.w * RND_SCALE, bh = bd.h * RND_SCALE;
      ctx.save();
      ctx.fillStyle = '#ffcb47';
      for (let i = 0; i < 4; i++) { // soft bands, strongest at the rim
        const d = i * 5;
        ctx.globalAlpha = (0.55 - i * 0.13) * (0.7 + 0.3 * pulse);
        ctx.fillRect(x0 + d, y0 + d, bw - d * 2, 5);
        ctx.fillRect(x0 + d, y0 + bh - d - 5, bw - d * 2, 5);
        ctx.fillRect(x0 + d, y0 + d + 5, 5, bh - d * 2 - 10);
        ctx.fillRect(x0 + bw - d - 5, y0 + d + 5, 5, bh - d * 2 - 10);
      }
      ctx.restore();
    }
    if (p.swapLocked) {
      const c = sim.curse;
      const left = c?.on ? Math.max(0, 1 - (c.t - CURSE_WARN) / c.dur) : 1;
      rows.push({ label: c?.kind === 'typecast' ? 'TYPECAST: NO SWAP' : 'NO SWAP', col: '#ff6cb4', frac: left, lock: true });
      pxStrokeRect(ctx, RND_HUD_W / 2 - 108, 4, 218, 48, pulse > 0.5 ? '#ff6cb4' : '#ffffff');
      pxStrokeRect(ctx, RND_HUD_W / 2 - 107, 5, 216, 46, '#ff6cb4');
    }
    else if (sim.curse) { // the warning, in the same place as the lock it turns into
      const c = sim.curse;
      rows.push({ label: c.kind === 'typecast' ? `TYPECAST: ${PERSONAS[c.who].name} NEXT` : 'NO SWAP COMING', col: '#ff6cb4', frac: c.t / CURSE_WARN, lock: true });
    }
    let y = sim.stageBanner?.text ? 146 : 92; // never on top of a stage banner
    for (const row of rows) {
      const tw = rndHudTextWidth(ctx, row.label, 16);
      const w = Math.max(120, tw + (row.lock ? 44 : 24));
      const x = Math.round(RND_HUD_W / 2 - w / 2);
      pxRect(ctx, x, y, w, 28, PAL.ink);
      pxStrokeRect(ctx, x, y, w, 28, row.col);
      rndHudText(ctx, row.label, RND_HUD_W / 2 + (row.lock ? 8 : 0), y + 4, pulse > 0.75 ? '#ffffff' : row.col, 16, 'center', null);
      if (row.lock) drawPadlock(ctx, x + 8, y + 5, row.col);
      pxRect(ctx, x + 4, y + 22, Math.round((w - 8) * Math.max(0, Math.min(1, row.frac))), 3, row.col);
      y += 32;
    }
  }

  // Red screen edge when you take a hit; fades over 0.45s, wider for 2-heart hits
  _drawHitFlash(ctx, sim) {
    const p = sim.player;
    if (!(p.hitFx > 0) || sim.dead || sim.dyingTimer > 0) return;
    const w = ctx.canvas.width;
    const h = ctx.canvas.height;
    const k = p.hitFx / 0.45;
    const depth = p.hitDmg > 1 ? 72 : 52;
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const t = Math.round(depth * (1 - i / 4));
      ctx.fillStyle = `rgba(232,40,30,${(0.24 * k).toFixed(3)})`;
      ctx.fillRect(0, 0, w, t);
      ctx.fillRect(0, h - t, w, t);
      ctx.fillRect(0, t, t, h - 2 * t);
      ctx.fillRect(w - t, t, t, h - 2 * t);
    }
    ctx.restore();
  }

  _drawArena(ctx, t) {
    const env = this.sprites.getEnv(ARENA);
    ctx.drawImage(env.floorCanvas, 0, 0);

    const flIdx = Math.floor(t * 6) % env.firelightFrames.length;
    const flCanvas = env.firelightFrames[flIdx];
    for (const br of ARENA.braziers) {
      ctx.drawImage(flCanvas, Math.round(br.x - 36), Math.round(br.y - 18));
    }

    for (const b of ARENA.pillars) {
      if ((b.sprite || b.kind) !== 'pedestal') continue;
      pxEllipse(ctx, b.x + b.w / 2, b.y + b.h + 1, b.w / 2 + 2, 3, 'rgba(8,4,10,0.58)');
      ctx.drawImage(env.pedestalSprite, Math.round(b.x - 1), Math.round(b.y + b.h - env.pedestalSprite.height));
    }

    ARENA.braziers.forEach((br, idx) => {
      const fIdx = (Math.floor(t * 8) + idx) % env.brazierFrames.length;
      ctx.drawImage(env.brazierFrames[fIdx], Math.round(br.x - 8), Math.round(br.y - 19));
    });
  }

  _drawPillar(ctx, b) {
    const spr = this.sprites.getEnv(ARENA).pillarSprite;
    pxEllipse(ctx, b.x + b.w / 2, b.y + b.h + 1, b.w / 2 + 2, 3, 'rgba(8,4,10,0.58)');
    ctx.drawImage(spr, Math.round(b.x - 1), Math.round(b.y + b.h - spr.height));
  }

  _drawEffectsUnder(ctx, sim, juice) {
    const frc = this.sprites.fracture;

    // Floor tape X marks for Miss Cue's Prompt Corner (next mark pulses gold!)
    const bossUnder = sim.getBoss();
    if (ARENA.marks) {
      for (let i = 0; i < ARENA.marks.length; i++) {
        const [mx, my] = ARENA.marks[i];
        const isNext = bossUnder && bossUnder.bossId === 'misscue' && bossUnder.nextMarkIdx === i;
        const c = isNext ? PAL.brassLight : '#5a7c99';
        pxLine(ctx, mx - 5, my - 4, mx + 5, my + 4, c, 1);
        pxLine(ctx, mx + 5, my - 4, mx - 5, my + 4, c, 1);
        if (isNext) {
          pxRect(ctx, mx - 1, my - 1, 3, 3, '#63d8f2');
          pxEllipseRing(ctx, mx, my, 9 + Math.round(Math.sin(sim.time * 10)), 7, PAL.brassLight, 2, Math.floor(sim.time * 12));
          const armed = sim.traps.some((t) => Math.hypot(t.x - mx, t.y - my) < 16);
          if (isPersonaUnlocked(sim.prog, 'rig') && !(bossUnder.offBookCd > 0) && !armed) {
            ctx.save();
            ctx.globalAlpha = 0.55;
            pxEllipseRing(ctx, mx, my - 13, 5, 4, '#5ee0a8');
            pxRect(ctx, mx - 1, my - 14, 3, 3, '#5ee0a8');
            pxRect(ctx, mx, my - 20, 1, 3, '#5ee0a8');
            ctx.restore();
          }
        }
      }
    }

    if (sim.clickMarker) {
      const cm = sim.clickMarker;
      const pct = Math.max(0, Math.min(0.999, 1 - cm.timer / cm.max));
      const f = frc.clickMarker[Math.floor(pct * frc.clickMarker.length)];
      ctx.drawImage(f, Math.round(cm.x - f.width / 2), Math.round(cm.y - f.height / 2));
    }

    for (const c of sim.craters) {
      const pct = Math.max(0, Math.min(0.999, 1 - c.life / c.max));
      const f = frc.slamCrater[Math.floor(pct * frc.slamCrater.length)];
      ctx.drawImage(f, Math.round(c.x - f.width / 2), Math.round(c.y - f.height / 2));
    }

    for (const fis of sim.fissures || []) {
      const a = Math.max(0, fis.life / fis.max);
      ctx.globalAlpha = Math.min(1, a * 1.4);
      const outer = fis.scorched ? '#ff8a3d' : PAL.brassLight;
      const steps = 6;
      let px0 = fis.x0;
      let py0 = fis.y0;
      for (let k = 1; k <= steps; k++) {
        const u = k / steps;
        const j = k < steps ? ((k % 2 === 0 ? 1 : -1) * 3) : 0;
        const ang = Math.atan2(fis.y1 - fis.y0, fis.x1 - fis.x0);
        const nx = -Math.sin(ang);
        const ny = Math.cos(ang);
        const px1 = fis.x0 + (fis.x1 - fis.x0) * u + nx * j;
        const py1 = fis.y0 + (fis.y1 - fis.y0) * u + ny * j;
        pxLine(ctx, px0, py0, px1, py1, PAL.ink, 5);
        pxLine(ctx, px0, py0, px1, py1, outer, 3);
        pxLine(ctx, px0, py0, px1, py1, '#ffffff', 1);
        px0 = px1;
        py0 = py1;
      }
      ctx.globalAlpha = 1;
    }

    if (sim.player.decreeLeap) {
      const dl = sim.player.decreeLeap;
      const k = Math.max(0, Math.min(1, dl.t / dl.dur));
      const col = dl.scorched ? '#ff8a3d' : PAL.brassLight;
      pxEllipseRing(ctx, dl.tx, dl.ty, Math.round(28 * (1 - k * 0.45)), Math.round(18 * (1 - k * 0.45)), col, 2, Math.floor(sim.time * 18));
      pxRect(ctx, dl.tx - 2, dl.ty - 2, 4, 4, col);
    }

    for (const r of sim.roulettes) {
      const f = frc.rouletteRing[Math.floor(sim.time * 14) % frc.rouletteRing.length];
      ctx.drawImage(f, Math.round(r.x - f.width / 2), Math.round(r.y - f.height / 2));
    }

    // Honest Enemy & Boss Telegraphs (true hitbox shape, filling over windup, white counter flash last 0.12s!)
    for (const e of sim.enemies) {
      if (e.telegraph) {
        this._drawBossTelegraph(ctx, e.telegraph, sim.time);
        continue;
      }
      if (e.state !== 'wind') continue;
      const flashWhite = e.stateTimer <= 0.12;
      const dodgeOnly = e.kind === 'brute';
      if (e.kind === 'imp' || e.kind === 'understudy' || e.kind === 'ticketTaker') {
        ctx.save();
        ctx.strokeStyle = flashWhite ? '#ffffff' : PAL.vermilion;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = flashWhite ? 2 : 1;
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.tx, e.ty);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      } else if (e.kind === 'brute' || e.kind === 'usher') {
        const reach = e.kind === 'brute' ? 35 : 26;
        const prog = Math.max(0, Math.min(1, 1 - e.stateTimer / (e.kind === 'brute' ? 0.58 : 0.55)));
        ctx.save();
        ctx.fillStyle = dodgeOnly ? 'rgba(168,85,247,0.3)' : (flashWhite ? 'rgba(255,255,255,0.42)' : 'rgba(232,67,46,0.22)');
        ctx.beginPath();
        ctx.arc(e.x, e.y, reach, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = dodgeOnly ? 'rgba(168,85,247,0.38)' : (flashWhite ? 'rgba(255,255,255,0.35)' : 'rgba(232,67,46,0.28)');
        ctx.beginPath();
        ctx.arc(e.x, e.y, Math.max(2, reach * prog), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        pxEllipseRing(ctx, e.x, e.y, reach, reach, dodgeOnly ? '#c77dff' : (flashWhite ? '#ffffff' : PAL.vermilion));
      } else {
        pxEllipseRing(ctx, e.x, e.y, e.r + 5, e.r + 3, flashWhite ? '#ffffff' : PAL.vermilion, 2, Math.floor(sim.time * 12));
      }
    }

    for (const m of juice.splatMarks) {
      ctx.globalAlpha = m.life / m.max;
      pxEllipse(ctx, m.x, m.y, 6, 4, PAL.brass);
      pxEllipse(ctx, m.x + m.nx * 2, m.y + m.ny * 2, 3, 2, PAL.parchment);
    }
    ctx.globalAlpha = 1;

    for (const r of juice.rings) {
      const pct = 1 - r.life / r.max;
      ctx.globalAlpha = Math.max(0.15, r.life / r.max);
      const rad = Math.max(4, Math.round(r.maxR * (0.28 + pct * 0.78)));
      pxEllipseRing(ctx, r.x, r.y, rad, Math.round(rad * 0.75), r.col);
    }
    ctx.globalAlpha = 1;

    // Dramatic theatrical Wave Spawn Spotlight Portals + Trapdoors + Rising Silhouettes
    const pendingSpawns = sim.pendingSpawns || [];
    for (let i = 0; i < pendingSpawns.length; i++) {
      const sp = pendingSpawns[i];
      if (!sp) continue;
      const sx = Math.round(sp.x);
      const sy = Math.round(sp.y);
      const rem = Math.max(0, sp.timer ?? 0);
      const max = Math.max(0.01, sp.max ?? sp.maxTimer ?? sp.delay ?? 1.55);
      const frac = Math.max(0, Math.min(1, rem / max));
      const prog = 1 - frac;
      const pulse = Math.floor(sim.time * 14 + i) % 2 === 0;
      const col = pulse ? (PAL.payoffGold || PAL.brassLight) : PAL.magenta;

      // Vertical descending stage spotlight beam
      const topY = ARENA.bounds.y;
      const beamHalf = Math.round(8 + (1 - prog) * 7);
      ctx.save();
      ctx.globalAlpha = 0.14 + prog * 0.22;
      ctx.fillStyle = pulse ? '#ffcb47' : '#ff3d9a';
      ctx.beginPath();
      ctx.moveTo(sx - 4, topY);
      ctx.lineTo(sx + 4, topY);
      ctx.lineTo(sx + beamHalf, sy + 4);
      ctx.lineTo(sx - beamHalf, sy + 4);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 0.35 + prog * 0.3;
      pxLine(ctx, sx, topY, sx, sy, '#fff7d6', 1);
      ctx.restore();

      // Open trapdoor pit + pulsing double brass/magenta rings
      pxEllipse(ctx, sx, sy + 1, 13, 9, '#08040c');
      pxEllipseRing(ctx, sx, sy + 1, 14, 10, col, 2, Math.floor(sim.time * 12));
      const shrinkR = Math.max(3, Math.round(13 * frac));
      pxEllipseRing(ctx, sx, sy + 1, shrinkR, Math.max(2, Math.round(9 * frac)), pulse ? PAL.magenta : PAL.brassLight);
      for (let k = 0; k < 4; k++) {
        const a = sim.time * 8 + k * (Math.PI / 2);
        pxRect(ctx, sx + Math.cos(a) * 14 - 1, sy + 1 + Math.sin(a) * 10 - 1, 2, 2, '#ffffff');
      }

      // Rising silhouette emerging during the last 35% before spawn
      if (frac < 0.35) {
        const rise = (0.35 - frac) / 0.35;
        const h = Math.max(4, Math.round(14 * rise));
        const bodyY = sy + 2 - h;
        pxRect(ctx, sx - 5, bodyY, 10, h, PAL.ink);
        pxRect(ctx, sx - 4, bodyY + 1, 8, Math.max(2, h - 2), pulse ? '#fff7d6' : PAL.magenta);
      }

      // Progress bar filling bright gold -> white as enemy arrives
      pxRect(ctx, sx - 9, sy + 11, 18, 3, PAL.ink);
      const fillW = Math.round(16 * prog);
      if (fillW > 0) pxRect(ctx, sx - 8, sy + 12, fillW, 1, frac < 0.25 ? '#ffffff' : col);
    }
  }

  _drawToysUnder(ctx, sim) {
    const toys = sim.toys || [];
    for (let i = 0; i < toys.length; i++) {
      const toy = toys[i];
      if (!toy) continue;
      const tx = Math.round(toy.x);
      const ty = Math.round(toy.y);
      if (toy.kind === 'flashPot') {
        if (!toy.active) {
          pxEllipseRing(ctx, tx, ty, 6, 4, PAL.charcoalLight, 2, 0);
          pxEllipse(ctx, tx, ty, 4, 2, PAL.wallDeep);
          pxRect(ctx, tx - 3, ty - 2, 6, 3, PAL.brassDeep);
        }
      } else if (toy.kind === 'sandbag') {
        if (toy.state === 'reset') {
          ctx.globalAlpha = 0.32;
          pxEllipseRing(ctx, tx, ty, 6, 4, PAL.parchmentSh, 2, 0);
          ctx.globalAlpha = 1;
        } else if (toy.state === 'hanging') {
          pxEllipse(ctx, tx, ty, 8, 4, 'rgba(6,3,12,0.44)');
          pxEllipseRing(ctx, tx, ty, 7, 4, PAL.brassDark, 2, Math.floor(sim.time * 4));
        } else if (toy.state === 'falling') {
          const maxFall = Math.max(0.01, toy.fallMax ?? toy.maxFall ?? 0.35);
          const prog = toy.fallProgress != null
            ? Math.max(0, Math.min(1, toy.fallProgress))
            : Math.max(0, Math.min(1, 1 - (toy.fallTimer ?? toy.timer ?? 0) / maxFall));
          const flash = prog >= 0.78 && Math.floor(sim.time * 18) % 2 === 0;
          ctx.globalAlpha = 0.2;
          pxEllipse(ctx, tx, ty, 30, 30, flash ? '#ffffff' : PAL.vermilion);
          ctx.globalAlpha = 0.28;
          const fillR = Math.max(2, Math.round(30 * prog));
          pxEllipse(ctx, tx, ty, fillR, fillR, flash ? '#ffffff' : PAL.vermilion);
          ctx.globalAlpha = 1;
          pxEllipseRing(ctx, tx, ty, 30, 30, flash ? '#ffffff' : PAL.vermilion);
        } else if (toy.state === 'swinging') {
          pxEllipse(ctx, tx, ty + 5, 7, 3, 'rgba(6,3,12,0.48)');
        }
      }
    }
  }

  _drawToyBody(ctx, sim, toy) {
    const tx = Math.round(toy.x);
    const ty = Math.round(toy.y);
    if (toy.kind === 'flashPot') {
      if (!toy.active) return;
      pxEllipse(ctx, tx, ty + 4, 7, 3, 'rgba(6,3,12,0.52)');
      pxRect(ctx, tx - 5, ty + 1, 2, 4, PAL.charcoal);
      pxRect(ctx, tx + 3, ty + 1, 2, 4, PAL.charcoal);
      pxRect(ctx, tx - 1, ty + 2, 2, 3, PAL.charcoal);
      pxEllipse(ctx, tx, ty - 1, 6, 4, PAL.ink);
      pxEllipse(ctx, tx, ty - 1, 5, 3, PAL.brassDark);
      pxEllipse(ctx, tx, ty - 2, 4, 2, PAL.brass);
      pxRect(ctx, tx - 2, ty - 3, 4, 1, PAL.parchmentHi);
      pxRect(ctx, tx - 1, ty - 4, 2, 1, PAL.parchment);
      if (toy.fuseTimer > 0) {
        const sparkWhite = Math.floor(sim.time * 22) % 2 === 0;
        const sc = sparkWhite ? '#ffffff' : PAL.vermilion;
        pxRect(ctx, tx - 1, ty - 7, 3, 1, sc);
        pxRect(ctx, tx, ty - 8, 1, 3, sc);
        const fMax = Math.max(0.01, toy.fuseMax ?? toy.maxFuse ?? 1.0);
        const pct = Math.max(0, Math.min(1, toy.fuseTimer / fMax));
        pxRect(ctx, tx - 7, ty - 12, 14, 2, PAL.ink);
        pxRect(ctx, tx - 7, ty - 12, Math.max(1, Math.round(14 * pct)), 2, sparkWhite ? PAL.brassLight : PAL.vermilion);
      }
    } else if (toy.kind === 'sandbag') {
      const ropeTop = Math.max(0, ARENA.bounds.y - 16);
      if (toy.state === 'hanging') {
        const sy = ty - 16;
        pxRect(ctx, tx, ropeTop, 1, Math.max(2, sy - 5 - ropeTop), PAL.brassDark);
        pxEllipse(ctx, tx, sy, 6, 5, PAL.ink);
        pxEllipse(ctx, tx, sy, 5, 4, PAL.parchmentSh);
        pxRect(ctx, tx - 3, sy - 2, 5, 3, PAL.parchment);
        pxRect(ctx, tx - 3, sy - 5, 6, 2, PAL.brassDark);
        pxRect(ctx, tx - 2, sy - 5, 4, 1, PAL.brass);
      } else if (toy.state === 'falling') {
        const maxFall = Math.max(0.01, toy.fallMax ?? toy.maxFall ?? 0.45);
        const prog = toy.fallProgress != null
          ? Math.max(0, Math.min(1, toy.fallProgress))
          : Math.max(0, Math.min(1, 1 - (toy.fallTimer ?? 0) / maxFall));
        const sy = Math.round(ty - 16 * (1 - prog));
        pxRect(ctx, tx, ropeTop, 1, Math.max(2, sy - 5 - ropeTop), PAL.brassDark);
        pxEllipse(ctx, tx, sy, 6, 5, PAL.ink);
        pxEllipse(ctx, tx, sy, 5, 4, PAL.parchmentSh);
        pxRect(ctx, tx - 3, sy - 2, 5, 3, PAL.parchment);
        pxRect(ctx, tx - 3, sy - 5, 6, 2, PAL.brassDark);
        pxRect(ctx, tx - 2, sy - 5, 4, 1, PAL.brass);
      } else if (toy.state === 'swinging') {
        const vx = toy.swingVx ?? toy.vx ?? 0;
        const vy = toy.swingVy ?? toy.vy ?? 0;
        const spd = Math.hypot(vx, vy);
        const dx = spd > 1 ? -vx / spd : -1;
        const dy = spd > 1 ? -vy / spd : 0;
        for (let k = 1; k <= 3; k++) {
          const jitter = Math.round(Math.sin(sim.time * 24 + k * 2) * 2);
          pxRect(ctx, tx + dx * (k * 5) + jitter, ty + dy * (k * 5) + (k % 2 === 0 ? -2 : 2), k === 1 ? 3 : 2, k === 1 ? 2 : 1, k === 1 ? PAL.brassLight : PAL.brass);
        }
        if (toy.anchorX != null && toy.anchorY != null) {
          pxLine(ctx, Math.round(toy.anchorX), Math.round(toy.anchorY), tx, ty - 4, PAL.brassDark, 1);
        }
        pxEllipse(ctx, tx, ty, 6, 5, PAL.ink);
        pxEllipse(ctx, tx, ty, 5, 4, PAL.parchmentSh);
        pxRect(ctx, tx - 3, ty - 2, 5, 3, PAL.parchment);
        pxRect(ctx, tx - 3, ty - 5, 6, 2, PAL.brassDark);
        pxRect(ctx, tx - 2, ty - 5, 4, 1, PAL.brass);
      }
    }
  }

  _drawBossTelegraph(ctx, tg, t) {
    ctx.save();
    if (tg.kind === 'half') {
      const blink = Math.floor(t * (6 + 14 * tg.progress)) % 2;
      if (tg.firing) {
        pxRect(ctx, tg.x, tg.y, tg.w, tg.h, 'rgba(255,246,229,0.82)');
        for (let y = tg.y + 4; y < tg.y + tg.h; y += 14) {
          pxRect(ctx, tg.x, y, tg.w, 6, '#ff3b3b');
          pxRect(ctx, tg.x, y + 2, tg.w, 2, '#ffffff');
        }
      } else {
        pxRect(ctx, tg.x, tg.y, tg.w, tg.h, `rgba(255,40,40,${(0.16 + 0.3 * tg.progress + (blink ? 0.1 : 0)).toFixed(2)})`);
        // hazard stripes rising with the charge
        const fill = Math.round(tg.h * tg.progress);
        for (let i = -tg.h; i < tg.w; i += 16) {
          for (let k = 0; k < fill; k += 2) {
            const x = tg.x + i + k;
            if (x >= tg.x && x < tg.x + tg.w - 4) pxRect(ctx, x, tg.y + tg.h - fill + k, 4, 2, 'rgba(255,190,60,0.45)');
          }
        }
        const edge = blink ? '#ffffff' : '#ff3b3b';
        pxRect(ctx, tg.x, tg.y, tg.w, 3, edge); pxRect(ctx, tg.x, tg.y + tg.h - 3, tg.w, 3, edge);
        pxRect(ctx, tg.x, tg.y, 3, tg.h, edge); pxRect(ctx, tg.x + tg.w - 3, tg.y, 3, tg.h, edge);
        // big warning marks and arrows pointing to safety
        const cx = tg.x + tg.w / 2;
        const cy = tg.y + tg.h / 2;
        pxRect(ctx, cx - 4, cy - 22, 9, 28, PAL.ink); pxRect(ctx, cx - 4, cy + 10, 9, 9, PAL.ink);
        pxRect(ctx, cx - 2, cy - 20, 5, 24, edge); pxRect(ctx, cx - 2, cy + 12, 5, 5, edge);
        const dir = -tg.side;
        for (const oy of [-44, 44]) {
          for (let n = 0; n < 3; n++) {
            const ax = cx + dir * (n * 14 - 14 + ((t * 40) % 14));
            pxLine(ctx, ax - dir * 5, cy + oy - 7, ax + dir * 3, cy + oy, '#ffffff', 2);
            pxLine(ctx, ax - dir * 5, cy + oy + 7, ax + dir * 3, cy + oy, '#ffffff', 2);
          }
        }
        // she gathers the light
        for (let i = 0; i < 6; i++) {
          const a = t * 7 + i;
          const r = 30 * (1 - ((t * 2 + i / 6) % 1));
          pxRect(ctx, tg.fromX + Math.cos(a) * r - 1, tg.fromY + Math.sin(a) * r - 1, 3, 3, '#ffcb47');
        }
        pxLine(ctx, tg.fromX, tg.fromY, tg.x + (tg.side < 0 ? tg.w : 0), tg.y + tg.h / 2, '#ffcb47', 1);
      }
      ctx.restore();
      return;
    }
    if (tg.kind === 'circle') {
      ctx.fillStyle = tg.flash ? 'rgba(255,255,255,0.42)' : 'rgba(232,67,46,0.2)';
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, tg.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tg.flash ? 'rgba(255,255,255,0.3)' : 'rgba(232,67,46,0.26)';
      ctx.beginPath();
      ctx.arc(tg.x, tg.y, Math.max(3, tg.r * tg.progress), 0, Math.PI * 2);
      ctx.fill();
      pxEllipseRing(ctx, tg.x, tg.y, tg.r, tg.r, tg.flash ? '#ffffff' : PAL.vermilion);
    } else if (tg.kind === 'fan') {
      ctx.fillStyle = tg.flash ? 'rgba(255,255,255,0.28)' : 'rgba(232,67,46,0.18)';
      ctx.beginPath();
      ctx.moveTo(tg.x, tg.y);
      ctx.arc(tg.x, tg.y, tg.range * (0.4 + tg.progress * 0.6), tg.angle - tg.spread, tg.angle + tg.spread);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = tg.flash ? '#ffffff' : PAL.vermilion;
      ctx.stroke();
      if (tg.first) {
        ctx.setLineDash([3, 4]);
        for (let k = -1.5; k <= 1.5; k++) {
          const a = tg.angle + k * 0.22;
          ctx.beginPath();
          ctx.moveTo(tg.x, tg.y);
          ctx.lineTo(tg.x + Math.cos(a) * 130, tg.y + Math.sin(a) * 130);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        pxRect(ctx, tg.x - 2, tg.y - 27, 4, 9, '#ffcb47');
        pxRect(ctx, tg.x - 2, tg.y - 16, 4, 3, '#ffcb47');
      }
    } else if (tg.kind === 'ring') {
      pxEllipseRing(ctx, tg.x, tg.y, tg.r * (0.35 + tg.progress * 0.65), tg.r * (0.35 + tg.progress * 0.65), tg.flash ? '#ffffff' : PAL.vermilion);
    } else if (tg.kind === 'beam') {
      // Turns mint-green when blocked by a pillar so cover counterplay reads instantly!
      const col = tg.blocked ? PAL.mint : (tg.flash ? '#ffffff' : PAL.vermilion);
      ctx.strokeStyle = col;
      ctx.setLineDash(tg.blocked ? [2, 2] : [4, 2]);
      ctx.lineWidth = Math.sin(t * 24) > 0 || tg.flash ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(tg.x0, tg.y0);
      ctx.lineTo(tg.x1, tg.y1);
      ctx.stroke();
      ctx.setLineDash([]);
      pxRect(ctx, tg.x1 - 2, tg.y1 - 2, 4, 4, col);
      if (!tg.blocked) {
        const k = Math.max(0, Math.min(1, tg.progress));
        const hx = tg.x0 + (tg.x1 - tg.x0) * k;
        const hy = tg.y0 + (tg.y1 - tg.y0) * k;
        // lane widens and the core advances as it charges
        ctx.globalAlpha = 0.14 + 0.3 * k;
        ctx.strokeStyle = PAL.vermilion;
        ctx.lineWidth = 2 + 8 * k;
        ctx.beginPath(); ctx.moveTo(tg.x0, tg.y0); ctx.lineTo(tg.x1, tg.y1); ctx.stroke();
        ctx.globalAlpha = 1;
        const hot = tg.flash ? '#ffffff' : (k > 0.75 ? '#ffcb47' : PAL.vermilion);
        ctx.strokeStyle = hot;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(tg.x0, tg.y0); ctx.lineTo(hx, hy); ctx.stroke();
        pxRect(ctx, hx - 3, hy - 3, 6, 6, hot);
        const r = 6 + 14 * (1 - k);
        pxEllipseRing(ctx, tg.x1, tg.y1, r, r, hot);
      }
      // charge meter over the caster
      pxRect(ctx, tg.x0 - 13, tg.y0 - 26, 26, 5, PAL.ink);
      pxRect(ctx, tg.x0 - 12, tg.y0 - 25, Math.round(24 * Math.max(0, Math.min(1, tg.progress))), 3, tg.blocked ? PAL.mint : (tg.progress > 0.75 ? '#ffcb47' : PAL.vermilion));
    } else if (tg.kind === 'lunge') {
      ctx.translate(tg.x, tg.y);
      ctx.rotate(tg.angle);
      ctx.fillStyle = tg.flash ? 'rgba(255,255,255,0.38)' : 'rgba(232,67,46,0.2)';
      ctx.fillRect(0, -tg.w / 2, tg.len, tg.w);
      ctx.fillStyle = tg.flash ? 'rgba(255,255,255,0.45)' : 'rgba(232,67,46,0.32)';
      ctx.fillRect(0, -tg.w / 2, tg.len * tg.progress, tg.w);
      ctx.strokeStyle = tg.flash ? '#ffffff' : PAL.vermilion;
      ctx.lineWidth = 1;
      ctx.strokeRect(0.5, -tg.w / 2 + 0.5, tg.len - 1, tg.w - 1);
    } else if (tg.kind === 'wall') {
      const b = ARENA.bounds;
      if (tg.axis === 'north') {
        const slots = tg.slots || 19;
        const stepX = b.w / (slots + 1);
        for (let i = 0; i < slots; i++) {
          if (tg.openSlots && tg.openSlots.has(i)) continue;
          const sx = Math.round(b.x + stepX * (i + 1));
          pxRect(ctx, sx - 2, b.y + 2, 4, 10, tg.flash ? '#ffffff' : PAL.vermilion);
        }
        pxRect(ctx, b.x, b.y + 1, b.w, 2, tg.flash ? '#ffffff' : 'rgba(232,67,46,0.55)');
      } else {
        const stepY = b.h / (tg.slots + 1);
        for (let i = 0; i < tg.slots; i++) {
          if (tg.openSlots && tg.openSlots.has(i)) continue;
          const sy = Math.round(b.y + stepY * (i + 1));
          pxRect(ctx, b.x + b.w - 12, sy - 2, 10, 4, tg.flash ? '#ffffff' : PAL.vermilion);
        }
        pxRect(ctx, b.x + b.w - 3, b.y, 2, b.h, tg.flash ? '#ffffff' : 'rgba(232,67,46,0.55)');
      }
    } else if (tg.kind === 'v_dash') {
      ctx.strokeStyle = tg.flash ? '#ffffff' : PAL.vermilion;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = tg.flash ? 2 : 1;
      ctx.beginPath();
      ctx.moveTo(tg.x0, tg.y0);
      ctx.lineTo(tg.x1, tg.y1);
      ctx.lineTo(tg.x2, tg.y2);
      ctx.stroke();
      ctx.setLineDash([]);
      pxEllipseRing(ctx, tg.x2, tg.y2, 8, 6, tg.flash ? '#ffffff' : PAL.brassLight);
    } else if (tg.kind === 'strike') {
      const col = tg.flash ? '#ffffff' : '#ff3d9a';
      const disc = (r, alpha) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(tg.x, tg.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      disc(tg.r, 0.22);
      disc(Math.max(2, tg.r * tg.progress), tg.flash ? 0.75 : 0.5);
      pxEllipseRing(ctx, tg.x, tg.y, tg.r, tg.r, col);
      pxEllipseRing(ctx, tg.x, tg.y, tg.r - 1, tg.r - 1, col);
      pxLine(ctx, tg.x - 6, tg.y - 5, tg.x + 6, tg.y + 5, '#ffffff', 2);
      pxLine(ctx, tg.x + 6, tg.y - 5, tg.x - 6, tg.y + 5, '#ffffff', 2);
    } else if (tg.kind === 'cuelines') {
      const next = tg.lines.findIndex((l) => !l.done);
      tg.lines.forEach((l, i) => {
        if (l.lit > 0) {
          pxLine(ctx, l.x0, l.y0, l.x1, l.y1, '#ff3d9a', 7);
          pxLine(ctx, l.x0, l.y0, l.x1, l.y1, '#ffffff', 3);
        } else if (!l.done) {
          ctx.save();
          ctx.globalAlpha = i === next ? 0.95 : 0.45;
          pxLine(ctx, l.x0, l.y0, l.x1, l.y1, i === next ? '#ffcb47' : '#ff6cb4', 1);
          ctx.restore();
        }
      });
    } else if (tg.kind === 'suction') {
      const rr = Math.max(12, Math.round(tg.r * (1 - tg.progress)));
      pxEllipseRing(ctx, tg.x, tg.y, rr, Math.round(rr * 0.78), PAL.magenta, 2, Math.floor(t * 16));
      pxEllipseRing(ctx, tg.x, tg.y, Math.max(8, rr - 14), Math.max(6, Math.round((rr - 14) * 0.78)), PAL.brassLight, 2, Math.floor(t * 12));
    }
    ctx.restore();
  }

  _drawTraps(ctx, sim) {
    const trapSets = this.sprites.abilities.traps;
    for (const tr of sim.traps) {
      if (tr.threadTimer > 0) {
        ctx.save();
        ctx.strokeStyle = PAL.magenta;
        ctx.setLineDash([2, 2]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(Math.round(tr.threadX), Math.round(tr.threadY));
        ctx.lineTo(Math.round(tr.x), Math.round(tr.y));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
        pxRect(ctx, tr.threadX - 1, tr.threadY - 1, 2, 2, PAL.magenta);
      }
      let frames = trapSets.armed;
      let fps = 8;
      if (tr.detonateTimer >= 0 || tr.overcharged || tr.flungTimer > 0) {
        frames = trapSets.overcharged;
        fps = 14;
      } else if (tr.armTimer > 0) {
        frames = trapSets.arming;
        fps = 12;
      }
      const f = frames[(Math.floor(sim.time * fps) + tr.id) % frames.length];
      ctx.drawImage(f, Math.round(tr.x - f.width / 2), Math.round(tr.y - f.height / 2));
    }
  }

  // Every deployable wears a small bar that drains until it expires (or rolls, or launches).
  _drawWeb(ctx, sim) {
    const w = sim.web;
    if (!w) return;
    const p = sim.player;
    const reach = Math.min(1, w.t / WEB_SHOOT);
    const ex = w.e ? w.e.x : w.hx;
    const ey = w.e ? w.e.y : w.hy;
    const x = p.x + (ex - p.x) * reach;
    const y = p.y + (ey - p.y) * reach;
    const len = Math.hypot(x - p.x, y - p.y) || 1;
    const nx = -(y - p.y) / len;
    const ny = (x - p.x) / len;
    const sag = w.t < WEB_SHOOT ? 7 : 2; // slack while flying, taut while pulling
    let prev = [null, null];
    for (let i = 0; i <= 6; i++) {
      const k = i / 6;
      const bow = Math.sin(k * Math.PI) * sag;
      const cx = p.x + (x - p.x) * k;
      const cy = p.y + (y - p.y) * k;
      const pair = [[cx + nx * bow, cy + ny * bow], [cx - nx * bow, cy - ny * bow]];
      if (i > 0) for (let s = 0; s < 2; s++) pxLine(ctx, prev[s][0], prev[s][1], pair[s][0], pair[s][1], '#fff6e5', 1);
      if (i > 0 && i < 6) pxLine(ctx, pair[0][0], pair[0][1], pair[1][0], pair[1][1], '#ff6cb4', 1);
      prev = pair;
    }
    // the hooked end
    pxRect(ctx, x - 2, y - 2, 5, 5, '#ff3d9a');
    if (w.e && w.t >= WEB_SHOOT) {
      pxLine(ctx, ex - 9, ey - 6, ex + 9, ey + 6, '#fff6e5', 1);
      pxLine(ctx, ex - 9, ey + 6, ex + 9, ey - 6, '#fff6e5', 1);
    }
  }

  _drawRoses(ctx, sim) {
    for (const r of sim.roses) {
      if (r.life < 0.8 && Math.floor(sim.time * 12) % 2) continue;
      const x = Math.round(r.x); const y = Math.round(r.y);
      pxRect(ctx, x - 1, y - 1, 3, 3, '#e8432e');
      pxRect(ctx, x, y - 2, 1, 1, '#ff8ab8');
      pxRect(ctx, x, y + 2, 1, 3, '#3f9a5a');
    }
  }

  // The next key to press, over whatever is set up, with the time left on it. Drawn in HUD space.
  _drawPrompts(ctx, sim) {
    const has = (id) => isPersonaUnlocked(sim.prog, id);
    const max = this._promptMax || (this._promptMax = new WeakMap());
    const taken = [];
    const show = (obj, key, num, col, left) => {
      if (!(left > 0) || taken.length >= 4) return;
      const x = obj.x * RND_SCALE; const y = obj.y * RND_SCALE - (obj.r || 6) * RND_SCALE - 30;
      if (taken.some((t) => Math.abs(t.x - x) < 36 && Math.abs(t.y - y) < 22)) return;
      taken.push({ x, y });
      const full = Math.max(left, max.get(obj) || 0);
      max.set(obj, full);
      const w = rndKeyCapWidth(ctx, num, key);
      const left0 = Math.round(x - w / 2);
      rndKeyCap(ctx, left0, Math.round(y), num, key, col);
      pxRect(ctx, left0, Math.round(y) + 19, Math.max(1, Math.round(w * (left / full))), 2, col);
    };
    const snip = '#ff3d9a'; const rig = '#5ee0a8'; const von = '#dfa43a';
    const can = (key) => sim.hasComboUnlocked(key);
    // Q and E follow-ups, first so they win the spot
    for (const e of sim.enemies) {
      if (can('return_sender') && !e.isBoss && e.yankedUntil > sim.time) show(e, 'E', '3', von, e.yankedUntil - sim.time);
    }
    const loose = sim.enemies.filter((e) => e.launchedUntil > sim.time);
    if (loose.length >= 2 && can('sewn_shut') && sim.player.cds.snip.e <= 1) show(loose[0], 'E', '1', snip, loose[0].launchedUntil - sim.time);
    for (const die of sim.dice) {
      if (!die.parked || die.drag) continue;
      const [word, col] = die.face >= 5 ? ['JACKPOT', '#ffcb47'] : die.face >= 3 ? ['3 CHIPS', rig] : ['MINE', '#dfa43a'];
      if (die.set) pxEllipseRing(ctx, die.x * RND_SCALE, die.y * RND_SCALE, 17, 17, '#ffcb47');
      const x = die.x * RND_SCALE; const y = die.y * RND_SCALE + 24;
      pxRect(ctx, x - 34, y, 68, 24, PAL.ink);
      pxStrokeRect(ctx, x - 34, y, 68, 24, col);
      rndHudText(ctx, word, x, y + 3, col, 10, 'center', null);
      rndHudText(ctx, sim.getActivePersona().id === 'rig' ? (die.set ? 'Q: CRACK' : 'Q: SET') : (die.set ? 'SET' : 'HIT: SET'), x, y + 14, '#c9b6c6', 8, 'center', null);
    }
    for (const e of sim.enemies) {
      if (e.isDummy) continue;
      const open = Math.max(e.thrownTimer || 0, e.pinTimer || 0, e.stunTimer || 0, e.bleedStacks >= 2 ? e.bleedTimer : 0);
      if (open > 0.15 && !(e.carveCd > 0) && has('snip') && sim.hasComboUnlocked('carve')) show(e, 'LMB', '1', snip, open);
      else if (has('rig') && sim.hasComboUnlocked('cash_out') && (e.bleedStacks > 0 || e.cardMarkedTimer > 0)) show(e, 'RMB', '2', rig, Math.max(e.bleedTimer || 0, e.cardMarkedTimer || 0));
    }
    if (has('von')) {
      const near = (o) => sim.enemies.some((e) => !e.isDummy && Math.hypot(e.x - o.x, e.y - o.y) < 60);
      if (sim.hasComboUnlocked('impale')) for (const n of sim.needles) if (n.mode === 'pin' && near(n)) show(n, 'LMB', '3', von, n.life);
      if (sim.hasComboUnlocked('boom')) for (const tr of sim.traps) if (tr.detonateTimer < 0 && near(tr)) show(tr, 'LMB', '3', von, tr.life);
      if (sim.hasComboUnlocked('jackpot')) for (const die of sim.dice) if (die.parked && near(die)) show(die, 'LMB', '3', von, die.life);
    }
  }

  _drawDeployTimers(ctx, sim) {
    const max = this._deployMax || (this._deployMax = new WeakMap());
    const bar = (obj, left, dy) => {
      if (!(left > 0)) return;
      // the longest time ever seen on an object is its full bar; a refresh just raises it
      const full = Math.max(left, max.get(obj) || 0);
      max.set(obj, full);
      const k = left / full;
      const x = Math.round(obj.x) - 5;
      const y = Math.round(obj.y) + dy;
      const low = k < 0.3;
      pxRect(ctx, x - 1, y - 1, 12, 4, PAL.ink);
      pxRect(ctx, x, y, Math.max(1, Math.round(10 * k)), 2, low ? (Math.floor(sim.time * 10) % 2 ? '#ffffff' : '#e8432e') : '#5ee0a8');
    };
    for (const s of sim.slugs) if (s.team === 'p' && s.hanging && s.hangPhase === 'hover') bar(s, Math.min(s.hangTimer, s.life), 6);
    // mines and dice grow: the bar fills, gold when full. A mine about to run out blinks red.
    const charge = (obj, dy) => {
      const k = Math.min(1, obj.age / SETUP_RIPE_SECONDS);
      const x = Math.round(obj.x) - 5;
      const y = Math.round(obj.y) + dy;
      pxRect(ctx, x - 1, y - 1, 12, 4, PAL.ink);
      const dying = obj.tag === 'TRAP' && obj.life < 4 && Math.floor(sim.time * 8) % 2;
      pxRect(ctx, x, y, Math.max(1, Math.round(10 * k)), 2, dying ? '#e8432e' : k >= 1 ? '#ffcb47' : k >= 0.5 ? '#f2e5c6' : '#5ee0a8');
      if (k >= 1 && Math.floor(sim.time * 4) % 2) pxEllipseRing(ctx, obj.x, obj.y, 9, 7, '#ffcb47');
    };
    for (const tr of sim.traps) if (tr.detonateTimer < 0 && !(tr.flight > 0)) charge(tr, 9);
    for (const die of sim.dice) if (die.parked) charge(die, 10);
    for (const n of sim.needles) if (n.mode === 'pin' || n.mode === 'prism') bar(n, n.life, 8);
  }

  _drawDice(ctx, sim) {
    const frc = this.sprites.fracture;

    // Floor tape X marks for Miss Cue's Prompt Corner (next mark pulses gold!) — ONLY drawn in _drawEffectsUnder!
    for (const die of sim.dice) {
      pxEllipse(ctx, die.x, die.y + 6, 6, 2.5, 'rgba(6,3,12,0.52)');
      if (die.highRoller) {
        pxEllipseRing(ctx, die.x, die.y, 9, 7, PAL.payoffGold || PAL.brassLight, 2, Math.floor(sim.time * 18));
      }
      const sprite = die.face === 6
        ? frc.jackpotDie
        : frc.loadedDie[Math.max(0, Math.min(5, die.face - 1))];
      ctx.drawImage(sprite, Math.round(die.x - sprite.width / 2), Math.round(die.y - sprite.height / 2));
    }
  }

  _drawSingleEnemy(ctx, sim, e) {
    if (e.kind === 'cueDouble') {
      this._drawCueDouble(ctx, sim, e);
      return;
    }
    if (e.isBoss) {
      this._drawBoss(ctx, sim, e);
      return;
    }

    if (e.isEpic) {
      drawEpic(ctx, sim, e);
      return;
    }

    const bob = e.isDummy ? 0 : Math.sin(sim.time * 4.5 + e.id) * 0.9;
    pxEllipse(ctx, e.x, e.y + 6, e.r + 2, 3, 'rgba(6,3,12,0.52)');

    const isAct2 = (ARENA.theme === 'backstage') || (sim.run && sim.run.act === 2);
    const kindKey = this.sprites.enemies[e.kind] ? e.kind : 'imp';
    const act2Bank = isAct2 && this.sprites.enemiesAct2;
    const sprMap = act2Bank ? (e.flash > 0 ? this.sprites.enemyFlashAct2 : this.sprites.enemiesAct2) : (e.flash > 0 ? this.sprites.enemyFlash : this.sprites.enemies);
    const spr = sprMap[kindKey] || (e.flash > 0 ? this.sprites.enemyFlash[kindKey] : this.sprites.enemies[kindKey]);
    ctx.save();
    ctx.translate(Math.round(e.x), Math.round(e.y - 2 + bob));
    if (e.x > sim.player.x && !e.isDummy) ctx.scale(-1, 1);
    ctx.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
    ctx.restore();

    if (!e.isDummy && e.hp < e.maxHp) {
      pxRect(ctx, e.x - 9, e.y - 15, 18, 4, PAL.ink);
      const now = Math.max(1, Math.round(16 * (e.hp / e.maxHp)));
      pxRect(ctx, e.x - 8, e.y - 14, now, 2, PAL.vermilion);
      if (e.ghostHp > e.hp) {
        const was = Math.min(16, Math.round(16 * (e.ghostHp / e.maxHp)));
        pxRect(ctx, e.x - 8 + now, e.y - 14, was - now, 2, '#ffffff');
        ctx.save();
        ctx.scale(1 / RND_SCALE, 1 / RND_SCALE);
        rndHudText(ctx, String(Math.round(e.ghostHp - e.hp)), (e.x + 11) * RND_SCALE, (e.y - 17) * RND_SCALE, '#ffffff', 10);
        ctx.restore();
      }
    }
    if (e.isElite && e.maxPoise > 0) {
      pxRect(ctx, e.x - 7, e.y - 11, 14, 1, PAL.ink);
      pxRect(ctx, e.x - 7, e.y - 11, Math.round(14 * (e.poise / e.maxPoise)), 1, e.stunTimer > 0 ? '#ffffff' : PAL.brassLight);
    }
    // Off balance after a missed attack: gold chevron = punish with SNIP / VON
    if (e.recoverTimer > 0) {
      const cy = Math.round(e.y - e.r - 15 + (Math.floor(sim.time * 10) % 2));
      for (let row = 0; row < 4; row++) {
        pxRect(ctx, e.x - 5 + row, cy + row, 11 - row * 2, 2, PAL.ink);
        pxRect(ctx, e.x - 4 + row, cy + row, 9 - row * 2, 1, PAL.brassLight);
      }
    }
    // Brass Usher frontal velvet-rope shield arc
    if (e.hasShield && e.shieldUp && e.stunTimer <= 0 && e.exposedTimer <= 0 && !(e.recoverTimer > 0)) {
      this._drawPaperArc(ctx, e.x, e.y, e.r + 4, e.facing, e.shieldArc, 2, isAct2);
    }
    if (e.bleedStacks > 0) {
      for (let b = 0; b < e.bleedStacks; b++) {
        pxRect(ctx, e.x - 6 + b * 3, e.y - 17, 2, 2, PAL.magenta);
      }
    }
    if (e.cardMarkedTimer > 0) {
      pxRect(ctx, e.x - 2, e.y - 20, 4, 4, PAL.ink);
      pxRect(ctx, e.x - 1, e.y - 19, 2, 2, PAL.mintHi);
    }
    if (e.isClerk) {
      const items = Array.isArray(e.carriedItems)
        ? e.carriedItems
        : (Array.isArray(e.carried) ? e.carried : (Array.isArray(e.items) ? e.items : (Array.isArray(e.bag) ? e.bag : [])));
      const count = Math.min(3, items.length);
      if (count > 0) {
        const startX = Math.round(e.x - (count * 5 - 1) / 2);
        for (let i = 0; i < count; i++) {
          const it = items[i];
          const k = typeof it === 'string' ? it : (it && (it.kind || it.type)) || '';
          let col = PAL.brassLight;
          if (k === 'pin' || k === 'prism' || k === 'needle') col = '#ff3d9a';
          else if (k === 'slug' || k === 'bullet') col = '#5ee0a8';
          else if (k === 'die' || k === 'dice') col = '#ffcb47';
          pxRect(ctx, startX + i * 5, e.y - 19, 4, 4, PAL.ink);
          pxRect(ctx, startX + i * 5 + 1, e.y - 18, 2, 2, col);
        }
      }
      if (e.fleeing) {
        pxText(ctx, 'FLEE!', e.x, e.y - (count > 0 ? 27 : 21), PAL.payoffGold || PAL.brassLight, PAL.ink, 'center');
      }
    }
    if (e.isChoreographer) {
      if (e.flatFootedTimer > 0) {
        pxText(ctx, 'OPEN!', e.x, e.y - 21, PAL.mintHi, PAL.ink, 'center');
      } else if (e.sidestepCd <= 0) {
        const dir = e.x > sim.player.x ? -1 : 1;
        const gx = Math.round(e.x + dir * 6);
        const gy = Math.round(e.y - 6 + bob);
        const glintCol = Math.floor(sim.time * 10) % 2 === 0 ? PAL.brassLight : PAL.brass;
        pxRect(ctx, gx - 1, gy - 1, 3, 3, PAL.ink);
        pxRect(ctx, gx, gy, 1, 1, glintCol);
      }
    }
    if (e.pinTimer > 0) {
      pxLine(ctx, e.pinX - 10, e.pinY - 10, e.x, e.y, PAL.magenta, 1);
      pxLine(ctx, e.pinX + 10, e.pinY - 10, e.x, e.y, PAL.magenta, 1);
      pxText(ctx, 'PIN', e.x, e.y - 21, PAL.magenta, PAL.ink, 'center');
    } else if (e.stunTimer > 0) {
      pxText(ctx, '!', e.x, e.y - 20, PAL.brassLight, PAL.ink, 'center');
    }
  }

  // Intentionally crisp low-quality geometric placeholders for Act bosses
  // A fake Miss Cue: holographic flickering cyan-indigo illusion with scanlines and no spotlight
  _drawCueDouble(ctx, sim, e) {
    ctx.save();
    ctx.globalAlpha = Math.floor(sim.time * 14) % 3 === 0 ? 0.38 : 0.72;
    this._drawBoss(ctx, sim, { ...e, bossId: 'misscue', isDouble: true, cards: sim.getBoss()?.cards ?? 0, maxCards: 3, invulnTimer: 0, stunTimer: 0, exposedTimer: 0 });
    const bx = Math.round(e.x);
    const by = Math.round(e.y);
    const scanShift = Math.floor(sim.time * 18) % 6;
    ctx.fillStyle = 'rgba(99,216,242,0.38)';
    for (let dy = -16 + scanShift; dy <= 10; dy += 6) {
      ctx.fillRect(bx - 12, by + dy, 24, 1);
    }
    ctx.restore();
  }

  // The boss shaking itself apart, then confetti and roses for the curtain call
  _drawBossFall(ctx, sim) {
    const f = sim.bossFall;
    if (!f) return;
    const b = f.boss;
    if (f.t < BOSS_THROES) {
      const k = f.t / BOSS_THROES;
      const blink = Math.floor(f.t * (8 + 24 * k)) % 2;
      ctx.save();
      ctx.globalAlpha = k > 0.7 && blink ? 0.35 : 1;
      this._drawBoss(ctx, sim, {
        ...b, x: b.x + Math.sin(f.t * 63) * (1 + 3 * k), y: b.y + Math.sin(f.t * 47) * (1 + 2 * k),
        flash: blink ? 0.1 : 0, invulnTimer: 0, stunTimer: 0, exposedTimer: 0, telegraph: null
      });
      ctx.restore();
      // light leaking out through the cracks
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9 + f.t * 0.7;
        const len = 8 + 34 * k * (0.6 + 0.4 * Math.sin(f.t * 9 + i));
        ctx.globalAlpha = 0.35 + 0.5 * k;
        pxLine(ctx, b.x + Math.cos(a) * 6, b.y + Math.sin(a) * 6, b.x + Math.cos(a) * len, b.y + Math.sin(a) * len, '#fff0d2', 1);
      }
      ctx.globalAlpha = 1;
      return;
    }
    if (!f.finish) return;
    const t = f.t - BOSS_THROES;
    const area = ARENA.bounds;
    const cols = ['#ffcb47', '#ff3d9a', '#5ee0a8', '#fff0d2', '#c77dff'];
    ctx.globalAlpha = Math.min(1, (BOSS_CURTAIN - t) / 0.5);
    for (let i = 0; i < 110; i++) {
      // each piece has its own lane, delay and sway, derived from its index
      const fall = t * (38 + (i * 13) % 34) - (i * 29) % 90;
      if (fall < 0 || fall > area.h) continue;
      const x = area.x + ((i * 83) % area.w) + Math.sin(t * 4 + i) * 4;
      const flat = Math.floor(t * 10 + i) % 2;
      pxRect(ctx, x, area.y + fall, flat ? 3 : 2, flat ? 1 : 3, cols[i % cols.length]);
    }
    for (let i = 0; i < 9; i++) {
      // roses arc up from the house and land around the stage
      const u = Math.min(1, Math.max(0, (t - i * 0.16) / 0.8));
      if (u <= 0) continue;
      const tx = area.x + 30 + ((i * 97) % (area.w - 60));
      const ty = area.y + area.h * (0.45 + ((i * 37) % 40) / 100);
      const x = tx + (1 - u) * ((i % 2) * 60 - 30);
      const y = area.y + area.h + 6 + (ty - area.y - area.h - 6) * u - Math.sin(u * Math.PI) * 26;
      pxLine(ctx, x, y, x - 4, y + 5, '#2f7d4f', 1);
      pxRect(ctx, x - 2, y - 2, 4, 4, PAL.ink);
      pxRect(ctx, x - 1, y - 1, 3, 3, '#e8432e');
    }
    ctx.globalAlpha = 1;
  }

  _drawBoss(ctx, sim, boss) {
    if (boss.bossId === 'playwright') { drawPlaywright(ctx, sim, boss); return; }
    if (boss.bossId === 'misscue') {
      if (boss.hidden) return;
      const bob = boss.stunTimer > 0 ? 0 : Math.sin(sim.time * 5.2) * 1.4;
      const bx = Math.round(boss.x);
      const by = Math.round(boss.y + bob);
      const broken = boss.stunTimer > 0 || boss.exposedTimer > 0;
      const flash = boss.flash > 0;
      if (!boss.isDouble) {
        pxEllipse(ctx, boss.x, boss.y + 12, 12, 4, 'rgba(6,3,12,0.58)');
        pxEllipseRing(ctx, boss.x, boss.y + 12, 10 + (Math.floor(sim.time * 6) % 2), 3, '#5fd6f2', 2, Math.floor(sim.time * 10));
      }
      if (boss.invulnTimer > 0) {
        pxEllipseRing(ctx, bx, by, 15, 15, Math.floor(sim.time * 18) % 2 === 0 ? '#ffffff' : '#63d8f2');
      }
      // Tall tapered indigo-teal Phantom Director coat & fluttering ghost hem
      const coatDark = flash ? '#fff0d2' : (boss.isDouble ? '#1a364d' : '#161f36');
      const coatMid = flash ? '#ffffff' : (broken ? '#3e5478' : (boss.isDouble ? '#285270' : '#2a3e66'));
      const coatHi = flash ? '#ffffff' : (boss.isDouble ? '#63d8f2' : '#446296');
      pxRect(ctx, bx - 10, by - 4, 20, 11, PAL.ink);
      pxRect(ctx, bx - 9, by - 3, 18, 9, coatDark);
      pxRect(ctx, bx - 8, by - 2, 16, 7, coatMid);
      pxRect(ctx, bx - 8, by - 2, 5, 5, coatHi);
      pxRect(ctx, bx + 3, by - 2, 5, 5, coatHi);
      // 3 animated fluttering coat-tail tips hovering above the floor
      const wag = Math.round(Math.sin(sim.time * 8 + boss.x * 0.1));
      pxRect(ctx, bx - 9, by + 6, 5, 4 + wag, PAL.ink);
      pxRect(ctx, bx - 8, by + 6, 3, 3 + wag, coatDark);
      pxRect(ctx, bx - 2, by + 6, 5, 5 - wag, PAL.ink);
      pxRect(ctx, bx - 1, by + 6, 3, 4 - wag, coatMid);
      pxRect(ctx, bx + 4, by + 6, 5, 4 + wag, PAL.ink);
      pxRect(ctx, bx + 5, by + 6, 3, 3 + wag, coatDark);
      // Cyan piping stripe down coat front
      pxRect(ctx, bx - 1, by - 1, 2, 7, '#63d8f2');
      // High spiked Victorian Director collar framing her face
      pxTri(ctx, bx - 10, by - 3, bx - 12, by - 11, bx - 5, by - 5, PAL.ink);
      pxTri(ctx, bx - 9, by - 4, bx - 11, by - 10, bx - 6, by - 5, '#63d8f2');
      pxTri(ctx, bx + 10, by - 3, bx + 12, by - 11, bx + 5, by - 5, PAL.ink);
      pxTri(ctx, bx + 9, by - 4, bx + 11, by - 10, bx + 6, by - 5, '#9ab8d9');
      // Stark porcelain theatrical half-mask
      pxEllipse(ctx, bx, by - 6, 7, 6, PAL.ink);
      pxEllipse(ctx, bx, by - 6, 6, 5, flash ? '#ffffff' : '#eef6ff');
      pxRect(ctx, bx - 5, by - 4, 10, 2, flash ? '#ffffff' : '#b4c9de');
      pxRect(ctx, bx - 1, by - 9, 2, 5, '#b4c9de');
      // Sharp glowing cyan slit eyes (white X-eyes + stars when broken/exposed)
      if (broken) {
        pxRect(ctx, bx - 4, by - 8, 1, 1, '#ffffff');
        pxRect(ctx, bx - 2, by - 6, 1, 1, '#ffffff');
        pxRect(ctx, bx + 2, by - 8, 1, 1, '#ffffff');
        pxRect(ctx, bx + 4, by - 6, 1, 1, '#ffffff');
        const sa = sim.time * 7;
        pxRect(ctx, bx + Math.cos(sa) * 10, by - 17 + Math.sin(sa) * 3, 2, 2, '#63d8f2');
        pxRect(ctx, bx - Math.cos(sa) * 10, by - 17 - Math.sin(sa) * 3, 2, 2, PAL.brassLight);
      } else {
        pxRect(ctx, bx - 4, by - 7, 3, 1, PAL.ink);
        pxRect(ctx, bx - 4, by - 6, 3, 1, '#74f2ff');
        pxRect(ctx, bx + 1, by - 7, 3, 1, PAL.ink);
        pxRect(ctx, bx + 1, by - 6, 3, 1, '#74f2ff');
      }
      // Cocked phantom stage-hat with silver hatband & cyan headset antenna spire
      pxRect(ctx, bx - 10, by - 11, 20, 2, PAL.ink);
      pxRect(ctx, bx - 9, by - 11, 18, 1, '#2c426b');
      pxRect(ctx, bx - 6, by - 17, 11, 6, PAL.ink);
      pxRect(ctx, bx - 5, by - 16, 9, 5, '#131b2e');
      pxRect(ctx, bx - 4, by - 16, 3, 4, '#2c426b');
      pxRect(ctx, bx - 5, by - 12, 9, 1, '#9ab8d9');
      // Cyan earpiece & tall antenna spire
      pxRect(ctx, bx - 8, by - 7, 3, 4, PAL.ink);
      pxRect(ctx, bx - 7, by - 6, 2, 2, '#74f2ff');
      pxLine(ctx, bx - 7, by - 7, bx - 9, by - 21, '#9ab8d9', 1);
      pxRect(ctx, bx - 10, by - 22, 2, 2, Math.floor(sim.time * 10) % 2 === 0 ? '#ffffff' : '#63d8f2');
      // Floating illuminated stage clapperboard / prompt slate beside her
      const clY = by - 4 + Math.round(Math.sin(sim.time * 6.5) * 1);
      pxRect(ctx, bx + 8, clY, 8, 9, PAL.ink);
      pxRect(ctx, bx + 9, clY + 1, 6, 2, '#eef6ff');
      pxRect(ctx, bx + 10, clY + 1, 1, 2, PAL.ink);
      pxRect(ctx, bx + 12, clY + 1, 1, 2, PAL.ink);
      pxRect(ctx, bx + 14, clY + 1, 1, 2, PAL.ink);
      pxRect(ctx, bx + 9, clY + 3, 6, 5, '#131b2e');
      pxRect(ctx, bx + 10, clY + 4, 4, 1, '#74f2ff');
      pxRect(ctx, bx + 10, clY + 6, 3, 1, '#9ab8d9');
      // Bobbing gold-cyan Cue Cards overhead
      for (let i = 0; i < boss.cards; i++) {
        const cx = bx - 8 + i * 6;
        const cy = by - 23 + Math.round(Math.sin(sim.time * 6 + i * 1.4));
        pxRect(ctx, cx, cy, 4, 5, PAL.ink);
        pxRect(ctx, cx + 1, cy + 1, 2, 1, '#63d8f2');
        pxRect(ctx, cx + 1, cy + 2, 2, 2, PAL.brassLight);
      }
      if (boss.bleedStacks > 0) {
        for (let b = 0; b < boss.bleedStacks; b++) pxRect(ctx, bx - 7 + b * 3, by - 27, 2, 2, PAL.magenta);
      }
      // Phase 2 orbiting cyan/magenta shoulder sparks
      if (boss.phase === 2 && !boss.isDouble) {
        for (let k = 0; k < 3; k++) {
          const a = sim.time * 4.5 + k * ((Math.PI * 2) / 3);
          const ox = Math.round(bx + Math.cos(a) * 14);
          const oy = Math.round(by - 4 + Math.sin(a) * 5);
          pxRect(ctx, ox - 1, oy - 1, 2, 2, k % 2 === 0 ? '#74f2ff' : PAL.magenta);
        }
      }
      if (boss.state === 'curtain') {
        const spin = Math.floor(sim.time * 16);
        const colOuter = Math.floor(sim.time * 10) % 2 === 0 ? PAL.magenta : '#63d8f2';
        const colInner = Math.floor(sim.time * 10) % 2 === 0 ? PAL.brassLight : PAL.magenta;
        pxEllipseRing(ctx, bx, by, 18, 18, colOuter, 3, spin);
        pxEllipseRing(ctx, bx, by, 14, 14, colInner, 2, -spin);
        for (let k = 0; k < 4; k++) {
          const a = sim.time * 5 + k * (Math.PI / 2);
          const ox = Math.round(bx + Math.cos(a) * 18);
          const oy = Math.round(by + Math.sin(a) * 18);
          pxRect(ctx, ox - 1, oy - 1, 3, 3, PAL.ink);
          pxRect(ctx, ox, oy, 1, 1, k % 2 === 0 ? '#ffffff' : '#63d8f2');
        }
      }
      return;
    }

    const bob = boss.stunTimer > 0 ? 0 : Math.sin(sim.time * 3.8) * 1.1;
    pxEllipse(ctx, boss.x, boss.y + 11, 15, 5, 'rgba(6,3,12,0.6)');

    if (boss.invulnTimer > 0) {
      pxEllipseRing(ctx, boss.x, boss.y + bob, 16, 16, Math.floor(sim.time * 18) % 2 === 0 ? '#ffffff' : PAL.brassLight);
    }

    const bx = Math.round(boss.x);
    const by = Math.round(boss.y + bob);
    // Lord Panning, theatre critic: tweed coat, press hat, monocle, and a red pen for the bad reviews
    const hurt = boss.flash > 0;
    const coat = hurt ? '#fff0d2' : (boss.stunTimer > 0 ? '#4a3f38' : '#6b4f36');
    const coatLo = hurt ? '#fff0d2' : '#4a3524';
    const skin = hurt ? '#ffffff' : '#e9c39c';
    // coat: broad shoulders tapering to two tails
    pxEllipse(ctx, bx, by + 3, 14, 10, PAL.ink);
    pxEllipse(ctx, bx, by + 3, 13, 9, coat);
    pxRect(ctx, bx - 11, by + 6, 22, 5, coatLo);
    pxRect(ctx, bx - 1, by + 9, 2, 4, PAL.ink);
    for (let i = -9; i <= 9; i += 6) pxRect(ctx, bx + i, by + 2, 1, 7, coatLo); // tweed stripes
    // shirt front and a red bow tie
    pxTri(ctx, bx - 5, by - 3, bx + 5, by - 3, bx, by + 7, PAL.parchmentHi);
    pxTri(ctx, bx - 5, by - 3, bx - 5, by + 2, bx, by - 1, PAL.vermilion);
    pxTri(ctx, bx + 5, by - 3, bx + 5, by + 2, bx, by - 1, PAL.vermilion);
    pxRect(ctx, bx - 1, by - 2, 2, 3, PAL.vermilionDark);
    // head
    pxEllipse(ctx, bx, by - 9, 8, 7, PAL.ink);
    pxEllipse(ctx, bx, by - 9, 7, 6, skin);
    const look = Math.round(Math.cos(boss.facing) * 2);
    const ey = by - 10;
    if (boss.stunTimer > 0) {
      for (const ex of [bx - 4, bx + 2]) {
        pxRect(ctx, ex, ey - 1, 1, 1, PAL.ink); pxRect(ctx, ex + 2, ey - 1, 1, 1, PAL.ink);
        pxRect(ctx, ex + 1, ey, 1, 1, PAL.ink);
        pxRect(ctx, ex, ey + 1, 1, 1, PAL.ink); pxRect(ctx, ex + 2, ey + 1, 1, 1, PAL.ink);
      }
      const sa = sim.time * 6;
      pxRect(ctx, bx + Math.cos(sa) * 12, by - 24 + Math.sin(sa) * 3, 2, 2, PAL.brassLight);
      pxRect(ctx, bx - Math.cos(sa) * 12, by - 24 - Math.sin(sa) * 3, 2, 2, PAL.magenta);
    } else {
      pxRect(ctx, bx - 4 + look, ey, 2, 2, PAL.ink);
      // monocle on the other eye, chain down to the lapel
      pxEllipseRing(ctx, bx + 3 + look, ey + 1, 3, 3, PAL.brass);
      pxRect(ctx, bx + 3 + look, ey, 1, 2, PAL.ink);
      pxLine(ctx, bx + 6 + look, ey + 2, bx + 8, by + 3, PAL.brassDark, 1);
      // one raised eyebrow, one scowl
      pxLine(ctx, bx - 5 + look, ey - 2, bx - 2 + look, ey - 1, PAL.ink, 1);
      pxRect(ctx, bx + 1 + look, ey - 4, 4, 1, PAL.ink);
    }
    // pencil moustache and a turned-down mouth (open while he reads you his review)
    pxRect(ctx, bx - 4 + look, by - 6, 3, 1, PAL.ink);
    pxRect(ctx, bx + 1 + look, by - 6, 3, 1, PAL.ink);
    if (boss.state === 'monologue' && Math.floor(sim.time * 8) % 2) pxRect(ctx, bx - 1 + look, by - 5, 3, 3, PAL.vermilionDark);
    else { pxRect(ctx, bx - 1 + look, by - 5, 3, 1, PAL.ink); pxRect(ctx, bx - 2 + look, by - 4, 1, 1, PAL.ink); pxRect(ctx, bx + 2 + look, by - 4, 1, 1, PAL.ink); }
    // fedora with a PRESS card in the band
    pxRect(ctx, bx - 11, by - 16, 22, 3, PAL.ink);
    pxRect(ctx, bx - 10, by - 15, 20, 1, coatLo);
    pxRect(ctx, bx - 7, by - 24, 14, 9, PAL.ink);
    pxRect(ctx, bx - 6, by - 23, 12, 7, hurt ? '#fff0d2' : '#3d3431');
    pxRect(ctx, bx - 6, by - 18, 12, 2, PAL.vermilion);
    pxRect(ctx, bx + 1, by - 26, 10, 8, PAL.ink);
    pxRect(ctx, bx + 2, by - 25, 8, 6, PAL.parchmentHi);
    pxRect(ctx, bx + 3, by - 23, 6, 1, PAL.ink);
    pxRect(ctx, bx + 3, by - 21, 4, 1, PAL.vermilion);
    // the red pen, raised when he is about to tear into you
    const raised = /wind|fire|lunge/.test(boss.state);
    const px = bx + (Math.cos(boss.facing) < 0 ? 14 : -18); // off hand, so the paper never hides it
    const py = by + (raised ? -8 : 2) + (raised ? Math.round(Math.sin(sim.time * 22)) : 0);
    pxLine(ctx, px - 1, py + 9, px + 3, py - 7, PAL.ink, 5);
    pxLine(ctx, px, py + 8, px + 3, py - 6, PAL.vermilion, 3);
    pxTri(ctx, px + 1, py - 6, px + 6, py - 6, px + 5, py - 13, PAL.brassLight);
    pxRect(ctx, px + 4, py - 12, 1, 4, PAL.ink);
    pxEllipse(ctx, px + 2, py + 2, 3, 3, skin);

    // Bleed pips above boss (saved as Shatter ammo!)
    if (boss.bleedStacks > 0) {
      for (let b = 0; b < boss.bleedStacks; b++) {
        pxRect(ctx, bx - 7 + b * 3, by - 29, 2, 2, PAL.magenta);
      }
    }
    if (boss.cardMarkedTimer > 0) {
      pxRect(ctx, bx - 2, by - 34, 4, 4, PAL.ink);
      pxRect(ctx, bx - 1, by - 33, 2, 2, PAL.mintHi);
    }

    // On-body Newspaper Guard (Phase 1 front 140° arc / Phase 2 two orbiting 100° plates)
    if (boss.stunTimer <= 0 && boss.exposedTimer <= 0) {
      if (boss.phase === 1 && boss.paperUp && boss.pages > 0) {
        const flicker = boss.pages === 1 && Math.floor(sim.time * 14) % 2 === 0;
        if (!flicker) {
          this._drawPaperArc(ctx, bx, by, 16, boss.facing, (70 * Math.PI) / 180, boss.pages);
        }
      } else if (boss.phase === 2) {
        for (let i = 0; i < boss.plates.length; i++) {
          const pl = boss.plates[i];
          if (pl.downTimer > 0) continue;
          this._drawPaperArc(ctx, bx, by, 17, boss.plateAngle + pl.offset, (50 * Math.PI) / 180, 1);
        }
      }
    }
  }

  // Stepped integer-pixel newspaper/shield arc (zero smooth canvas arcs!)
  _drawPaperArc(ctx, cx, cy, rad, centerAng, halfArc, pages, steel = false) {
    const start = centerAng - halfArc;
    const end = centerAng + halfArc;
    const steps = Math.max(8, Math.ceil((halfArc * 2 * rad) / 2.2));
    const fillCol = steel ? (pages >= 2 ? '#dff0ff' : '#8bb0d1') : (pages >= 2 ? PAL.parchmentHi : PAL.parchmentSh);
    const rivetCol = steel ? '#335980' : PAL.brassDark;
    for (let i = 0; i <= steps; i++) {
      const a = start + ((end - start) * i) / steps;
      const px = Math.round(cx + Math.cos(a) * rad);
      const py = Math.round(cy + Math.sin(a) * rad);
      pxRect(ctx, px - 2, py - 2, 5, 5, PAL.ink);
    }
    for (let i = 0; i <= steps; i++) {
      const a = start + ((end - start) * i) / steps;
      const px = Math.round(cx + Math.cos(a) * rad);
      const py = Math.round(cy + Math.sin(a) * rad);
      pxRect(ctx, px - 1, py - 1, 3, 3, fillCol);
    }
    if (!steel) {
      for (let i = 1; i < steps; i += 3) {
        const a = start + ((end - start) * i) / steps;
        for (let d = -1; d <= 1; d += 2) pxRect(ctx, Math.round(cx + Math.cos(a) * (rad + d)), Math.round(cy + Math.sin(a) * (rad + d)), 1, 1, PAL.ink);
      }
    }
    const hStart = centerAng - halfArc * 0.55;
    const hEnd = centerAng + halfArc * 0.55;
    const hSteps = Math.max(4, Math.ceil(((hEnd - hStart) * rad) / 2.5));
    for (let i = 0; i <= hSteps; i++) {
      const a = hStart + ((hEnd - hStart) * i) / hSteps;
      pxRect(ctx, Math.round(cx + Math.cos(a) * rad), Math.round(cy + Math.sin(a) * rad), 1, 1, rivetCol);
    }
  }

  _drawAfterimages(ctx, juice) {
    for (const a of juice.afterimages) {
      ctx.save();
      ctx.globalAlpha = (a.life / a.max) * 0.42;
      ctx.translate(Math.round(a.x), Math.round(a.y + 8));
      ctx.scale(a.flip ? -PLAYER_SCALE : PLAYER_SCALE, PLAYER_SCALE);
      ctx.drawImage(a.canvas, -Math.round(a.canvas.width / 2), -30);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  _drawNeedles(ctx, sim, layer) {
    const sets = this.sprites.abilities.needles;
    if (layer === 'ground') {
      const prisms = [];
      for (const n of sim.needles) if (n.mode === 'prism') prisms.push(n);
      if (prisms.length > 1) {
        ctx.save();
        ctx.strokeStyle = 'rgba(94, 224, 168, 0.52)';
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        for (let i = 0; i < prisms.length; i++) {
          for (let j = i + 1; j < prisms.length; j++) {
            const a = prisms[i], b = prisms[j];
            if (Math.hypot(b.x - a.x, b.y - a.y) <= 165) {
              ctx.beginPath();
              ctx.moveTo(Math.round(a.x), Math.round(a.y));
              ctx.lineTo(Math.round(b.x), Math.round(b.y));
              ctx.stroke();
            }
          }
        }
        ctx.setLineDash([]);
        ctx.restore();
      }
    }

    for (const n of sim.needles) {
      if (layer === 'ground' && n.mode === 'mantle') continue;
      if (layer === 'mantleBack' && !(n.mode === 'mantle' && Math.sin(n.orbitAngle) < 0)) continue;
      if (layer === 'mantleFront' && !(n.mode === 'mantle' && Math.sin(n.orbitAngle) >= 0)) continue;

      if (n.mode === 'lance') {
        const f = sets.lance[Math.floor(sim.time * 16) % sets.lance.length];
        ctx.save();
        ctx.translate(Math.round(n.x), Math.round(n.y));
        ctx.rotate(n.angle);
        ctx.drawImage(f, -Math.round(f.width / 2), -Math.round(f.height / 2));
        ctx.restore();
      } else if (n.mode === 'mantle') {
        const f = sets.mantle[Math.floor(sim.time * 10 + n.id) % sets.mantle.length];
        ctx.save();
        ctx.translate(Math.round(n.x), Math.round(n.y));
        ctx.rotate(n.orbitAngle + Math.PI / 2);
        ctx.drawImage(f, -Math.round(f.width / 2), -Math.round(f.height / 2));
        ctx.restore();
      } else if (n.shears) {
        if (n.mode === 'prism') pxEllipseRing(ctx, n.x, n.y, 11, 9, PAL.mint, 2, Math.floor(sim.time * 10));
        this._drawShears(ctx, n);
        if (n.fed) { // time left, once RIG has wound them up
          const left = Math.max(0, Math.min(1, n.hang / 4.5));
          pxRect(ctx, Math.round(n.x) - 9, Math.round(n.y) + 12, 18, 4, PAL.ink);
          pxRect(ctx, Math.round(n.x) - 8, Math.round(n.y) + 13, Math.round(16 * left), 2, PAL.mint);
        }
      } else if (n.mode === 'prism') {
        const f = sets.pin[Math.floor(sim.time * 8 + n.id) % sets.pin.length];
        pxEllipseRing(ctx, n.x, n.y, 10 + Math.round(Math.sin(sim.time * 7)), 8, PAL.mint, 2, Math.floor(sim.time * 10));
        ctx.drawImage(f, Math.round(n.x - f.width / 2), Math.round(n.y - f.height / 2));
      } else {
        const f = sets.pin[Math.floor(sim.time * 10 + n.id) % sets.pin.length];
        if (!n.zipUsed) {
          pxEllipseRing(ctx, n.x, n.y, 9 + Math.round(Math.sin(sim.time * 8)), 7, PAL.magenta, 2, Math.floor(sim.time * 10));
        }
        ctx.drawImage(f, Math.round(n.x - f.width / 2), Math.round(n.y - f.height / 2));
      }
    }
  }

  // An open pair of tailor's shears, turning
  _drawShears(ctx, n) {
    ctx.save();
    ctx.translate(Math.round(n.x), Math.round(n.y));
    ctx.rotate(n.angle);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * 0.42);
      pxRect(ctx, -1, -2, 12, 4, PAL.ink);
      pxRect(ctx, 0, -1, 10, 2, PAL.parchmentHi);
      pxRect(ctx, -6, -1, 6, 2, '#ff3d9a');
      const hy = side * 1;
      pxRect(ctx, -11, hy - 4, 7, 7, PAL.ink);
      pxRect(ctx, -10, hy - 3, 5, 5, '#ff3d9a');
      pxRect(ctx, -9, hy - 2, 3, 3, PAL.ink);
      ctx.restore();
    }
    pxRect(ctx, -1, -1, 2, 2, '#ffcb47');
    ctx.restore();
  }

  // A small pill over the spell strip: which combo, how far in, what to press and how long you have
  _drawStringHint(ctx, sim, h, on) {
    const who = PERSONA_ORDER.indexOf(h.persona);
    const slot = ['q', 'w', 'e'].indexOf(h.slot);
    const label = ['RMB', 'Q', 'E'][slot];
    const num = String(who + 1);
    const wait = sim.player.cds[h.persona][h.slot];
    if (who === sim.player.personaIndex) pxStrokeRect(ctx, RND_HUD_W / 2 - 236 + slot * 118, RND_HUD_H - 33, 118, 29, on);
    const pips = h.len * 7;
    const nameW = rndHudTextWidth(ctx, h.name, 9);
    const keyW = rndKeyCapWidth(ctx, num, label);
    const w = nameW + pips + keyW + 28 + (wait > 0 ? 30 : 0);
    const x = Math.round(RND_HUD_W / 2 - w / 2);
    const y = RND_HUD_H - 56;
    ctx.save();
    ctx.globalAlpha = 0.9;
    pxRect(ctx, x, y, w, 21, PAL.ink);
    rndHudText(ctx, h.name, x + 6, y + 5, '#c9b6c6', 9, 'left', null);
    for (let i = 0; i < h.len; i++) pxRect(ctx, x + nameW + 12 + i * 7, y + 8, 5, 5, i < h.i ? '#ffcb47' : '#4a3548');
    const kx = x + nameW + pips + 18;
    rndKeyCap(ctx, kx, y + 2, num, label, wait > 0 ? '#6b576d' : ['#ff3d9a', '#5ee0a8', '#dfa43a'][who]);
    if (wait > 0) rndHudText(ctx, `${wait.toFixed(1)}s`, kx + keyW + 5, y + 5, '#9c8899', 9, 'left', null);
    pxRect(ctx, x, y + 19, Math.round(w * Math.max(0, h.frac)), 2, h.frac < 0.35 ? '#e8432e' : '#ffcb47');
    ctx.restore();
  }

  _drawGauntlet(ctx, frame, x, y, aimAngle) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(aimAngle);
    if (Math.cos(aimAngle) < 0) ctx.scale(1, -1);
    ctx.drawImage(frame, -Math.round(frame.width / 2), -Math.round(frame.height / 2));
    ctx.restore();
  }

  // The cleared room's reward, waiting to be walked over
  _drawDrop(ctx, sim) {
    const d = sim.drop;
    if (!d) return;
    const x = Math.round(d.x);
    const y = Math.round(d.y + Math.sin(sim.time * 4) * 2);
    pxEllipse(ctx, x, d.y + 9, 9, 3, 'rgba(6,3,12,0.55)');
    pxEllipseRing(ctx, x, y, 13 + (Math.floor(sim.time * 6) % 2), 13, '#ffcb47', 3, Math.floor(sim.time * 10));
    pxRect(ctx, x - 7, y - 8, 14, 16, PAL.ink);
    pxRect(ctx, x - 5, y - 6, 10, 12, '#ffcb47');
    for (let i = 0; i < 3; i++) pxRect(ctx, x - 3, y - 3 + i * 3, 6, 1, PAL.ink);
    ctx.save();
    ctx.scale(1 / RND_SCALE, 1 / RND_SCALE);
    rndHudText(ctx, 'REWARD', x * RND_SCALE, (y - 22) * RND_SCALE, '#ffcb47', 11, 'center', PAL.ink);
    ctx.restore();
  }

  // Fork hallways: each one has a sign showing the reward and the room beyond.
  _drawExits(ctx, sim) {
    const icons = this._signIcons || (this._signIcons = new Map());
    for (const d of sim.exits || []) {
      const wall = ARENA.bounds.x + ARENA.bounds.w + 10;
      const x0 = d.x - 20;
      pxRect(ctx, x0, d.y - 17, wall - x0, 33, PAL.ink);
      pxRect(ctx, x0, d.y - 19, wall - x0, 2, d.accent);
      pxRect(ctx, x0, d.y + 16, wall - x0, 2, d.accent);
      pxRect(ctx, x0, d.y - 19, 2, 37, d.accent);
      const beat = Math.floor(sim.time * 8) % 3;
      for (let i = 0; i < 3; i++) {
        const cx = x0 + 6 + i * 8;
        const col = i === beat ? d.accent : PAL.wallTrim;
        pxLine(ctx, cx, d.y - 5, cx + 4, d.y, col, 1);
        pxLine(ctx, cx + 4, d.y, cx, d.y + 5, col, 1);
      }

      const relic = d.relic;
      const def = relic && relic.def;
      ctx.save();
      ctx.scale(1 / RND_SCALE, 1 / RND_SCALE);
      const w = 262;
      const h = 88;
      const sx = Math.round(x0 * RND_SCALE - w - 8);
      const sy = Math.round(d.y * RND_SCALE - h / 2);
      pxRect(ctx, sx, sy, w, h, 'rgba(14,9,18,0.94)');
      pxStrokeRect(ctx, sx, sy, w, h, d.accent);
      // reward first (yours on entering), then the room you have to fight
      if (def) {
        const [verb, what] = cardHeadline(relic);
        const plain = what.replace(/\[\d:(\w+)\]/g, '$1').replace(/\[K:(\w+)\]/g, '$1');
        rndHudText(ctx, `GET NOW · ${verb} ${plain}`, sx + 7, sy + 5, '#ffffff', 10);
        const key = def.diagram || relic.id;
        if (!icons.has(key)) icons.set(key, drawDiagramCanvas(key, def.accent || d.accent));
        ctx.drawImage(icons.get(key), sx + 6, sy + 36);
        rndHudText(ctx, def.name, sx + 7, sy + 18, def.accent || '#ffcb47', 13);
        const lines = [''];
        for (const word of String(def.sign || '').split(' ')) {
          const next = lines[lines.length - 1] ? `${lines[lines.length - 1]} ${word}` : word;
          if (lines[lines.length - 1] && rndHudTextWidth(ctx, next, 11) > w - 82) lines.push(word);
          else lines[lines.length - 1] = next;
        }
        lines.slice(0, 2).forEach((line, i) => rndHudText(ctx, line, sx + 76, sy + 37 + i * 14, '#fff6e5', 11));
      }
      pxRect(ctx, sx + 6, sy + h - 20, w - 12, 1, '#6b4c24');
      rndHudText(ctx, `THEN FIGHT: ${d.title} · ${d.tag}`, sx + 7, sy + h - 15, d.accent, 9);
      ctx.restore();
    }
  }

  // Every temporary buff, with how long it has left, right under your feet.
  _drawBuffs(ctx, sim) {
    const p = sim.player;
    if (sim.dead || sim.dyingTimer > 0 || (sim.run && sim.run.pendingModal)) return;
    const buffs = [];
    const blades = sim.needles.filter((n) => n.mode === 'mantle' && n.life > 0);
    if (blades.length) buffs.push([`MANTLE x${blades.length}`, Math.max(...blades.map((n) => n.life / n.maxLife)), '#ff6cb4']);
    if (p.wallKickBoostTimer > 0 && p.wallKickStacks > 0) buffs.push([`MOMENTUM x${p.wallKickStacks >= 2 ? '1.6' : '1.3'}`, p.wallKickBoostTimer / 1.8, '#5ee0a8']);
    if (p.pattern > 0) buffs.push(['PATTERN!', p.pattern / 5, '#ff3d9a']);
    if (p.deck > 0) buffs.push(['DECK!', p.deck / 5, '#5ee0a8']);
    if (p.barrageTicks > 0) buffs.push(['FURY!', p.barrageTicks / (p.barrageMaxTicks || 14), '#ffcb47']);
    if (p.whiteHotCoolTimer > 0) buffs.push(['WHITE HOT', p.whiteHotCoolTimer / 1.0, '#fff0d2']);
    if (p.secondWindReady) buffs.push(['SECOND WIND', 1, '#7df9ff']);
    if (sim.getActivePersona().id === 'rig' && p.hotRounds > 0) buffs.push([`HOT x${p.hotRounds}`, Math.min(1, p.hotRounds / 3), '#ffcb47']);
    if (sim.inFrenzy()) buffs.push(['FRENZY', p.frenzyTimer / FRENZY_SECONDS, '#f0b64a']);
    if (sim.disarm && p.disarmed) buffs.push(['DISARMED', 1 - (sim.disarm.t - 1.1) / sim.disarm.dur, '#c77dff']);
    if (p.stakeState) buffs.push(['STAKE', p.stakeState.timer / p.stakeState.maxTimer, '#ffcb47']);
    if (p.stitchAnchor && p.stitchAnchor.timer > 0) buffs.push(['SNAP BACK', p.stitchAnchor.timer / p.stitchAnchor.maxTimer, '#ff6cb4']);
    if (!buffs.length) return;
    ctx.save();
    ctx.scale(1 / RND_SCALE, 1 / RND_SCALE);
    const cx = Math.round(p.x * RND_SCALE);
    let y = Math.round((p.y + 17) * RND_SCALE);
    for (const [label, frac, col] of buffs) {
      rndHudText(ctx, label, cx, y, col, 9, 'center');
      pxRect(ctx, cx - 27, y + 11, 54, 5, PAL.ink);
      pxRect(ctx, cx - 26, y + 12, Math.round(52 * Math.max(0, Math.min(1, frac))), 3, col);
      y += 18;
    }
    ctx.restore();
  }

  // Where the next click will go: RIG's range bubble and landing mark, SNIP's carve target.
  _drawAimAids(ctx, sim) {
    const p = sim.player;
    if (sim.dead || sim.dyingTimer > 0 || (sim.run && sim.run.pendingModal)) return;
    const per = sim.getActivePersona();
    // where a held dash would land, while you are steering
    const mv = sim.input.getMoveVector();
    if (mv.len > 0.1 && p.dashCharges > 0 && !(p.dashTimer > 0)) {
      const far = per.dash.speed * per.dash.duration * DASH_REACH;
      const b = ARENA.bounds;
      const x = Math.max(b.x + p.r, Math.min(b.x + b.w - p.r, p.x + (mv.x / mv.len) * far));
      const y = Math.max(b.y + p.r, Math.min(b.y + b.h - p.r, p.y + (mv.y / mv.len) * far));
      ctx.globalAlpha = 0.35;
      pxEllipseRing(ctx, x, y + 3, 6, 3, per.accent);
      ctx.globalAlpha = 1;
    }
    if (per.id === 'rig') {
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * Math.PI * 2 + sim.time * 0.15;
        pxRect(ctx, p.x + Math.cos(a) * RIG_RANGE, p.y + Math.sin(a) * RIG_RANGE, 2, 1, per.accent);
      }
      // the crit band around the rim
      ctx.globalAlpha = 0.18;
      for (const off of [-RIG_EDGE_BAND - 6, RIG_EDGE_BAND + 6]) {
        for (let i = 0; i < 60; i++) {
          const a = (i / 60) * Math.PI * 2 + sim.time * 0.15;
          pxRect(ctx, p.x + Math.cos(a) * (RIG_RANGE + off), p.y + Math.sin(a) * (RIG_RANGE + off), 1, 1, per.accent);
        }
      }
      // a foe sitting on the rim takes a crit: bracket it
      for (const e of sim.enemies) {
        if (e.hidden || Math.abs(Math.hypot(e.x - p.x, e.y - p.y) - RIG_RANGE) > RIG_EDGE_BAND + e.r) continue;
        ctx.globalAlpha = 1;
        const r = Math.round(e.r) + 4;
        for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
          pxRect(ctx, e.x + sx * r - (sx > 0 ? 4 : 0), e.y + sy * r, 5, 1, '#ffcb47');
          pxRect(ctx, e.x + sx * r, e.y + sy * r - (sy > 0 ? 4 : 0), 1, 5, '#ffcb47');
        }
      }
      ctx.globalAlpha = 0.85;
      // inner ring: stand this close for POINT BLANK; it lights up when a foe is inside
      const inside = sim.enemies.some((e) => Math.hypot(e.x - p.x, e.y - p.y) - e.r <= POINT_BLANK);
      ctx.globalAlpha = inside ? 0.9 : 0.25;
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2 - sim.time;
        pxRect(ctx, p.x + Math.cos(a) * POINT_BLANK, p.y + Math.sin(a) * POINT_BLANK, inside ? 2 : 1, 1, inside ? '#ffcb47' : per.accent);
      }
      ctx.globalAlpha = 1;
      const reach = sim.rigReach(p);
      const mx = Math.round(p.x + Math.cos(p.aim) * reach);
      const my = Math.round(p.y + Math.sin(p.aim) * reach);
      pxRect(ctx, mx - 4, my, 3, 1, per.accent); pxRect(ctx, mx + 2, my, 3, 1, per.accent);
      pxRect(ctx, mx, my - 4, 1, 3, per.accent); pxRect(ctx, mx, my + 2, 1, 3, per.accent);
      ctx.globalAlpha = 1;
      // revolver cylinder at RIG's side: one chamber per round
      const cx = Math.round(p.x - 17);
      const cy = Math.round(p.y - 2);
      for (let row = -8; row <= 8; row++) { const w = Math.round(Math.sqrt(72 - row * row)); pxRect(ctx, cx - w, cy + row, w * 2 + 1, 1, PAL.ink); }
      pxRect(ctx, cx - 1, cy - 1, 2, 2, '#6b5a68');
      const prog = p.reload > 0 ? Math.max(0, Math.min(1, 1 - p.reload / RIG_RELOAD)) : 1;
      const hot = p.hotRounds || 0;
      const low = p.reload <= 0 && p.ammo <= 2 && Math.floor(sim.time * 8) % 2 === 0;
      const sixthReady = p.ammo <= 3 && getRelicLevel(sim.run.relics, 'sixth_chamber') >= 1;
      for (let i = 0; i < sim.rigClip(); i++) {
        const a = -Math.PI / 2 + (i / sim.rigClip()) * Math.PI * 2;
        const loaded = p.reload > 0 ? i < Math.floor(prog * sim.rigClip()) : sim.inFrenzy() || i < p.ammo;
        const gold = p.reload <= 0 && (sim.inFrenzy() || (sixthReady && i < p.ammo) || (i < p.ammo && i >= p.ammo - hot));
        const col = !loaded ? '#3a2b38' : (gold ? '#ffcb47' : (low ? '#ffffff' : per.accent));
        pxRect(ctx, cx + Math.cos(a) * 5.5 - 1, cy + Math.sin(a) * 5.5 - 1, 3, 3, col);
      }
      // reload bar with the sweet window, only while reloading
      if (p.reload > 0) {
        const ax = Math.round(p.x - 16);
        const ay = Math.round(p.y - 34);
        const [lo, hi] = sim.rigActiveReloadWindow();
        const inWin = !p.reloadJam && prog >= lo && prog <= hi;
        pxRect(ctx, ax - 1, ay - 1, 33, 6, PAL.ink);
        pxRect(ctx, ax, ay, 31, 4, '#241827');
        if (!p.reloadJam) {
          const wx = ax + Math.round(lo * 31);
          const ww = Math.max(2, Math.round((hi - lo) * 31));
          pxRect(ctx, wx, ay, Math.min(31 - (wx - ax), ww), 4, inWin ? '#fff0d2' : '#dfa43a');
        }
        const fillW = Math.round(31 * prog);
        pxRect(ctx, ax, ay, fillW, 4, p.reloadJam ? '#e8432e' : (inWin ? '#ffcb47' : '#5ee0a8'));
        pxRect(ctx, ax + Math.max(0, Math.min(29, fillW - 1)), ay - 1, 2, 6, p.reloadJam ? '#e8432e' : '#ffffff');
      }
    }
    // your health, right over your head
    {
      const step = 7;
      const x0 = Math.round(p.x - (p.maxHp * step - 2) / 2);
      const y0 = Math.round(p.y - 27);
      pxRect(ctx, x0 - 2, y0 - 1, p.maxHp * step + 2, 7, 'rgba(10,6,14,0.65)');
      const flash = p.hitFx > 0 && Math.floor(p.hitFx * 14) % 2 === 0;
      for (let i = 0; i < p.maxHp; i++) {
        const lost = flash && i >= p.hp && i < p.hp + (p.hitDmg || 1);
        drawHeartPx(ctx, x0 + i * step, y0, i < p.hp || lost, lost ? '#ffffff' : PAL.vermilion);
      }
    }
    const arc = (radius, half, col, alpha) => {
      ctx.globalAlpha = alpha;
      const n = Math.max(8, Math.round(radius * half));
      for (let i = 0; i <= n; i++) {
        const a = p.aim - half + (i / n) * half * 2;
        pxRect(ctx, p.x + Math.cos(a) * radius, p.y + Math.sin(a) * radius, 2, 1, col);
      }
      ctx.globalAlpha = 1;
    };
    // VON: how far the next punch reaches; gold when the haymaker is next.
    if (per.id === 'von') {
      // Heat bar: gold, then red near the top; locked (blinking) until it drops to the notch.
      if (p.heat > 0) {
        const hx = Math.round(p.x - 12);
        const hy = Math.round(p.y - 34);
        const blink = Math.floor(sim.time * 8) % 2;
        const whiteHotOn = getRelicLevel(sim.run.relics, 'white_hot') >= 1 && p.heat >= 0.5 && !p.overheated;
        const col = p.whiteHotCoolTimer > 0
          ? '#fff0d2'
          : (p.overheated ? (blink ? '#e8432e' : '#8a2a1e') : (whiteHotOn ? (blink ? '#fff0d2' : '#ffcb47') : (p.heat > sim.heatMax() - 0.15 && blink ? '#ffffff' : sim.vonFlame()[0])));
        pxRect(ctx, hx - 1, hy - 1, 26, 6, PAL.ink);
        pxRect(ctx, hx, hy, 24, 4, '#3a2b38');
        pxRect(ctx, hx, hy, Math.round(24 * Math.min(1, p.heat / sim.heatMax())), 4, col);
        if (p.overheated) pxRect(ctx, hx + Math.round(24 * sim.heatReady() / sim.heatMax()), hy - 1, 1, 6, '#f2e5c6');
        else pxText(ctx, `X${sim.vonRamp().toFixed(1)}`, hx + 27, hy - 1, col);
      }
      const step = p.comboStepTimer > 0 ? (p.comboStep + 1) % 3 : 0;
      const hay = step === 2;
      arc(per.primary.radii[step], per.primary.halfSpreads[step], hay ? '#ffcb47' : per.accent, hay ? 0.95 : 0.45);
    }
  }

  _drawVonFlames(ctx, sim) {
    const p = sim.player;
    if (sim.dead || sim.getActivePersona().id !== 'von') return;
    // his fists catch fire as the ramp climbs: amber, then orange, then blue
    const heat = sim.inFrenzy('von') ? 1 : Math.min(1, p.heat);
    if (heat >= 0.15 && !p.overheated && !(sim.dyingTimer > 0)) {
      const [outer, core] = sim.vonFlame();
      const tall = 6 + Math.round(heat * 13);
      for (const side of [-1, 1]) {
        const fx = p.x + side * 11; // his two fists sit either side of him
        const fy = p.y + 3;
        for (let i = 0; i < tall; i++) {
          const u = i / tall;
          const w = Math.max(1, Math.round((1 - u) * (3 + heat * 6)));
          const sway = Math.round(Math.sin(sim.time * 22 + i * 0.9 + side) * u * 2);
          pxRect(ctx, fx - Math.floor(w / 2) + sway, fy - i, w, 1, u < 0.45 && w > 2 ? core : outer);
          if (w > 3 && u < 0.3) pxRect(ctx, fx + sway, fy - i, 1, 1, '#ffffff');
        }
      }
    }
  }

  _drawPlayer(ctx, sim) {
    const p = sim.player;
    const per = sim.getActivePersona();
    if (sim.dead) return;

    // status you wear: a turning gold ring in Frenzy, a padlock overhead while swaps are locked
    if (sim.inFrenzy()) {
      pxEllipseRing(ctx, p.x, p.y + 6, 15, 8, '#ffcb47', 2, Math.floor(sim.time * 30));
      for (let i = 0; i < 6; i++) {
        const u = (sim.time * 1.8 + i / 6) % 1;
        pxRect(ctx, p.x + Math.cos(i * 2.4) * 11, p.y + 8 - u * 24, 2, 3, u < 0.5 ? '#ffcb47' : '#fff0d2');
      }
    }
    if (p.swapLocked) drawPadlock(ctx, Math.round(p.x) + 11, Math.round(p.y) - 17, '#ff6cb4');

    // SNIP charging: a wedge fills out to the swing's reach, and flashes when full.
    if (p.pendingSwing > 0 && !(sim.dyingTimer > 0)) {
      const k = sim.chargeLevel();
      const step = p.comboStepTimer > 0 ? (p.comboStep + 1) % 3 : 0;
      const full = k >= 1;
      const reach = per.primary.radii[step] + 10;
      const half = per.primary.halfSpreads[step];
      const col = full ? (Math.floor(sim.time * 12) % 2 ? '#ffffff' : '#ffcb47') : per.accent;
      const wedge = (radius) => {
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.arc(p.x, p.y, radius, p.aim - half, p.aim + half);
        ctx.closePath();
      };
      const front = 9 + (reach - 9) * k;
      ctx.save();
      ctx.fillStyle = col;
      ctx.strokeStyle = col;
      ctx.globalAlpha = full ? 0.3 : 0.2;
      wedge(front); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = full ? 2 : 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, front, p.aim - half, p.aim + half); ctx.stroke();
      if (!full) {
        ctx.globalAlpha = 0.3;
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, reach, p.aim - half, p.aim + half); ctx.stroke();
      }
      ctx.restore();
      // dashing with the blade drawn: show the path that letting go will cut
      if (p.drawCut > 0) {
        ctx.globalAlpha = 0.8;
        pxLine(ctx, p.dashFromX, p.dashFromY, p.x, p.y, col, 2);
        ctx.globalAlpha = 1;
      }
    }

    if (sim.dyingTimer > 0) {
      const dMax = sim.dyingMax || 1.35;
      const prog = Math.max(0, Math.min(1, 1 - sim.dyingTimer / dMax));
      const frc = this.sprites.fracture;
      pxEllipse(ctx, p.x, p.y + 8, Math.max(5, Math.round(10 * (1 - prog * 0.4))), 3, 'rgba(6,3,12,0.65)');

      if (prog < 0.48) {
        const p1 = prog / 0.48;
        const unlocked = PERSONA_ORDER.filter((pid) => isPersonaUnlocked(sim.prog, pid));
        const peelList = unlocked.length > 0 ? unlocked : [per.id];
        for (let i = 0; i < peelList.length; i++) {
          const pid = peelList[i];
          const mSet = frc.psycheMasks[pid] || frc.psycheMasks.von;
          const mSpr = mSet[1];
          const ang = -Math.PI / 2 + (i - (peelList.length - 1) / 2) * 1.15 + Math.sin(sim.time * 18 + i) * 0.14;
          const dist = 4 + p1 * 22;
          ctx.save();
          ctx.globalAlpha = Math.max(0.2, 0.92 - p1 * 0.25);
          ctx.drawImage(
            mSpr,
            Math.round(p.x + Math.cos(ang) * dist - mSpr.width / 2),
            Math.round(p.y - 10 + Math.sin(ang) * dist - mSpr.height / 2)
          );
          ctx.restore();
        }
        const poseSet = frc.shiftPoses[per.id] || frc.shiftPoses.von;
        const pose = poseSet[0];
        const dxBase = Math.round(p.x - pose.width / 2);
        const dyBase = Math.round(p.y + 8 - 30);
        const slices = 4;
        const sliceH = Math.ceil(pose.height / slices);
        for (let s = 0; s < slices; s++) {
          const sy = s * sliceH;
          const sh = Math.min(sliceH, pose.height - sy);
          if (sh <= 0) continue;
          const tear = Math.round(Math.sin(sim.time * 68 + s * 2.1) * 3 * (0.4 + p1 * 0.6));
          ctx.drawImage(pose, 0, sy, pose.width, sh, dxBase + tear, dyBase + sy, pose.width, sh);
        }
      } else {
        const p2 = (prog - 0.48) / 0.52;
        const mSet = frc.psycheMasks[per.id] || frc.psycheMasks.von;
        const shardsSpr = mSet[2];
        ctx.save();
        ctx.globalAlpha = Math.max(0.1, 1 - p2 * 0.72);
        ctx.drawImage(
          shardsSpr,
          Math.round(p.x - shardsSpr.width / 2),
          Math.round(p.y - 6 - p2 * 10 - shardsSpr.height / 2)
        );
        ctx.restore();

        // Bright vertical fracture lightning line tearing through the hero
        if (p2 < 0.75) {
          const boltCol = Math.floor(sim.time * 32) % 2 === 0 ? '#ffffff' : '#ffcb47';
          const topY = ARENA.bounds.y;
          const midX = Math.round(p.x + Math.sin(sim.time * 50) * 2);
          pxLine(ctx, midX, topY, p.x, p.y - 12, boltCol, 1);
          pxLine(ctx, p.x, p.y - 12, Math.round(p.x - Math.sin(sim.time * 44) * 3), p.y + 8, '#e8432e', 1);
          pxLine(ctx, Math.round(p.x - Math.sin(sim.time * 44) * 3), p.y + 8, p.x, ARENA.bounds.y + ARENA.bounds.h, boltCol, 1);
        }

        // 8 expanding crimson/gold/magenta pixel shards spinning outward
        const shardCols = ['#e8432e', '#ffcb47', '#ff3d9a'];
        for (let k = 0; k < 8; k++) {
          const ang = (k / 8) * Math.PI * 2 + p2 * 1.4;
          const dist = 6 + p2 * 38;
          const sx = Math.round(p.x + Math.cos(ang) * dist);
          const sy = Math.round(p.y - 2 + Math.sin(ang) * dist * 0.78);
          const sz = p2 < 0.6 ? 4 : 3;
          pxRect(ctx, sx - 2, sy - 2, sz + 2, sz + 2, PAL.ink);
          pxRect(ctx, sx - 1, sy - 1, sz, sz, shardCols[k % shardCols.length]);
        }
      }
      return;
    }

    pxEllipse(ctx, p.x, p.y + 8, 7, 2, 'rgba(6,3,12,0.55)');

    // High-visibility 360° [Shift] Parry Aegis Dome
    if (p.ctrActive > 0) {
      pxEllipse(ctx, p.x, p.y, 17, 14, 'rgba(94, 224, 168, 0.28)');
      pxEllipseRing(ctx, p.x, p.y, 18, 15, '#ffffff');
      pxEllipseRing(ctx, p.x, p.y, 16, 13, PAL.mintHi);
      for (let k = 0; k < 4; k++) {
        const a = sim.time * 14 + k * (Math.PI / 2);
        const dx = p.x + Math.cos(a) * 18;
        const dy = p.y + Math.sin(a) * 15;
        pxRect(ctx, dx - 1, dy - 1, 3, 3, k % 2 === 0 ? '#ffffff' : (PAL.payoffGold || PAL.brassLight));
      }
    } else if (p.ctrWhiff > 0.08) {
      pxEllipseRing(ctx, p.x, p.y, 14, 11, PAL.vermilion, 2, Math.floor(sim.time * 16));
    }

    // High-visibility Persona-Shift vertical spotlight column + expanding double ring
    if (p.shiftTransTimer > 0 && p.shiftTransMax > 0) {
      const shFrac = p.shiftTransTimer / p.shiftTransMax;
      const shProg = 1 - shFrac;
      ctx.save();
      ctx.globalAlpha = 0.22 * shFrac;
      pxRect(ctx, p.x - 11, ARENA.bounds.y, 22, ARENA.bounds.h, per.accent);
      ctx.restore();
      const ringR = Math.round(12 + shProg * 18);
      pxEllipseRing(ctx, p.x, p.y, ringR, Math.round(ringR * 0.78), per.accent);
      pxEllipseRing(ctx, p.x, p.y, Math.max(4, ringR - 2), Math.max(3, Math.round((ringR - 2) * 0.78)), '#ffffff', 2, Math.floor(sim.time * 18));
    }

    // Wall-Kick Momentum visual aura + trailing wind streaks
    if (p.wallKickBoostTimer > 0) {
      const stacks = p.wallKickStacks || 1;
      const wkCol = stacks >= 2 ? (PAL.payoffGold || PAL.brassLight) : PAL.mintHi;
      const pulse = Math.floor(sim.time * 16) % 2 === 0;
      pxEllipseRing(ctx, p.x, p.y + 1, 13, 10, pulse ? '#ffffff' : wkCol, 2, Math.floor(sim.time * 18));
      if (stacks >= 2) {
        pxEllipseRing(ctx, p.x, p.y + 1, 17, 13, wkCol, 3, -Math.floor(sim.time * 22));
      }
      const dirX = p.dashDx || Math.cos(p.aim);
      const dirY = p.dashDy || Math.sin(p.aim);
      for (let i = -1; i <= 1; i++) {
        const ox = -dirY * i * 5;
        const oy = dirX * i * 5;
        const x0 = p.x - dirX * 6 + ox;
        const y0 = p.y - dirY * 6 + oy;
        pxLine(ctx, x0, y0, x0 - dirX * (stacks >= 2 ? 10 : 7), y0 - dirY * (stacks >= 2 ? 10 : 7), i === 0 ? '#ffffff' : wkCol, 1);
      }
    }

    const gSets = this.sprites.chars.gauntlets;
    const hasMantle = sim.countMantleNeedles() > 0;
    const aimX = Math.cos(p.aim);
    const aimY = Math.sin(p.aim);
    const perpX = -aimY;
    const perpY = aimX;

    // body and fists only: rings, chains and reach markers stay at true size
    const footX = Math.round(p.x);
    const footY = Math.round(p.y + 8);
    const leapLift = p.decreeLeap ? Math.round(Math.sin(Math.max(0, Math.min(1, p.decreeLeap.t / p.decreeLeap.dur)) * Math.PI) * 14) : 0;
    if (per.id === 'von' && p.barrageTicks > 0) {
      const auraCol = Math.floor(sim.time * 16) % 2 === 0 ? '#ffcb47' : '#9d5cff';
      pxEllipseRing(ctx, p.x, p.y, 18, 13, auraCol, 2, Math.floor(sim.time * 20));
    }
    ctx.save();
    ctx.translate(footX, footY - leapLift);
    ctx.scale(PLAYER_SCALE, PLAYER_SCALE);
    ctx.translate(-footX, -footY);

    if (per.id === 'von' && !(p.barrageTicks > 0)) {
      const punch = p.punchAnim > 0 ? (p.punchAnim / 0.18) * 18 : 0;
      const lReach = p.punchSide === 0 && p.punchAnim > 0 ? 14 + punch : -16;
      const lx = p.x + aimX * lReach - perpX * 6;
      const ly = p.y - 2 + aimY * lReach - perpY * 6 + Math.sin(sim.time * 3.5) * 1.4;
      const lFrames = hasMantle ? gSets.bladeClamped : (p.punchSide === 0 && p.punchAnim > 0 ? gSets.punch : gSets.idle);
      this._drawGauntlet(ctx, lFrames[Math.floor(sim.time * 8) % lFrames.length], lx, ly, p.aim);
    }

    const blink = p.iframes > 0 && p.hurtPortraitTimer > 0 && Math.floor(sim.time * 24) % 2 === 0;
    const isShifting = p.shiftTransTimer > 0 && p.shiftTransMax > 0;
    if (isShifting) {
      const prog = Math.max(0, Math.min(0.999, 1 - p.shiftTransTimer / p.shiftTransMax));
      const masks = this.sprites.fracture.psycheMasks[per.id] || this.sprites.fracture.psycheMasks.von;
      const mask = masks[Math.min(2, Math.floor(prog * 3))];
      ctx.drawImage(
        mask,
        Math.round(p.x - mask.width / 2),
        Math.round(p.y - 16 - Math.round(prog * 6) - mask.height / 2)
      );

      const prevId = p.prevPersonaId || per.id;
      const prevSet = this.sprites.chars.personas[prevId] || this.sprites.chars.personas.von;
      const phantom = prevSet.anims.idle[0];
      const peel = 4 + prog * 18;
      const jitX = Math.round(Math.sin(sim.time * 82) * 2);
      const jitY = Math.round(Math.cos(sim.time * 67) * 1.5);
      ctx.save();
      ctx.globalAlpha = Math.max(0.05, 0.55 * (1 - prog));
      ctx.translate(Math.round(p.x - p.shiftDirX * peel + jitX), Math.round(p.y + 8 - p.shiftDirY * peel + jitY));
      if (p.flip) ctx.scale(-1, 1);
      ctx.drawImage(phantom, -Math.round(phantom.width / 2), -30);
      ctx.restore();
    }

    {
      const baseFrame = this.sprites.getPlayerFrame(per.id, p.animState, p.animTime);
      const drawFrame = (p.flash > 0 || p.shiftFlash > 0.18)
        ? this.sprites.chars.getFlashCanvas(baseFrame)
        : baseFrame;
      ctx.save();
      if (blink) ctx.globalAlpha = 0.4; // dim rather than vanish, so you never lose yourself
      ctx.translate(Math.round(p.x), Math.round(p.y + 8));
      if (p.flip) ctx.scale(-1, 1);
      if (isShifting && (1 - p.shiftTransTimer / p.shiftTransMax) < 0.45) {
        const prevId = p.prevPersonaId || per.id;
        const prevSet = this.sprites.chars.personas[prevId] || this.sprites.chars.personas.von;
        const prevFrame = prevSet.anims.idle[0];
        const bands = [[0, 10], [10, 11], [21, 11]];
        const phase = Math.floor(sim.time * 45);
        for (let bi = 0; bi < bands.length; bi++) {
          const [sy, sh] = bands[bi];
          const src = (bi + phase) % 2 === 0 ? drawFrame : prevFrame;
          const bh = Math.min(sh, src.height - sy);
          if (bh <= 0) continue;
          const jx = ((bi + phase) % 2 === 0 ? 1 : -1) * 2;
          ctx.drawImage(src, 0, sy, src.width, bh, -Math.round(src.width / 2) + jx, -30 + sy, src.width, bh);
        }
      } else {
        ctx.drawImage(drawFrame, -Math.round(drawFrame.width / 2), -30);
      }
      ctx.restore();
    }

    if (per.id === 'von' && !(p.oneHandTimer > 0) && !(p.barrageTicks > 0)) {
      const punch = p.punchAnim > 0 ? (p.punchAnim / 0.18) * 18 : 0;
      const rReach = p.punchSide === 1 && p.punchAnim > 0 ? 15 + punch : 16;
      const rx = p.x + aimX * rReach + perpX * 6;
      const ry = p.y - 2 + aimY * rReach + perpY * 6 + Math.cos(sim.time * 3.5) * 1.4;
      const rFrames = hasMantle ? gSets.bladeClamped : (p.punchSide === 1 && p.punchAnim > 0 ? gSets.punch : gSets.idle);
      this._drawGauntlet(ctx, rFrames[Math.floor(sim.time * 8 + 1) % rFrames.length], rx, ry, p.aim);
    }
    ctx.restore();
    if (p.boomerang) {
      const bm = p.boomerang;
      const bmFrames = hasMantle ? gSets.bladeClamped : gSets.punch;
      const sp = sim.player;
      const len = Math.hypot(bm.x - sp.x, bm.y - sp.y);
      for (let d = 8; d < len - 6; d += 5) {
        const k = d / len;
        const lx = sp.x + (bm.x - sp.x) * k;
        const ly = sp.y + (bm.y - sp.y) * k;
        const odd = Math.floor(d / 5) % 2;
        pxRect(ctx, lx - 2, ly - 2, odd ? 5 : 4, odd ? 4 : 5, PAL.ink);
        pxRect(ctx, lx - 1, ly - 1, odd ? 3 : 2, odd ? 2 : 3, odd ? '#ffcb47' : '#dfa43a');
      }
      // knuckles first, whichever way it is travelling
      const facing = bm.phase === 'back' ? Math.atan2(bm.y - sp.y, bm.x - sp.x) : bm.angle;
      ctx.save();
      ctx.translate(bm.x, bm.y);
      ctx.scale(1.6, 1.6);
      this._drawGauntlet(ctx, bmFrames[Math.floor(sim.time * 18) % bmFrames.length], 0, 0, facing);
      ctx.restore();
    }
    if (p.stitchAnchor) {
      const sa = p.stitchAnchor;
      const pulse = Math.floor(sim.time * 14) % 2 === 0;
      ctx.save();
      ctx.strokeStyle = pulse ? PAL.parchmentHi : PAL.brass;
      ctx.setLineDash([2, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.round(sa.x) + 0.5, Math.round(sa.y) + 0.5);
      ctx.lineTo(Math.round(p.x) + 0.5, Math.round(p.y) + 0.5);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
      const ax0 = Math.round(sa.x);
      const ay0 = Math.round(sa.y);
      const ac = pulse ? PAL.parchmentHi : PAL.brassLight;
      pxRect(ctx, ax0 - 1, ay0 - 3, 3, 7, PAL.ink);
      pxRect(ctx, ax0 - 3, ay0 - 1, 7, 3, PAL.ink);
      pxRect(ctx, ax0, ay0 - 2, 1, 5, ac);
      pxRect(ctx, ax0 - 2, ay0, 5, 1, ac);
      pxRect(ctx, ax0, ay0, 1, 1, pulse ? '#ffffff' : PAL.brass);
    }
    if (p.stakeState) {
      const pct = Math.max(0, Math.min(1, p.stakeState.timer / (p.stakeState.maxTimer || 1.5)));
      const col = Math.floor(sim.time * 14) % 2 === 0 ? PAL.payoffGold || PAL.brassLight : PAL.mintHi;
      pxEllipseRing(ctx, p.x, p.y, 13, 10, col, 2, Math.floor(sim.time * 14));
      pxRect(ctx, p.x - 8, p.y - 20, 16, 2, PAL.ink);
      pxRect(ctx, p.x - 8, p.y - 20, Math.max(1, Math.round(16 * pct)), 2, col);
    }

    const ax = p.x + aimX * 19;
    const ay = p.y + aimY * 19;
    pxRect(ctx, ax - 1, ay - 1, 2, 2, per.accent);

    // Touhou focus micro-hurtbox core pip while any curtain / soloist bullet is live!
    if (sim.hasCurtainBullets()) {
      pxRect(ctx, p.x - 2, p.y - 2, 4, 4, PAL.ink);
      pxRect(ctx, p.x - 1, p.y - 1, 2, 2, Math.floor(sim.time * 16) % 2 === 0 ? '#ffffff' : PAL.mintHi);
    }
  }

  _drawSlugs(ctx, sim) {
    const sets = this.sprites.abilities.slugs;
    for (const s of sim.slugs) {
      if (s.team === 'e') continue; // Drawn LAST in _drawEnemyBullets!

      if (s.born === 'e' && !s.card && !s.isShrapnel) {
        const x = Math.round(s.x);
        const y = Math.round(s.y);
        const r = s.boosted ? 6 : 5;
        const v = Math.hypot(s.vx, s.vy);
        if (v > 20) {
          for (let t = 3; t >= 1; t--) {
            ctx.globalAlpha = 0.6 * (1 - t / 4);
            pxRect(ctx, x - (s.vx / v) * t * 5 - 2, y - (s.vy / v) * t * 5 - 2, 4, 4, '#4db8ff');
          }
          ctx.globalAlpha = 1;
        }
        pxEllipse(ctx, x, y, r, r, PAL.ink);
        pxEllipse(ctx, x, y, r - 1, r - 1, '#4db8ff');
        pxEllipse(ctx, x, y, r - 3, r - 3, '#ffffff');
        continue;
      }

      if (s.hanging && s.hangPhase === 'hover') {
        if (s.staked) {
          pxEllipseRing(ctx, s.x, s.y, 7, 7, Math.floor(sim.time * 14) % 2 === 0 ? (PAL.payoffGold || PAL.brassLight) : PAL.mintHi);
        }
        const blink = !s.staked && s.hangTimer < 0.4 && Math.floor(sim.time * 16) % 2 === 0;
        if (blink) ctx.globalAlpha = 0.45;
        const f = sets.hangingHover[Math.floor(sim.time * 8 + s.id) % sets.hangingHover.length];
        ctx.drawImage(f, Math.round(s.x - f.width / 2), Math.round(s.y - f.height / 2));
        ctx.globalAlpha = 1;
        continue;
      }

      let frames = sets.hangingZip;
      let fps = 10;
      if (s.boosted) { frames = sets.boosted; fps = 16; }
      else if (s.isShrapnel) { frames = sets.shrapnel; fps = 14; }
      else if (s.countered) { frames = sets.countered; fps = 12; }

      const f = frames[Math.floor(sim.time * fps + s.id) % frames.length];
      const angle = Math.atan2(s.vy, s.vx);
      ctx.save();
      ctx.translate(Math.round(s.x), Math.round(s.y));
      ctx.rotate(angle);
      ctx.drawImage(f, -Math.round(f.width / 2), -Math.round(f.height / 2));
      ctx.restore();
    }
  }

  // Enemy shots once more, over damage numbers, banners and HUD, so text never hides one
  _drawShotsOnTop(ctx, sim) {
    if (sim.dead || sim.dyingTimer > 0 || sim.bossVictory || (sim.run && sim.run.pendingModal) || sim.stageTransition?.timer > 0) return;
    ctx.save();
    ctx.scale(RND_SCALE, RND_SCALE);
    this._drawEnemyBullets(ctx, sim);
    ctx.restore();
  }

  // Exclusive high-contrast enemy bullet look drawn LAST!
  _drawEnemyBullets(ctx, sim) {
    for (const s of sim.slugs) if (s.team === 'e') this._drawEnemyShot(ctx, sim, s);
  }

  // A small picture of what hit you, for the run stats
  portrait(sim, icon) {
    const canvas = document.createElement('canvas');
    const big = icon.foe && (icon.foe.isBoss || icon.foe.isEpic);
    canvas.width = canvas.height = icon.shot ? 24 : (big ? 48 : 32);
    canvas.className = 'hit-icon';
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    // drawn at the origin, standing still, at full health
    if (icon.shot) this._drawEnemyShot(ctx, { time: 0, player: { x: 0, y: 0 } }, { ...icon.shot, x: 0, y: 0, vx: 60, vy: 0, dir: 0, turn: 0, age: 0, back: 1, warp: 0, id: 0 });
    else this._drawSingleEnemy(ctx, sim, { ...icon.foe, x: 0, y: 0, flash: 0, hp: icon.foe.maxHp, ghostHp: 0, height: 0, state: 'idle', stunTimer: 0, exposedTimer: 0, invulnTimer: 0, hidden: false });
    return canvas;
  }

  _drawEnemyShot(ctx, sim, s) {
      const sx = Math.round(s.x);
      const sy = Math.round(s.y);
      // COLOUR says what you can do, everywhere in the game: violet parry, white break,
      // orange never hit (it blows up), red is an ordinary shot.
      // SHAPE says how it moves: square straight, dot bends, hollow box rides the edge, bar comes back.
      const violet = s.heavy || s.isSoloist;
      const col = violet ? '#a855f7' : s.bomb ? '#ff9d2e' : s.soft ? '#fff6e5' : PAL.vermilion;
      const v = Math.hypot(s.vx, s.vy);
      if (s.motion === 'portal' && s.warp > 0) {
        const k = s.warp / 0.8;
        pxEllipseRing(ctx, sx, sy, 11, 13, col, 3, Math.floor(sim.time * 30));
        pxEllipseRing(ctx, sx, sy, Math.round(3 + 14 * k), Math.round(3 + 16 * k), '#ffffff', 2, -Math.floor(sim.time * 24));
        ctx.globalAlpha = 0.45;
        pxLine(ctx, sx, sy, sim.player.x, sim.player.y, col, 1);
        ctx.globalAlpha = 1;
      } else if (s.motion === 'portal') {
        pxEllipseRing(ctx, sx, sy, 8, 8, col, 2, Math.floor(sim.time * 24));
      } else if (s.motion && v > 1) {
        // a trail: longer the faster it goes; bent for curves
        const n = s.motion === 'accel' ? Math.round(2 + v / 28) : 4;
        for (let t = 1; t <= n; t++) {
          const back = s.dir - (s.motion === 'curve' ? s.turn * t * 0.06 : 0);
          const sign = s.motion === 'boomerang' && s.age > s.back ? -1 : 1;
          ctx.globalAlpha = 0.6 * (1 - t / (n + 1));
          pxRect(ctx, sx - Math.cos(back) * t * 4 * sign - 1, sy - Math.sin(back) * t * 4 * sign - 1, 3, 3, col);
        }
        ctx.globalAlpha = 1;
      }
      if (s.motion === 'homing' && s.age < 2.6) {
        // a lock-on reticle while it is still steering
        rndCornerBrackets(ctx, sx, sy, 7 + (Math.floor(sim.time * 8) % 2), col, false);
        // second pass: an outer flashing lock, this one can be killed
        if (s.bounced && Math.floor(sim.time * 10) % 2) rndCornerBrackets(ctx, sx, sy, 11, '#f2e5c6', false);
      }
      if (s.ghost) {
        // comet: goes through pillars
        const a = Math.atan2(s.vy, s.vx);
        for (let t = 5; t >= 1; t--) {
          ctx.globalAlpha = 0.7 * (1 - t / 6);
          pxRect(ctx, sx - Math.cos(a) * t * 3 - 2, sy - Math.sin(a) * t * 3 - 2, 4, 4, col);
        }
        ctx.globalAlpha = 1;
        pxEllipseRing(ctx, sx, sy, 5, 5, col, 1, 0);
      }
      const round = (rad, c) => {
        for (let row = -rad; row <= rad; row++) { const w = Math.round(Math.sqrt(rad * rad + rad - row * row)); pxRect(ctx, sx - w, sy + row, w * 2 + 1, 1, c); }
      };
      if (s.bomb && !s.fromPattern) {
        // big round bomb with a sparking fuse and a warning ring
        const blink = Math.floor(sim.time * 8) % 2;
        round(5, PAL.ink); round(4, col);
        pxRect(ctx, sx - 1, sy - 1, 3, 3, blink ? '#ffffff' : '#7a2a0a');
        pxLine(ctx, sx + 3, sy - 4, sx + 6, sy - 8, '#f2e5c6', 1);
        pxRect(ctx, sx + 5, sy - 10, 3, 3, blink ? '#ffcb47' : '#ffffff');
        pxEllipseRing(ctx, sx, sy, 8, 8, col, 3, Math.floor(sim.time * 16));
        return;
      }
      if (s.bomb) {
        round(5, PAL.ink); round(4, col);
      } else if (s.motion === 'curve' || s.motion === 'wave' || s.motion === 'comma') {
        round(4, PAL.ink); round(3, col);
      } else if (s.motion === 'split') {
        // fat, with the three it will become showing on it
        round(5, PAL.ink); round(4, col);
        for (const [dx, dy] of [[0, -3], [-3, 2], [3, 2]]) pxRect(ctx, sx + dx - 1, sy + dy - 1, 2, 2, PAL.ink);
      } else if (s.motion === 'boomerang') {
        const a = sim.time * 16;
        pxLine(ctx, sx - Math.cos(a) * 8, sy - Math.sin(a) * 8, sx + Math.cos(a) * 8, sy + Math.sin(a) * 8, col, 2);
        round(2, col);
      } else {
        pxRect(ctx, sx - 4, sy - 4, 8, 8, PAL.ink);
        pxRect(ctx, sx - 3, sy - 3, 6, 6, col);
      }
      pxRect(ctx, sx - 1, sy - 1, 2, 2, s.soft ? '#9c93b4' : '#ffffff');
      if (s.bomb && s.fromPattern) {
        // a lit fuse, so orange reads without the colour
        pxLine(ctx, sx + 2, sy - 3, sx + 4, sy - 6, '#f2e5c6', 1);
        pxRect(ctx, sx + 3, sy - 8, 3, 3, Math.floor(sim.time * 10 + s.id) % 2 ? '#ffffff' : '#ffcb47');
      }
      if (violet) {
        // violet also sparks, so it reads without the colour
        const spikes = Math.floor(sim.time * 10 + s.id) % 2 ? [[0, -7], [0, 7], [-7, 0], [7, 0]] : [[-5, -5], [5, -5], [-5, 5], [5, 5]];
        for (const [dx, dy] of spikes) pxRect(ctx, sx + dx, sy + dy, 2, 2, '#e9b8ff');
      }
  }

  // Nearest-3 combo-ready brackets using real strike-arc checks
  _drawComboBrackets(ctx, sim) {
    const p = sim.player;
    const per = sim.getActivePersona();
    const candidates = [];

    for (const s of sim.slugs) {
      if (s.isShrapnel || s.boosted) continue;
      const d = distBetween(p.x, p.y, s.x, s.y);
      if (d > 78) continue;
      const activeHit = (per.id === 'von' && circleHitsArc(s.x, s.y, s.r + 3, p.x, p.y, p.aim, 38, 1.28)) ||
        (per.id === 'snip' && circleHitsArc(s.x, s.y, s.r + 3, p.x, p.y, p.aim, 32, 1.48));
      candidates.push({ d, x: s.x, y: s.y, r: 7, active: activeHit, col: activeHit ? per.accent : (per.id === 'von' ? PAL.magenta : PAL.brass) });
    }

    for (const n of sim.needles) {
      if (n.mode !== 'pin' && n.mode !== 'prism') continue;
      const d = distBetween(p.x, p.y, n.x, n.y);
      if (d > 78) continue;
      const activeHit = (per.id === 'von' && circleHitsArc(n.x, n.y, n.r + 4, p.x, p.y, p.aim, 38, 1.28)) ||
        (per.id === 'rig' && n.mode === 'prism');
      candidates.push({ d, x: n.x, y: n.y, r: 9, active: activeHit, col: activeHit ? per.accent : (per.id === 'rig' ? PAL.brass : PAL.mint) });
    }

    for (const tr of sim.traps) {
      if (tr.detonateTimer >= 0) continue;
      const d = distBetween(p.x, p.y, tr.x, tr.y);
      if (d > 78) continue;
      const activeHit = (per.id === 'von' && circleHitsArc(tr.x, tr.y, tr.r + 3, p.x, p.y, p.aim, 36, 1.28)) ||
        (per.id === 'snip' && circleHitsArc(tr.x, tr.y, tr.r + 3, p.x, p.y, p.aim, 32, 1.48));
      candidates.push({ d, x: tr.x, y: tr.y, r: 9, active: activeHit, col: activeHit ? per.accent : PAL.brass });
    }

    for (const die of sim.dice) {
      if (die.cracked) continue;
      const d = distBetween(p.x, p.y, die.x, die.y);
      if (d > 78) continue;
      const activeHit = per.id === 'von' && circleHitsArc(die.x, die.y, die.r + 5, p.x, p.y, p.aim, 40, 1.28);
      candidates.push({ d, x: die.x, y: die.y, r: 9, active: activeHit, col: activeHit ? per.accent : PAL.brass });
    }

    candidates.sort((a, b) => a.d - b.d);
    const limit = Math.min(3, candidates.length);
    for (let i = 0; i < limit; i++) {
      const c = candidates[i];
      rndCornerBrackets(ctx, c.x, c.y, c.r, c.col, c.active);
    }

    // Enemy payoff-eligibility brackets (CARVE for SNIP, CASH OUT for RIG)
    const pulse = Math.floor(sim.time * 12) % 2 === 0;
    const snipUnlocked = isPersonaUnlocked(sim.prog, 'snip');
    const rigUnlocked = isPersonaUnlocked(sim.prog, 'rig');
    const rigQReady = !!(p.cds && p.cds.rig && p.cds.rig.q <= 0);
    for (const e of sim.enemies) {
      const d = distBetween(p.x, p.y, e.x, e.y);
      const carveOk = snipUnlocked && d <= 64 &&
        (e.isThrown || e.pinTimer > 0 || e.stunTimer > 0.15 || e.bleedStacks >= 2) &&
        (e.carveCd ?? 0) <= 0;
      const cashOutOk = rigUnlocked && d <= 82 &&
        (e.bleedStacks >= 1 || e.cardMarkedTimer > 0) &&
        rigQReady;
      if (carveOk) {
        const active = per.id === 'snip';
        const rr = e.r + (active && pulse ? 6 : 4);
        rndCornerBrackets(ctx, e.x, e.y, rr, active && pulse ? '#ff85c0' : PAL.magenta, active);
      }
      if (cashOutOk) {
        const active = per.id === 'rig';
        const pad = carveOk ? 3 : 0;
        const rr = e.r + (active && pulse ? 6 : 4) + pad;
        rndCornerBrackets(ctx, e.x, e.y, rr, active && pulse ? (PAL.payoffGold || PAL.brassLight) : PAL.brass, active);
      }
    }
  }

  _drawEffectsOver(ctx, sim, juice) {
    const frc = this.sprites.fracture;
    for (const t of sim.tethers) {
      ctx.globalAlpha = t.activeWire ? 0.92 : Math.max(0.25, t.life / t.max);
      if (t.activeWire) {
        const pulse = Math.floor(sim.time * 18) % 2 === 0;
        pxLine(ctx, t.x0, t.y0, t.x1, t.y1, pulse ? PAL.magenta : PAL.parchmentHi, 1);
      } else {
        pxLine(ctx, t.x0, t.y0, t.x1, t.y1, PAL.magenta, 2);
        pxLine(ctx, t.x0, t.y0, t.x1, t.y1, PAL.parchmentHi, 1);
      }
      const hk = frc.garroteHook[Math.floor(sim.time * 16) % frc.garroteHook.length];
      ctx.save();
      ctx.translate(Math.round(t.x1), Math.round(t.y1));
      ctx.rotate(t.angle);
      ctx.drawImage(hk, -Math.round(hk.width / 2), -Math.round(hk.height / 2));
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    for (const h of sim.hemlines) {
      const idx = h.snapped ? (h.timer < h.max * 0.2 ? 2 : 1) : 0;
      const sh = frc.hemlineShears[idx];
      ctx.drawImage(sh, Math.round(h.x - 20), Math.round(h.y - 24));
    }

    const gClap = this.sprites.chars.gauntlets.punch;
    const clapFrame = gClap[Math.floor(sim.time * 16) % gClap.length];
    for (const c of sim.claps || []) {
      const perp = c.aim + Math.PI / 2;
      if (!c.snapped) {
        const prog = Math.max(0, Math.min(1, 1 - c.timer / c.max));
        const off = c.rad * (1 - prog * 0.85);
        pxEllipseRing(ctx, c.x, c.y, c.rad, Math.round(c.rad * 0.72), '#dfa43a', 2, Math.floor(sim.time * 18));
        for (const side of [-1, 1]) {
          const gx = c.x + Math.cos(perp) * off * side;
          const gy = c.y + Math.sin(perp) * off * side;
          const ang = perp + (side === 1 ? Math.PI : 0);
          ctx.save();
          ctx.translate(Math.round(gx), Math.round(gy));
          ctx.scale(1.35, 1.35);
          this._drawGauntlet(ctx, clapFrame, 0, 0, ang);
          ctx.restore();
        }
      } else {
        const a = Math.max(0, c.timer / c.fade);
        ctx.globalAlpha = a;
        const seam = Math.round(c.rad * 0.65);
        pxLine(ctx, c.x - Math.cos(c.aim) * seam, c.y - Math.sin(c.aim) * seam, c.x + Math.cos(c.aim) * seam, c.y + Math.sin(c.aim) * seam, '#ffcb47', 5);
        pxLine(ctx, c.x - Math.cos(c.aim) * seam, c.y - Math.sin(c.aim) * seam, c.x + Math.cos(c.aim) * seam, c.y + Math.sin(c.aim) * seam, '#ffffff', 2);
        ctx.globalAlpha = 1;
      }
    }

    const slashSets = this.sprites.abilities.slashes;
    for (const sl of juice.slashes) {
      const frames = sl.style ? slashSets[sl.style] : null;
      if (frames) {
        const idx = Math.min(frames.length - 1, Math.floor((1 - sl.life / sl.max) * frames.length));
        const f = frames[Math.max(0, idx)];
        const ox = SLASH_PIVOT_X[sl.style] ?? 6;
        ctx.save();
        ctx.translate(Math.round(sl.x), Math.round(sl.y));
        ctx.rotate(sl.angle);
        if (sl.flipY) ctx.scale(1, -1);
        // the fist art is painted orange: turn it blue when VON is running that hot
        if (sl.col === '#3b8cff') ctx.filter = 'hue-rotate(195deg) saturate(1.4)';
        ctx.drawImage(f, -ox, -Math.round(f.height / 2));
        ctx.restore();
      } else {
        const a = sl.life / sl.max;
        ctx.globalAlpha = a;
        if (sl.full) {
          pxEllipseRing(ctx, sl.x, sl.y, sl.radius, sl.radius, sl.col);
        } else {
          const rad = sl.radius * 0.88;
          const half = sl.halfSpread || 0.7;
          const span = Math.max(0.05, half * 2);
          const steps = Math.max(6, Math.ceil((span * rad) / 2.5));
          const start = sl.angle - half;
          for (let i = 0; i <= steps; i++) {
            const ang = start + (span * i) / steps;
            const bx = Math.round(sl.x + Math.cos(ang) * rad);
            const by = Math.round(sl.y + Math.sin(ang) * rad);
            pxRect(ctx, bx - 1, by - 1, 2, 2, sl.col);
          }
        }
        ctx.globalAlpha = 1;
      }
    }

    const burstSets = this.sprites.abilities.bursts;
    for (const b of juice.bursts) {
      const frames = burstSets[b.kind];
      if (!frames) continue;
      const idx = Math.min(frames.length - 1, Math.floor((1 - b.life / b.max) * frames.length));
      const f = frames[Math.max(0, idx)];
      // One pixel size everywhere: draw bursts at crisp 1x scale!
      ctx.drawImage(f, Math.round(b.x - f.width / 2), Math.round(b.y - f.height / 2));
    }

    for (const bm of juice.beams) {
      ctx.globalAlpha = Math.max(0.15, bm.life / bm.max);
      // a heavy beam starts fat and thins as it fades
      const w = bm.w > 3 ? Math.max(3, Math.round(bm.w * (bm.life / bm.max))) : 3;
      pxLine(ctx, bm.x0, bm.y0, bm.x1, bm.y1, bm.col, w);
      pxLine(ctx, bm.x0, bm.y0, bm.x1, bm.y1, PAL.parchmentHi, w > 3 ? 2 : 1);
    }
    ctx.globalAlpha = 1;

    for (const pt of juice.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      pxRect(ctx, pt.x, pt.y, pt.size, pt.size, pt.col);
    }
    ctx.globalAlpha = 1;
  }

  // What this combo has done to each foe, over its head: bigger and hotter as it grows.
  _drawComboDamage(ctx, sim) {
    if (sim.comboTimer <= 0) return;
    for (const e of sim.enemies) {
      if (e.hidden || e.hp <= 0 || !(e.comboHits > 1)) continue;
      const n = Math.round(e.comboDmg);
      const pop = Math.max(0, 1 - (sim.time - e.comboAt) / 0.18);
      const size = Math.round(13 + Math.min(9, n / 14) + pop * 6);
      const col = pop > 0.6 ? '#ffffff' : (n >= 120 ? '#ff3d9a' : (n >= 60 ? '#ff8a3d' : '#ffcb47'));
      ctx.globalAlpha = Math.min(1, sim.comboTimer / 0.6);
      rndHudText(ctx, `${n}`, e.x * RND_SCALE, (e.y - e.r - 17) * RND_SCALE - size * 0.5, col, size, 'center', PAL.ink);
    }
    ctx.globalAlpha = 1;
  }

  _drawFloatsHiRes(ctx, juice, sim) {
    // a foe showing its combo total doesn't also show single hits
    const tallied = new Set(sim.comboTimer > 0 ? sim.enemies.filter((e) => e.comboHits > 1).map((e) => e.id) : []);
    for (const fl of juice.floats) {
      if (fl.kind === 'num' && tallied.has(fl.targetId)) continue;
      ctx.globalAlpha = Math.min(1, (fl.life / fl.max) * 2);
      const isWord = fl.kind === 'word';
      const size = fl.kind === 'combo' ? 22 : (isWord ? 12 : 11);
      rndHudText(ctx, fl.text, fl.x * RND_SCALE, fl.y * RND_SCALE - size * 0.5, fl.col, size, 'center', PAL.ink);
    }
    ctx.globalAlpha = 1;
  }

  _drawDebugOverlay(ctx, sim) {
    for (const b of ARENA.pillars) pxStrokeRect(ctx, b.x, b.y, b.w, b.h, '#ffe047');
    pxStrokeRect(ctx, ARENA.bounds.x, ARENA.bounds.y, ARENA.bounds.w, ARENA.bounds.h, 'rgba(255,224,71,0.55)');

    const p = sim.player;
    pxEllipseRing(ctx, p.x, p.y, p.r, p.r, '#3ee08e');
    const pvX = p.vx + p.moveVx;
    const pvY = p.vy + p.moveVy;
    if (Math.hypot(pvX, pvY) > 6) pxLine(ctx, p.x, p.y, p.x + pvX * 0.14, p.y + pvY * 0.14, '#5ee0a8');
    if (p.dashGrace > 0) pxEllipseRing(ctx, p.x, p.y, p.r + 4, p.r + 4, '#ffcb47');
    if (p.ctrActive > 0) pxEllipseRing(ctx, p.x, p.y, p.r + 7, p.r + 7, '#ffffff');
    if (p.ctrWhiff > 0) pxEllipseRing(ctx, p.x, p.y, p.r + 5, p.r + 5, '#e8432e');

    for (const e of sim.enemies) {
      pxEllipseRing(ctx, e.x, e.y, e.r, e.r, '#e8432e');
      if (Math.hypot(e.vx, e.vy) > 4) pxLine(ctx, e.x, e.y, e.x + e.vx * 0.12, e.y + e.vy * 0.12, '#ffe047');
    }
    for (const s of sim.slugs) pxEllipseRing(ctx, s.x, s.y, s.r, s.r, '#3cf0e8');
    for (const n of sim.needles) pxEllipseRing(ctx, n.x, n.y, n.r, n.r, '#ff3d9a');
    for (const tr of sim.traps) pxEllipseRing(ctx, tr.x, tr.y, tr.r, tr.r, '#dfa43a');

    const entTotal = 1 + sim.enemies.length + sim.slugs.length + sim.needles.length + sim.traps.length + sim.dice.length;
    const per = sim.getActivePersona();
    const dbg = `SIM:${sim.lastSimMs.toFixed(1)}MS E:${entTotal} S:${sim.slugs.length} B:${sim.needles.length} T:${sim.traps.length} | ${per.dash.name}`;
    const dw = pxTextWidth(dbg) + 8;
    pxRect(ctx, WORLD_W - 4 - dw, 36, dw, 9, 'rgba(11,7,16,0.9)');
    pxText(ctx, dbg, WORLD_W - 8, 38, '#5ee0a8', null, 'right');
  }

  _drawHud(ctx, sim) {
    const p = sim.player;
    const per = sim.getActivePersona();
    const pSet = this.sprites.chars.personas[per.id].portraits;
    const portrait = p.hurtPortraitTimer > 0
      ? pSet.hurt
      : (p.atkPortraitTimer > 0 ? pSet.attack : pSet.normal);

    // Pulsing corner fracture brackets when Fracture Heat >= 2 (drawn at 2x native)
    if (p.fractureHeat >= 2) {
      const b = ARENA.bounds;
      const pulse = Math.sin(sim.time * 16) > 0;
      const bc = p.sceneStealReady ? (pulse ? PAL.magenta : (PAL.payoffGold || PAL.brassLight)) : (pulse ? PAL.vermilion : PAL.brass);
      const bx0 = b.x * RND_SCALE;
      const by0 = b.y * RND_SCALE;
      const bw0 = b.w * RND_SCALE;
      const bh0 = b.h * RND_SCALE;
      const len = 20;
      pxRect(ctx, bx0, by0, len, 4, bc);
      pxRect(ctx, bx0, by0, 4, len, bc);
      pxRect(ctx, bx0 + bw0 - len, by0, len, 4, bc);
      pxRect(ctx, bx0 + bw0 - 4, by0, 4, len, bc);
      pxRect(ctx, bx0, by0 + bh0 - 4, len, 4, bc);
      pxRect(ctx, bx0, by0 + bh0 - len, 4, len, bc);
      pxRect(ctx, bx0 + bw0 - len, by0 + bh0 - 4, len, 4, bc);
      pxRect(ctx, bx0 + bw0 - 4, by0 + bh0 - len, 4, len, bc);
    }

    // Top-left: 48x48 Portrait + Persona Name + 2x Hearts + Encore Bar (x=6..204, y=6..58)
    pxRect(ctx, 6, 6, 52, 52, PAL.ink);
    pxRect(ctx, 8, 8, 48, 48, per.accent);
    if (p.shiftTransTimer > 0.12) {
      const prevSet = (this.sprites.chars.personas[p.prevPersonaId] || pSet).portraits;
      const prevPortrait = prevSet.normal;
      const tear = (Math.floor(sim.time * 40) % 2 === 0 ? 1 : -1) * 4;
      ctx.save();
      ctx.beginPath();
      ctx.rect(8, 8, 48, 48);
      ctx.clip();
      ctx.drawImage(prevPortrait, 0, 0, 24, 12, 8 + tear, 8, 48, 24);
      ctx.drawImage(portrait, 0, 12, 24, 12, 8 - tear, 32, 48, 24);
      ctx.restore();
    } else {
      ctx.drawImage(portrait, 8, 8, 48, 48);
    }

    pxRect(ctx, 60, 6, 142, 52, PAL.ink);
    pxRect(ctx, 62, 8, 138, 48, PAL.hudBg);
    pxRect(ctx, 62, 8, 138, 2, per.accent);
    rndHudText(ctx, `[${p.personaIndex + 1}] ${per.name}`, 68, 13, per.accent, 11, 'left', null);
    const heartX = p.maxHp > 6 ? 122 : 126;
    const heartStep = p.maxHp > 6 ? 11 : 12;
    for (let i = 0; i < p.maxHp; i++) {
      rndDrawHeart2x(ctx, heartX + i * heartStep, 13, i < p.hp, PAL.vermilion);
    }
    // Flash the hearts you just lost
    if (p.hitFx > 0 && Math.floor(p.hitFx * 14) % 2 === 0) {
      for (let i = p.hp; i < Math.min(p.maxHp, p.hp + (p.hitDmg || 1)); i++) rndDrawHeart2x(ctx, heartX + i * heartStep, 13, true, '#ffffff');
    }

    const rUnlocked = isSlotUnlocked(sim.prog, 'r');
    const encPct = Math.max(0, Math.min(1, p.encore / p.maxEncore));
    const encReady = encPct >= 1 && !(p.ultHold > 0);
    if (!rUnlocked) {
      pxRect(ctx, 68, 33, 124, 15, '#1d1520');
      pxStrokeRect(ctx, 68, 33, 124, 15, '#3b2b3d');
      rndHudText(ctx, 'ENCORE [R] LOCKED', 130, 36, '#7a687c', 9, 'center', null);
    } else {
      pxRect(ctx, 68, 33, 102, 15, '#261c24');
      pxStrokeRect(ctx, 68, 33, 102, 15, '#4a3548');
      if (encPct > 0) {
        const fw = Math.round(98 * encPct);
        pxRect(ctx, 70, 35, fw, 11, encReady ? (Math.floor(sim.time * 12) % 2 === 0 ? PAL.brassLight : PAL.magenta) : PAL.plumLight);
        if (fw > 6) pxRect(ctx, 70, 35, fw, 2, encReady ? '#ffffff' : PAL.brassLight);
      }
      rndHudText(ctx, p.ultHold > 0 ? `${Math.round(p.encore)}  R IN ${Math.ceil(p.ultHold)}s` : `${Math.round(p.encore)}`, 119, 36, '#fff6e5', 9, 'center', PAL.ink);
      rndHudText(ctx, encReady ? 'R!' : 'R', 184, 35, encReady ? PAL.brassLight : '#7a687c', 11, 'center', null);
    }

    // Comic Quote Bark Banner (hi-res speech bubble)
    const bark = sim.barks.current;
    if (bark && bark.text && !sim.isBusy()) {
      const jx = bark.glitch ? Math.round(Math.sin(sim.time * 60) * 2) : 0;
      const jy = bark.glitch ? Math.round(Math.cos(sim.time * 52) * 1.4) : 0;
      const bw = rndHudTextWidth(ctx, bark.text, 10) + 18;
      const bx = 8 + jx;
      const by = RND_HUD_H - 56 + jy;
      pxRect(ctx, bx + 18, by - 6, 8, 6, bark.accent);
      pxRect(ctx, bx + 20, by - 4, 4, 6, PAL.hudBg);
      pxRect(ctx, bx, by, bw, 20, PAL.hudBg);
      pxStrokeRect(ctx, bx, by, bw, 20, bark.accent);
      rndHudText(ctx, bark.text, bx + 9, by + 5, bark.glitch ? PAL.parchmentHi : bark.accent, 10, 'left', null);
    }

    const HX = RND_HUD_W / 2 - 320; // the top-centre HUD was laid out around x=320
    // Top-center: Persona Shift tabs (1:SNIP, 2:RIG, 3:VON) + 3x cooldown ticks + Scene progress
    pxRect(ctx, HX + 214, 6, 214, 44, PAL.ink);
    pxRect(ctx, HX + 216, 8, 210, 40, PAL.hudBg);
    pxRect(ctx, HX + 216, 8, 210, 2, PAL.brass);
    PERSONA_ORDER.forEach((key, idx) => {
      const tab = PERSONAS[key];
      const unlocked = isPersonaUnlocked(sim.prog, key);
      const act = unlocked && idx === p.personaIndex;
      const tx = HX + 222 + idx * 68;
      if (!unlocked) {
        pxRect(ctx, tx, 13, 62, 15, '#19121c');
        pxStrokeRect(ctx, tx, 13, 62, 15, '#342737');
        rndHudText(ctx, `${idx + 1}: ???`, tx + 31, 16, '#69556c', 10, 'center', null);
        for (let s = 0; s < 3; s++) pxRect(ctx, tx + 5 + s * 18, 30, 14, 2, '#1e1620');
        return;
      }
      if (act) pxRect(ctx, tx, 13, 62, 15, tab.accent);
      else pxStrokeRect(ctx, tx, 13, 62, 15, '#3b2b3d');
      rndHudText(ctx, `${idx + 1}:${tab.name}`, tx + 31, 16, act ? PAL.ink : tab.accent, 10, 'center', null);
      if (p.swapLocked && !act) {
        pxRect(ctx, tx, 13, 62, 15, 'rgba(10,6,14,0.7)');
        pxLine(ctx, tx + 2, 26, tx + 59, 15, '#ff6cb4', 2);
      }
      const sc = p.cds[key];
      const slotKeys = ['q', 'w', 'e'];
      for (let s = 0; s < 3; s++) {
        const sk = slotKeys[s];
        const tickCol = !isSlotUnlocked(sim.prog, sk, key) ? '#1e1620' : (sc[sk] <= 0 ? tab.accent : '#382a3b');
        pxRect(ctx, tx + 5 + s * 18, 30, 14, 2, tickCol);
      }
    });
    // Stage progress (not on boss stages, which have their own health bar)
    if (sim.mode === 'run' && sim.stageTotal > 0 && !sim.getBoss() && !sim.fallenBoss && !sim.dead && !(sim.exits || []).length) {
      const left = sim.foesLeft();
      const done = Math.max(0, Math.min(1, 1 - left / sim.stageTotal));
      const w = 150;
      const x = 490;
      pxRect(ctx, x - 2, 67, w + 4, 11, PAL.ink);
      pxRect(ctx, x, 69, w, 7, '#2b2029');
      pxRect(ctx, x, 69, Math.round(w * done), 7, left === 0 ? PAL.mint : PAL.brassLight);
      for (let i = 1; i < sim.stageTotal; i++) pxRect(ctx, x + Math.round((w * i) / sim.stageTotal), 69, 1, 7, PAL.ink);
      rndHudText(ctx, left === 0 ? 'CLEAR' : `${left} LEFT`, x + w + 8, 67, '#f2e5c6', 10);
    }
    // Tonight's script, with the keys for it
    const sc = sim.script;
    if (sc && !sim.dead && !(sim.exits || []).length && sim.foesLeft() > 0) {
      const done = sc.have >= sc.need;
      const entry = COMBO_CODEX[sc.kind];
      const caps = [...entry.formula.matchAll(/\[(\d):\w+\] \[K:(\w+)\]/g)];
      const text = done ? `SCRIPT: ${entry.name}  NAILED!` : `SCRIPT: ${entry.name} ${sc.have}/${sc.need}`;
      const tw = rndHudTextWidth(ctx, text, 10);
      const capsW = done ? 0 : caps.reduce((w, m) => w + rndKeyCapWidth(ctx, m[1], m[2]) + 6, 8);
      let x = Math.max(8, Math.round(270 - (tw + capsW) / 2));
      pxRect(ctx, x - 6, 62, tw + capsW + 12, 21, PAL.ink);
      rndHudText(ctx, text, x, 67, done ? '#ffcb47' : '#f2e5c6', 10, 'left', null);
      x += tw + 8;
      if (!done) for (const m of caps) {
        const col = ['#ff3d9a', '#5ee0a8', '#dfa43a'][m[1] - 1];
        x += rndKeyCap(ctx, x, 64, m[1], m[2], col) + 6;
      }
    }

    // Style rank: D to S, draining; the chain that earned it underneath.
    if (p.phraseTimer > 0) {
      const rank = p.phraseRank || 0;
      const letter = ['D', 'C', 'B', 'A', 'S'][rank];
      const col = ['#c9b6c6', '#5ee0a8', '#7df9ff', '#ffcb47', '#ff3d9a'][rank];
      const bx = RND_HUD_W - 54; const by = 180;
      pxRect(ctx, bx, by, 46, 46, PAL.ink);
      pxStrokeRect(ctx, bx, by, 46, 46, rank >= 4 && Math.floor(sim.time * 8) % 2 ? '#ffffff' : col);
      rndHudText(ctx, letter, bx + 23, by + 6, col, 28, 'center', null);
      pxRect(ctx, bx + 4, by + 40, Math.round(38 * (p.phraseTimer / 2.5)), 3, col);
    }
    if (p.tagT > 0) rndHudText(ctx, 'TAG IN READY', p.x * RND_SCALE, p.y * RND_SCALE + 30, '#7df9ff', 9, 'center', PAL.ink);
    const statusTxt = sim.combo > 1 ? `${sim.combo} HIT COMBO` : sim.getRoomLabel();
    const showScenePips = sim.mode === 'run' && sim.run;
    if (showScenePips) {
      rndHudText(ctx, statusTxt, HX + 300, 35, sim.combo > 1 ? PAL.brassLight : PAL.parchment, 9, 'center', null);
      const curIdx = sim.run.sceneIndex ?? 0;
      const pulse = Math.floor(sim.time * 10) % 2 === 0;
      const bossAt = BOSS_SCENE[sim.run.act || 1];
      for (let i = 0; i <= bossAt; i++) {
        const px = HX + 418 - (bossAt + 1) * 11 + i * 11;
        const py = 36;
        if (i < curIdx) {
          pxRect(ctx, px, py, 7, 7, PAL.brass);
        } else if (i === curIdx) {
          pxRect(ctx, px, py, 7, 7, pulse ? '#ffffff' : (PAL.payoffGold || PAL.brassLight));
          if (i === bossAt) pxRect(ctx, px + 2, py + 2, 3, 3, PAL.vermilion);
        } else if (i === bossAt) {
          pxRect(ctx, px, py, 7, 7, PAL.vermilion);
          pxRect(ctx, px + 2, py + 2, 3, 3, PAL.brassLight);
        } else {
          pxRect(ctx, px, py, 7, 7, '#2e2230');
        }
      }
    } else {
      rndHudText(ctx, statusTxt, HX + 321, 35, sim.combo > 1 ? PAL.brassLight : PAL.parchment, 9, 'center', null);
    }

    // Boss Bar (hi-res centered below top-center tabs: x=186..454, y=54..80)
    const boss = sim.getBoss();
    if (boss && !sim.bossVictory) {
      pxRect(ctx, HX + 186, 60, 268, 24, PAL.ink);
      pxRect(ctx, HX + 188, 62, 264, 20, PAL.hudBg);
      pxStrokeRect(ctx, HX + 187, 61, 266, 22, boss.bossId === 'misscue' ? '#63d8f2' : PAL.brass);
      const hpPct = Math.max(0, Math.min(1, boss.hp / boss.maxHp));
      pxRect(ctx, HX + 192, 65, 212, 8, '#2b161b');
      if (hpPct > 0) pxRect(ctx, HX + 192, 65, Math.max(2, Math.round(212 * hpPct)), 8, PAL.vermilion);
      if (boss.ghostHp > boss.hp) {
        const from = Math.round(212 * hpPct);
        const to = Math.round(212 * Math.min(1, boss.ghostHp / boss.maxHp));
        pxRect(ctx, HX + 192 + from, 65, to - from, 8, '#ffffff');
        rndHudText(ctx, String(Math.round(boss.ghostHp - boss.hp)), HX + 192 + Math.min(196, to + 3), 64, '#ffffff', 10);
      }
      pxRect(ctx, HX + 298, 65, 2, 8, PAL.ink);

      const poPct = Math.max(0, Math.min(1, boss.poise / boss.maxPoise));
      pxRect(ctx, HX + 192, 75, 212, 4, '#241e18');
      pxRect(ctx, HX + 192, 75, Math.round(212 * poPct), 4, boss.stunTimer > 0 ? '#ffffff' : PAL.brassLight);

      if (boss.bossId === 'playwright') {
        drawPlaywrightHud(ctx, boss, sim.getActivePersona().id, (str, col) => rndHudText(ctx, str, HX + 462, 68, col, 10, 'left', PAL.ink), (str, col) => rndHudText(ctx, str, HX + 462, 77, col, 10, 'left', PAL.ink));
      } else if (boss.bossId === 'misscue') {
        for (let i = 0; i < boss.maxCards; i++) {
          const up = i < boss.cards;
          pxRect(ctx, HX + 412 + i * 11, 65, 8, 12, up ? PAL.brassLight : '#2b2029');
          if (up) pxRect(ctx, HX + 414 + i * 11, 67, 4, 4, PAL.mintHi);
        }
        if (boss.stunTimer > 0) rndHudText(ctx, 'BROKEN', HX + 462, 68, PAL.brassLight, 10, 'left', PAL.ink);
        else if (boss.exposedTimer > 0) rndHudText(ctx, 'OFF BOOK', HX + 462, 68, PAL.mintHi, 10, 'left', PAL.ink);
        else if (boss.spellTitle) rndHudText(ctx, boss.spellTitle, HX + 462, 68, PAL.vermilion, 10, 'left', PAL.ink);
      } else {
        const count = boss.phase === 1 ? 3 : 2;
        for (let i = 0; i < count; i++) {
          const up = boss.phase === 1 ? i < boss.pages : (boss.plates[i] && boss.plates[i].downTimer <= 0);
          pxRect(ctx, HX + 412 + i * 11, 65, 8, 12, up ? PAL.parchmentHi : '#2b2029');
          if (up) pxRect(ctx, HX + 414 + i * 11, 67, 4, 2, PAL.vermilion);
        }
        if (boss.stunTimer > 0) rndHudText(ctx, 'BROKEN', HX + 462, 68, PAL.brassLight, 10, 'left', PAL.ink);
        else if (boss.exposedTimer > 0) rndHudText(ctx, 'EXPOSED', HX + 462, 68, PAL.magenta, 10, 'left', PAL.ink);
        else if (boss.phase === 2 && boss.lastPayoffKind) {
          const banned = String(boss.lastPayoffKind).toUpperCase().replace(/[^A-Z0-9]/g, '');
          if (banned) rndHudText(ctx, `NO: ${banned}`, HX + 462, 68, PAL.brassDark, 10, 'left', PAL.ink);
        }
      }
    }

    // Top-right: Clear PARRY [SHIFT] & DASH [SPC] box (zero cryptic CTR / D5 labels!)
    const ctrUnlocked = isCounterUnlocked(sim.prog);
    pxRect(ctx, RND_HUD_W - 180, 6, 174, 44, PAL.ink);
    pxRect(ctx, RND_HUD_W - 178, 8, 170, 40, PAL.hudBg);
    pxRect(ctx, RND_HUD_W - 178, 8, 170, 2, !ctrUnlocked ? '#3a2a38' : (p.ctrCd <= 0 ? PAL.mint : PAL.wallTrim));

    rndHudText(ctx, 'PARRY [SHIFT]', RND_HUD_W - 170, 14, !ctrUnlocked ? '#6e5c70' : PAL.parchmentHi, 10, 'left', null);
    if (!ctrUnlocked) {
      rndHudText(ctx, 'LOCKED', RND_HUD_W - 14, 14, '#6e5c70', 9, 'right', null);
    } else if (p.ctrCd <= 0) {
      rndHudText(ctx, 'READY', RND_HUD_W - 14, 14, PAL.mintHi, 10, 'right', null);
    } else {
      rndHudText(ctx, `${p.ctrCd.toFixed(1)}s`, RND_HUD_W - 14, 14, PAL.brassDark, 10, 'right', null);
    }

    rndHudText(ctx, 'DASH [SPC]', RND_HUD_W - 170, 31, PAL.parchmentHi, 10, 'left', null);
    const dashFull = p.dashCharges > 0;
    pxRect(ctx, RND_HUD_W - 58, 31, 45, 10, PAL.ink);
    pxRect(ctx, RND_HUD_W - 57, 32, dashFull ? 43 : Math.round(43 * Math.min(1, p.dashRecharge / DASH_COOLDOWN)), 8, dashFull ? PAL.mint : '#6e5c70');
    if (dashFull) pxRect(ctx, RND_HUD_W - 57, 32, 43, 2, '#d9fff0');

    // Status tags underneath top-right box (Momentum / Mantle / Prisms / Scene Steal)
    let tagY = 92;
    if (p.wallKickBoostTimer > 0 && p.wallKickStacks > 0) {
      const stacks = p.wallKickStacks;
      const mult = stacks >= 2 ? '1.6' : '1.3';
      const wkCol = stacks >= 2 ? (PAL.payoffGold || PAL.brassLight) : PAL.mintHi;
      pxRect(ctx, RND_HUD_W - 156, tagY, 150, 16, PAL.hudBg);
      pxStrokeRect(ctx, RND_HUD_W - 156, tagY, 150, 16, wkCol);
      const pct = Math.max(0, Math.min(1, p.wallKickBoostTimer / 1.8));
      pxRect(ctx, RND_HUD_W - 154, tagY + 12, Math.round(146 * pct), 2, wkCol);
      rndHudText(ctx, `MOMENTUM X${mult}`, RND_HUD_W - 81, tagY + 2, wkCol, 9, 'center', PAL.ink);
      tagY += 20;
    }

    const mantleCount = sim.countMantleNeedles();
    const prismCount = sim.countPrismNeedles();
    if (per.id === 'von' && mantleCount > 0) {
      rndHudText(ctx, `MANTLE: ${mantleCount}`, RND_HUD_W - 8, tagY, PAL.magenta, 10, 'right', PAL.ink);
      tagY += 15;
    } else if (per.id === 'rig' && prismCount > 0) {
      rndHudText(ctx, `PRISMS: ${prismCount}`, RND_HUD_W - 8, tagY, PAL.mintHi, 10, 'right', PAL.ink);
      tagY += 15;
    }
    if (p.sceneStealReady) {
      const uc = Math.floor(sim.time * 12) % 2 === 0 ? PAL.magenta : (PAL.payoffGold || PAL.brassLight);
      rndHudText(ctx, 'SCENE STEAL READY!', RND_HUD_W - 8, tagY, uc, 10, 'right', PAL.ink);
      tagY += 15;
    }

    const allPersonasUnlocked = PERSONA_ORDER.every((id) => isPersonaUnlocked(sim.prog, id));
    if (allPersonasUnlocked && (p.fractureHeat > 0 || p.sceneStealReady)) {
      const pipW = 10;
      const pipH = 4;
      const pipGap = 2;
      const barW = 5 * pipW + 4 * pipGap;
      const pipX = RND_HUD_W - 8 - barW;
      const flash = Math.floor(sim.time * 12) % 2 === 0;
      const heatCol = p.sceneStealReady
        ? (flash ? PAL.magenta : (PAL.payoffGold || PAL.brassLight))
        : (PAL.payoffGold || PAL.brassLight);
      rndHudText(ctx, 'HEAT', pipX - 6, tagY - 1, heatCol, 9, 'right', PAL.ink);
      pxRect(ctx, pipX - 2, tagY, barW + 4, pipH + 4, PAL.ink);
      const filled = p.sceneStealReady ? 5 : Math.min(5, Math.max(0, p.fractureHeat || 0));
      for (let i = 0; i < 5; i++) {
        const px = pipX + i * (pipW + pipGap);
        let col = '#2b2029';
        if (i < filled) {
          if (p.sceneStealReady) {
            col = (i + (flash ? 0 : 1)) % 2 === 0 ? PAL.magenta : (PAL.payoffGold || PAL.brassLight);
          } else {
            col = i >= 3 ? PAL.magenta : (PAL.payoffGold || PAL.brassLight);
          }
        }
        pxRect(ctx, px, tagY + 2, pipW, pipH, col);
      }
      tagY += 14;
    }

    // fills as reflected shots do damage; the fuller it is, the less the next one does
    if (p.reflected > 0) {
      const k = Math.min(1, p.reflected / REFLECT_CAP);
      const cut = Math.round((1 - REFLECT_FLOOR) * k * 100);
      const col = k > 0.66 ? PAL.vermilion : (PAL.payoffGold || PAL.brassLight);
      pxRect(ctx, RND_HUD_W - 116, tagY, 108, 18, PAL.hudBg);
      rndHudText(ctx, `REFLECT -${cut}%`, RND_HUD_W - 62, tagY + 2, col, 9, 'center', PAL.ink);
      pxRect(ctx, RND_HUD_W - 112, tagY + 13, 100, 3, '#2b2029');
      pxRect(ctx, RND_HUD_W - 112, tagY + 13, Math.round(100 * k), 3, col);
      tagY += 22;
    }

    if (sim.run && sim.run.criticCurse) {
      pxRect(ctx, RND_HUD_W - 60, tagY, 52, 14, '#2d0b10');
      pxStrokeRect(ctx, RND_HUD_W - 60, tagY, 52, 14, PAL.vermilion);
      rndHudText(ctx, 'CURSED', RND_HUD_W - 34, tagY + 2, '#ff8f7d', 9, 'center', PAL.ink);
      tagY += 16;
    }

    // Next step of a string you're in the middle of: a gold frame on the key (or the tab to swap to)
    const hint = stringHint(sim);
    const hintOn = Math.floor(sim.time * 8) % 2 ? '#ffcb47' : '#ffffff';
    if (hint && PERSONA_ORDER.indexOf(hint.persona) !== p.personaIndex) {
      const tx = RND_HUD_W / 2 - 320 + 222 + PERSONA_ORDER.indexOf(hint.persona) * 68;
      pxStrokeRect(ctx, tx - 2, 11, 66, 19, hintOn);
      pxStrokeRect(ctx, tx - 3, 10, 68, 21, '#ffcb47');
    }

    // Bottom-center RMB / Q / E / R Spell Strip (native 640x384, crisp & legible!)
    const slotKeys = ['q', 'w', 'e', 'r'];
    const labels = ['RMB', 'Q', 'E', 'R'];
    const num = String(p.personaIndex + 1);
    const stealPulse = p.sceneStealReady && Math.floor(sim.time * 10) % 2 === 0;
    for (let i = 0; i < slotKeys.length; i++) {
      const sk = slotKeys[i];
      const sp = per.spells[sk];
      const sx = RND_HUD_W / 2 - 234 + i * 118;
      const sy = RND_HUD_H - 31;
      const sw = 114;
      const sh = 25;
      const unlocked = isSlotUnlocked(sim.prog, sk, per.id);
      pxRect(ctx, sx, sy, sw, sh, PAL.hudBg);
      if (!unlocked) {
        pxStrokeRect(ctx, sx, sy, sw, sh, '#312333');
        const lw = rndKeyCapWidth(ctx, num, labels[i]) + 5 + rndHudTextWidth(ctx, 'LOCKED', 10);
        const lx = Math.round(sx + (sw - lw) / 2);
        const cw = rndKeyCap(ctx, lx, sy + 4, num, labels[i], '#6b576d');
        rndHudText(ctx, 'LOCKED', lx + cw + 5, sy + 7, '#6b576d', 10, 'left', null);
        continue;
      }
      const isUlt = sk === 'r';
      const cd = isUlt ? 0 : p.cds[per.id][sk];
      const ready = isUlt ? p.encore >= p.maxEncore && !(p.ultHold > 0) : cd <= 0;

      if (!isUlt && cd > 0) {
        const wipeH = Math.max(2, Math.round((sh - 2) * Math.min(1, cd / sp.cd)));
        pxRect(ctx, sx + 1, sy + sh - 1 - wipeH, sw - 2, wipeH, 'rgba(6,4,10,0.8)');
      } else if (isUlt && p.ultHold > 0) {
        const wipeH = Math.max(2, Math.round((sh - 2) * Math.min(1, p.ultHold / ULT_COOLDOWN)));
        pxRect(ctx, sx + 1, sy + sh - 1 - wipeH, sw - 2, wipeH, 'rgba(6,4,10,0.8)');
      } else if (isUlt) {
        const fillW = Math.round((sw - 6) * encPct);
        if (fillW > 0) pxRect(ctx, sx + 3, sy + sh - 5, fillW, 3, ready ? PAL.brassLight : PAL.plumLight);
      }

      pxStrokeRect(ctx, sx, sy, sw, sh, ready ? (stealPulse ? PAL.magenta : per.accent) : PAL.wallTrim);
      // lit by a three-persona combo: use it or lose it
      const lit = isUlt && ready && p.ultLit > 0;
      if (lit) {
        pxRect(ctx, sx + 1, sy + 1, sw - 2, sh - 2, Math.floor(sim.time * 10) % 2 ? '#7a5a12' : '#4a1c4a');
        pxStrokeRect(ctx, sx - 1, sy - 1, sw + 2, sh + 2, '#ffffff');
      }
      const txt = lit ? `NOW! ${Math.ceil(p.ultLit)}` : (!isUlt && cd > 0) ? `${cd.toFixed(1)}s` : (isUlt && p.ultHold > 0 ? `${Math.ceil(p.ultHold)}s` : sp.short);
      const tw = rndKeyCapWidth(ctx, num, labels[i]) + 6 + rndHudTextWidth(ctx, txt, 10);
      const tx = Math.round(sx + (sw - tw) / 2);
      const cw = rndKeyCap(ctx, tx, sy + 4, num, labels[i], ready ? per.accent : '#8d7f93');
      rndHudText(ctx, txt, tx + cw + 6, sy + 7, ready ? '#fff6e5' : '#9c8899', 10, 'left', null);
    }

    // PARRY and DASH, left of the strip and smaller than the spells: same wipe and countdown
    {
      const small = (sx, key, name, left, max, col) => {
        const sy = RND_HUD_H - 28; const sw = 70; const sh = 19;
        const ready = left <= 0;
        pxRect(ctx, sx, sy, sw, sh, PAL.hudBg);
        if (!ready) pxRect(ctx, sx + 1, sy + sh - 1 - Math.max(2, Math.round((sh - 2) * Math.min(1, left / max))), sw - 2, Math.max(2, Math.round((sh - 2) * Math.min(1, left / max))), 'rgba(6,4,10,0.8)');
        pxStrokeRect(ctx, sx, sy, sw, sh, ready ? col : PAL.wallTrim);
        rndHudText(ctx, key, sx + 6, sy + 5, ready ? col : '#8d7f93', 8, 'left', null);
        rndHudText(ctx, ready ? name : `${left.toFixed(1)}s`, sx + sw - 5, sy + 4, ready ? '#fff6e5' : '#9c8899', 9, 'right', null);
      };
      const edge = RND_HUD_W / 2 - 234;
      small(edge - 74, 'SPC', 'DASH', p.dashCharges > 0 ? 0 : Math.max(0, DASH_COOLDOWN - p.dashRecharge), DASH_COOLDOWN, PAL.mint);
      // a violet parry leaves it locked for longer, and the box turns violet to say why
      if (isCounterUnlocked(sim.prog)) small(edge - 148, 'SHIFT', 'PARRY', p.ctrCd, p.violetParryLock ? VIOLET_COUNTER_COOLDOWN : COUNTER_COOLDOWN, p.violetParryLock ? '#c77dff' : PAL.mint);
    }

    if (hint) this._drawStringHint(ctx, sim, hint, hintOn);

    // RIG's reload button, at the end of the strip: click it or press X.
    let reloadBtn = null;
    if (per.id === 'rig') {
      const bx = RND_HUD_W - 80; const by = RND_HUD_H - 31; const bw = 76; const bh = 25;
      const busy = p.reload > 0;
      const prog = busy ? Math.max(0, Math.min(1, 1 - p.reload / RIG_RELOAD)) : 0;
      const [lo, hi] = sim.rigActiveReloadWindow();
      const inWin = busy && !p.reloadJam && prog >= lo && prog <= hi;
      const empty = p.ammo <= 1;
      const full = p.ammo >= sim.rigClip();
      pxRect(ctx, bx, by, bw, bh, PAL.hudBg);
      if (busy) {
        if (!p.reloadJam) {
          const wx = bx + 2 + Math.round(lo * (bw - 4));
          const ww = Math.max(2, Math.round((hi - lo) * (bw - 4)));
          pxRect(ctx, wx, by + bh - 6, Math.min(bw - 2 - (wx - bx), ww), 4, inWin ? '#fff0d2' : '#dfa43a');
        }
        pxRect(ctx, bx + 2, by + bh - 6, Math.round((bw - 4) * prog), 4, p.reloadJam ? '#e8432e' : '#ffcb47');
      }
      const col = inWin ? (Math.floor(sim.time * 16) % 2 ? '#ffffff' : '#ffcb47') : (busy ? (p.reloadJam ? '#e8432e' : '#ffcb47') : full ? '#8d7f93' : (empty && Math.floor(sim.time * 8) % 2 ? '#ffffff' : per.accent));
      pxStrokeRect(ctx, bx, by, bw, bh, full && !busy ? PAL.wallTrim : col);
      rndHudText(ctx, 'X', bx + 9, by + 7, col, 10, 'left', null);
      rndHudText(ctx, inWin ? 'ACTIVE!' : busy ? (p.reloadJam ? 'JAM!' : '...') : sim.inFrenzy() ? 'FREE' : `${p.ammo}/${sim.rigClip()}`, bx + 22, by + 3, inWin ? '#ffcb47' : '#fff6e5', 10, 'left', null);
      rndHudText(ctx, 'RELOAD', bx + 22, by + 13, col, 8, 'left', null);
      reloadBtn = { x: bx, y: by, w: bw, h: bh, act: 'reload' };
    }
    if (sim.input) sim.input.hudButton = reloadBtn;

    // Double-bordered Stage Banner (native 640x384; hidden during curtain transitions & death sequence)
    if (sim.stageBanner && sim.stageBanner.timer > 0 && sim.stageBanner.text && !(sim.stageTransition && sim.stageTransition.timer > 0) && !(sim.dyingTimer > 0)) {
      const bTxt = String(sim.stageBanner.text).toUpperCase();
      if (bTxt) {
        const bSub = sim.stageBanner.sub ? String(sim.stageBanner.sub).toUpperCase() : '';
        const bCol = sim.stageBanner.col || PAL.brassLight;
        const textW = Math.max(rndHudTextWidth(ctx, bTxt, 14), bSub ? rndHudTextWidth(ctx, bSub, 10) : 0);
        const bw = textW + 36;
        const bh = bSub ? 46 : 30;
        const bx = Math.round(RND_HUD_W / 2 - bw / 2);
        const by = (sim.exits || []).length ? 62 : 92; // above the hallway signs
        ctx.globalAlpha = Math.min(1, sim.stageBanner.timer * 3);
        pxRect(ctx, bx, by, bw, bh, PAL.hudBg);
        pxStrokeRect(ctx, bx, by, bw, bh, bCol);
        pxStrokeRect(ctx, bx + 4, by + 4, bw - 8, bh - 8, PAL.wallTrim);
        pxRect(ctx, bx, by, 4, 4, '#ffffff');
        pxRect(ctx, bx + bw - 4, by, 4, 4, '#ffffff');
        pxRect(ctx, bx, by + bh - 4, 4, 4, '#ffffff');
        pxRect(ctx, bx + bw - 4, by + bh - 4, 4, 4, '#ffffff');
        rndHudText(ctx, bTxt, RND_HUD_W / 2, by + 8, bCol, 14, 'center', PAL.ink);
        if (bSub) {
          rndHudText(ctx, bSub, RND_HUD_W / 2, by + 27, PAL.parchment, 10, 'center', PAL.ink);
        }
        ctx.globalAlpha = 1;
      }
    }

    if (sim.mode === 'rehearse' && sim.rehearsal) {
      const r = sim.rehearsal;
      const text = `PRACTISING ${r.label || 'IT'} - HITS ${r.hits} - [ENTER] NEW RUN`;
      const w = rndHudTextWidth(ctx, text, 11) + 20;
      pxRect(ctx, RND_HUD_W / 2 - w / 2, RND_HUD_H - 58, w, 22, PAL.ink);
      pxStrokeRect(ctx, RND_HUD_W / 2 - w / 2, RND_HUD_H - 58, w, 22, PAL.brassLight);
      rndHudText(ctx, text, RND_HUD_W / 2, RND_HUD_H - 52, PAL.brassLight, 11, 'center', null);
    }

    // Start control hint strip
    if (!sim.started && !sim.dead && !sim.bossVictory) {
      const hintParts = ['WASD Move', 'LMB Attack'];
      if (isSlotUnlocked(sim.prog, 'e', per.id)) hintParts.push('RMB/Q/E Spells');
      else if (isSlotUnlocked(sim.prog, 'w', per.id)) hintParts.push('RMB/Q Spells');
      else if (isSlotUnlocked(sim.prog, 'q')) hintParts.push('RMB Spell');
      if (isSlotUnlocked(sim.prog, 'r')) hintParts.push('R Encore');
      hintParts.push('F/1-3 Shift', 'Space Dash');
      if (ctrUnlocked) hintParts.push('Shift Parry');
      hintParts.push('Esc Pause');
      const hint = hintParts.join(' · ');
      const hintW = rndHudTextWidth(ctx, hint, 10) + 24;
      const hintX = Math.round(RND_HUD_W / 2 - hintW / 2);
      pxRect(ctx, hintX, RND_HUD_H - 58, hintW, 22, PAL.ink);
      pxStrokeRect(ctx, hintX, RND_HUD_H - 58, hintW, 22, PAL.brass);
      rndHudText(ctx, hint, RND_HUD_W / 2, RND_HUD_H - 52, PAL.brassLight, 10, 'center', null);
    }

    // Hi-res Wave Spawn countdown labels above active trapdoors
    if (!(sim.stageTransition && sim.stageTransition.timer > 0) && !(sim.dyingTimer > 0)) {
      const pendingSpawns = sim.pendingSpawns || [];
      for (let i = 0; i < pendingSpawns.length; i++) {
        const sp = pendingSpawns[i];
        if (!sp) continue;
        const rem = Math.max(0, sp.timer ?? 0);
        const label = rem > 0.2 ? `${rem.toFixed(1)}s` : '!';
        rndHudText(ctx, label, sp.x * RND_SCALE, sp.y * RND_SCALE - 32, rem < 0.35 ? '#ffcb47' : '#fff6e5', 10, 'center', PAL.ink);
      }
    }

    // Hi-res Persona-Shift nameplate clearly above the hero's head & psyche mask
    if (p.shiftTransTimer > 0 && p.shiftTransMax > 0 && !(sim.dyingTimer > 0)) {
      const npTxt = `[${p.personaIndex + 1}] ${per.name}!`;
      const npW = rndHudTextWidth(ctx, npTxt, 12) + 14;
      const npX = Math.round(p.x * RND_SCALE - npW / 2);
      const npY = Math.round(p.y * RND_SCALE - 86);
      ctx.save();
      ctx.globalAlpha = Math.min(1, (p.shiftTransTimer / p.shiftTransMax) * 1.4);
      pxRect(ctx, npX, npY, npW, 18, PAL.ink);
      pxStrokeRect(ctx, npX, npY, npW, 18, per.accent);
      rndHudText(ctx, npTxt, p.x * RND_SCALE, npY + 3, per.accent, 12, 'center', null);
      ctx.restore();
    }

    if (sim.bossVictory) {
      pxRect(ctx, 0, 0, RND_HUD_W, RND_HUD_H, 'rgba(11,7,16,0.62)');
      pxRect(ctx, RND_HUD_W / 2 - 150, RND_HUD_H / 2 - 48, 300, 96, PAL.hudBg);
      pxStrokeRect(ctx, RND_HUD_W / 2 - 150, RND_HUD_H / 2 - 48, 300, 96, PAL.brassLight);
      rndHudText(ctx, sim.victoryTitle || 'BOSS DEFEATED!', RND_HUD_W / 2, RND_HUD_H / 2 - 32, PAL.brassLight, 18, 'center', PAL.ink);
      rndHudText(ctx, `Time: ${sim.bossClearTime.toFixed(1)}s · Kills: ${sim.run.kills || 0} · Payoffs: ${sim.bossPayoffKinds.size}`, RND_HUD_W / 2, RND_HUD_H / 2 - 4, PAL.mintHi, 11, 'center', null);
      rndHudText(ctx, 'Press Backspace to Replay', RND_HUD_W / 2, RND_HUD_H / 2 + 20, '#fff6e5', 11, 'center', null);
    }

    if (sim.dead) {
      pxRect(ctx, 0, 0, RND_HUD_W, RND_HUD_H, 'rgba(11,7,16,0.65)');
      pxRect(ctx, RND_HUD_W / 2 - 140, RND_HUD_H / 2 - 44, 280, 88, PAL.hudBg);
      pxStrokeRect(ctx, RND_HUD_W / 2 - 140, RND_HUD_H / 2 - 44, 280, 88, PAL.vermilion);
      rndHudText(ctx, 'MIND FRACTURED', RND_HUD_W / 2, RND_HUD_H / 2 - 28, PAL.vermilion, 18, 'center', PAL.ink);
      rndHudText(ctx, `${sim.getRoomLabel()} · ${sim.run.kills || 0} slain · ${sim.time.toFixed(1)}s`, RND_HUD_W / 2, RND_HUD_H / 2 + 2, PAL.brassLight, 11, 'center', null);
      rndHudText(ctx, 'Press Backspace to Retry', RND_HUD_W / 2, RND_HUD_H / 2 + 22, '#fff6e5', 11, 'center', null);
    }

    this._drawDeathSequence(ctx, sim);
    this._drawStageTransition(ctx, sim);
  }

  _drawDeathSequence(ctx, sim) {
    if (!(sim.dyingTimer > 0)) return;
    const dMax = sim.dyingMax || 1.35;
    const prog = Math.max(0, Math.min(1, 1 - sim.dyingTimer / dMax));
    const p = sim.player;
    const px = Math.round(p.x * RND_SCALE);
    const py = Math.round(p.y * RND_SCALE);

    // Darkening crimson vignette
    ctx.save();
    ctx.fillStyle = `rgba(10, 3, 12, ${(0.25 + prog * 0.48).toFixed(3)})`;
    ctx.fillRect(0, 0, RND_HUD_W, RND_HUD_H);
    const ringR = Math.round(42 + Math.sin(prog * Math.PI) * 32);
    ctx.strokeStyle = prog < 0.48 ? '#e8432e' : '#ffcb47';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(px, py, ringR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Fade in MIND FRACTURED title + killer
    if (prog >= 0.35) {
      const textAlpha = Math.min(1, (prog - 0.35) / 0.22);
      ctx.save();
      ctx.globalAlpha = textAlpha;
      const bw = 340;
      const bh = 66;
      const bx = Math.round(RND_HUD_W / 2 - bw / 2);
      const by = Math.round(RND_HUD_H / 2 - 122);
      pxRect(ctx, bx, by, bw, bh, 'rgba(18, 6, 14, 0.94)');
      pxStrokeRect(ctx, bx, by, bw, bh, '#e8432e');
      rndHudText(ctx, 'MIND FRACTURED', RND_HUD_W / 2, by + 12, '#e8432e', 22, 'center', '#0b0710');
      rndHudText(ctx, `Felled by ${(sim.run && sim.run.killedBy) || 'ENEMY FIRE'}`, RND_HUD_W / 2, by + 40, '#ffcb47', 11, 'center', null);
      ctx.restore();
    }

    // Sweep left & right crimson velvet curtains SHUT in the final 28%
    if (prog >= 0.72) {
      const rawClose = Math.min(1, (prog - 0.72) / 0.28);
      const closeT = rawClose * rawClose * (3 - 2 * rawClose);
      const halfW = Math.ceil((RND_HUD_W * 0.5) * closeT);
      if (halfW > 0) {
        pxRect(ctx, 0, 0, halfW, RND_HUD_H, '#57122f');
        for (let x = 0; x < halfW; x += 28) {
          pxRect(ctx, x, 0, Math.min(10, halfW - x), RND_HUD_H, '#3a0a1e');
          if (x + 16 < halfW) pxRect(ctx, x + 16, 0, Math.min(4, halfW - (x + 16)), RND_HUD_H, '#7d1d46');
        }
        pxRect(ctx, Math.max(0, halfW - 6), 0, Math.min(6, halfW), RND_HUD_H, '#ffcb47');
        pxRect(ctx, Math.max(0, halfW - 8), 0, Math.min(2, halfW), RND_HUD_H, '#0b0710');

        const rx = RND_HUD_W - halfW;
        pxRect(ctx, rx, 0, halfW, RND_HUD_H, '#57122f');
        for (let x = rx; x < RND_HUD_W; x += 28) {
          pxRect(ctx, x, 0, Math.min(10, RND_HUD_W - x), RND_HUD_H, '#3a0a1e');
          if (x + 16 < RND_HUD_W) pxRect(ctx, x + 16, 0, Math.min(4, RND_HUD_W - (x + 16)), RND_HUD_H, '#7d1d46');
        }
        pxRect(ctx, rx, 0, Math.min(6, halfW), RND_HUD_H, '#ffcb47');
        if (rx + 6 < RND_HUD_W) pxRect(ctx, rx + 6, 0, Math.min(2, RND_HUD_W - (rx + 6)), RND_HUD_H, '#0b0710');
      }
    }
  }

  _drawStageTransition(ctx, sim) {
    const tr = sim.stageTransition;
    if (!tr || tr.timer <= 0 || !tr.max) return;
    const elapsed = Math.max(0, Math.min(1, 1 - tr.timer / tr.max));
    const rawOpen = elapsed <= 0.24 ? 0 : Math.min(1, (elapsed - 0.24) / 0.76);
    const openT = rawOpen * rawOpen * (3 - 2 * rawOpen);
    const halfW = Math.ceil((RND_HUD_W * 0.5) * (1 - openT));

    if (halfW > 0) {
      const isBack = ARENA.theme === 'backstage';
      const base = isBack ? '#1c2536' : '#57122f';
      const deep = isBack ? '#131a26' : '#3a0a1e';
      const ridge = isBack ? '#2d3d59' : '#7d1d46';
      const bar = isBack ? '#63d8f2' : '#ffcb47';
      // Left curtain (crimson velvet in Act 1, corrugated steel fire-curtain in Act 2)
      pxRect(ctx, 0, 0, halfW, RND_HUD_H, base);
      for (let x = 0; x < halfW; x += 28) {
        pxRect(ctx, x, 0, Math.min(10, halfW - x), RND_HUD_H, deep);
        if (x + 16 < halfW) pxRect(ctx, x + 16, 0, Math.min(4, halfW - (x + 16)), RND_HUD_H, ridge);
      }
      pxRect(ctx, Math.max(0, halfW - 6), 0, Math.min(6, halfW), RND_HUD_H, bar);
      pxRect(ctx, Math.max(0, halfW - 8), 0, Math.min(2, halfW), RND_HUD_H, '#0b0710');

      // Right curtain
      const rx = RND_HUD_W - halfW;
      pxRect(ctx, rx, 0, halfW, RND_HUD_H, base);
      for (let x = rx; x < RND_HUD_W; x += 28) {
        pxRect(ctx, x, 0, Math.min(10, RND_HUD_W - x), RND_HUD_H, deep);
        if (x + 16 < RND_HUD_W) pxRect(ctx, x + 16, 0, Math.min(4, RND_HUD_W - (x + 16)), RND_HUD_H, ridge);
      }
      pxRect(ctx, rx, 0, Math.min(6, halfW), RND_HUD_H, bar);
      if (rx + 6 < RND_HUD_W) pxRect(ctx, rx + 6, 0, Math.min(2, RND_HUD_W - (rx + 6)), RND_HUD_H, '#0b0710');
    }

    // Center theatrical placard fading cleanly as curtains part past 65%
    const cardAlpha = openT < 0.65 ? 1 : Math.max(0, 1 - (openT - 0.65) / 0.35);
    if (cardAlpha > 0.05) {
      const isBack = ARENA.theme === 'backstage';
      ctx.save();
      ctx.globalAlpha = cardAlpha;
      const cw = 320;
      const ch = 88;
      const cx = Math.round(RND_HUD_W / 2 - cw / 2);
      const cy = Math.round(RND_HUD_H / 2 - ch / 2);
      pxRect(ctx, cx, cy, cw, ch, isBack ? 'rgba(12, 18, 28, 0.96)' : 'rgba(18, 10, 18, 0.96)');
      pxStrokeRect(ctx, cx, cy, cw, ch, isBack ? '#63d8f2' : '#ffcb47');
      pxStrokeRect(ctx, cx + 4, cy + 4, cw - 8, ch - 8, isBack ? '#385578' : '#8a224d');
      rndHudText(ctx, tr.actLabel || 'CURTAIN UP', RND_HUD_W / 2, cy + 14, isBack ? '#9ee8ff' : '#72f2bc', 10, 'center', null);
      rndHudText(ctx, tr.title || 'NEXT SCENE', RND_HUD_W / 2, cy + 32, isBack ? '#e0f2ff' : '#ffcb47', 20, 'center', '#0b0710');
      rndHudText(ctx, tr.sub || 'CURTAIN UP', RND_HUD_W / 2, cy + 60, '#fff6e5', 10, 'center', null);
      ctx.restore();
    }
  }
}
