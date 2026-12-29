import { angleBetween, circleHitsArc, clampVal, distBetween } from '../engine/math.js';
import { pushPointOutOfBlocks } from '../engine/physics.js';
import { ARENA, setArena } from './world.js';
import { PERSONAS, PERSONA_ORDER } from './personas.js';
import { makeDie, makeEnemy, makeNeedle, makePlayer, makeSlug, makeTrap, resetEntityIds } from './entities.js';
import { InteractionSystem } from './interactions.js';
import { BarkDirector } from './barks.js';
import {
  getBossLOSPoint,
  isBlockedByGuard,
  makeLordPanning,
  spawnBossUnderstudies,
  tearBossPage,
  triggerBossPhase2,
  updateLordPanning
} from './boss.js';
import { applyRelicChoice, getRelicLevel, rollFootworkChoices, rollRelicChoices } from './relics.js';
import { getSceneConfig, makeRunState } from './run.js';
import { makeMissCue, onMissCueCounter, triggerMissCuePhase2, tryMissCueCardDodge, updateMissCue } from './misscue.js';

export const COUNTER_ACTIVE = 0.22;
export const COUNTER_WHIFF = 0.36;
export const COUNTER_COOLDOWN = 0.48;

const ENCORE_REWARDS = {
  slice: 4,
  boost: 6,
  carve: 6,
  impale: 8,
  boom: 8,
  shatter: 8,
  bowl: 8,
  bank: 10,
  jackpot: 12,
  counter: 12,
  break: 25
};

function simWrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function simSteerToward(cur, target, maxDelta) {
  const diff = simWrapAngle(target - cur);
  if (Math.abs(diff) <= maxDelta) return target;
  return cur + Math.sign(diff) * maxDelta;
}

function simPointToSegDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return Math.hypot(px - x0, py - y0);
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / lenSq));
  return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
}

export class GameSimulation {
  constructor(physics, juice, sfx, input) {
    this.physics = physics;
    this.j = juice;
    this.sfx = sfx;
    this.input = input;
    this.fx = new InteractionSystem(juice, sfx);
    this.barks = new BarkDirector();
    this.mode = 'misscue'; // 'misscue' | 'run' | 'boss' | 'sandbox' | 'combat'
    this.time = 0;
    this.lastSimMs = 0;
    this.onModalChange = null;
    this.reset('misscue');
  }

  getActivePersona() {
    return PERSONAS[PERSONA_ORDER[this.player.personaIndex]];
  }

  getBoss() {
    for (let i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].isBoss) return this.enemies[i];
    }
    return null;
  }

  hasCurtainBullets() {
    const lb = this.getBoss();
    if (lb && lb.danmakuActive) return true;
    for (let i = 0; i < this.slugs.length; i++) {
      const s = this.slugs[i];
      if (s.team === 'e' && (s.isCurtain || s.isSoloist)) return true;
    }
    return false;
  }

  getRoomLabel() {
    if (this.mode === 'misscue') return 'PROMPT CRNR';
    if (this.mode === 'run') return getSceneConfig(this.run).shortLabel;
    if (this.mode === 'boss') return 'CRITIC HALL';
    if (this.mode === 'sandbox') return 'SANDBOX';
    return `WAVE ${this.wave}`;
  }

  _setPendingModal(modal) {
    this.run.pendingModal = modal;
    if (this.onModalChange) this.onModalChange(modal);
  }

  reset(modeOverride = null) {
    if (modeOverride) this.mode = modeOverride;
    resetEntityIds();
    this.j.reset();
    this.barks.reset();
    this.input.clearTransient();
    this.run = makeRunState();
    this.started = false;
    this.dead = false;
    this.actCleared = false;
    this.bossVictory = false;
    this.victoryTitle = '';
    this.bossClearTime = 0;
    this.bossPayoffKinds = new Set();
    this.wave = 1;
    this.waveTimer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.clickMarker = null;
    this.slicePayoffCd = 0;
    this._inSceneSteal = false;
    this.splitSeen = new Set();
    setArena(this.mode === 'misscue' ? 'promptCorner' : 'mainHall');
    this.player = makePlayer(this.mode === 'misscue' ? 84 : (this.mode === 'boss' ? 74 : 78), 102);
    this.player.encore = this.mode === 'sandbox' ? 100 : 0;
    this.enemies = [];
    this.slugs = [];
    this.needles = [];
    this.traps = [];
    this.dice = [];
    this.hemlines = [];
    this.tethers = [];
    this.craters = [];
    this.roulettes = [];
    this.setupModeEntities();
    this._setPendingModal(null);
  }

  enterRoom(roomId, sceneCfg) {
    setArena(roomId);
    this.run.roomId = roomId;
    this.j.reset();
    this.input.clearTransient();
    this.enemies = [];
    this.slugs = [];
    this.needles = [];
    this.traps = [];
    this.dice = [];
    this.hemlines = [];
    this.tethers = [];
    this.craters = [];
    this.roulettes = [];
    this.combo = 0;
    this.comboTimer = 0;
    this.slicePayoffCd = 0;
    this.splitSeen.clear();

    const p = this.player;
    p.x = sceneCfg.isBossScene ? 74 : 58;
    p.y = 102;
    p.vx = 0; p.vy = 0; p.moveVx = 0; p.moveVy = 0;
    p.dashTimer = 0; p.dashGrace = 0; p.chainDashCount = 0;
    p.iframes = 0.6; p.barrageTicks = 0;
    p.stakeState = null; p.stitchAnchor = null; p.boomerang = null; p.carryObj = null; p.oneHandTimer = 0;
    p.refundCd = { snip: 0, rig: 0, von: 0 };
    for (const pid of PERSONA_ORDER) {
      p.cds[pid].q = 0; p.cds[pid].w = 0; p.cds[pid].e = 0;
    }

    for (const [kind, sx, sy] of sceneCfg.spawns) {
      if (kind === 'boss') {
        this.enemies.push(makeLordPanning());
        this._spawnPin(132, 120, -0.35, 12, false);
        this.traps.push(makeTrap({ x: 168, y: 102, armTimer: 0, life: 18 }));
      } else {
        const pt = pushPointOutOfBlocks(sx, sy, 10, ARENA.bounds, ARENA.pillars);
        const e = makeEnemy(kind, pt.x, pt.y);
        if (kind === 'prompter' && ARENA.perches && ARENA.perches.length > 0) {
          const idx = Math.floor(Math.random() * ARENA.perches.length);
          e.perchIdx = idx;
          e.x = ARENA.perches[idx][0];
          e.y = ARENA.perches[idx][1];
        }
        this.enemies.push(e);
      }
    }
    this.j.floatText(160, 58, sceneCfg.shortLabel, '#ffcb47', 1.0, { kind: 'word' });
    if (this.started) this.sfx.wave();
  }

  chooseRelic(relicId) {
    const m = this.run.pendingModal;
    if (!m || (m.kind !== 'relic' && m.kind !== 'footwork')) return;
    if (relicId === '__encore_heal') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
      this.player.encore = clampVal(this.player.encore + 50, 0, this.player.maxEncore);
    } else {
      applyRelicChoice(this.run.relics, relicId);
    }
    if (m.healOnClose) this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
    const next = m.nextStep;
    this._setPendingModal(null);

    if (next === 'fork') {
      this._setPendingModal({ kind: 'fork' });
      return;
    }
    if (next === 'footwork') {
      this._setPendingModal({
        kind: 'footwork',
        title: 'SCENE 2 CLEARED — PICK FOOTWORK',
        choices: rollFootworkChoices(this.run.relics),
        nextStep: 'dress',
        healOnClose: false
      });
      return;
    }
    if (next === 'dress') {
      this.run.sceneIndex = 2;
      const cfg = getSceneConfig(this.run);
      this.enterRoom(cfg.roomId, cfg);
      return;
    }
    if (next === 'boss') {
      this.run.sceneIndex = 3;
      const cfg = getSceneConfig(this.run);
      this.enterRoom(cfg.roomId, cfg);
    }
  }

  chooseFork(roomId) {
    const m = this.run.pendingModal;
    if (!m || m.kind !== 'fork') return;
    this.run.pickedForkRoom = roomId;
    this.run.unpickedForkRoom = roomId === 'orchestraPit' ? 'cloakroom' : 'orchestraPit';
    this.run.sceneIndex = 1;
    this._setPendingModal(null);
    const cfg = getSceneConfig(this.run);
    this.enterRoom(cfg.roomId, cfg);
  }

  setupModeEntities() {
    this.enemies.length = 0;
    if (this.mode === 'misscue') {
      setArena('promptCorner');
      this.enemies.push(makeMissCue());
      this._spawnPin(132, 84, -0.35, 18, false);
      this.traps.push(makeTrap({ x: 184, y: 114, armTimer: 0, life: 24 }));
    } else if (this.mode === 'run') {
      const cfg = getSceneConfig(this.run);
      this.enterRoom(cfg.roomId, cfg);
    } else if (this.mode === 'boss') {
      setArena('mainHall');
      this.enemies.push(makeLordPanning());
      this._spawnPin(132, 120, -0.35, 12, false);
      this.traps.push(makeTrap({ x: 168, y: 102, armTimer: 0, life: 18 }));
    } else if (this.mode === 'sandbox') {
      setArena('mainHall');
      this.enemies.push(makeEnemy('dummy', 184, 102));
      this.enemies.push(makeEnemy('dummy', 262, 134));
      this.enemies.push(makeEnemy('turretDummy', 260, 68));
      this.traps.push(makeTrap({ x: 158, y: 120, armTimer: 0, life: 99 }));
      this._spawnPin(126, 84, -0.35, 99, false);
      const sl = makeSlug({
        x: 122, y: 102, vx: 6, vy: 0, team: 'p', dmg: 6,
        col: '#5ee0a8', hanging: true, life: 6
      });
      sl.hangPhase = 'hover';
      sl.hangTimer = 4.0;
      this.slugs.push(sl);
    } else {
      setArena('mainHall');
      this.spawnWave(1);
    }
  }

  _spawnPin(x, y, angle, life = 4.5, fromLooseThread = false, dmgOverride = null) {
    const ltLv = getRelicLevel(this.run.relics, 'loose_thread');
    if (fromLooseThread) {
      let count = 0;
      for (let i = 0; i < this.needles.length; i++) if (this.needles[i].fromLooseThread) count++;
      if (count >= 2) return null;
    }
    const pt = pushPointOutOfBlocks(x, y, 8, ARENA.bounds, ARENA.pillars);
    const n = makeNeedle({
      x: pt.x, y: pt.y, angle, mode: 'pin',
      life: fromLooseThread && ltLv >= 2 ? life + 2.5 : life,
      dmg: dmgOverride ?? (fromLooseThread && ltLv >= 2 ? 7 : 4),
      fromLooseThread
    });
    this.needles.push(n);
    return n;
  }

  spawnWave(num) {
    this.wave = num;
    this.enemies.length = 0;
    const plan = [];
    if (num === 1) {
      plan.push(['ticketTaker', 226, 68], ['ticketTaker', 236, 138], ['heckler', 274, 102]);
    } else if (num === 2) {
      plan.push(['usher', 238, 102], ['heckler', 272, 68], ['ticketTaker', 252, 146], ['brute', 268, 114]);
    } else {
      const imps = Math.min(4, 2 + Math.floor(num / 2));
      for (let i = 0; i < imps; i++) {
        plan.push(['ticketTaker', 170 + Math.random() * 115, 48 + Math.random() * 115]);
      }
      for (let i = 0; i < Math.min(3, 1 + Math.floor(num / 2)); i++) {
        plan.push(['heckler', 180 + Math.random() * 110, 48 + Math.random() * 115]);
      }
      if (num >= 2) plan.push(['usher', 256, 104]);
    }

    for (const [kind, sx, sy] of plan) {
      const pt = pushPointOutOfBlocks(sx, sy, 10, ARENA.bounds, ARENA.pillars);
      const x = distBetween(pt.x, pt.y, this.player.x, this.player.y) < 55 ? ARENA.bounds.x + ARENA.bounds.w - 28 : pt.x;
      this.enemies.push(makeEnemy(kind, x, pt.y));
    }

    if (num > 1) {
      this.sfx.wave();
      this.j.floatText(160, 56, `WAVE ${num}`, '#ffcb47', 1.0, { kind: 'word' });
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
    }
  }

  toggleMode() {
    const order = ['misscue', 'run', 'boss', 'sandbox', 'combat'];
    const idx = order.indexOf(this.mode);
    this.reset(order[(idx + 1) % order.length]);
  }

  countMantleNeedles() {
    if (this.getActivePersona().id !== 'von') return 0;
    let n = 0;
    for (let i = 0; i < this.needles.length; i++) if (this.needles[i].mode === 'mantle') n++;
    return n;
  }

  countPrismNeedles() {
    if (this.getActivePersona().id !== 'rig') return 0;
    let n = 0;
    for (let i = 0; i < this.needles.length; i++) if (this.needles[i].mode === 'prism') n++;
    return n;
  }

  tryUseSpellCooldown(personaId, slotKey) {
    const p = this.player;
    if (p.cds[personaId][slotKey] > 0) { this.sfx.whiff(); return false; }
    p.cds[personaId][slotKey] = PERSONAS[personaId].spells[slotKey].cd;
    p.atkCd = Math.max(p.atkCd, 0.28);
    return true;
  }

  tryUseEncore() {
    const p = this.player;
    if (p.encore < p.maxEncore) {
      this.j.floatText(p.x, p.y - 19, 'NEED ENCORE', '#e8432e', 0.45, { kind: 'word' });
      this.sfx.whiff();
      return false;
    }
    p.encore = 0;
    return true;
  }

  // Hit-only Encore + capped setup cooldown refund (1/persona/0.25s; comped & Scene Steal excluded)
  registerPayoff(kind, setupPersona = null, opts = {}) {
    if (this.enemies.length === 0) return;
    const p = this.player;
    const base = ENCORE_REWARDS[kind] || 0;
    const repeat = kind !== 'break' && p.recentPayoffs.includes(kind);
    const gain = repeat ? Math.round(base * 0.5) : base;
    if (gain > 0) p.encore = clampVal(p.encore + gain, 0, p.maxEncore);
    if (kind !== 'break') {
      p.recentPayoffs.push(kind);
      if (p.recentPayoffs.length > 2) p.recentPayoffs.shift();
    }
    if (!this._inSceneSteal) p.payoffSinceShift = true;
    this.bossPayoffKinds.add(kind);
    this.run.totalPayoffs++;

    if (setupPersona && !opts.comped && !this._inSceneSteal && p.cds[setupPersona]) {
      if (!p.refundCd) p.refundCd = { snip: 0, rig: 0, von: 0 };
      if ((p.refundCd[setupPersona] || 0) <= 0) {
        p.refundCd[setupPersona] = 0.25;
        const sc = p.cds[setupPersona];
        sc.q = Math.max(0, sc.q - 1.0);
        sc.w = Math.max(0, sc.w - 1.0);
        sc.e = Math.max(0, sc.e - 1.0);
      }
    }
  }

  consumeUnhingedBonus() {
    return 0;
  }

  _performSceneSteal(personaId, aim, sprites = null) {
    const p = this.player;
    const stealPer = PERSONAS[personaId];
    if (!stealPer) return;
    this._inSceneSteal = true;
    if (sprites && sprites.getPlayerFrame) {
      this.j.addAfterimage(p.x, p.y, sprites.getPlayerFrame(personaId, 'attack', 0), Math.cos(aim) < 0, 0.34);
    }
    this.j.addRing(p.x, p.y, 26, stealPer.accent, 0.28);
    this.j.floatText(p.x, p.y - 26, `${stealPer.name} STEALS!`, stealPer.accent, 0.72, { kind: 'word' });
    this.barks.trigger(personaId, 'sceneSteal', null, this.sfx, { force: true, glitch: true, intense: true });

    if (personaId === 'snip') {
      const rad = stealPer.primary.radii[0];
      const spread = stealPer.primary.halfSpreads[0];
      this.j.addSlash(p.x, p.y, aim, rad, spread, '#ff3d9a', 0.18, false, 'snipLight', false);
      this.sfx.slash();
      for (const e of this.enemies) {
        if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, rad, spread)) {
          this.damageEnemy(e, stealPer.primary.damages[0], Math.cos(aim) * 55, Math.sin(aim) * 55, {
            col: '#ff3d9a', bleed: 1, dmgClass: 'basic', srcX: p.x, srcY: p.y
          });
        }
      }
      this.fx.cutFuseTraps(p.x, p.y, aim, rad, spread, this.traps, this.run.relics);
      const res = this.fx.applyBladeArc(p.x, p.y, aim, rad, spread, this.slugs);
      if (res.slicedCount > 0) {
        this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
        for (const ns of res.newSlugs) { ns.comped = true; this.slugs.push(ns); }
      }
    } else if (personaId === 'rig') {
      this.j.addSlash(p.x, p.y, aim, stealPer.primary.cardRange, 0.72, '#dfa43a', 0.14, false, 'rigCard', false);
      for (const e of this.enemies) {
        if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, stealPer.primary.cardRange, 0.72)) {
          this.damageEnemy(e, stealPer.primary.cardDmg, Math.cos(aim) * 45, Math.sin(aim) * 45, {
            col: '#dfa43a', dmgClass: 'basic', srcX: p.x, srcY: p.y
          });
        }
      }
      this.slugs.push(makeSlug({
        x: p.x + Math.cos(aim) * 9, y: p.y + Math.sin(aim) * 9,
        vx: Math.cos(aim) * 190, vy: Math.sin(aim) * 190,
        team: 'p', dmg: stealPer.primary.slugDmg, col: '#5ee0a8', hanging: true, life: 3.0, comped: true
      }));
      this.sfx.shot();
    } else {
      const rad = stealPer.primary.radii[0];
      const spread = stealPer.primary.halfSpreads[0];
      this.j.addSlash(p.x, p.y, aim, rad, spread, '#dfa43a', 0.19, false, 'vonFist', false);
      this.sfx.punch();
      for (const e of this.enemies) {
        if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, rad + 2, spread)) {
          this.damageEnemy(e, stealPer.primary.damages[0], Math.cos(aim) * 120, Math.sin(aim) * 120, {
            col: '#dfa43a', dmgClass: 'basic', srcX: p.x, srcY: p.y
          });
        }
      }
      const prevLanceIds = new Set(this.needles.filter((n) => n.mode === 'lance').map((n) => n.id));
      const prevBoostIds = new Set(this.slugs.filter((s) => s.boosted).map((s) => s.id));
      this.fx.applyForceArc(p.x, p.y, aim, rad + 4, spread, this.slugs, this.traps, this.needles, 1.0);
      for (const n of this.needles) if (n.mode === 'lance' && !prevLanceIds.has(n.id)) n.comped = true;
      for (const s of this.slugs) if (s.boosted && !prevBoostIds.has(s.id)) s.comped = true;
      this._checkForceCrackDice(p.x, p.y, aim, rad + 4, spread);
    }
    this._inSceneSteal = false;
  }

  applyPoise(e, amount, payoffKind = null) {
    if (!e || e.maxPoise <= 0 || e.stunTimer > 0 || (e.isBoss && e.invulnTimer > 0) || amount <= 0) return false;
    let finalPoise = amount;
    if (e.hasDerivative && e.phase === 2 && payoffKind && payoffKind !== 'lunge_crash' && payoffKind === e.lastPayoffKind) {
      finalPoise = Math.round(amount * 0.5);
      this.j.floatText(e.x, e.y - 26, 'DERIVATIVE!', '#d49b35', 0.62, { kind: 'word' });
    }
    if (e.hasDerivative && payoffKind && payoffKind !== 'lunge_crash') e.lastPayoffKind = payoffKind;

    e.poise = Math.max(0, e.poise - finalPoise);
    e.poiseRegenDelay = 4.0;
    if (e.poise <= 0) {
      const dur = e.isBoss ? 3.2 : 2.6;
      e.stunTimer = dur;
      e.exposedTimer = dur;
      e.state = e.isBoss ? 'broken' : 'idle';
      e.stateTimer = 0;
      e.paperUp = false;
      e.shieldUp = false;
      e.telegraph = null;
      e.vx = 0; e.vy = 0;
      this.j.addRing(e.x, e.y, e.isBoss ? 44 : 28, '#ffcb47', 0.32);
      this.j.spark(e.x, e.y, '#ffcb47', e.isBoss ? 16 : 10, 85, 0.32);
      this.j.floatText(e.x, e.y - 22, 'BREAK!', '#ffcb47', 0.9, { kind: 'word' });
      this.j.bump(e.isBoss ? 4.2 : 3.0, 0.03);
      this.sfx.bossBreak();
      this.registerPayoff('break', null);
      if (e.isBoss) {
        this.barks.trigger(this.getActivePersona().id, 'event', 'bossBreak', this.sfx, { force: true, intense: true });
      }
      return true;
    }
    return false;
  }

  damageEnemy(e, dmg, kx = 0, ky = 0, opts = {}) {
    if (e.hp <= 0 && !e.isDummy) return;
    if (e.isBoss && e.invulnTimer > 0) return;

    const dmgClass = opts.dmgClass || 'basic';
    let finalDmg = dmg;
    let torePage = false;
    let skipPoise = false;

    if (e.isBoss && e.bossId === 'misscue') {
      const mcState = tryMissCueCardDodge(e, opts.payoff || null, this, opts);
      if (mcState === 'dodged') return;
      if (mcState === 'half_bank') {
        finalDmg = Math.max(1, Math.round(dmg * 0.5));
        skipPoise = true;
      }
    }

    if (e.isBoss || e.isElite) {
      let srcX = null;
      let srcY = null;
      if (opts.srcX != null && opts.srcY != null) { srcX = opts.srcX; srcY = opts.srcY; }
      else if (Math.hypot(kx, ky) > 1) { srcX = e.x - kx; srcY = e.y - ky; }

      if (srcX != null && !opts.ignorePaper && (e.bossId === 'panning' || e.hasShield)) {
        const guard = isBlockedByGuard(e, srcX, srcY);
        if (guard.blocked) {
          if (opts.tearPage) {
            if (e.isBoss) {
              torePage = tearBossPage(e, guard.plateIdx, this.j, this.sfx);
            } else {
              e.shieldUp = false;
              e.exposedTimer = Math.max(e.exposedTimer, 3.0);
              torePage = true;
              this.j.spark(e.x, e.y, '#f2e5c6', 8, 65, 0.25);
              this.j.floatText(e.x, e.y - 18, 'GUARD BROKEN!', '#ffcb47', 0.65, { kind: 'word' });
              this.sfx.pageTear();
            }
          } else if (opts.payoff === 'boost') {
            e.hp = Math.max(e.isBoss && !e.phase2Triggered ? 270 : 0, e.hp - 4);
            e.flash = 0.09;
            this.j.spark(e.x, e.y, '#f2e5c6', 4, 42, 0.18);
            this.j.floatText(e.x, e.y - 14, '4', '#f2e5c6', 0.55, { kind: 'num', targetId: e.id, amount: 4 });
            this.sfx.whiff();
            return;
          } else {
            this.j.spark(e.x, e.y, '#f2e5c6', 4, 42, 0.18);
            this.j.floatText(e.x, e.y - 14, 'BLOCKED', '#f2e5c6', 0.45, { kind: 'word' });
            this.sfx.whiff();
            return;
          }
        }
      }

      if (opts.tearPage && !torePage && e.isBoss && e.stunTimer <= 0 && e.exposedTimer <= 0) {
        tearBossPage(e, -1, this.j, this.sfx);
      }

      let volleyMult = 1.0;
      if (dmgClass === 'payoff') {
        if (e.volleyTimer > 0) e.volleyHits++;
        else { e.volleyTimer = 0.25; e.volleyHits = 0; }
        volleyMult = e.volleyHits === 0 ? 1.0 : (e.volleyHits === 1 ? 0.6 : 0.4);
      }

      if (e.stunTimer > 0) {
        finalDmg = Math.max(1, Math.round(dmg * volleyMult));
      } else if (dmgClass === 'basic') {
        finalDmg = 1;
      } else if (dmgClass === 'spell') {
        finalDmg = Math.max(1, Math.round(dmg * 0.5));
      } else {
        finalDmg = Math.max(1, Math.round(dmg * volleyMult));
      }
    }

    e.hp = e.isDummy ? Math.max(100, e.hp - finalDmg) : e.hp - finalDmg;
    const kbMult = e.kbMult ?? 1;
    e.vx += kx * kbMult;
    e.vy += ky * kbMult;
    e.flash = 0.11;

    if (!e.isBoss) {
      if (opts.stun) {
        e.stunTimer = Math.max(e.stunTimer, opts.stun);
        // Fix #4: Stunning an enemy CANCELS any active windup instead of pausing it!
        if (e.state !== 'idle') {
          e.state = 'idle';
          e.stateTimer = 0;
          e.telegraph = null;
          e.cd = Math.max(e.cd, 0.7);
        }
      }
      if (opts.thrown) {
        e.isThrown = true;
        e.thrownTimer = 0.65;
        e.hitByBowling.clear();
      }
    }

    if (opts.bleed) {
      e.bleedStacks = Math.min(5, e.bleedStacks + opts.bleed);
      e.bleedTimer = e.isBoss ? 6.0 : 3.2;
    }

    this.combo++;
    this.comboTimer = 2.8;

    const col = opts.col || (opts.crit ? '#ffcb47' : '#f2e5c6');
    this.j.spark(e.x, e.y, col, opts.crit ? 8 : 4, opts.crit ? 70 : 45, opts.crit ? 0.28 : 0.2);
    if (!opts.suppressNum) {
      this.j.floatText(
        e.x + (Math.random() - 0.5) * 6,
        e.y - 11,
        opts.crit ? `${finalDmg}!` : `${finalDmg}`,
        col,
        0.68,
        { kind: 'num', targetId: e.id, amount: finalDmg, crit: !!opts.crit }
      );
    }

    if (opts.crit) { this.j.bump(2.2, opts.hitstop ? 0.022 : 0); this.sfx.boost(); }
    else if (!opts.silent) { this.j.bump(1.0, 0); this.sfx.hit(); }

    if (e.maxPoise > 0 && opts.poise > 0 && !skipPoise) this.applyPoise(e, opts.poise, opts.payoff || null);

    if (e.isBoss) {
      if (e.bossId === 'panning' && !e.understudiesSpawned && e.hp <= 405 && e.hp > 270) {
        e.understudiesSpawned = true;
        spawnBossUnderstudies(this, 2);
      }
      const p2Hp = e.phase2Hp ?? 270;
      if (!e.phase2Triggered && e.hp <= p2Hp) {
        if (e.bossId === 'misscue') triggerMissCuePhase2(e, this);
        else triggerBossPhase2(e, this);
        return;
      }
      if (e.hp <= 0) {
        e.hp = 0;
        this.actCleared = true;
        this.bossVictory = true;
        this.victoryTitle = e.victoryTitle || 'BOSS DEFEATED!';
        this.bossClearTime = this.time;
        this.j.spark(e.x, e.y, '#ffcb47', 24, 110, 0.55);
        this.j.addRing(e.x, e.y, 72, '#ff3d9a', 0.45);
        this.j.bump(5.0, 0.032);
        this.sfx.jackpot();
        this.j.floatText(e.x, e.y - 20, this.victoryTitle, '#ffcb47', 1.4, { kind: 'word' });
      }
    } else if (e.hp <= 0 && !e.isDummy) {
      this.j.spark(e.x, e.y, '#ff3d9a', 12, 74, 0.34);
      this.j.bump(2.4, 0.02);
    }
  }

  tryTriggerCounter(sourceX, sourceY, attackerEnemy = null, projectile = null) {
    const p = this.player;
    if (p.ctrActive <= 0) return false;

    const per = this.getActivePersona();
    p.ctrActive = 0; p.ctrWhiff = 0; p.ctrCd = 0.1; p.ctrSuccessFlash = 0.35;
    p.iframes = Math.max(p.iframes, 0.32);
    this.combo++; this.comboTimer = 3.0;
    this.registerPayoff('counter', null);

    this.j.addRing(p.x, p.y, 26, '#ffcb47', 0.26);
    this.j.addBurst('counterFlash', p.x, p.y, 0.26, 1);
    this.j.spark(p.x, p.y, '#ffcb47', 12, 92, 0.3);
    this.j.spark(p.x, p.y, '#5ee0a8', 6, 70, 0.24);
    this.j.floatText(p.x, p.y - 20, 'COUNTER!', '#ffcb47', 0.85, { kind: 'word' });
    this.j.bump(3.4, 0.032);
    this.sfx.counter();
    this.barks.trigger(per.id, 'event', 'counter', this.sfx, { intense: true });

    if (projectile) {
      const reflectA = angleBetween(p.x, p.y, sourceX, sourceY);
      const speed = Math.max(240, Math.hypot(projectile.vx, projectile.vy) * 2.1);
      projectile.team = 'p';
      projectile.vx = Math.cos(reflectA) * speed;
      projectile.vy = Math.sin(reflectA) * speed;
      projectile.dmg = 14; projectile.col = '#5ee0a8'; projectile.life = 2.0;
      projectile.hanging = false; projectile.hangPhase = 'none'; projectile.countered = true;
      projectile.hitIds.clear();
    }
    const liveBoss = (attackerEnemy && attackerEnemy.isBoss) ? attackerEnemy : this.getBoss();
    if (liveBoss && liveBoss.bossId === 'misscue' && projectile && projectile.isSoloist) {
      onMissCueCounter(liveBoss, this, projectile);
      return true;
    }
    if (attackerEnemy) {
      if (attackerEnemy.bossId === 'misscue') {
        onMissCueCounter(attackerEnemy, this, projectile);
      } else if (attackerEnemy.isBoss) {
        tearBossPage(attackerEnemy, -1, this.j, this.sfx);
        attackerEnemy.exposedTimer = Math.max(attackerEnemy.exposedTimer, 1.0);
        this.applyPoise(attackerEnemy, 20, 'counter');
      } else {
        const ka = angleBetween(p.x, p.y, attackerEnemy.x, attackerEnemy.y);
        attackerEnemy.stunTimer = 0.95;
        attackerEnemy.state = 'idle';
        attackerEnemy.stateTimer = 0;
        attackerEnemy.telegraph = null;
        attackerEnemy.cd = 1.3;
        attackerEnemy.vx += Math.cos(ka) * 165 * (attackerEnemy.kbMult ?? 1);
        attackerEnemy.vy += Math.sin(ka) * 165 * (attackerEnemy.kbMult ?? 1);
        if (attackerEnemy.hasShield) attackerEnemy.shieldUp = false;
        if (attackerEnemy.maxPoise > 0) this.applyPoise(attackerEnemy, 20, 'counter');
        attackerEnemy.isThrown = true;
        attackerEnemy.thrownTimer = 0.45;
      }
    }
    return true;
  }

  hurtPlayer(dmg, sx, sy, attackerEnemy = null, projectile = null) {
    const p = this.player;
    if (this.dead || this.bossVictory) return false;
    if (this.tryTriggerCounter(sx, sy, attackerEnemy, projectile)) return false;

    if (projectile && !projectile.boosted && this.getActivePersona().id === 'von') {
      const lcLv = getRelicLevel(this.run.relics, 'lined_coat');
      for (let i = 0; i < this.needles.length; i++) {
        const n = this.needles[i];
        if (n.mode === 'mantle' && n.shieldCharges > 0) {
          n.shieldCharges--;
          if (lcLv >= 1) {
            const ang = angleBetween(p.x, p.y, sx, sy);
            const dropDist = lcLv >= 2 ? 30 : 18;
            const pt = pushPointOutOfBlocks(p.x + Math.cos(ang) * dropDist, p.y + Math.sin(ang) * dropDist, 8, ARENA.bounds, ARENA.pillars);
            n.mode = 'pin';
            n.x = pt.x; n.y = pt.y;
            n.angle = ang;
            n.life = 3.0;
            n.maxLife = 3.0;
            n.comped = true;
            n.zipUsed = false;
          } else {
            n.life = 0;
          }
          this.j.spark(p.x, p.y, '#ff3d9a', 8, 65, 0.25);
          this.j.floatText(p.x, p.y - 16, lcLv >= 1 ? 'PIN DROPPED!' : 'SHREDDED!', '#ff3d9a', 0.55, { kind: 'word' });
          this.sfx.slice();
          return true;
        }
      }
    }

    if (p.iframes > 0) return false;
    if (p.stakeState) {
      const stakedIds = new Set(p.stakeState.ids || []);
      this.slugs = this.slugs.filter((s) => !stakedIds.has(s.id));
      p.stakeState = null;
      this.j.floatText(p.x, p.y - 26, 'BUSTED!', '#e8432e', 0.72, { kind: 'word' });
      this.sfx.whiff();
    }
    if (this.mode !== 'sandbox') {
      p.hp = Math.max(0, p.hp - dmg);
      if (p.hp <= 0) {
        this.dead = true;
        this.j.floatText(160, 88, 'FRACTURED', '#e8432e', 1.3, { kind: 'word' });
      }
    }
    p.iframes = 0.72; p.flash = 0.18; p.hurtPortraitTimer = 0.45; this.combo = 0;
    const ka = angleBetween(sx, sy, p.x, p.y);
    p.vx += Math.cos(ka) * 90; p.vy += Math.sin(ka) * 90;
    this.j.spark(p.x, p.y, '#e8432e', 9, 64, 0.28);
    this.j.floatText(p.x, p.y - 16, this.mode === 'sandbox' ? 'HIT' : `-${dmg}`, '#e8432e', 0.65, { kind: this.mode === 'sandbox' ? 'word' : 'num' });
    this.j.bump(3.6, 0.028);
    this.sfx.hurt();
    this.barks.trigger(this.getActivePersona().id, 'event', 'hurt', this.sfx);
    return true;
  }

  shiftPersona(targetIndex, sprites = null) {
    const p = this.player;
    const next = ((targetIndex % PERSONA_ORDER.length) + PERSONA_ORDER.length) % PERSONA_ORDER.length;
    if (next === p.personaIndex || p.shiftCd > 0) return;

    const oldPer = this.getActivePersona();
    if (sprites && sprites.getPlayerFrame) {
      this.j.addAfterimage(p.x, p.y, sprites.getPlayerFrame(oldPer.id, p.animState, p.animTime), p.flip, 0.28);
    }

    const triggerSceneSteal = !!p.sceneStealReady;
    if (triggerSceneSteal) {
      p.sceneStealReady = false;
      p.fractureHeat = 0;
      p.fractureTimer = 0;
    } else if (p.payoffSinceShift) {
      p.fractureHeat = p.fractureTimer > 0 ? Math.min(3, p.fractureHeat + 1) : 1;
      p.fractureTimer = 3.2;
      if (p.fractureHeat >= 3) p.sceneStealReady = true;
    }
    p.payoffSinceShift = false;
    p.quickChangeUsed = false;

    p.prevPersonaId = oldPer.id;
    p.personaIndex = next;
    p.shiftCd = 0.16; p.shiftFlash = 0.24;
    p.shiftTransTimer = 0.34; p.shiftTransMax = 0.34;
    p.atkCd = 0; p.comboStep = 0; p.comboStepTimer = 0;
    p.ctrWhiff = Math.min(p.ctrWhiff, 0.05);

    const mv = this.input.getMoveVector();
    const sx = mv.len > 0.1 ? mv.x : Math.cos(p.aim);
    const sy = mv.len > 0.1 ? mv.y : Math.sin(p.aim);
    const sl = Math.hypot(sx, sy) || 1;
    p.shiftDirX = sx / sl; p.shiftDirY = sy / sl;
    p.vx += p.shiftDirX * 135; p.vy += p.shiftDirY * 135;
    p.iframes = Math.max(p.iframes, 0.14);

    const per = this.getActivePersona();
    p.atkPortraitTimer = 0.36;
    this.fx.handleNeedlesOnShift(this.needles, p, per.id, this.run.relics, this.enemies, this.slugs);
    this.j.addRing(p.x, p.y, 20, per.accent, 0.24);
    this.j.addBurst('shiftBurst', p.x, p.y, 0.3, 1.0);
    this.j.spark(p.x, p.y, per.accent, 8, 62, 0.26);
    this.j.bump(triggerSceneSteal || p.fractureHeat >= 2 ? 2.8 : 1.8, triggerSceneSteal || p.fractureHeat >= 2 ? 0.028 : 0);
    this.sfx.shift();

    if (triggerSceneSteal) {
      const thirdId = PERSONA_ORDER.find((id) => id !== oldPer.id && id !== per.id);
      if (thirdId) this._performSceneSteal(thirdId, p.aim, sprites);
    } else if (p.fractureHeat >= 2) {
      this.barks.trigger(per.id, 'fracture', null, this.sfx, { force: true, glitch: true, intense: true });
    } else if (this.mode !== 'boss' && this.mode !== 'misscue' && !(this.mode === 'run' && this.run.sceneIndex === 3)) {
      if (Math.random() < 0.52) this.barks.trigger(per.id, 'interrupt', `${oldPer.id}_${per.id}`, this.sfx, { force: true });
      else this.barks.trigger(per.id, 'shiftIn', null, this.sfx, { force: true });
    }
  }

  doDash(moveVec) {
    const p = this.player;
    if (p.dashTimer > 0) return;
    const isFreeChain = p.dashGrace > 0 && p.chainDashCount < 1;
    if (!isFreeChain && p.dashCharges <= 0) return;

    const per = this.getActivePersona();
    if (isFreeChain) p.chainDashCount++;
    else {
      p.dashCharges--;
      p.chainDashCount = p.dashGrace > 0 ? Math.min(2, p.chainDashCount + 1) : 0;
    }

    p.dashTimer = per.dash.duration; p.dashGrace = 0;
    p.iframes = Math.max(p.iframes, per.dash.duration + 0.07);
    p.rushHitIds.clear();

    const dx = moveVec.len > 0.1 ? moveVec.x : Math.cos(p.aim);
    const dy = moveVec.len > 0.1 ? moveVec.y : Math.sin(p.aim);
    const len = Math.hypot(dx, dy) || 1;
    p.dashDx = dx / len; p.dashDy = dy / len;
    p.lastDashDirX = p.dashDx; p.lastDashDirY = p.dashDy;

    if (isFreeChain) this.j.floatText(p.x, p.y - 16, 'CHAIN!', per.accent, 0.45, { kind: 'word' });
    this.j.spark(p.x, p.y + 4, per.accent, 5, 44, 0.2);
    this.sfx.dash(p.chainDashCount);
  }

  doCounter() {
    const p = this.player;
    if (p.ctrCd > 0 || p.ctrActive > 0) return;
    p.ctrActive = COUNTER_ACTIVE; p.ctrWhiff = COUNTER_WHIFF; p.ctrCd = COUNTER_COOLDOWN;
    this.j.addRing(p.x, p.y, 16, '#f2e5c6', COUNTER_ACTIVE);
    this.sfx.whiff();
  }

  _checkForceCrackDice(ox, oy, angle, radius, spread) {
    const hrLv = getRelicLevel(this.run.relics, 'high_roller');
    for (let i = this.dice.length - 1; i >= 0; i--) {
      const die = this.dice[i];
      if (die.cracked) continue;
      if (circleHitsArc(die.x, die.y, die.r + 5, ox, oy, angle, radius + 6, spread)) {
        if (hrLv >= 1 && !die.highRoller) {
          die.highRoller = true;
          die.vx = Math.cos(angle) * 280;
          die.vy = Math.sin(angle) * 280;
          die.lastAngle = angle;
          die.life = Math.max(die.life, 1.6);
          die.bounces = 0;
          this.j.spark(die.x, die.y, '#ffcb47', 6, 62, 0.2);
          this.j.floatText(die.x, die.y - 16, 'HIGH ROLLER!', '#ffcb47', 0.56, { kind: 'word' });
          this.sfx.boost();
          continue;
        }
        const isJackpot = this.fx.crackLoadedDie(
          die, true, this.enemies, this.slugs, this.traps,
          (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
          (kind, setup, opts) => this.registerPayoff(kind, setup, opts),
          this.splitSeen, this.player, this.run.relics
        );
        if (isJackpot) this.barks.trigger(this.getActivePersona().id, 'event', 'jackpot', this.sfx, { intense: true });
        this.dice.splice(i, 1);
      }
    }
  }

  doPrimary(aim) {
    const p = this.player;
    if (p.atkCd > 0 || p.ctrWhiff > 0.08) return;
    const per = this.getActivePersona();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.22; p.atkPortraitTimer = 0.34;
    const mantleCount = this.countMantleNeedles();
    const mantleBonus = mantleCount > 0 ? 1 : 0;
    const dashBonus = (p.dashGrace > 0 || (p.dashTimer > 0 && per.id !== 'rig')) ? 2 : 0;

    if (per.id === 'snip') {
      const step = p.comboStepTimer > 0 ? (p.comboStep + 1) % 3 : 0;
      p.comboStep = step; p.comboStepTimer = per.primary.stepWindow;
      p.atkCd = step === 2 ? per.primary.finisherCooldown : per.primary.cooldown;
      const rad = per.primary.radii[step];
      const spread = per.primary.halfSpreads[step];
      const dmg = per.primary.damages[step] + dashBonus;
      const kb = per.primary.knockback[step];

      p.vx += Math.cos(aim) * (step === 2 ? 78 : 42);
      p.vy += Math.sin(aim) * (step === 2 ? 78 : 42);
      this.j.addSlash(p.x, p.y, aim, rad, spread, step === 2 ? '#ffcb47' : '#ff3d9a', 0.18, false, step === 2 ? 'snipFinisher' : 'snipLight', step === 1);
      this.sfx.slash();

      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, rad, spread)) continue;
        const canCarve = (e.isThrown || e.pinTimer > 0 || e.stunTimer > 0.15) && e.carveCd <= 0;
        if (canCarve) {
          e.carveCd = 1.0;
          this.damageEnemy(e, 14 + dashBonus, Math.cos(aim) * kb, Math.sin(aim) * kb, {
            col: '#ff3d9a', crit: true, hitstop: true, bleed: 2,
            dmgClass: 'payoff', payoff: 'carve', suppressNum: true, srcX: p.x, srcY: p.y
          });
          this.registerPayoff('carve', 'von');
          this.j.floatText(e.x, e.y - 19, 'CARVE! 14!', '#ffcb47', 0.72, { kind: 'word' });
          this.sfx.slice();
          this._spawnPin(e.x + Math.cos(aim) * 18, e.y + Math.sin(aim) * 18, aim, 4.5, false);
        } else {
          this.damageEnemy(e, dmg, Math.cos(aim) * kb, Math.sin(aim) * kb, {
            col: step === 2 ? '#ffcb47' : '#ff3d9a',
            bleed: mantleBonus || (step === 2 ? 1 : 0), dmgClass: 'basic', srcX: p.x, srcY: p.y
          });
        }
      }
      this.fx.cutFuseTraps(p.x, p.y, aim, rad, spread, this.traps, this.run.relics);
      if (getRelicLevel(this.run.relics, 'long_fuse') >= 2) {
        for (const tr of this.traps) {
          if (tr.detonateTimer < 0 && tr.threadTimer > 0) {
            const mx = (tr.x + tr.threadX) * 0.5;
            const my = (tr.y + tr.threadY) * 0.5;
            if (simPointToSegDist(p.x + Math.cos(aim) * rad * 0.65, p.y + Math.sin(aim) * rad * 0.65, tr.threadX, tr.threadY, tr.x, tr.y) <= rad * 0.7 ||
                circleHitsArc(mx, my, 8, p.x, p.y, aim, rad + 8, spread)) {
              this.fx.queueTrapDetonation(tr, true, 0);
              tr.threadTimer = 0;
              this.j.floatText(tr.x, tr.y - 16, 'THREAD CUT!', '#ff3d9a', 0.62, { kind: 'word' });
            }
          }
        }
      }
      this.fx.splitLoadedDice(p.x, p.y, aim, rad, spread, this.dice, this.run.relics);
      const res = this.fx.applyBladeArc(p.x, p.y, aim, rad, spread, this.slugs);
      if (res.slicedCount > 0) {
        this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
        for (const ns of res.newSlugs) this.slugs.push(ns);
      }
    } else if (per.id === 'rig') {
      p.atkCd = per.primary.cooldown;
      if (p.dashTimer <= 0) { p.vx -= Math.cos(aim) * 18; p.vy -= Math.sin(aim) * 18; }
      p.cardFlip = !p.cardFlip;
      const mdLv = getRelicLevel(this.run.relics, 'marked_deck');
      this.j.addSlash(p.x, p.y, aim, per.primary.cardRange, 0.72, '#dfa43a', 0.14, false, 'rigCard', p.cardFlip);
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, per.primary.cardRange, 0.72)) {
          if (mdLv >= 1) {
            e.cardMarkedTimer = 5.0;
            this.j.floatText(e.x, e.y - 18, 'MARKED', '#5ee0a8', 0.48, { kind: 'word' });
          }
          this.damageEnemy(e, per.primary.cardDmg + (p.dashTimer > 0 ? 1 : 0), Math.cos(aim) * 45, Math.sin(aim) * 45, {
            col: '#dfa43a', bleed: mantleBonus, dmgClass: 'basic', srcX: p.x, srcY: p.y
          });
        }
      }
      this.slugs.push(makeSlug({
        x: p.x + Math.cos(aim) * 9, y: p.y + Math.sin(aim) * 9,
        vx: Math.cos(aim) * 190, vy: Math.sin(aim) * 190,
        team: 'p', dmg: per.primary.slugDmg + (p.dashTimer > 0 ? 2 : 0),
        col: '#5ee0a8', hanging: true, life: 3.0
      }));
      this.sfx.shot();
    } else {
      const step = p.comboStepTimer > 0 ? (p.comboStep + 1) % 2 : 0;
      p.comboStep = step; p.comboStepTimer = per.primary.stepWindow;
      p.atkCd = step === 1 ? per.primary.finisherCooldown : per.primary.cooldown;
      p.punchAnim = 0.18; p.punchSide = step;
      const rad = per.primary.radii[step] + (mantleCount > 0 ? 4 : 0);
      const spread = per.primary.halfSpreads[step];
      const dmg = per.primary.damages[step] + dashBonus;
      const kb = per.primary.knockback[step];

      p.vx += Math.cos(aim) * 52; p.vy += Math.sin(aim) * 52;
      this.j.addSlash(p.x, p.y, aim, rad, spread, mantleCount > 0 ? '#ff3d9a' : (step === 1 ? '#ffcb47' : '#dfa43a'), 0.19, false, mantleCount > 0 ? 'vonMantleFist' : 'vonFist', step === 1);
      this.sfx.punch();

      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, rad + 2, spread)) continue;
        let total = dmg;
        let didShatter = false;
        let shatterBonus = 0;
        if (step === 1) {
          shatterBonus = this.fx.tryBladeShatter(e, this.needles);
          if (shatterBonus > 0) {
            total += shatterBonus; didShatter = true;
            this.registerPayoff('shatter', 'snip');
            this.barks.trigger('von', 'event', 'shatter', this.sfx);
          }
        }
        this.damageEnemy(e, total, Math.cos(aim) * kb, Math.sin(aim) * kb, {
          col: didShatter ? '#ff3d9a' : '#dfa43a',
          crit: step === 1 || didShatter, hitstop: didShatter, thrown: step === 1,
          bleed: mantleCount > 0 ? 2 : 0,
          dmgClass: didShatter ? 'payoff' : 'basic',
          payoff: didShatter ? 'shatter' : null,
          poise: didShatter && shatterBonus >= 14 ? 20 : 0,
          tearPage: didShatter && shatterBonus >= 14,
          srcX: p.x, srcY: p.y
        });
      }
      this.fx.applyForceArc(p.x, p.y, aim, rad + 4, spread, this.slugs, this.traps, this.needles, step === 1 ? 1.15 : 1);
      this._checkForceCrackDice(p.x, p.y, aim, rad + 4, spread);
    }
  }

  doSpellQ(aim) {
    const p = this.player;
    const per = this.getActivePersona();
    if (!this.tryUseSpellCooldown(per.id, 'q')) return;
    const bonus = this.consumeUnhingedBonus();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.24; p.atkPortraitTimer = 0.36;

    if (per.id === 'snip') {
      for (let i = -1; i <= 1; i++) {
        const a = aim + i * 0.28;
        const n = this._spawnPin(p.x + Math.cos(a) * 44, p.y + Math.sin(a) * 44, a, 4.5, false, 4 + bonus);
        if (n) this.j.spark(n.x, n.y, '#ff3d9a', 5, 40, 0.22);
      }
      this.sfx.slice();
    } else if (per.id === 'rig') {
      for (const side of [-1, 1]) {
        const a = aim + side * 0.36;
        const pt = pushPointOutOfBlocks(p.x + Math.cos(a) * 42, p.y + Math.sin(a) * 42, 8, ARENA.bounds, ARENA.pillars);
        this.traps.push(makeTrap({ x: pt.x, y: pt.y, vx: Math.cos(a) * 48, vy: Math.sin(a) * 48 }));
        this.j.spark(pt.x, pt.y, '#5ee0a8', 4, 34, 0.2);
      }
      this.sfx.card();
    } else {
      const cx = p.x + Math.cos(aim) * 26;
      const cy = p.y + Math.sin(aim) * 26;
      const rad = per.spells.q.radius;
      this.j.addRing(cx, cy, rad, '#dfa43a', 0.26);
      this.j.bump(3.0, 0.03);
      this.sfx.punch();
      for (const e of this.enemies) {
        if (distBetween(cx, cy, e.x, e.y) <= rad + e.r) {
          const pa = angleBetween(e.x, e.y, cx, cy);
          const shatterBonus = this.fx.tryBladeShatter(e, this.needles);
          if (shatterBonus > 0) this.registerPayoff('shatter', 'snip');
          this.damageEnemy(e, per.spells.q.dmg + bonus + shatterBonus, Math.cos(pa) * 140, Math.sin(pa) * 140, {
            col: shatterBonus > 0 ? '#ff3d9a' : '#dfa43a', crit: shatterBonus > 0, stun: 0.35,
            dmgClass: shatterBonus > 0 ? 'payoff' : 'spell',
            payoff: shatterBonus > 0 ? 'shatter' : null,
            poise: shatterBonus >= 14 ? 20 : 0, tearPage: shatterBonus >= 14,
            srcX: p.x, srcY: p.y
          });
        }
      }
      for (const tr of this.traps) {
        if (distBetween(cx, cy, tr.x, tr.y) <= rad + 12) {
          const pa = angleBetween(tr.x, tr.y, cx, cy);
          tr.vx += Math.cos(pa) * 125; tr.vy += Math.sin(pa) * 125;
        }
      }
      for (const s of this.slugs) {
        if (!s.isShrapnel && !s.boosted && distBetween(cx, cy, s.x, s.y) <= rad + 12) {
          const pa = angleBetween(s.x, s.y, cx, cy);
          s.vx = Math.cos(pa) * 110; s.vy = Math.sin(pa) * 110;
          s.hangPhase = 'hover'; s.hangTimer = Math.max(s.hangTimer, 1.0);
        }
      }
      for (const n of this.needles) {
        if ((n.mode === 'pin' || n.mode === 'prism') && distBetween(cx, cy, n.x, n.y) <= rad + 12) {
          const pa = angleBetween(n.x, n.y, cx, cy);
          const pull = Math.min(24, distBetween(n.x, n.y, cx, cy) * 0.45);
          const pt = pushPointOutOfBlocks(n.x + Math.cos(pa) * pull, n.y + Math.sin(pa) * pull, 8, ARENA.bounds, ARENA.pillars);
          n.x = pt.x; n.y = pt.y;
        }
      }
    }
  }

  doSpellW(aim) {
    const p = this.player;
    const per = this.getActivePersona();
    if (!this.tryUseSpellCooldown(per.id, 'w')) return;
    const bonus = this.consumeUnhingedBonus();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.24; p.atkPortraitTimer = 0.36;

    if (per.id === 'snip') {
      const range = per.spells.w.range;
      let target = null;
      let bestScore = Infinity;
      for (const e of this.enemies) {
        const d = distBetween(p.x, p.y, e.x, e.y);
        if (d <= range && d > 14 && circleHitsArc(e.x, e.y, e.r + 8, p.x, p.y, aim, range, 0.72)) {
          if (d < bestScore) { bestScore = d; target = e; }
        }
      }
      // Fixed: never yank enemies outside Garrote range! Leaves taut 1.0s slice wire!
      const hx = target ? target.x : clampVal(p.x + Math.cos(aim) * 76, ARENA.bounds.x + 12, ARENA.bounds.x + ARENA.bounds.w - 12);
      const hy = target ? target.y : clampVal(p.y + Math.sin(aim) * 76, ARENA.bounds.y + 12, ARENA.bounds.y + ARENA.bounds.h - 12);
      this.tethers.push({ x0: p.x, y0: p.y, x1: hx, y1: hy, angle: angleBetween(p.x, p.y, hx, hy), life: 1.0, max: 1.0, activeWire: true, sliceIds: new Set() });
      if (getRelicLevel(this.run.relics, 'return_stitch') >= 2) {
        const reelPt = pushPointOutOfBlocks(p.x + Math.cos(aim) * 30, p.y + Math.sin(aim) * 30, 8, ARENA.bounds, ARENA.pillars);
        for (const n of this.needles) {
          if (n.mode === 'pin' && (distBetween(n.x, n.y, hx, hy) <= 60 || simPointToSegDist(n.x, n.y, p.x, p.y, hx, hy) <= 22)) {
            n.x = reelPt.x + (Math.random() - 0.5) * 10;
            n.y = reelPt.y + (Math.random() - 0.5) * 10;
            n.life = Math.max(n.life, 2.5);
          }
        }
      }
      if (target) {
        const pullA = angleBetween(target.x, target.y, p.x, p.y);
        if (target.bossId === 'panning' || target.hasShield) {
          target.exposedTimer = Math.max(target.exposedTimer, 1.2);
          this.j.floatText(target.x, target.y - 22, 'GUARD SNATCHED!', '#ff3d9a', 0.72, { kind: 'word' });
        }
        this.damageEnemy(target, per.spells.w.dmg + bonus, Math.cos(pullA) * 210, Math.sin(pullA) * 210, {
          col: '#ff3d9a', bleed: 2, stun: 0.45, dmgClass: 'spell',
          spendsCueCard: target.bossId === 'misscue',
          ignorePaper: target.bossId === 'panning' || target.hasShield,
          srcX: p.x, srcY: p.y
        });
      }
      for (const tr of this.traps) {
        if (distBetween(tr.x, tr.y, hx, hy) <= 50) {
          const pa = angleBetween(tr.x, tr.y, p.x, p.y);
          tr.vx += Math.cos(pa) * 140; tr.vy += Math.sin(pa) * 140;
        }
      }
      for (const s of this.slugs) {
        if (s.team === 'p' && !s.isShrapnel && distBetween(s.x, s.y, hx, hy) <= 46) {
          const pa = angleBetween(s.x, s.y, p.x, p.y);
          s.vx = Math.cos(pa) * 120; s.vy = Math.sin(pa) * 120;
        }
      }
      this.sfx.garrote();
      this.barks.trigger('snip', 'event', 'garrote', this.sfx);
    } else if (per.id === 'rig') {
      const sp = per.spells.w.speed;
      this.dice.push(makeDie({
        x: p.x + Math.cos(aim) * 10, y: p.y + Math.sin(aim) * 10,
        vx: Math.cos(aim) * sp, vy: Math.sin(aim) * sp, life: 3.4
      }));
      this.sfx.dice(0);
    } else {
      const rad = per.spells.w.radius;
      this.craters.push({ x: p.x, y: p.y, life: 0.45, max: 0.45 });
      this.j.addRing(p.x, p.y, rad, '#dfa43a', 0.28);
      this.j.bump(3.8, 0.032);
      this.sfx.slam();
      for (const e of this.enemies) {
        if (distBetween(p.x, p.y, e.x, e.y) <= rad + e.r) {
          const oa = angleBetween(p.x, p.y, e.x, e.y);
          const shatterBonus = this.fx.tryBladeShatter(e, this.needles);
          if (shatterBonus > 0) this.registerPayoff('shatter', 'snip');
          this.damageEnemy(e, per.spells.w.dmg + bonus + shatterBonus, Math.cos(oa) * 210, Math.sin(oa) * 210, {
            col: '#ffcb47', crit: true, thrown: true, stun: 0.35,
            dmgClass: shatterBonus > 0 ? 'payoff' : 'spell',
            payoff: shatterBonus > 0 ? 'shatter' : null,
            poise: shatterBonus >= 14 ? 20 : 0, tearPage: shatterBonus >= 14,
            srcX: p.x, srcY: p.y
          });
        }
      }
      const tfLv = getRelicLevel(this.run.relics, 'table_flip');
      for (const tr of this.traps) {
        if (tr.detonateTimer < 0 && distBetween(p.x, p.y, tr.x, tr.y) <= rad + 8) {
          if (tfLv >= 1) {
            const oa = angleBetween(p.x, p.y, tr.x, tr.y);
            tr.vx = Math.cos(oa) * 200;
            tr.vy = Math.sin(oa) * 200;
            tr.flungTimer = 0.35;
            tr.overcharged = true;
            tr.dragEnemyId = null;
          } else {
            this.fx.queueTrapDetonation(tr, true, 0);
          }
        }
      }
      this._checkForceCrackDice(p.x, p.y, aim, rad + 12, Math.PI);
    }
  }

  doSpellE(aim) {
    const p = this.player;
    const per = this.getActivePersona();
    // Cross-Stitch recast: snap back along thread within 1.0s (free, bypasses CD!)
    if (per.id === 'snip' && p.stitchAnchor && p.stitchAnchor.timer > 0) {
      const sx = p.x, sy = p.y;
      const pt = pushPointOutOfBlocks(p.stitchAnchor.x, p.stitchAnchor.y, p.r, ARENA.bounds, ARENA.pillars);
      p.x = pt.x; p.y = pt.y;
      p.stitchAnchor = null;
      p.iframes = Math.max(p.iframes, 0.18);
      const backA = angleBetween(sx, sy, pt.x, pt.y);
      this.j.addSlash((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, backA, 32, 1.5, '#ff3d9a', 0.2, true);
      for (const e of this.enemies) {
        if (simPointToSegDist(e.x, e.y, sx, sy, pt.x, pt.y) <= e.r + 14) {
          this.damageEnemy(e, 6, Math.cos(backA) * 70, Math.sin(backA) * 70, {
            col: '#ff3d9a', bleed: 1, dmgClass: 'spell', srcX: sx, srcY: sy
          });
        }
      }
      this.j.floatText(p.x, p.y - 18, 'SNAP BACK!', '#ff3d9a', 0.56, { kind: 'word' });
      this.sfx.slice();
      return;
    }

    if (!this.tryUseSpellCooldown(per.id, 'e')) return;
    const bonus = this.consumeUnhingedBonus();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.26; p.atkPortraitTimer = 0.4;

    if (per.id === 'snip') {
      const sx = p.x, sy = p.y;
      const pt = pushPointOutOfBlocks(p.x + Math.cos(aim) * per.spells.e.dashDist, p.y + Math.sin(aim) * per.spells.e.dashDist, p.r, ARENA.bounds, ARENA.pillars);
      p.x = pt.x; p.y = pt.y;
      p.stitchAnchor = { x: sx, y: sy, timer: 1.0, maxTimer: 1.0 };
      p.iframes = Math.max(p.iframes, 0.25);
      this.j.addSlash((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, aim, 32, 1.5, '#ff3d9a', 0.24, true);
      this.sfx.slice();
      for (let i = 0; i < 2; i++) {
        const u = i === 0 ? 0.35 : 0.72;
        this._spawnPin(sx + (pt.x - sx) * u, sy + (pt.y - sy) * u, aim + (i === 0 ? 0.6 : -0.6), 4.5, false);
      }
      for (const e of this.enemies) {
        if (distBetween((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, e.x, e.y) <= 36 + e.r) {
          this.damageEnemy(e, per.spells.e.dmg + bonus, Math.cos(aim) * 90, Math.sin(aim) * 90, {
            col: '#ff3d9a', crit: true, bleed: 2, dmgClass: 'spell', srcX: sx, srcY: sy
          });
        }
      }
      this.fx.cutFuseTraps((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, aim, 38, Math.PI, this.traps, this.run.relics);
      this.fx.splitLoadedDice((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, aim, 38, Math.PI, this.dice, this.run.relics);
      const res = this.fx.applyBladeArc((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, aim, 38, Math.PI, this.slugs);
      if (res.slicedCount > 0) {
        this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
        for (const ns of res.newSlugs) this.slugs.push(ns);
      }
    } else if (per.id === 'rig') {
      // Double or Nothing: stake up to 3 hovering slugs for 1.5s; dodge = double (max 6), hit = lose!
      const candidates = [];
      for (let i = 0; i < this.slugs.length && candidates.length < (per.spells.e.maxStake || 3); i++) {
        const s = this.slugs[i];
        if (s.team === 'p' && s.hanging && s.hangPhase === 'hover' && !s.staked && !s.boosted) {
          candidates.push(s);
        }
      }
      if (candidates.length === 0) {
        p.cds.rig.e = 0;
        p.atkCd = 0;
        this.j.floatText(p.x, p.y - 19, 'NEED SLUGS', '#e8432e', 0.5, { kind: 'word' });
        this.sfx.whiff();
        return;
      }
      const dur = per.spells.e.dur || 1.5;
      const ids = [];
      for (const s of candidates) {
        s.staked = true;
        s.hangTimer = Math.max(s.hangTimer, dur + 1.0);
        s.life = Math.max(s.life, dur + 1.5);
        ids.push(s.id);
      }
      p.stakeState = { timer: dur, maxTimer: dur, ids, count: ids.length };
      this.j.floatText(p.x, p.y - 20, `STAKED X${ids.length}!`, '#ffcb47', 0.65, { kind: 'word' });
      this.sfx.dice(0);
    } else {
      let target = null;
      let bestD = per.spells.e.grabRange;
      for (const e of this.enemies) {
        if (e.isBoss) continue;
        const d = distBetween(p.x, p.y, e.x, e.y);
        if (d < bestD) { bestD = d; target = { kind: 'enemy', ref: e }; }
      }
      if (!target) {
        for (const tr of this.traps) {
          const d = distBetween(p.x, p.y, tr.x, tr.y);
          if (d < bestD) { bestD = d; target = { kind: 'trap', ref: tr }; }
        }
      }
      if (target) {
        const sp = per.spells.e.throwSpeed;
        if (target.kind === 'enemy') {
          this.damageEnemy(target.ref, 10 + bonus, Math.cos(aim) * sp, Math.sin(aim) * sp, {
            col: '#ffcb47', crit: true, thrown: true, stun: 0.65, dmgClass: 'spell', srcX: p.x, srcY: p.y
          });
        } else {
          target.ref.vx = Math.cos(aim) * sp; target.ref.vy = Math.sin(aim) * sp; target.ref.overcharged = true;
        }
        this.j.floatText(p.x, p.y - 19, 'YEET!', '#ffcb47', 0.62, { kind: 'word' });
        this.sfx.boost();
      } else {
        // Dismissed: boomerang gauntlet flies 90px out & back, boosting & impaling!
        const sp = per.spells.e.throwSpeed || 280;
        p.boomerang = {
          x: p.x, y: p.y,
          vx: Math.cos(aim) * sp, vy: Math.sin(aim) * sp,
          angle: aim, phase: 'out', dist: 0, maxDist: per.spells.e.boomRange || 90,
          hitIds: new Set(), life: 1.2
        };
        p.oneHandTimer = 0.6;
        this.j.floatText(p.x, p.y - 19, 'DISMISSED!', '#dfa43a', 0.56, { kind: 'word' });
        this.sfx.punch();
      }
    }
  }

  doSpellR(aim) {
    const p = this.player;
    const per = this.getActivePersona();
    if (!this.tryUseEncore()) return;
    const bonus = this.consumeUnhingedBonus();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.34; p.atkPortraitTimer = 0.55;
    this.sfx.overdrive();
    this.barks.trigger(per.id, 'event', 'overdrive', this.sfx, { force: true, intense: true });

    if (per.id === 'snip') {
      const tx = clampVal(p.x + Math.cos(aim) * 44, ARENA.bounds.x + 24, ARENA.bounds.x + ARENA.bounds.w - 24);
      const ty = clampVal(p.y + Math.sin(aim) * 44, ARENA.bounds.y + 24, ARENA.bounds.y + ARENA.bounds.h - 24);
      this.hemlines.push({ x: tx, y: ty, timer: 0.28, max: 0.28, snapped: false, bonus });
      this.j.floatText(tx, ty - 22, 'GRAND HEMLINE!', '#ff3d9a', 0.72, { kind: 'word' });
    } else if (per.id === 'rig') {
      this.roulettes.push({ x: p.x, y: p.y, timer: 0.42, max: 0.42 });
      for (let i = 0; i < 6; i++) {
        const a = aim + (i / 6) * Math.PI * 2;
        const pt = pushPointOutOfBlocks(p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, 6, ARENA.bounds, ARENA.pillars);
        const sl = makeSlug({
          x: pt.x, y: pt.y, vx: Math.cos(a) * 16, vy: Math.sin(a) * 16,
          team: 'p', dmg: 6 + bonus, col: '#5ee0a8', hanging: true, life: 3.8
        });
        sl.hangPhase = 'hover'; sl.hangTimer = 2.0;
        this.slugs.push(sl);
      }
      for (const n of this.needles) {
        if (n.mode === 'prism') {
          this.fx.triggerBankShot(
            { x: p.x, y: p.y, baseAngle: aim }, n, this.needles, this.enemies, this.traps,
            (e, d, kx, ky, o) => this.damageEnemy(e, d + bonus, kx, ky, o),
            (kind, setup, opts) => this.registerPayoff(kind, setup, opts),
            this.run.relics, this.slugs
          );
        }
      }
      for (const tr of this.traps) if (tr.detonateTimer < 0) this.fx.queueTrapDetonation(tr, true, 0.08);
      this.j.floatText(p.x, p.y - 22, 'ALL-IN ROULETTE!', '#5ee0a8', 0.76, { kind: 'word' });
    } else {
      p.barrageTicks = per.spells.r.ticks; p.barrageTimer = 0.02; p.barrageAim = aim;
      this.j.floatText(p.x, p.y - 22, 'SOVEREIGN BARRAGE!', '#ffcb47', 0.76, { kind: 'word' });
    }
  }

  _steerChaser(e, px, py, speed, dt) {
    const los = getBossLOSPoint(e.x, e.y, px, py, ARENA.pillars);
    let ang = angleBetween(e.x, e.y, px, py);
    if (los.blocked) {
      // Corner steering: try ±55° and ±90° detours around the blocking pillar
      const dirs = [0.95, -0.95, 1.55, -1.55];
      for (let i = 0; i < dirs.length; i++) {
        const testA = ang + dirs[i];
        const tx = e.x + Math.cos(testA) * 28;
        const ty = e.y + Math.sin(testA) * 28;
        if (!getBossLOSPoint(e.x, e.y, tx, ty, ARENA.pillars).blocked) {
          ang = testA;
          break;
        }
      }
    }
    e.x += Math.cos(ang) * speed * dt;
    e.y += Math.sin(ang) * speed * dt;
    if (!(e.lockTurnTimer > 0)) e.facing = simSteerToward(e.facing, ang, e.turnRate * dt);
  }

  step(dt, sprites) {
    const t0 = performance.now();
    if (this.run.pendingModal) { this.lastSimMs = performance.now() - t0; return; }
    this.time += dt;
    this.input.tick(dt);
    this.barks.update(dt);
    this.slicePayoffCd = Math.max(0, this.slicePayoffCd - dt);

    if (!this.started && this.input.anyActivity && !this.dead && !this.bossVictory) this.started = true;
    if (this.dead || this.bossVictory) { this.lastSimMs = performance.now() - t0; return; }

    const p = this.player;
    const activePer = this.getActivePersona();
    this.physics.beginStep();

    if (!p.refundCd) p.refundCd = { snip: 0, rig: 0, von: 0 };
    for (let i = 0; i < PERSONA_ORDER.length; i++) {
      const pid = PERSONA_ORDER[i];
      const rate = pid === activePer.id ? 1.0 : 1.5;
      const sc = p.cds[pid];
      sc.q = Math.max(0, sc.q - dt * rate);
      sc.w = Math.max(0, sc.w - dt * rate);
      sc.e = Math.max(0, sc.e - dt * rate);
      p.refundCd[pid] = Math.max(0, (p.refundCd[pid] || 0) - dt);
    }
    p.oneHandTimer = Math.max(0, (p.oneHandTimer || 0) - dt);
    if (p.stitchAnchor) {
      p.stitchAnchor.timer -= dt;
      if (p.stitchAnchor.timer <= 0) p.stitchAnchor = null;
    }
    if (p.stakeState) {
      p.stakeState.timer -= dt;
      const stakedIds = new Set(p.stakeState.ids || []);
      let liveCount = 0;
      for (const s of this.slugs) {
        if (stakedIds.has(s.id)) {
          s.hangTimer = Math.max(s.hangTimer, 0.5);
          s.life = Math.max(s.life, 0.8);
          liveCount++;
        }
      }
      if (liveCount === 0) {
        p.stakeState = null;
      } else if (p.stakeState.timer <= 0) {
        const hoverNow = this.slugs.filter((s) => s.team === 'p' && s.hanging && s.hangPhase === 'hover').length;
        const toSpawn = Math.min(liveCount, Math.max(0, 6 - hoverNow));
        let k = 0;
        for (const s of this.slugs) {
          if (stakedIds.has(s.id)) {
            s.staked = false;
            s.hangTimer = 2.4;
            s.life = Math.max(s.life, 3.4);
            if (k < toSpawn) {
              const a = (k / Math.max(1, toSpawn)) * Math.PI * 2;
              const pt = pushPointOutOfBlocks(s.x + Math.cos(a) * 14, s.y + Math.sin(a) * 14, 6, ARENA.bounds, ARENA.pillars);
              const bonus = makeSlug({
                x: pt.x, y: pt.y, vx: Math.cos(a) * 8, vy: Math.sin(a) * 8,
                team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.4
              });
              bonus.hangPhase = 'hover';
              bonus.hangTimer = 2.4;
              this.slugs.push(bonus);
              k++;
            }
          }
        }
        p.stakeState = null;
        this.j.spark(p.x, p.y, '#ffcb47', 12, 70, 0.3);
        this.j.floatText(p.x, p.y - 24, 'DOUBLED!', '#ffcb47', 0.8, { kind: 'word' });
        this.sfx.jackpot();
      }
    }
    if (p.boomerang) {
      const bm = p.boomerang;
      bm.life -= dt;
      if (bm.phase === 'out') {
        bm.x += bm.vx * dt;
        bm.y += bm.vy * dt;
        bm.dist += Math.hypot(bm.vx, bm.vy) * dt;
        const clampedX = clampVal(bm.x, ARENA.bounds.x + 6, ARENA.bounds.x + ARENA.bounds.w - 6);
        const clampedY = clampVal(bm.y, ARENA.bounds.y + 6, ARENA.bounds.y + ARENA.bounds.h - 6);
        let hitB = clampedX !== bm.x || clampedY !== bm.y;
        for (const box of ARENA.pillars) {
          if (bm.x > box.x - 4 && bm.x < box.x + box.w + 4 && bm.y > box.y - 4 && bm.y < box.y + box.h + 4) { hitB = true; break; }
        }
        if (bm.dist >= bm.maxDist || hitB) {
          bm.phase = 'back';
          bm.hitIds.clear();
        }
      } else {
        const retA = angleBetween(bm.x, bm.y, p.x, p.y);
        bm.angle = retA;
        bm.x += Math.cos(retA) * 310 * dt;
        bm.y += Math.sin(retA) * 310 * dt;
        if (distBetween(bm.x, bm.y, p.x, p.y) <= 12) {
          p.boomerang = null;
          p.oneHandTimer = 0;
        }
      }
      if (p.boomerang) {
        this.fx.applyForceArc(bm.x, bm.y, bm.angle, 18, Math.PI, this.slugs, this.traps, this.needles, 1.0);
        this._checkForceCrackDice(bm.x, bm.y, bm.angle, 20, Math.PI);
        for (const e of this.enemies) {
          if (!bm.hitIds.has(e.id) && distBetween(bm.x, bm.y, e.x, e.y) <= 10 + e.r) {
            bm.hitIds.add(e.id);
            this.damageEnemy(e, 7, Math.cos(bm.angle) * 110, Math.sin(bm.angle) * 110, {
              col: '#dfa43a', dmgClass: 'spell', srcX: p.x, srcY: p.y
            });
          }
        }
        if (bm.life <= 0) { p.boomerang = null; p.oneHandTimer = 0; }
      }
    }
    if (this.mode === 'sandbox' && this.started) {
      p.encore = clampVal(p.encore + 18 * dt, 0, p.maxEncore);
    }

    p.atkCd = Math.max(0, p.atkCd - dt);
    p.comboStepTimer = Math.max(0, p.comboStepTimer - dt);
    p.punchAnim = Math.max(0, p.punchAnim - dt);
    p.iframes = Math.max(0, p.iframes - dt);
    p.flash = Math.max(0, p.flash - dt);
    p.ctrActive = Math.max(0, p.ctrActive - dt);
    p.ctrWhiff = Math.max(0, p.ctrWhiff - dt);
    p.ctrCd = Math.max(0, p.ctrCd - dt);
    p.ctrSuccessFlash = Math.max(0, p.ctrSuccessFlash - dt);
    p.shiftCd = Math.max(0, p.shiftCd - dt);
    p.shiftFlash = Math.max(0, p.shiftFlash - dt);
    p.shiftTransTimer = Math.max(0, p.shiftTransTimer - dt);
    p.wallKickCd = Math.max(0, p.wallKickCd - dt);
    p.atkAnimTimer = Math.max(0, p.atkAnimTimer - dt);
    p.atkPortraitTimer = Math.max(0, p.atkPortraitTimer - dt);
    p.hurtPortraitTimer = Math.max(0, p.hurtPortraitTimer - dt);
    if (p.fractureTimer > 0) {
      p.fractureTimer -= dt;
      if (p.fractureTimer <= 0) p.fractureHeat = Math.max(0, p.fractureHeat - 1);
    }
    if (p.dashGrace > 0) {
      p.dashGrace = Math.max(0, p.dashGrace - dt);
      if (p.dashGrace <= 0) p.chainDashCount = 0;
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (p.dashCharges < 2) {
      p.dashRecharge += dt;
      if (p.dashRecharge >= 1.3) { p.dashRecharge = 0; p.dashCharges++; }
    }

    if (p.barrageTicks > 0) {
      p.barrageTimer -= dt;
      if (p.barrageTimer <= 0) {
        p.barrageTicks--; p.barrageTimer = 0.1;
        p.punchAnim = 0.14; p.punchSide = p.barrageTicks % 2;
        const a = this.input.getAimAngle(p.x, p.y, this.enemies, p.barrageAim);
        this.j.addSlash(p.x, p.y, a, 32, 1.3, '#ffcb47', 0.14, false, this.countMantleNeedles() > 0 ? 'vonMantleFist' : 'vonFist', p.barrageTicks % 2 === 0);
        this.sfx.punch();
        for (const e of this.enemies) {
          if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, a, 34, 1.35)) {
            const sb = this.fx.tryBladeShatter(e, this.needles);
            if (sb > 0) this.registerPayoff('shatter', 'snip');
            this.damageEnemy(e, 7 + sb, Math.cos(a) * 150, Math.sin(a) * 150, {
              col: sb > 0 ? '#ff3d9a' : '#ffcb47', crit: true, thrown: p.barrageTicks === 0,
              dmgClass: 'payoff', payoff: sb > 0 ? 'shatter' : 'barrage',
              poise: sb >= 14 ? 20 : 8, tearPage: sb >= 14, srcX: p.x, srcY: p.y
            });
          }
        }
        this.fx.applyForceArc(p.x, p.y, a, 38, 1.35, this.slugs, this.traps, this.needles, 1.2);
        this._checkForceCrackDice(p.x, p.y, a, 38, 1.35);
      }
    }

    const moveVec = this.input.getMoveVector();
    const aim = this.input.getAimAngle(p.x, p.y, this.enemies, p.aim);
    if (this.started) {
      p.aim = aim;
      if (this.input.consumeBuffered('shift')) this.shiftPersona(p.personaIndex + 1, sprites);
      if (this.input.consumeBuffered('shiftPrev')) this.shiftPersona(p.personaIndex - 1, sprites);
      if (this.input.consumeBuffered('shift0')) this.shiftPersona(0, sprites);
      if (this.input.consumeBuffered('shift1')) this.shiftPersona(1, sprites);
      if (this.input.consumeBuffered('shift2')) this.shiftPersona(2, sprites);
      if (this.input.consumeBuffered('ctr')) this.doCounter();
      if (this.input.consumeBuffered('dash')) this.doDash(moveVec);
      if (this.input.consumeBuffered('sp1')) this.doSpellQ(aim);
      if (this.input.consumeBuffered('sp2')) this.doSpellW(aim);
      if (this.input.consumeBuffered('sp3')) this.doSpellE(aim);
      if (this.input.consumeBuffered('sp4')) this.doSpellR(aim);
      if (this.input.consumeBuffered('atk') || this.input.isPrimaryHeld()) this.doPrimary(aim);
    }

    const curPer = this.getActivePersona();
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const dSpd = curPer.dash.speed * (1 + p.chainDashCount * 0.1);
      p.x += p.dashDx * dSpd * dt; p.y += p.dashDy * dSpd * dt;
      if (sprites && sprites.getPlayerFrame && Math.random() < 0.72) {
        this.j.addAfterimage(p.x, p.y, sprites.getPlayerFrame(curPer.id, 'dash', p.animTime), p.flip, 0.17);
      }
      if (curPer.id === 'snip') {
        for (const e of this.enemies) {
          if (!p.rushHitIds.has(e.id) && distBetween(p.x, p.y, e.x, e.y) <= p.r + e.r + 4) {
            p.rushHitIds.add(e.id);
            this.damageEnemy(e, curPer.dash.passDmg, p.dashDx * 40, p.dashDy * 40, { col: '#ff3d9a', bleed: 1, dmgClass: 'basic', srcX: p.x, srcY: p.y });
          }
        }
        for (const n of this.needles) {
          if (n.mode === 'pin' && !n.zipUsed && distBetween(p.x, p.y, n.x, n.y) <= 16) this.fx.triggerNeedleZip(n, p);
        }
      } else if (curPer.id === 'rig') {
        if (!p.carryObj) {
          for (const tr of this.traps) {
            if (tr.detonateTimer < 0 && distBetween(p.x, p.y, tr.x, tr.y) <= p.r + tr.r + 6) {
              p.carryObj = { kind: 'trap', id: tr.id };
              break;
            }
          }
          if (!p.carryObj) {
            for (const s of this.slugs) {
              if (s.team === 'p' && s.hanging && s.hangPhase === 'hover' && !s.staked && distBetween(p.x, p.y, s.x, s.y) <= p.r + s.r + 6) {
                p.carryObj = { kind: 'slug', id: s.id };
                break;
              }
            }
          }
        }
        if (p.carryObj) {
          const cx = clampVal(p.x + p.dashDx * 14, ARENA.bounds.x + 8, ARENA.bounds.x + ARENA.bounds.w - 8);
          const cy = clampVal(p.y + p.dashDy * 14, ARENA.bounds.y + 8, ARENA.bounds.y + ARENA.bounds.h - 8);
          if (p.carryObj.kind === 'trap') {
            const tr = this.traps.find((t) => t.id === p.carryObj.id);
            if (tr && tr.detonateTimer < 0) { tr.x = cx; tr.y = cy; tr.vx = 0; tr.vy = 0; }
            else p.carryObj = null;
          } else {
            const sl = this.slugs.find((s) => s.id === p.carryObj.id);
            if (sl) { sl.x = cx; sl.y = cy; sl.vx = 0; sl.vy = 0; sl.hangTimer = Math.max(sl.hangTimer, 0.6); }
            else p.carryObj = null;
          }
        }
        for (const tr of this.traps) {
          if (!p.rushHitIds.has(tr.id) && distBetween(p.x, p.y, tr.x, tr.y) <= p.r + tr.r + 3) {
            p.rushHitIds.add(tr.id);
            p.vx += p.dashDx * 55; p.vy += p.dashDy * 55;
            this.j.floatText(p.x, p.y - 16, 'MINE-HOP!', '#5ee0a8', 0.48, { kind: 'word' });
            this.sfx.wallKick();
          }
        }
      } else if (curPer.id === 'von') {
        const dAng = Math.atan2(p.dashDy, p.dashDx);
        this.fx.applyForceArc(p.x, p.y, dAng, 22, 1.05, this.slugs, this.traps, this.needles, 1.0);
        this._checkForceCrackDice(p.x, p.y, dAng, 24, 1.05);
        for (const e of this.enemies) {
          if (!p.rushHitIds.has(e.id) && distBetween(p.x, p.y, e.x, e.y) <= p.r + e.r + 5) {
            p.rushHitIds.add(e.id);
            this.damageEnemy(e, curPer.dash.ramDmg, p.dashDx * 175, p.dashDy * 175, {
              col: '#dfa43a', thrown: true, stun: 0.25, dmgClass: 'basic', srcX: p.x, srcY: p.y
            });
          }
        }
      }
      if (p.dashTimer <= 0) {
        p.vx += p.dashDx * dSpd * 0.65; p.vy += p.dashDy * dSpd * 0.65; p.dashGrace = 0.14;
        if (p.carryObj) {
          if (p.carryObj.kind === 'trap') {
            const tr = this.traps.find((t) => t.id === p.carryObj.id);
            if (tr) { tr.vx = p.dashDx * 65; tr.vy = p.dashDy * 65; }
          } else {
            const sl = this.slugs.find((s) => s.id === p.carryObj.id);
            if (sl) { sl.vx = p.dashDx * 30; sl.vy = p.dashDy * 30; }
          }
          p.carryObj = null;
        }
      }
    } else {
      const slow = p.ctrWhiff > 0.08 ? 0.55 : 1;
      const t = Math.min(1, (moveVec.len > 0.1 ? 18 : 14) * dt);
      p.moveVx += (moveVec.x * curPer.moveSpeed * slow - p.moveVx) * t;
      p.moveVy += (moveVec.y * curPer.moveSpeed * slow - p.moveVy) * t;
      p.x += p.moveVx * dt; p.y += p.moveVy * dt;
      if (Math.abs(moveVec.x) > 0.1) p.flip = moveVec.x < 0;
    }

    // Footwork: Quick Change (steal enemy bullet during Shift-Step or Lv.2 Dash; excludes Soloist!)
    const qcLv = getRelicLevel(this.run.relics, 'quick_change');
    if (qcLv >= 1) {
      const inShift = p.shiftTransTimer > 0.14 && !p.quickChangeUsed;
      const inDash = qcLv >= 2 && p.dashTimer > 0;
      if (inShift || inDash) {
        let stolenLive = 0;
        for (const s of this.slugs) if (s.stolen) stolenLive++;
        const cap = qcLv >= 2 ? 2 : 1;
        for (const s of this.slugs) {
          if (s.team !== 'e' || s.isSoloist) continue;
          if (distBetween(p.x, p.y, s.x, s.y) <= p.r + s.r + 4) {
            if (inShift || stolenLive < cap) {
              s.team = 'p';
              s.hanging = true;
              s.hangPhase = 'hover';
              s.hangTimer = 2.0;
              s.life = 3.2;
              s.vx = 0; s.vy = 0;
              s.col = '#5ee0a8';
              s.dmg = 6;
              s.comped = true;
              s.stolen = true;
              s.isCurtain = false;
              p.quickChangeUsed = true;
              stolenLive++;
              this.j.spark(s.x, s.y, '#5ee0a8', 6, 48, 0.22);
              this.j.floatText(s.x, s.y - 12, 'STOLEN!', '#5ee0a8', 0.48, { kind: 'word' });
              this.sfx.card();
              if (!inDash || stolenLive >= cap) break;
            }
          }
        }
      }
    }

    let nextAnim = 'idle';
    if (p.shiftTransTimer > 0.08) nextAnim = 'shift';
    else if (p.ctrActive > 0 || p.ctrWhiff > 0.1) nextAnim = 'counter';
    else if (p.dashTimer > 0) nextAnim = 'dash';
    else if (p.atkAnimTimer > 0) nextAnim = 'attack';
    else if (moveVec.len > 0.1 || Math.hypot(p.moveVx, p.moveVy) > 12) nextAnim = 'run';
    if (nextAnim !== p.animState) { p.animState = nextAnim; p.animTime = 0; } else p.animTime += dt;

    const canWallKick = (p.dashTimer > 0 || p.dashGrace > 0) && p.wallKickCd <= 0;
    this.physics.integrateBody(p, dt, p.dashGrace > 0 ? 0.08 : 0.01);
    this.physics.resolveBounds(p, ARENA.bounds, false, canWallKick);
    for (const box of ARENA.pillars) this.physics.resolveCircleAABB(p, box, false, canWallKick);

    if (this.physics.playerWallHits.length > 0 && p.wallKickCd <= 0) {
      const hit = this.physics.playerWallHits[0];
      const dot = p.dashDx * hit.nx + p.dashDy * hit.ny;
      const steerX = moveVec.len > 0.1 ? moveVec.x : Math.cos(p.aim);
      const steerY = moveVec.len > 0.1 ? moveVec.y : Math.sin(p.aim);
      let rx = (p.dashDx - 2 * dot * hit.nx) * 0.65 + steerX * 0.35;
      let ry = (p.dashDy - 2 * dot * hit.ny) * 0.65 + steerY * 0.35;
      const rl = Math.hypot(rx, ry) || 1;
      p.dashDx = rx / rl; p.dashDy = ry / rl;
      p.dashTimer = 0.13; p.dashGrace = 0.14; p.wallKickCd = 0.24;
      p.vx = p.dashDx * 140; p.vy = p.dashDy * 140;
      if (p.dashCharges === 0) p.dashCharges = 1;
      else p.dashRecharge = Math.min(1.29, p.dashRecharge + 0.75);
      this.j.addRing(hit.x, hit.y, 14, '#f2e5c6', 0.18);
      this.j.spark(hit.x, hit.y, '#dfa43a', 7, 65, 0.22);
      this.j.floatText(p.x, p.y - 18, 'WALL-KICK!', '#f2e5c6', 0.56, { kind: 'word' });
      this.sfx.wallKick();
      const slLv = getRelicLevel(this.run.relics, 'stage_left');
      if (slLv >= 1) {
        const kx = p.dashDx * 50;
        const ky = p.dashDy * 50;
        const shove = (obj) => {
          const pt = pushPointOutOfBlocks(obj.x + kx, obj.y + ky, 8, ARENA.bounds, ARENA.pillars);
          obj.x = pt.x; obj.y = pt.y;
          if (slLv >= 2 && !obj.shovedOnce) {
            obj.shovedOnce = true;
            obj.life += 1.0;
            if (obj.hangTimer > 0) obj.hangTimer += 1.0;
          }
        };
        for (const s of this.slugs) if (s.team === 'p' && !s.isShrapnel && distBetween(p.x, p.y, s.x, s.y) <= 40) shove(s);
        for (const n of this.needles) if ((n.mode === 'pin' || n.mode === 'prism') && distBetween(p.x, p.y, n.x, n.y) <= 40) shove(n);
        for (const tr of this.traps) if (tr.detonateTimer < 0 && distBetween(p.x, p.y, tr.x, tr.y) <= 40) shove(tr);
        this.j.floatText(p.x, p.y - 26, 'STAGE LEFT!', '#5ee0a8', 0.5, { kind: 'word' });
      }
    }

    // Update Loaded Dice (collides with pillars; High Roller cracks on first body or bounce!)
    for (let i = this.dice.length - 1; i >= 0; i--) {
      const die = this.dice[i];
      die.life -= dt; die.spinTimer -= dt;
      if (die.spinTimer <= 0) { die.spinTimer = 0.08; die.face = (die.face % 6) + 1; }
      if (Math.hypot(die.vx, die.vy) > 4) die.lastAngle = Math.atan2(die.vy, die.vx);
      die.x += die.vx * dt; die.y += die.vy * dt;
      if (!die.highRoller) {
        die.vx *= Math.pow(0.28, dt); die.vy *= Math.pow(0.28, dt);
      }
      let bounced = false;
      if (die.x - die.r < ARENA.bounds.x || die.x + die.r > ARENA.bounds.x + ARENA.bounds.w) {
        die.x = clampVal(die.x, ARENA.bounds.x + die.r, ARENA.bounds.x + ARENA.bounds.w - die.r);
        die.vx *= -0.78; bounced = true;
      }
      if (die.y - die.r < ARENA.bounds.y || die.y + die.r > ARENA.bounds.y + ARENA.bounds.h) {
        die.y = clampVal(die.y, ARENA.bounds.y + die.r, ARENA.bounds.y + ARENA.bounds.h - die.r);
        die.vy *= -0.78; bounced = true;
      }
      for (const box of ARENA.pillars) {
        if (this.physics.resolveCircleAABB(die, box, false)) bounced = true;
      }
      let hitBody = false;
      if (die.highRoller) {
        for (const e of this.enemies) {
          if (distBetween(die.x, die.y, e.x, e.y) <= die.r + e.r + 2) { hitBody = true; break; }
        }
      }
      if (bounced) { die.bounces++; this.sfx.dice(die.bounces); }
      if (hitBody || (die.highRoller && bounced) || die.life <= 0 || die.bounces >= die.maxBounces || Math.hypot(die.vx, die.vy) < 18) {
        const jp = this.fx.crackLoadedDie(
          die, !!die.highRoller, this.enemies, this.slugs, this.traps,
          (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
          (kind, setup, opts) => this.registerPayoff(kind, setup, opts),
          this.splitSeen, this.player, this.run.relics
        );
        if (jp) this.barks.trigger('rig', 'event', 'jackpot', this.sfx);
        this.dice.splice(i, 1);
      }
    }

    for (let i = this.hemlines.length - 1; i >= 0; i--) {
      const h = this.hemlines[i];
      h.timer -= dt;
      if (!h.snapped && h.timer <= h.max * 0.42) {
        h.snapped = true;
        this.j.addBurst('shatterBurst', h.x, h.y, 0.34, 1.25);
        this.j.bump(3.6, 0.03);
        this.sfx.slice(); this.sfx.shatter();
        for (const e of this.enemies) {
          if (distBetween(h.x, h.y, e.x, e.y) <= 46 + e.r) {
            this.damageEnemy(e, 14 + h.bonus, 0, 0, {
              col: '#ff3d9a', crit: true, bleed: 3, dmgClass: 'payoff', payoff: 'overdrive', poise: 15, ignorePaper: true
            });
          }
        }
        const res = this.fx.applyBladeArc(h.x, h.y, aim, 52, Math.PI, this.slugs);
        if (res.slicedCount > 0) {
          this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
          for (const ns of res.newSlugs) this.slugs.push(ns);
        }
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          this._spawnPin(h.x + Math.cos(a) * 20, h.y + Math.sin(a) * 16, a, 4.5, false);
        }
      }
      if (h.timer <= 0) this.hemlines.splice(i, 1);
    }

    const spawnedFromWire = [];
    for (let i = this.tethers.length - 1; i >= 0; i--) {
      const t = this.tethers[i];
      t.life -= dt;
      if (t.activeWire) {
        for (let k = this.slugs.length - 1; k >= 0; k--) {
          const s = this.slugs[k];
          if (s.team !== 'p' || s.isShrapnel || t.sliceIds.has(s.id)) continue;
          if (simPointToSegDist(s.x, s.y, t.x0, t.y0, t.x1, t.y1) <= 7 + s.r) {
            t.sliceIds.add(s.id);
            if (this.fx.sliceSingleSlug(s, t.angle, spawnedFromWire)) {
              this.slugs.splice(k, 1);
            }
          }
        }
      }
      if (t.life <= 0) this.tethers.splice(i, 1);
    }
    for (const ns of spawnedFromWire) this.slugs.push(ns);
    for (let i = this.craters.length - 1; i >= 0; i--) { this.craters[i].life -= dt; if (this.craters[i].life <= 0) this.craters.splice(i, 1); }
    for (let i = this.roulettes.length - 1; i >= 0; i--) { this.roulettes[i].timer -= dt; if (this.roulettes[i].timer <= 0) this.roulettes.splice(i, 1); }

    const spawnedFromNeedles = [];
    for (let i = this.needles.length - 1; i >= 0; i--) {
      const n = this.needles[i];
      n.life -= dt;
      if (n.life <= 0) { this.needles.splice(i, 1); continue; }
      if (n.mode === 'lance') {
        const res = this.physics.stepProjectile(n, dt, ARENA.bounds, ARENA.pillars, (proj) => {
          for (const tr of this.traps) {
            if (tr.detonateTimer < 0 && distBetween(proj.x, proj.y, tr.x, tr.y) <= proj.r + tr.r + 3) {
              this.fx.queueTrapDetonation(tr, true, 0);
            }
          }
          for (const e of this.enemies) {
            if (proj.hitIds.has(e.id)) continue;
            if (distBetween(proj.x, proj.y, e.x, e.y) <= proj.r + e.r + 2) {
              proj.hitIds.add(e.id);
              const sp = Math.hypot(proj.vx, proj.vy) || 1;
              if (!proj.payoffCredited) { proj.payoffCredited = true; this.registerPayoff('impale', 'snip', { comped: !!proj.comped }); }
              if ((e.isBoss && e.state === 'monologue') || (e.kind === 'prompter' && e.state === 'beam_wind')) {
                e.state = e.isBoss ? 'exposed' : 'idle';
                e.stateTimer = e.isBoss ? 1.5 : 0;
                e.exposedTimer = Math.max(e.exposedTimer, 1.5);
                e.telegraph = null;
                this.j.floatText(e.x, e.y - 24, 'SILENCED!', '#ff3d9a', 0.8, { kind: 'word' });
                this.applyPoise(e, e.isBoss ? 15 : 20, 'impale');
              }
              if (!e.isBoss) e.impaledByLance = true;
              this.damageEnemy(e, proj.dmg, (proj.vx / sp) * 245, (proj.vy / sp) * 245, {
                col: '#ff3d9a', crit: true, thrown: true, bleed: 2,
                dmgClass: 'payoff', payoff: 'impale', poise: 15, ignorePaper: true
              });
              proj.pierce--;
              if (proj.pierce <= 0) return { stop: true, hitEntity: true };
            }
          }
          return null;
        });
        if (res.hitWall) {
          this.j.spark(n.x, n.y, '#ff3d9a', 9, 70, 0.25);
          this.sfx.pin();
          if (getRelicLevel(this.run.relics, 'return_stitch') >= 1 && !n.returnStitchUsed && !n.comped && !n.fromLooseThread) {
            const pt = pushPointOutOfBlocks(n.x, n.y, 7, ARENA.bounds, ARENA.pillars);
            n.mode = 'pin';
            n.x = pt.x; n.y = pt.y;
            n.vx = 0; n.vy = 0;
            n.life = 2.5; n.maxLife = 2.5;
            n.returnStitchUsed = true;
            n.comped = true;
            n.zipUsed = false;
            this.j.floatText(pt.x, pt.y - 12, 'STITCHED!', '#ff3d9a', 0.48, { kind: 'word' });
            continue;
          }
          this.needles.splice(i, 1); continue;
        }
        if (res.hitEntity) { this.needles.splice(i, 1); continue; }
        continue;
      }

      n.angle += n.spin * dt;
      if (n.mode === 'mantle') {
        if (curPer.id !== 'von') n.mode = curPer.id === 'rig' ? 'prism' : 'pin';
        else {
          n.orbitAngle += 4.2 * dt;
          n.x = p.x + Math.cos(n.orbitAngle) * n.orbitRadius;
          n.y = p.y + Math.sin(n.orbitAngle) * (n.orbitRadius * 0.66);
        }
      }
      for (const [eid, cd] of n.hitCooldown.entries()) {
        if (cd - dt <= 0) n.hitCooldown.delete(eid); else n.hitCooldown.set(eid, cd - dt);
      }
      for (const e of this.enemies) {
        if (n.hitCooldown.has(e.id)) continue;
        if (distBetween(n.x, n.y, e.x, e.y) <= n.r + e.r) {
          n.hitCooldown.set(e.id, 0.45);
          this.damageEnemy(e, (e.isBoss || e.isElite) ? 1 : (n.mode === 'mantle' ? 3 : 4), 0, 0, {
            col: n.mode === 'prism' ? '#5ee0a8' : '#ff3d9a', bleed: 1, silent: true, dmgClass: 'basic', ignorePaper: true
          });
        }
      }
      if (n.mode === 'prism') {
        for (let k = this.slugs.length - 1; k >= 0; k--) {
          const s = this.slugs[k];
          if (s.team !== 'p' || s.isShrapnel || s.boosted || s.noBank) continue;
          if (distBetween(n.x, n.y, s.x, s.y) <= n.r + s.r + 5) {
            this.fx.triggerBankShot(
              s, n, this.needles, this.enemies, this.traps,
              (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
              (kind, setup, opts) => this.registerPayoff(kind, setup, opts),
              this.run.relics, this.slugs
            );
            this.barks.trigger('rig', 'event', 'bankShot', this.sfx);
            this.slugs.splice(k, 1);
            if (n.life <= 0) break;
          }
        }
      } else if (n.mode === 'pin') {
        for (let k = this.slugs.length - 1; k >= 0; k--) {
          const s = this.slugs[k];
          if (s.isShrapnel) continue;
          if (distBetween(n.x, n.y, s.x, s.y) <= n.r + s.r) {
            if (this.fx.sliceSingleSlug(s, aim, spawnedFromNeedles)) this.slugs.splice(k, 1);
          }
        }
      }
    }
    for (const ns of spawnedFromNeedles) this.slugs.push(ns);

    // Update TRAP Chip-Mines (Table Flip fling + Long Fuse thread drag!)
    const tfLv = getRelicLevel(this.run.relics, 'table_flip');
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const tr = this.traps[i];
      tr.life -= dt; tr.armTimer = Math.max(0, tr.armTimer - dt);
      if (tr.threadTimer > 0) {
        tr.threadTimer -= dt;
        if (!tr.threadPulled) tr.threadPulled = new Set();
        for (const e of this.enemies) {
          if (tr.threadPulled.has(e.id)) continue;
          if (simPointToSegDist(e.x, e.y, tr.threadX, tr.threadY, tr.x, tr.y) <= e.r + 6) {
            tr.threadPulled.add(e.id);
            const pa = angleBetween(e.x, e.y, tr.x, tr.y);
            const pull = Math.min(40, distBetween(e.x, e.y, tr.x, tr.y));
            const pt = pushPointOutOfBlocks(e.x + Math.cos(pa) * pull, e.y + Math.sin(pa) * pull, e.r, ARENA.bounds, ARENA.pillars);
            e.x = pt.x; e.y = pt.y;
            this.j.spark(e.x, e.y, '#ff3d9a', 5, 48, 0.2);
            this.j.floatText(e.x, e.y - 16, 'SNARED!', '#ff3d9a', 0.48, { kind: 'word' });
          }
        }
      }
      const preTx = tr.x; const preTy = tr.y;
      this.physics.integrateBody(tr, dt, tr.flungTimer > 0 ? 0.0 : 0.02);
      this.physics.resolveBounds(tr, ARENA.bounds, false);
      for (const box of ARENA.pillars) this.physics.resolveCircleAABB(tr, box, false);
      if (tr.flungTimer > 0) {
        tr.flungTimer -= dt;
        const hitWall = Math.hypot(tr.x - preTx, tr.y - preTy) < Math.hypot(tr.vx, tr.vy) * dt * 0.4;
        if (tr.dragEnemyId != null) {
          const de = this.enemies.find((x) => x.id === tr.dragEnemyId);
          if (de && !de.isBoss) { de.x = tr.x; de.y = tr.y; }
          else tr.dragEnemyId = null;
        }
        let hitEnemy = false;
        for (const e of this.enemies) {
          if (e.id === tr.dragEnemyId) continue;
          if (distBetween(tr.x, tr.y, e.x, e.y) <= tr.r + e.r + 2) {
            if (tfLv >= 2 && !e.isBoss && tr.dragEnemyId == null) {
              tr.dragEnemyId = e.id;
            } else {
              hitEnemy = true;
              break;
            }
          }
        }
        if (hitEnemy || hitWall || tr.flungTimer <= 0) {
          tr.flungTimer = 0;
          tr.dragEnemyId = null;
          if (tr.detonateTimer < 0) this.fx.queueTrapDetonation(tr, true, 0);
        }
      }
      if (tr.detonateTimer >= 0) {
        tr.detonateTimer -= dt;
        if (tr.detonateTimer <= 0) {
          this.fx.detonateTrap(
            tr, this.enemies, this.traps,
            (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
            (kind, setup, opts) => this.registerPayoff(kind, setup, opts),
            this.run.relics, this.slugs
          );
          this.traps.splice(i, 1);
          continue;
        }
      } else if (tr.armTimer <= 0) {
        for (const e of this.enemies) {
          if (e.isDummy && Math.hypot(e.vx, e.vy) < 40) continue;
          if (distBetween(tr.x, tr.y, e.x, e.y) <= tr.r + e.r) {
            this.fx.queueTrapDetonation(tr, Math.hypot(e.vx, e.vy) >= 95 || tr.overcharged, 0);
            break;
          }
        }
      }
      if (tr.life <= 0) this.traps.splice(i, 1);
    }

    // Update SLUG projectiles (with Double Booking bounce & hit-only payoff crediting!)
    const dbLv = getRelicLevel(this.run.relics, 'double_booking');
    for (let i = this.slugs.length - 1; i >= 0; i--) {
      const s = this.slugs[i];
      s.life -= dt;
      if (s.hanging && s.hangPhase !== 'none') {
        s.hangTimer -= dt;
        if (s.hangPhase === 'zip' && s.hangTimer <= 0) {
          s.hangPhase = 'hover'; s.hangTimer = 1.65;
          s.vx = Math.cos(s.baseAngle) * 16; s.vy = Math.sin(s.baseAngle) * 16;
        } else if (s.hangPhase === 'hover' && s.hangTimer <= 0) {
          s.hangPhase = 'accel';
          s.vx = Math.cos(s.baseAngle) * 240; s.vy = Math.sin(s.baseAngle) * 240;
        }
      }
      const stepRes = this.physics.stepProjectile(s, dt, ARENA.bounds, ARENA.pillars, (proj) => {
        if (proj.boosted) {
          for (const tr of this.traps) {
            if (tr.detonateTimer < 0 && distBetween(proj.x, proj.y, tr.x, tr.y) <= proj.r + tr.r + 3) {
              this.fx.queueTrapDetonation(tr, true, 0);
            }
          }
        }
        if (proj.team === 'p') {
          for (const e of this.enemies) {
            if (proj.hitIds.has(e.id)) continue;
            if (distBetween(proj.x, proj.y, e.x, e.y) <= proj.r + e.r) {
              proj.hitIds.add(e.id);
              const speed = Math.hypot(proj.vx, proj.vy) || 1;
              const kb = proj.boosted ? 185 : 35;
              const hitDmg = (proj.hanging && proj.hangPhase === 'zip') ? 2 : proj.dmg;
              const isPayoff = proj.boosted || proj.isShrapnel || proj.countered;
              if (proj.boosted && !proj.payoffCredited) { proj.payoffCredited = true; this.registerPayoff('boost', 'rig', { comped: !!proj.comped }); }
              if (proj.isShrapnel && this.slicePayoffCd <= 0) { this.slicePayoffCd = 0.2; this.registerPayoff('slice', 'rig', { comped: !!proj.comped }); }
              const givePoise = proj.boosted ? (!proj.poiseCredited ? 10 : 0) : (proj.isShrapnel ? 4 : 0);
              if (proj.boosted && givePoise > 0) proj.poiseCredited = true;
              this.damageEnemy(e, hitDmg, (proj.vx / speed) * kb, (proj.vy / speed) * kb, {
                col: proj.col, crit: proj.boosted, thrown: proj.boosted, bleed: proj.bleedOnHit,
                dmgClass: isPayoff ? 'payoff' : 'basic',
                payoff: proj.boosted ? 'boost' : (proj.isShrapnel ? 'slice' : (proj.countered ? 'counter' : null)),
                poise: givePoise,
                srcX: proj.x - proj.vx * 0.05, srcY: proj.y - proj.vy * 0.05
              });
              proj.pierce--;
              if (proj.pierce <= 0) return { stop: true, hitEntity: true };
            }
          }
        } else {
          const hitR = this.hasCurtainBullets() ? 3.5 : p.r;
          if (distBetween(proj.x, proj.y, p.x, p.y) <= proj.r + hitR) {
            if (this.hurtPlayer(proj.dmg, proj.x, proj.y, null, proj)) return { stop: true, hitEntity: true };
          }
        }
        return null;
      });
      if (stepRes.hitWall) {
        if (s.boosted && !s.comped && !s.fromEnemyBoost && !s.bouncedOnce && dbLv >= 1) {
          const nx = stepRes.nx ?? 0;
          const ny = stepRes.ny ?? 0;
          const dot = s.vx * nx + s.vy * ny;
          s.vx -= 2 * dot * nx; s.vy -= 2 * dot * ny;
          s.bouncedOnce = true; s.hitIds.clear(); s.baseAngle = Math.atan2(s.vy, s.vx);
          if (dbLv >= 2) {
            s.pierce += 1;
            for (const tr of this.traps) {
              if (tr.detonateTimer < 0 && distBetween(s.x, s.y, tr.x, tr.y) <= 24) this.fx.queueTrapDetonation(tr, true, 0);
            }
          }
          this.j.spark(s.x, s.y, '#ffcb47', 6, 62, 0.2);
          this.sfx.ricochet(1);
          continue;
        }
        if (s.explosive) {
          this.j.addRing(s.x, s.y, 24, '#ffcb47', 0.22);
          this.j.spark(s.x, s.y, '#dfa43a', 10, 75, 0.26);
          this.j.bump(2.6, 0.025);
          this.sfx.mine();
          for (const e of this.enemies) {
            if (distBetween(s.x, s.y, e.x, e.y) <= 26 + e.r) {
              const ka = angleBetween(s.x, s.y, e.x, e.y);
              this.damageEnemy(e, 6, Math.cos(ka) * 110, Math.sin(ka) * 110, {
                col: '#ffcb47', dmgClass: 'payoff', payoff: 'boost', srcX: s.x, srcY: s.y
              });
            }
          }
        } else this.j.spark(s.x, s.y, s.col, 3, 38, 0.14);
        this.slugs.splice(i, 1);
        continue;
      }
      if (stepRes.hitEntity || s.life <= 0) this.slugs.splice(i, 1);
    }

    // Update Enemies, Elites & Boss
    const ltLv = getRelicLevel(this.run.relics, 'loose_thread');
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0 && !e.isDummy && !e.isBoss) { this.enemies.splice(i, 1); continue; }
      e.flash = Math.max(0, e.flash - dt);
      e.splatCd = Math.max(0, e.splatCd - dt);
      e.carveCd = Math.max(0, e.carveCd - dt);
      e.exposedTimer = Math.max(0, e.exposedTimer - dt);
      e.cardMarkedTimer = Math.max(0, (e.cardMarkedTimer || 0) - dt);
      e.lockTurnTimer = Math.max(0, (e.lockTurnTimer || 0) - dt);
      if (e.maxPoise > 0 && !e.isBoss) {
        if (e.poiseRegenDelay > 0) e.poiseRegenDelay -= dt;
        else if (e.stunTimer <= 0 && e.poise < e.maxPoise) e.poise = Math.min(e.maxPoise, e.poise + 4 * dt);
      }
      if (e.volleyTimer > 0) { e.volleyTimer -= dt; if (e.volleyTimer <= 0) e.volleyHits = 0; }
      if (e.pinTimer > 0 && !e.isBoss) { e.pinTimer = Math.max(0, e.pinTimer - dt); e.vx = 0; e.vy = 0; e.x = e.pinX; e.y = e.pinY; }
      if (e.isThrown && !e.isBoss) {
        e.thrownTimer -= dt;
        if (e.thrownTimer <= 0 || Math.hypot(e.vx, e.vy) < 85) { e.isThrown = false; e.impaledByLance = false; }
      }
      if (e.bleedStacks > 0) {
        e.bleedTimer -= dt;
        if (!e.isBoss || e.stunTimer > 0) {
          e.bleedTick -= dt;
          if (e.bleedTick <= 0) {
            e.bleedTick = 0.65;
            this.damageEnemy(e, Math.min(6, e.bleedStacks * 2), 0, 0, {
              col: '#ff3d9a', silent: true, dmgClass: e.isBoss ? 'payoff' : 'basic', ignorePaper: true
            });
          }
        }
        if (e.bleedTimer <= 0) { e.bleedStacks = 0; e.bleedTimer = 0; }
      }

      if (e.isBoss) {
        if (this.started) {
          if (e.bossId === 'misscue') updateMissCue(e, this, dt);
          else updateLordPanning(e, this, dt);
        }
        this.physics.integrateBody(e, dt, 0.015);
        const preX = e.x; const preY = e.y;
        this.physics.resolveBounds(e, ARENA.bounds, false);
        for (const box of ARENA.pillars) this.physics.resolveCircleAABB(e, box, false);
        if (e.bossId === 'panning' && e.state === 'lunge_go' && Math.hypot(e.x - preX, e.y - preY) > 0.5) {
          e.vx = 0; e.vy = 0; e.state = 'broken'; e.stunTimer = 1.4; e.exposedTimer = 1.4; e.telegraph = null;
          this.j.spark(e.x, e.y, '#dfa43a', 12, 75, 0.3);
          this.j.floatText(e.x, e.y - 20, 'CRASHED!', '#ffcb47', 0.78, { kind: 'word' });
          this.sfx.splat(); this.j.bump(3.4, 0.03);
          this.applyPoise(e, 30, 'lunge_crash');
          if (ltLv >= 1) this._spawnPin(e.x, e.y, e.facing + Math.PI, 4.5, true);
        }
      } else {
        if (e.pinTimer > 0) {
          // held stationary
        } else if (e.stunTimer > 0) {
          e.stunTimer -= dt;
          if (e.stunTimer <= 0 && e.maxPoise > 0) {
            e.poise = e.maxPoise;
            if (e.hasShield) e.shieldUp = true;
          }
        } else if (this.started) {
          this._updateEnemyAI(e, dt);
        }
        if (e.pinTimer <= 0) {
          this.physics.integrateBody(e, dt, 0.015);
          this.physics.resolveBounds(e, ARENA.bounds, true);
          for (const box of ARENA.pillars) this.physics.resolveCircleAABB(e, box, true);
        }
      }
    }

    this.physics.resolveCirclePairs(this.enemies);

    for (const ev of this.physics.wallSplats) {
      if (ev.body.isBoss) continue;
      ev.body.splatCd = 0.45;
      this.j.addSplatMark(ev.body.x, ev.body.y, ev.nx, ev.ny);
      this.j.addBurst('wallSplat', ev.body.x, ev.body.y, 0.24, 1);
      this.j.spark(ev.body.x, ev.body.y, ev.body.impaledByLance ? '#ff3d9a' : '#dfa43a', 10, 75, 0.28);
      if (ltLv >= 1) this._spawnPin(ev.body.x + ev.nx * 14, ev.body.y + ev.ny * 14, Math.atan2(ev.ny, ev.nx), 4.5, true);
      if (ev.body.impaledByLance) {
        ev.body.impaledByLance = false;
        ev.body.pinTimer = 1.35; ev.body.pinX = ev.body.x; ev.body.pinY = ev.body.y;
        ev.body.vx = 0; ev.body.vy = 0;
        this.j.floatText(ev.body.x, ev.body.y - 15, 'WALL-PIN!', '#ff3d9a', 0.8, { kind: 'word' });
        this.sfx.pin();
        this.damageEnemy(ev.body, 6, 0, 0, { col: '#ff3d9a', crit: true, silent: true, dmgClass: 'payoff', ignorePaper: true });
      } else {
        this.j.floatText(ev.body.x, ev.body.y - 14, 'SPLAT!', '#ffcb47', 0.72, { kind: 'word' });
        this.sfx.splat();
        this.damageEnemy(ev.body, 6, ev.nx * 55, ev.ny * 55, { col: '#ffcb47', stun: 0.45, crit: true, silent: true, dmgClass: 'payoff', ignorePaper: true });
      }
      this.j.bump(3.0, 0.03);
    }

    for (const bh of this.physics.bowlingHits) {
      bh.victim.hitByBowling.add(bh.thrower.id);
      if (bh.victim.isBoss) {
        this.damageEnemy(bh.victim, 12, bh.nx * 60, bh.ny * 60, {
          col: '#ffcb47', crit: true, dmgClass: 'payoff', payoff: 'bowl', poise: 25, tearPage: true,
          srcX: bh.thrower.x, srcY: bh.thrower.y
        });
        this.registerPayoff('bowl', 'von');
      } else {
        this.damageEnemy(bh.victim, 7, bh.nx * 145, bh.ny * 145, {
          col: '#dfa43a', stun: 0.35, thrown: true, crit: true, dmgClass: 'payoff', poise: bh.victim.maxPoise > 0 ? 25 : 0
        });
      }
      this.j.floatText(bh.victim.x, bh.victim.y - 18, 'STRIKE!', '#ffcb47', 0.6, { kind: 'word' });
    }

    // Room-clear progression in Run & Combat modes
    if (this.mode === 'run' && this.enemies.length === 0 && !this.run.pendingModal && !this.bossVictory) {
      if (this.run.sceneIndex === 0) {
        this._setPendingModal({ kind: 'relic', title: 'LOBBY CLEARED — CHOOSE A HOUSE RULE', choices: rollRelicChoices(this.run.relics, false), nextStep: 'fork', healOnClose: false });
      } else if (this.run.sceneIndex === 1) {
        this._setPendingModal({ kind: 'relic', title: 'SCENE 2 CLEARED — FILL OR UPGRADE', choices: rollRelicChoices(this.run.relics, true), nextStep: 'footwork', healOnClose: false });
      } else if (this.run.sceneIndex === 2) {
        this._setPendingModal({ kind: 'relic', title: 'REHEARSAL CLEARED (+1 HEART)', choices: rollRelicChoices(this.run.relics, true), nextStep: 'boss', healOnClose: true });
      }
    } else if (this.mode === 'combat' && this.enemies.length === 0) {
      this.waveTimer += dt;
      if (this.waveTimer >= 0.85) { this.waveTimer = 0; this.spawnWave(this.wave + 1); }
    }

    this.lastSimMs = performance.now() - t0;
  }

  _updateEnemyAI(e, dt) {
    const p = this.player;
    const d = distBetween(e.x, e.y, p.x, p.y);
    const a = angleBetween(e.x, e.y, p.x, p.y);
    e.telegraph = null;

    if (e.kind === 'dummy') return;
    if (e.kind === 'turretDummy') {
      e.cd -= dt;
      if (e.cd <= 0.4 && e.state !== 'wind') { e.state = 'wind'; e.stateTimer = 0.4; }
      if (e.cd <= 0) {
        e.state = 'idle'; e.cd = 2.2;
        this.slugs.push(makeSlug({ x: e.x + Math.cos(a) * 9, y: e.y + Math.sin(a) * 9, vx: Math.cos(a) * 66, vy: Math.sin(a) * 66, team: 'e', dmg: 1, col: '#e8432e', life: 4.0 }));
      }
      return;
    }

    // Spotlight Prompter: perches beside pillars; charges beam only with clear LOS, trapdoors after 1.5s blocked
    if (e.kind === 'prompter') {
      const los = getBossLOSPoint(e.x, e.y, p.x, p.y, ARENA.pillars);
      if (e.state === 'beam_wind') {
        e.stateTimer -= dt;
        e.facing = simSteerToward(e.facing, a, 3.2 * dt);
        e.telegraph = { kind: 'beam', x0: e.x, y0: e.y, x1: los.x, y1: los.y, blocked: los.blocked, progress: 1 - Math.max(0, e.stateTimer) / 2.2, flash: e.stateTimer <= 0.16 };
        if (los.blocked) {
          e.blockedTimer += dt;
          if (e.blockedTimer >= 1.5) {
            e.blockedTimer = 0; e.state = 'idle'; e.cd = 1.2; e.telegraph = null;
            if (ARENA.perches && ARENA.perches.length > 1) {
              const next = (e.perchIdx + 1 + Math.floor(Math.random() * (ARENA.perches.length - 1))) % ARENA.perches.length;
              this.j.spark(e.x, e.y, '#5ee0a8', 7, 45, 0.24);
              e.perchIdx = next;
              e.x = ARENA.perches[next][0]; e.y = ARENA.perches[next][1];
              this.j.spark(e.x, e.y, '#5ee0a8', 7, 45, 0.24);
            }
          }
        } else e.blockedTimer = 0;
        if (e.stateTimer <= 0) {
          this.j.addBeam(e.x, e.y, los.x, los.y, los.blocked ? '#5ee0a8' : '#e8432e', 0.24);
          if (!los.blocked) this.hurtPlayer(1, e.x, e.y, e, null);
          e.state = 'idle'; e.cd = 2.0; e.telegraph = null;
        }
        return;
      }
      e.cd -= dt;
      e.facing = simSteerToward(e.facing, a, 2.5 * dt);
      if (e.cd <= 0) {
        if (!los.blocked) { e.state = 'beam_wind'; e.stateTimer = 2.2; e.blockedTimer = 0; }
        else {
          e.blockedTimer += dt;
          if (e.blockedTimer >= 1.5 && ARENA.perches && ARENA.perches.length > 1) {
            e.blockedTimer = 0;
            e.perchIdx = (e.perchIdx + 1) % ARENA.perches.length;
            this.j.spark(e.x, e.y, '#5ee0a8', 6, 42, 0.22);
            e.x = ARENA.perches[e.perchIdx][0]; e.y = ARENA.perches[e.perchIdx][1];
            this.j.spark(e.x, e.y, '#5ee0a8', 6, 42, 0.22);
          }
        }
      }
      return;
    }

    const isChaser = e.kind === 'imp' || e.kind === 'understudy' || e.kind === 'ticketTaker';
    if (e.state === 'idle') {
      e.cd -= dt;
      if (e.kind === 'turret' || e.kind === 'heckler') {
        const dir = d < 74 ? -0.6 : (d > 128 ? 0.8 : 0);
        this._steerChaser(e, p.x, p.y, e.speed * dir, dt);
      } else if (d > (e.kind === 'brute' || e.kind === 'usher' ? 24 : 38)) {
        this._steerChaser(e, p.x, p.y, e.speed, dt);
      } else {
        e.facing = simSteerToward(e.facing, a, e.turnRate * dt);
      }
      if (e.cd <= 0) {
        e.state = 'wind'; e.tx = p.x; e.ty = p.y;
        e.stateTimer = e.kind === 'brute' ? 0.58 : (e.kind === 'usher' ? 0.55 : 0.45);
        e.attackHit = false;
      }
    } else if (e.state === 'wind') {
      e.stateTimer -= dt;
      if (e.kind === 'heckler') {
        e.telegraph = { kind: 'fan', x: e.x, y: e.y, angle: a, spread: 0.46, range: 64, progress: 1 - Math.max(0, e.stateTimer) / 0.45, flash: e.stateTimer <= 0.12 };
      }
      if (e.stateTimer <= 0) {
        if (isChaser) {
          e.state = 'dash'; e.stateTimer = 0.24;
          const la = angleBetween(e.x, e.y, e.tx, e.ty);
          e.vx = Math.cos(la) * 168; e.vy = Math.sin(la) * 168;
        } else if (e.kind === 'turret' || e.kind === 'heckler') {
          const half = e.kind === 'heckler' ? 1.5 : 1;
          for (let k = -half; k <= half; k++) {
            const sa = a + k * 0.22;
            this.slugs.push(makeSlug({ x: e.x, y: e.y, vx: Math.cos(sa) * 86, vy: Math.sin(sa) * 86, team: 'e', dmg: 1, col: '#e8432e', life: 3.1 }));
          }
          this.sfx.shot();
          e.state = 'idle'; e.cd = 1.9;
        } else if (e.kind === 'usher') {
          this.j.addRing(e.x, e.y, 26, '#e8432e', 0.2);
          if (distBetween(e.x, e.y, p.x, p.y) <= 26 + p.r) this.hurtPlayer(1, e.x, e.y, e, null);
          e.state = 'idle'; e.cd = 1.6;
        } else {
          this.j.addRing(e.x, e.y, 35, '#e8432e', 0.24);
          this.j.bump(2.6, 0);
          if (distBetween(e.x, e.y, p.x, p.y) <= 35 + p.r) this.hurtPlayer(2, e.x, e.y, e, null);
          e.state = 'idle'; e.cd = 1.9;
        }
      }
    } else if (e.state === 'dash') {
      e.stateTimer -= dt;
      if (!e.attackHit && distBetween(e.x, e.y, p.x, p.y) < e.r + p.r + 3) {
        e.attackHit = true; this.hurtPlayer(1, e.x, e.y, e, null);
      }
      if (e.stateTimer <= 0) { e.state = 'idle'; e.cd = 1.3; }
    }
  }
}
