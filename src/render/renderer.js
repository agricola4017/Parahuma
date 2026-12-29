import { ARENA, WORLD_H, WORLD_W } from '../game/world.js';
import { PERSONAS, PERSONA_ORDER } from '../game/personas.js';
import { PAL } from './palette.js';
import {
  drawHeartPx, pxDitherEllipse, pxEllipse, pxEllipseRing,
  pxLine, pxRect, pxStrokeRect, pxText
} from './pixels.js';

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

  render(sim, juice) {
    const ctx = this.ctx;
    ctx.save();
    if (juice.shake > 0.1) {
      ctx.translate(
        Math.round((Math.random() - 0.5) * juice.shake * 2),
        Math.round((Math.random() - 0.5) * juice.shake * 2)
      );
    }

    this._drawArena(ctx, sim.time);
    this._drawEffectsUnder(ctx, juice);
    this._drawTraps(ctx, sim);
    this._drawEnemies(ctx, sim);
    this._drawAfterimages(ctx, juice);
    this._drawNeedles(ctx, sim, false);
    this._drawPlayer(ctx, sim);
    this._drawNeedles(ctx, sim, true);
    this._drawSlugs(ctx, sim);
    this._drawEffectsOver(ctx, juice);

    if (this.debug) this._drawDebugOverlay(ctx, sim);
    this._drawHud(ctx, sim);

    ctx.restore();
  }

  _drawArena(ctx, t) {
    // Gothic plum-charcoal top wall
    pxRect(ctx, 0, 0, WORLD_W, 30, PAL.wallDark);
    pxRect(ctx, 0, 27, WORLD_W, 3, PAL.wallTrim);
    for (let x = 0; x < WORLD_W; x += 28) {
      pxRect(ctx, x + 2, 3, 24, 22, PAL.wallMid);
      if ((x / 28) % 3 === 1) {
        pxRect(ctx, x + 8, 4, 12, 20, PAL.carpetOuter);
        pxRect(ctx, x + 10, 6, 8, 16, PAL.carpetMain);
        pxRect(ctx, x + 13, 10, 2, 2, PAL.brass);
      }
    }

    // Cracked charcoal-plum flagstones (Velvet x Ink & Brimstone!)
    for (let y = 30; y < WORLD_H; y += 16) {
      const shift = ((y >> 4) & 1) * 10;
      for (let x = -12; x < WORLD_W + 12; x += 20) {
        const hash = (x * 7 + y * 13) & 3;
        pxRect(ctx, x + shift, y, 19, 15, hash === 0 ? PAL.stoneA : PAL.stoneB);
        pxRect(ctx, x + shift + 1, y + 1, 17, 1, PAL.stoneHi);
        if (hash === 2) pxLine(ctx, x + shift + 6, y + 5, x + shift + 12, y + 10, PAL.crack);
      }
    }

    // Royal crimson-velvet runner with tarnished brass trim
    pxRect(ctx, 0, ARENA.carpet.y, WORLD_W, ARENA.carpet.h, PAL.carpetOuter);
    pxRect(ctx, 0, ARENA.carpet.y + 2, WORLD_W, ARENA.carpet.h - 4, PAL.carpetMain);
    pxRect(ctx, 0, ARENA.carpet.y + 4, WORLD_W, 2, PAL.brass);
    pxRect(ctx, 0, ARENA.carpet.y + ARENA.carpet.h - 6, WORLD_W, 2, PAL.brass);

    // Arena border rim
    pxStrokeRect(ctx, ARENA.bounds.x, ARENA.bounds.y, ARENA.bounds.w, ARENA.bounds.h, '#4a3040');

    // Bayer 4x4 ordered-dithered amber/vermilion firelight pools around braziers!
    const flick = Math.sin(t * 9) > 0 ? 2 : 0;
    for (const br of ARENA.braziers) {
      pxDitherEllipse(ctx, br.x, br.y + 6, 30 + flick, 20 + Math.floor(flick * 0.5), 'rgba(223,164,58,0.22)', 0.8);
      pxDitherEllipse(ctx, br.x, br.y + 6, 16, 11, 'rgba(232,67,46,0.20)', 0.85);
    }

    // Pillars & corner pedestals
    for (const b of ARENA.pillars) {
      pxEllipse(ctx, b.x + b.w / 2, b.y + b.h + 1, b.w / 2 + 2, 3, 'rgba(8,4,10,0.58)');
      pxRect(ctx, b.x, b.y, b.w, b.h, PAL.ink);
      pxRect(ctx, b.x + 1, b.y + 1, b.w - 2, b.h - 4, PAL.charcoal);
      pxRect(ctx, b.x + 2, b.y + 2, b.w - 4, 5, PAL.charcoalLight);
      pxStrokeRect(ctx, b.x + 1, b.y + 1, b.w - 2, b.h - 2, PAL.brassDark);
      pxRect(ctx, b.x + Math.floor(b.w / 2) - 2, b.y + Math.floor(b.h / 2) - 1, 4, 3, PAL.brass);
    }

    // Flickering flames on braziers
    ARENA.braziers.forEach((br, idx) => {
      const f = (Math.sin(t * 10 + idx) > 0) ? 1 : 0;
      pxRect(ctx, br.x - 2, br.y - 2 - f, 4, 5, PAL.vermilion);
      pxRect(ctx, br.x - 1, br.y - 3 - f, 2, 3, PAL.brassLight);
    });
  }

  _drawEffectsUnder(ctx, juice) {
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
  }

  _drawTraps(ctx, sim) {
    for (const tr of sim.traps) {
      const warn = tr.detonateTimer >= 0 || tr.overcharged;
      const pulse = Math.round(Math.sin(sim.time * 8 + tr.id) * 1.2);
      pxEllipseRing(ctx, tr.x, tr.y + 1, 13 + pulse, 8, warn ? PAL.brassLight : PAL.mint, 3, Math.floor(sim.time * 10));
      ctx.drawImage(this.sprites.trap, Math.round(tr.x - 7), Math.round(tr.y - 5));
    }
  }

  _drawEnemies(ctx, sim) {
    for (const e of sim.enemies) {
      const bob = e.isDummy ? 0 : Math.sin(sim.time * 4.5 + e.id) * 0.9;
      pxEllipse(ctx, e.x, e.y + 6, e.r + 2, 3, 'rgba(6,3,12,0.52)');

      // Attack telegraphs
      if (e.state === 'wind') {
        if (e.kind === 'imp') {
          ctx.strokeStyle = PAL.vermilion;
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(e.x, e.y);
          ctx.lineTo(e.tx, e.ty);
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (e.kind === 'brute') {
          ctx.fillStyle = 'rgba(232,67,46,0.22)';
          ctx.beginPath();
          ctx.ellipse(e.x, e.y, 28, 21, 0, 0, Math.PI * 2);
          ctx.fill();
          pxEllipseRing(ctx, e.x, e.y, 28, 21, PAL.vermilion);
        } else {
          pxEllipseRing(ctx, e.x, e.y, e.r + 5, e.r + 3, PAL.vermilion, 2, Math.floor(sim.time * 12));
        }
      }

      const spr = (e.flash > 0 ? this.sprites.enemyFlash[e.kind] : this.sprites.enemies[e.kind]) || this.sprites.enemies.imp;
      ctx.save();
      ctx.translate(Math.round(e.x), Math.round(e.y - 2 + bob));
      if (e.x > sim.player.x && !e.isDummy) ctx.scale(-1, 1);
      ctx.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
      ctx.restore();

      // HP bar (skip full-HP dummies)
      if (!e.isDummy && e.hp < e.maxHp) {
        pxRect(ctx, e.x - 7, e.y - 14, 14, 2, PAL.ink);
        pxRect(ctx, e.x - 7, e.y - 14, Math.max(1, 14 * (e.hp / e.maxHp)), 2, PAL.vermilion);
      }
      // Bleed pips
      if (e.bleedStacks > 0) {
        for (let b = 0; b < e.bleedStacks; b++) {
          pxRect(ctx, e.x - 6 + b * 3, e.y - 17, 2, 2, PAL.magenta);
        }
      }
      // Pinned enemy crimson silk threads!
      if (e.pinTimer > 0) {
        pxLine(ctx, e.pinX - 10, e.pinY - 10, e.x, e.y, PAL.magenta, 1);
        pxLine(ctx, e.pinX + 10, e.pinY - 10, e.x, e.y, PAL.magenta, 1);
        pxText(ctx, 'PIN', e.x, e.y - 21, PAL.magenta, PAL.ink, 'center');
      } else if (e.stunTimer > 0) {
        pxText(ctx, '!', e.x, e.y - 20, PAL.brassLight, PAL.ink, 'center');
      }
    }
  }

  _drawAfterimages(ctx, juice) {
    for (const a of juice.afterimages) {
      ctx.save();
      ctx.globalAlpha = (a.life / a.max) * 0.42;
      ctx.translate(Math.round(a.x), Math.round(a.y - 4));
      if (a.flip) ctx.scale(-1, 1);
      ctx.drawImage(a.canvas, -Math.round(a.canvas.width / 2), -Math.round(a.canvas.height / 2));
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  _drawNeedles(ctx, sim, foreground) {
    for (const n of sim.needles) {
      const isFront = n.mode === 'lance' || n.mode !== 'mantle' || Math.sin(n.orbitAngle) >= 0;
      if (isFront !== foreground) continue;
      if (n.mode === 'lance') {
        const sp = Math.hypot(n.vx, n.vy) || 1;
        const tx = n.x - (n.vx / sp) * 20;
        const ty = n.y - (n.vy / sp) * 20;
        pxLine(ctx, tx, ty, n.x, n.y, PAL.magenta, 4);
        pxLine(ctx, tx, ty, n.x, n.y, PAL.brassLight, 2);
        pxLine(ctx, tx, ty, n.x, n.y, '#ffffff', 1);
      } else if (n.mode === 'pin' && !n.zipUsed) {
        pxEllipseRing(ctx, n.x, n.y, 7 + Math.round(Math.sin(sim.time * 8)), 6, PAL.magenta, 2, Math.floor(sim.time * 10));
      }
      ctx.save();
      ctx.translate(Math.round(n.x), Math.round(n.y));
      ctx.rotate(n.angle);
      ctx.drawImage(this.sprites.needle, -6, -3);
      ctx.restore();
    }
  }

  _drawPlayer(ctx, sim) {
    const p = sim.player;
    const per = sim.getActivePersona();
    if (sim.dead) return;

    const bob = Math.sin(sim.time * 4.5) * 0.8;
    pxEllipse(ctx, p.x, p.y + 8, 9, 3, 'rgba(6,3,12,0.55)');

    // Counter window visual ring (gold when active parry, dim red when whiffed)
    if (p.ctrActive > 0) {
      pxEllipseRing(ctx, p.x, p.y, 14, 11, PAL.brassLight);
    } else if (p.ctrWhiff > 0.08) {
      pxEllipseRing(ctx, p.x, p.y, 11, 8, PAL.vermilionDark, 2, Math.floor(sim.time * 16));
    }

    // VON floating haunted gauntlets flanking hero along aim axis!
    if (per.id === 'von') {
      const punch = p.punchAnim > 0 ? (p.punchAnim / 0.18) * 18 : 0;
      const aimX = Math.cos(p.aim);
      const aimY = Math.sin(p.aim);
      const perpX = -aimY;
      const perpY = aimX;
      const lReach = p.punchSide === 0 && p.punchAnim > 0 ? 14 + punch : -16;
      const rReach = p.punchSide === 1 && p.punchAnim > 0 ? 15 + punch : 16;
      const lx = p.x + aimX * lReach - perpX * 6;
      const ly = p.y - 2 + aimY * lReach - perpY * 6 + Math.sin(sim.time * 3.5) * 1.4;
      const rx = p.x + aimX * rReach + perpX * 6;
      const ry = p.y - 2 + aimY * rReach + perpY * 6 + Math.cos(sim.time * 3.5) * 1.4;
      ctx.drawImage(this.sprites.gauntlet, Math.round(lx - 8), Math.round(ly - 6));
      ctx.drawImage(this.sprites.gauntlet, Math.round(rx - 8), Math.round(ry - 6));
      // Blade-Clamped Gauntlets visual when wearing SNIP's Blade-Mantle!
      if (sim.countMantleNeedles() > 0) {
        for (const [fx, fy] of [[lx, ly], [rx, ry]]) {
          for (const dy of [-4, 0, 4]) {
            pxLine(ctx, fx + aimX * 6, fy + dy, fx + aimX * 11, fy + dy, PAL.magenta, 2);
            pxRect(ctx, fx + aimX * 11, fy + dy, 1, 1, PAL.parchment);
          }
        }
      }
    }

    const blink = p.iframes > 0 && Math.floor(sim.time * 24) % 2 === 0;
    if (!blink) {
      const spr = (p.flash > 0 || p.shiftFlash > 0.18) ? this.sprites.heroFlash[per.id] : this.sprites.heroes[per.id];
      ctx.save();
      ctx.translate(Math.round(p.x), Math.round(p.y - 4 + bob));
      if (p.flip) ctx.scale(-1, 1);
      ctx.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
      ctx.restore();
    }

    // Subtle aim reticle pip
    const ax = p.x + Math.cos(p.aim) * 18;
    const ay = p.y + Math.sin(p.aim) * 18;
    pxRect(ctx, ax - 1, ay - 1, 2, 2, per.accent);
  }

  _drawSlugs(ctx, sim) {
    for (const s of sim.slugs) {
      if (s.hanging && s.hangPhase === 'hover') {
        // Target ring signifying "PUNCH OR SLICE ME!"
        pxEllipseRing(ctx, s.x, s.y, 7 + Math.round(Math.sin(sim.time * 9)), 7, PAL.mint, 2, Math.floor(sim.time * 12));
      }
      if (s.boosted) {
        const sp = Math.hypot(s.vx, s.vy) || 1;
        const tx = s.x - (s.vx / sp) * 16;
        const ty = s.y - (s.vy / sp) * 16;
        pxLine(ctx, tx, ty, s.x, s.y, PAL.vermilion, 5);
        pxLine(ctx, tx, ty, s.x, s.y, PAL.brassLight, 3);
        pxLine(ctx, tx, ty, s.x, s.y, '#ffffff', 1);
      } else {
        const sz = s.isShrapnel ? 2 : 4;
        pxRect(ctx, s.x - sz / 2 - 1, s.y - sz / 2 - 1, sz + 2, sz + 2, PAL.ink);
        pxRect(ctx, s.x - sz / 2, s.y - sz / 2, sz, sz, s.col);
        pxRect(ctx, s.x, s.y, 1, 1, '#ffffff');
      }
    }
  }

  _drawEffectsOver(ctx, juice) {
    for (const sl of juice.slashes) {
      const a = sl.life / sl.max;
      ctx.globalAlpha = a;
      ctx.strokeStyle = sl.col;
      ctx.lineWidth = sl.full ? 2.5 : 3.5;
      ctx.beginPath();
      if (sl.full) ctx.arc(sl.x, sl.y, sl.radius, 0, Math.PI * 2);
      else ctx.arc(sl.x, sl.y, sl.radius * 0.88, sl.angle - sl.halfSpread, sl.angle + sl.halfSpread);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    for (const pt of juice.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.max);
      pxRect(ctx, pt.x, pt.y, pt.size, pt.size, pt.col);
    }
    ctx.globalAlpha = 1;

    for (const fl of juice.floats) {
      ctx.globalAlpha = Math.min(1, (fl.life / fl.max) * 2);
      pxText(ctx, fl.text, fl.x, fl.y, fl.col, PAL.ink, 'center');
    }
    ctx.globalAlpha = 1;
  }

  _drawDebugOverlay(ctx, sim) {
    // Solid AABBs
    for (const b of ARENA.pillars) pxStrokeRect(ctx, b.x, b.y, b.w, b.h, '#ffe047');
    pxStrokeRect(ctx, ARENA.bounds.x, ARENA.bounds.y, ARENA.bounds.w, ARENA.bounds.h, 'rgba(255,224,71,0.55)');

    // Player collider + momentum vector + dashGrace / counter rings
    const p = sim.player;
    pxEllipseRing(ctx, p.x, p.y, p.r, p.r, '#3ee08e');
    const pvX = p.vx + p.moveVx;
    const pvY = p.vy + p.moveVy;
    if (Math.hypot(pvX, pvY) > 6) {
      pxLine(ctx, p.x, p.y, p.x + pvX * 0.14, p.y + pvY * 0.14, '#5ee0a8');
    }
    if (p.dashGrace > 0) pxEllipseRing(ctx, p.x, p.y, p.r + 4, p.r + 4, '#ffcb47');
    if (p.ctrActive > 0) pxEllipseRing(ctx, p.x, p.y, p.r + 7, p.r + 7, '#ffffff');
    if (p.ctrWhiff > 0) pxEllipseRing(ctx, p.x, p.y, p.r + 5, p.r + 5, '#e8432e');

    // Enemies + velocity vectors
    for (const e of sim.enemies) {
      pxEllipseRing(ctx, e.x, e.y, e.r, e.r, '#e8432e');
      if (Math.hypot(e.vx, e.vy) > 4) {
        pxLine(ctx, e.x, e.y, e.x + e.vx * 0.12, e.y + e.vy * 0.12, '#ffe047');
      }
    }
    // Live tags
    for (const s of sim.slugs) pxEllipseRing(ctx, s.x, s.y, s.r, s.r, '#3cf0e8');
    for (const n of sim.needles) pxEllipseRing(ctx, n.x, n.y, n.r, n.r, '#ff3d9a');
    for (const tr of sim.traps) pxEllipseRing(ctx, tr.x, tr.y, tr.r, tr.r, '#dfa43a');

    // Telemetry strip at bottom
    const entTotal = 1 + sim.enemies.length + sim.slugs.length + sim.needles.length + sim.traps.length;
    const per = sim.getActivePersona();
    pxRect(ctx, 4, WORLD_H - 13, 286, 10, 'rgba(11,7,16,0.9)');
    pxText(
      ctx,
      `SIM:${sim.lastSimMs.toFixed(1)}MS ENT:${entTotal} SLG:${sim.slugs.length} BLD:${sim.needles.length} TRP:${sim.traps.length} | ${per.dash.name}`,
      8, WORLD_H - 10, '#5ee0a8', null
    );
  }

  _drawHud(ctx, sim) {
    const p = sim.player;
    const per = sim.getActivePersona();

    // Portrait frame (top-left)
    pxRect(ctx, 3, 3, 26, 26, PAL.ink);
    pxRect(ctx, 4, 4, 24, 24, per.accent);
    ctx.drawImage(this.sprites.portraits[per.id], 4, 4);

    // Name, Hearts & 4 Shared Energy Pips
    pxRect(ctx, 30, 3, 62, 24, PAL.ink);
    pxRect(ctx, 31, 4, 60, 22, PAL.hudBg);
    pxRect(ctx, 31, 4, 60, 1, per.accent);
    pxText(ctx, per.name, 34, 7, per.accent, null);
    for (let i = 0; i < 6; i++) {
      drawHeartPx(ctx, 52 + i * 6, 7, i < p.hp, PAL.vermilion);
    }
    // 4 Shared Energy pips (25 each)
    for (let i = 0; i < 4; i++) {
      const px = 34 + i * 13;
      const fill = Math.max(0, Math.min(1, (p.energy - i * 25) / 25));
      pxRect(ctx, px, 16, 11, 6, '#261c24');
      if (fill > 0) {
        pxRect(ctx, px, 16, Math.round(11 * fill), 6, fill >= 1 ? PAL.brass : '#7a521b');
        if (fill >= 1) pxRect(ctx, px + 1, 17, 9, 1, PAL.brassLight);
      }
    }

    // Top-center Persona Shift strip + Mode/Combo
    pxRect(ctx, 112, 3, 96, 19, PAL.ink);
    pxRect(ctx, 113, 4, 94, 17, PAL.hudBg);
    pxRect(ctx, 113, 4, 94, 1, PAL.brass);
    PERSONA_ORDER.forEach((key, idx) => {
      const tab = PERSONAS[key];
      const act = idx === p.personaIndex;
      const tx = 117 + idx * 30;
      if (act) pxRect(ctx, tx - 2, 6, 26, 7, tab.accent);
      pxText(ctx, `${idx + 1}:${tab.short}`, tx, 7, act ? PAL.ink : tab.accent, null);
    });
    const statusTxt = sim.combo > 1
      ? `${sim.combo} HIT`
      : (sim.mode === 'sandbox' ? 'SANDBOX' : `WAVE ${sim.wave}`);
    pxText(ctx, statusTxt, 160, 15, sim.combo > 1 ? PAL.brassLight : PAL.parchmentSh, null, 'center');

    // Top-right Dash pips & Counter state
    pxRect(ctx, WORLD_W - 64, 3, 60, 15, PAL.ink);
    pxRect(ctx, WORLD_W - 63, 4, 58, 13, PAL.hudBg);
    pxRect(ctx, WORLD_W - 63, 4, 58, 1, p.ctrCd <= 0 ? PAL.mint : PAL.wallTrim);
    pxText(ctx, 'CTR', WORLD_W - 60, 8, p.ctrCd <= 0 ? PAL.mint : PAL.parchmentSh, null);
    pxText(ctx, 'DS', WORLD_W - 35, 8, PAL.parchmentSh, null);
    for (let i = 0; i < 2; i++) {
      pxRect(ctx, WORLD_W - 22 + i * 7, 8, 5, 5, i < p.dashCharges ? PAL.mint : '#2b2029');
    }

    // Active blade-mantle indicator
    const mantleCount = sim.countMantleNeedles();
    if (mantleCount > 0) {
      pxText(ctx, `MANTLE:${mantleCount}`, 34, 29, PAL.magenta, PAL.ink);
    }

    if (!sim.started && !sim.dead) {
      pxRect(ctx, WORLD_W / 2 - 74, WORLD_H - 22, 148, 13, PAL.ink);
      pxStrokeRect(ctx, WORLD_W / 2 - 74, WORLD_H - 22, 148, 13, PAL.brass);
      pxText(ctx, 'CLICK OR MOVE TO TEST PHYSICS', WORLD_W / 2, WORLD_H - 18, PAL.brassLight, null, 'center');
    }

    if (sim.dead) {
      pxRect(ctx, 0, 0, WORLD_W, WORLD_H, 'rgba(11,7,16,0.6)');
      pxRect(ctx, WORLD_W / 2 - 58, WORLD_H / 2 - 18, 116, 36, PAL.hudBg);
      pxStrokeRect(ctx, WORLD_W / 2 - 58, WORLD_H / 2 - 18, 116, 36, PAL.vermilion);
      pxText(ctx, 'MIND FRACTURED', WORLD_W / 2, WORLD_H / 2 - 11, PAL.vermilion, null, 'center');
      pxText(ctx, `WAVE ${sim.wave} - PRESS R`, WORLD_W / 2, WORLD_H / 2 + 2, PAL.brassLight, null, 'center');
    }
  }
}
