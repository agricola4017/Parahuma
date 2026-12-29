import { angleBetween, circleHitsArc, clampVal, distBetween } from '../engine/math.js';
import { ARENA } from './world.js';
import { PERSONAS, PERSONA_ORDER } from './personas.js';
import { makeDie, makeEnemy, makeNeedle, makePlayer, makeSlug, makeTrap, resetEntityIds } from './entities.js';
import { InteractionSystem } from './interactions.js';
import { BarkDirector } from './barks.js';

export const COUNTER_ACTIVE = 0.22;
export const COUNTER_WHIFF = 0.36;
export const COUNTER_COOLDOWN = 0.48;
export const ENERGY_PIP = 25;

export class GameSimulation {
  constructor(physics, juice, sfx, input) {
    this.physics = physics;
    this.j = juice;
    this.sfx = sfx;
    this.input = input;
    this.fx = new InteractionSystem(juice, sfx);
    this.barks = new BarkDirector();
    this.mode = 'sandbox'; // 'sandbox' | 'combat'
    this.time = 0;
    this.lastSimMs = 0;
    this.reset('sandbox');
  }

  getActivePersona() {
    return PERSONAS[PERSONA_ORDER[this.player.personaIndex]];
  }

  reset(modeOverride = null) {
    if (modeOverride) this.mode = modeOverride;
    resetEntityIds();
    this.j.reset();
    this.barks.reset();
    this.input.clearTransient();
    this.started = false;
    this.dead = false;
    this.wave = 1;
    this.waveTimer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.clickMarker = null;
    this.player = makePlayer(82, 102);
    this.player.energy = this.mode === 'sandbox' ? 100 : 50;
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
  }

  setupModeEntities() {
    this.enemies.length = 0;
    if (this.mode === 'sandbox') {
      this.enemies.push(makeEnemy('dummy', 184, 102));
      this.enemies.push(makeEnemy('dummy', 262, 134));
      this.enemies.push(makeEnemy('turretDummy', 260, 68));
      this.traps.push(makeTrap({ x: 158, y: 120, armTimer: 0, life: 99 }));
      this.needles.push(makeNeedle({ x: 126, y: 84, angle: -0.35, mode: 'pin', life: 99 }));
      this.slugs.push(makeSlug({
        x: 122, y: 102, vx: 6, vy: 0, team: 'p', dmg: 6,
        col: '#5ee0a8', hanging: true, life: 6
      }));
      this.slugs[0].hangPhase = 'hover';
      this.slugs[0].hangTimer = 4.0;
    } else {
      this.spawnWave(1);
    }
  }

  spawnWave(num) {
    this.wave = num;
    this.enemies.length = 0;
    const plan = [];
    if (num === 1) {
      plan.push(['imp', 238, 66], ['imp', 248, 138], ['turret', 274, 102]);
    } else if (num === 2) {
      plan.push(['imp', 246, 56], ['imp', 248, 146], ['turret', 280, 74], ['brute', 256, 108]);
    } else {
      const imps = Math.min(4, 2 + Math.floor(num / 2));
      for (let i = 0; i < imps; i++) {
        plan.push(['imp', 170 + Math.random() * 115, 48 + Math.random() * 115]);
      }
      for (let i = 0; i < Math.min(3, 1 + Math.floor(num / 2)); i++) {
        plan.push(['turret', 180 + Math.random() * 110, 48 + Math.random() * 115]);
      }
      if (num >= 2) plan.push(['brute', 262, 104]);
    }

    for (const [kind, sx, sy] of plan) {
      let x = clampVal(sx, ARENA.bounds.x + 16, ARENA.bounds.x + ARENA.bounds.w - 16);
      let y = clampVal(sy, ARENA.bounds.y + 16, ARENA.bounds.y + ARENA.bounds.h - 16);
      if (distBetween(x, y, this.player.x, this.player.y) < 60) {
        x = ARENA.bounds.x + ARENA.bounds.w - 28;
      }
      this.enemies.push(makeEnemy(kind, x, y));
    }

    if (num > 1) {
      this.sfx.wave();
      this.j.floatText(160, 56, `WAVE ${num}`, '#ffcb47', 1.0);
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
    }
  }

  toggleMode() {
    this.reset(this.mode === 'sandbox' ? 'combat' : 'sandbox');
  }

  countMantleNeedles() {
    if (this.getActivePersona().id !== 'von') return 0;
    let n = 0;
    for (let i = 0; i < this.needles.length; i++) {
      if (this.needles[i].mode === 'mantle') n++;
    }
    return n;
  }

  countPrismNeedles() {
    if (this.getActivePersona().id !== 'rig') return 0;
    let n = 0;
    for (let i = 0; i < this.needles.length; i++) {
      if (this.needles[i].mode === 'prism') n++;
    }
    return n;
  }

  addEnergy(amount) {
    this.player.energy = clampVal(this.player.energy + amount, 0, this.player.maxEnergy);
  }

  spendEnergy(cost) {
    if (this.player.energy < cost) {
      this.j.floatText(this.player.x, this.player.y - 19, 'LOW ENERGY', '#e8432e', 0.45);
      this.sfx.whiff();
      return false;
    }
    this.player.energy -= cost;
    return true;
  }

  consumeUnhingedBonus() {
    if (!this.player.unhingedReady) return 0;
    this.player.unhingedReady = false;
    this.j.floatText(this.player.x, this.player.y - 26, 'UNHINGED +3!', '#ff3d9a', 0.65);
    return 3;
  }

  damageEnemy(e, dmg, kx = 0, ky = 0, opts = {}) {
    if (e.hp <= 0 && !e.isDummy) return;
    e.hp = e.isDummy ? Math.max(100, e.hp - dmg) : e.hp - dmg;
    e.vx += kx;
    e.vy += ky;
    e.flash = 0.11;
    if (opts.stun) e.stunTimer = Math.max(e.stunTimer, opts.stun);
    if (opts.thrown) {
      e.isThrown = true;
      e.thrownTimer = 0.65;
      e.hitByBowling.clear();
    }
    if (opts.bleed) {
      e.bleedStacks = Math.min(5, e.bleedStacks + opts.bleed);
      if (e.bleedTimer <= 0) e.bleedTimer = 3.2;
    }

    this.combo++;
    this.comboTimer = 2.8;
    if (!opts.noEnergy) this.addEnergy(opts.crit ? 6 : 3);

    const col = opts.col || (opts.crit ? '#ffcb47' : '#f2e5c6');
    this.j.spark(e.x, e.y, col, opts.crit ? 8 : 4, opts.crit ? 70 : 45, opts.crit ? 0.28 : 0.2);
    this.j.floatText(e.x + (Math.random() - 0.5) * 6, e.y - 11, opts.crit ? `${dmg}!` : `${dmg}`, col, 0.68);
    if (opts.crit) {
      this.j.bump(2.2, opts.hitstop ? 0.022 : 0);
      this.sfx.boost();
    } else if (!opts.silent) {
      this.j.bump(1.0, 0);
      this.sfx.hit();
    }

    if (e.hp <= 0 && !e.isDummy) {
      this.j.spark(e.x, e.y, '#ff3d9a', 12, 74, 0.34);
      this.j.bump(2.4, 0.02);
      this.addEnergy(10);
    }
  }

  tryTriggerCounter(sourceX, sourceY, attackerEnemy = null, projectile = null) {
    const p = this.player;
    if (p.ctrActive <= 0) return false;

    const per = this.getActivePersona();
    p.ctrActive = 0;
    p.ctrWhiff = 0;
    p.ctrCd = 0.1;
    p.ctrSuccessFlash = 0.35;
    p.iframes = Math.max(p.iframes, 0.32);
    this.addEnergy(ENERGY_PIP);
    this.combo++;
    this.comboTimer = 3.0;

    this.j.addRing(p.x, p.y, 26, '#ffcb47', 0.26);
    this.j.addBurst('counterFlash', p.x, p.y, 0.26, 1);
    this.j.spark(p.x, p.y, '#ffcb47', 12, 92, 0.3);
    this.j.spark(p.x, p.y, '#5ee0a8', 6, 70, 0.24);
    this.j.floatText(p.x, p.y - 20, 'COUNTER! +1E', '#ffcb47', 0.85);
    this.j.bump(3.4, 0.032);
    this.sfx.counter();
    this.barks.trigger(per.id, 'event', 'counter', this.sfx, { intense: true });

    if (projectile) {
      const reflectA = angleBetween(p.x, p.y, sourceX, sourceY);
      const speed = Math.max(240, Math.hypot(projectile.vx, projectile.vy) * 2.1);
      projectile.team = 'p';
      projectile.vx = Math.cos(reflectA) * speed;
      projectile.vy = Math.sin(reflectA) * speed;
      projectile.dmg = 14;
      projectile.col = '#5ee0a8';
      projectile.life = 2.0;
      projectile.hanging = false;
      projectile.hangPhase = 'none';
      projectile.countered = true;
      projectile.hitIds.clear();
    }
    if (attackerEnemy) {
      const ka = angleBetween(p.x, p.y, attackerEnemy.x, attackerEnemy.y);
      attackerEnemy.stunTimer = 0.95;
      attackerEnemy.state = 'idle';
      attackerEnemy.cd = 1.3;
      attackerEnemy.vx += Math.cos(ka) * 165;
      attackerEnemy.vy += Math.sin(ka) * 165;
      attackerEnemy.isThrown = true;
      attackerEnemy.thrownTimer = 0.45;
    }
    return true;
  }

  hurtPlayer(dmg, sx, sy, attackerEnemy = null, projectile = null) {
    const p = this.player;
    if (this.dead) return false;
    if (this.tryTriggerCounter(sx, sy, attackerEnemy, projectile)) return false;

    if (projectile && !projectile.boosted && this.getActivePersona().id === 'von') {
      for (let i = 0; i < this.needles.length; i++) {
        const n = this.needles[i];
        if (n.mode === 'mantle' && n.shieldCharges > 0) {
          n.shieldCharges--;
          n.life = 0;
          this.j.spark(p.x, p.y, '#ff3d9a', 8, 65, 0.25);
          this.j.floatText(p.x, p.y - 16, 'SHREDDED!', '#ff3d9a', 0.55);
          this.sfx.slice();
          return true;
        }
      }
    }

    if (p.iframes > 0) return false;
    if (this.mode !== 'sandbox') {
      p.hp = Math.max(0, p.hp - dmg);
      if (p.hp <= 0) {
        this.dead = true;
        this.j.floatText(160, 88, 'FRACTURED', '#e8432e', 1.3);
      }
    }
    p.iframes = 0.72;
    p.flash = 0.18;
    p.hurtPortraitTimer = 0.45;
    this.combo = 0;
    const ka = angleBetween(sx, sy, p.x, p.y);
    p.vx += Math.cos(ka) * 90;
    p.vy += Math.sin(ka) * 90;
    this.j.spark(p.x, p.y, '#e8432e', 9, 64, 0.28);
    this.j.floatText(p.x, p.y - 16, this.mode === 'sandbox' ? 'HIT' : `-${dmg}`, '#e8432e', 0.65);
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

    // Escalate Fracture Heat on rapid back-to-back persona hijacks!
    if (p.fractureTimer > 0) {
      p.fractureHeat = Math.min(3, p.fractureHeat + 1);
    } else {
      p.fractureHeat = 1;
    }
    p.fractureTimer = 2.6;
    if (p.fractureHeat >= 3) p.unhingedReady = true;

    p.prevPersonaId = oldPer.id;
    p.personaIndex = next;
    p.shiftCd = 0.16;
    p.shiftFlash = 0.24;
    p.shiftTransTimer = 0.34;
    p.shiftTransMax = 0.34;
    p.atkCd = 0;
    p.comboStep = 0;
    p.comboStepTimer = 0;
    p.ctrWhiff = Math.min(p.ctrWhiff, 0.05);

    const mv = this.input.getMoveVector(p.x, p.y);
    const sx = mv.len > 0.1 ? mv.x : Math.cos(p.aim);
    const sy = mv.len > 0.1 ? mv.y : Math.sin(p.aim);
    const sl = Math.hypot(sx, sy) || 1;
    p.shiftDirX = sx / sl;
    p.shiftDirY = sy / sl;
    p.vx += p.shiftDirX * 135;
    p.vy += p.shiftDirY * 135;
    p.iframes = Math.max(p.iframes, 0.14);

    const per = this.getActivePersona();
    p.atkPortraitTimer = 0.36;
    this.fx.handleNeedlesOnShift(this.needles, p, per.id);
    this.j.addRing(p.x, p.y, 20, per.accent, 0.24);
    this.j.addBurst('shiftBurst', p.x, p.y, 0.3, 1.05);
    this.j.spark(p.x, p.y, per.accent, 8, 62, 0.26);
    this.j.bump(p.fractureHeat >= 2 ? 2.8 : 1.8, p.fractureHeat >= 2 ? 0.028 : 0);
    this.sfx.shift();

    // Multi-persona voice soundbyte + losing-control arguing banter!
    if (p.fractureHeat >= 2) {
      this.barks.trigger(per.id, 'fracture', null, this.sfx, { force: true, glitch: true, intense: true });
    } else if (Math.random() < 0.52) {
      this.barks.trigger(per.id, 'interrupt', `${oldPer.id}_${per.id}`, this.sfx, { force: true });
    } else {
      this.barks.trigger(per.id, 'shiftIn', null, this.sfx, { force: true });
    }
  }

  doDash(moveVec) {
    const p = this.player;
    if (p.dashTimer > 0) return;
    const isFreeChain = p.dashGrace > 0 && p.chainDashCount < 1;
    if (!isFreeChain && p.dashCharges <= 0) return;

    const per = this.getActivePersona();
    if (isFreeChain) {
      p.chainDashCount++;
    } else {
      p.dashCharges--;
      if (p.dashGrace > 0) p.chainDashCount = Math.min(2, p.chainDashCount + 1);
      else p.chainDashCount = 0;
    }

    p.dashTimer = per.dash.duration;
    p.dashGrace = 0;
    p.iframes = Math.max(p.iframes, per.dash.duration + 0.07);
    p.rushHitIds.clear();

    const dx = moveVec.len > 0.1 ? moveVec.x : Math.cos(p.aim);
    const dy = moveVec.len > 0.1 ? moveVec.y : Math.sin(p.aim);
    const len = Math.hypot(dx, dy) || 1;
    p.dashDx = dx / len;
    p.dashDy = dy / len;
    p.lastDashDirX = p.dashDx;
    p.lastDashDirY = p.dashDy;
    this.input.clearMoveGoal();

    if (isFreeChain) this.j.floatText(p.x, p.y - 16, 'CHAIN!', per.accent, 0.45);
    this.j.spark(p.x, p.y + 4, per.accent, 5, 44, 0.2);
    this.sfx.dash(p.chainDashCount);
  }

  doCounter() {
    const p = this.player;
    if (p.ctrCd > 0 || p.ctrActive > 0) return;
    p.ctrActive = COUNTER_ACTIVE;
    p.ctrWhiff = COUNTER_WHIFF;
    p.ctrCd = COUNTER_COOLDOWN;
    this.j.addRing(p.x, p.y, 16, '#f2e5c6', COUNTER_ACTIVE);
    this.sfx.whiff();
  }

  _checkForceCrackDice(ox, oy, angle, radius, spread) {
    for (let i = this.dice.length - 1; i >= 0; i--) {
      const die = this.dice[i];
      if (die.cracked) continue;
      if (circleHitsArc(die.x, die.y, die.r + 5, ox, oy, angle, radius + 6, spread)) {
        const isJackpot = this.fx.crackLoadedDie(
          die, true, this.enemies, this.slugs, this.traps,
          (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
          (amt) => this.addEnergy(amt)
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
    p.aim = aim;
    p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.22;
    p.atkPortraitTimer = 0.34;
    const mantleCount = this.countMantleNeedles();
    const mantleBonus = mantleCount > 0 ? 1 : 0;
    const isDashStrike = p.dashGrace > 0 || (p.dashTimer > 0 && per.id !== 'rig');
    const dashBonus = isDashStrike ? 2 : 0;

    if (per.id === 'snip') {
      const step = p.comboStepTimer > 0 ? (p.comboStep + 1) % 3 : 0;
      p.comboStep = step;
      p.comboStepTimer = per.primary.stepWindow;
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
        const canCarve = e.isThrown || e.pinTimer > 0 || e.stunTimer > 0.15;
        if (canCarve) {
          this.damageEnemy(e, 14 + dashBonus, Math.cos(aim) * kb, Math.sin(aim) * kb, {
            col: '#ff3d9a', crit: true, hitstop: true, bleed: 2, noEnergy: true
          });
          this.addEnergy(15);
          this.j.floatText(e.x, e.y - 19, 'CARVE! 14!', '#ffcb47', 0.72);
          this.sfx.slice();
          const nx = clampVal(e.x + Math.cos(aim) * 18, ARENA.bounds.x + 12, ARENA.bounds.x + ARENA.bounds.w - 12);
          const ny = clampVal(e.y + Math.sin(aim) * 18, ARENA.bounds.y + 12, ARENA.bounds.y + ARENA.bounds.h - 12);
          this.needles.push(makeNeedle({ x: nx, y: ny, angle: aim, mode: 'pin', life: 4.5 }));
        } else {
          this.damageEnemy(e, dmg, Math.cos(aim) * kb, Math.sin(aim) * kb, {
            col: step === 2 ? '#ffcb47' : '#ff3d9a',
            bleed: mantleBonus || (step === 2 ? 1 : 0)
          });
        }
      }
      const res = this.fx.applyBladeArc(p.x, p.y, aim, rad, spread, this.slugs);
      if (res.slicedCount > 0) {
        this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
        for (const ns of res.newSlugs) this.slugs.push(ns);
      }
    } else if (per.id === 'rig') {
      p.atkCd = per.primary.cooldown;
      if (p.dashTimer <= 0) {
        p.vx -= Math.cos(aim) * 18;
        p.vy -= Math.sin(aim) * 18;
      }
      p.cardFlip = !p.cardFlip;
      this.j.addSlash(p.x, p.y, aim, per.primary.cardRange, 0.72, '#dfa43a', 0.14, false, 'rigCard', p.cardFlip);
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, per.primary.cardRange, 0.72)) {
          this.damageEnemy(e, per.primary.cardDmg + (p.dashTimer > 0 ? 1 : 0), Math.cos(aim) * 45, Math.sin(aim) * 45, {
            col: '#dfa43a', bleed: mantleBonus
          });
        }
      }
      this.slugs.push(makeSlug({
        x: p.x + Math.cos(aim) * 9,
        y: p.y + Math.sin(aim) * 9,
        vx: Math.cos(aim) * 190,
        vy: Math.sin(aim) * 190,
        team: 'p',
        dmg: per.primary.slugDmg + (p.dashTimer > 0 ? 2 : 0),
        col: '#5ee0a8',
        hanging: true,
        life: 3.0
      }));
      this.sfx.shot();
    } else {
      const step = p.comboStepTimer > 0 ? (p.comboStep + 1) % 2 : 0;
      p.comboStep = step;
      p.comboStepTimer = per.primary.stepWindow;
      p.atkCd = step === 1 ? per.primary.finisherCooldown : per.primary.cooldown;
      p.punchAnim = 0.18;
      p.punchSide = step;
      const rad = per.primary.radii[step] + (mantleCount > 0 ? 4 : 0);
      const spread = per.primary.halfSpreads[step];
      const dmg = per.primary.damages[step] + dashBonus;
      const kb = per.primary.knockback[step];

      p.vx += Math.cos(aim) * 52;
      p.vy += Math.sin(aim) * 52;
      this.j.addSlash(p.x, p.y, aim, rad, spread, mantleCount > 0 ? '#ff3d9a' : (step === 1 ? '#ffcb47' : '#dfa43a'), 0.19, false, mantleCount > 0 ? 'vonMantleFist' : 'vonFist', step === 1);
      this.sfx.punch();

      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, rad + 2, spread)) continue;
        let total = dmg;
        let didShatter = false;
        if (step === 1) {
          const bonus = this.fx.tryBladeShatter(e, mantleCount);
          if (bonus > 0) {
            total += bonus; didShatter = true;
            this.barks.trigger('von', 'event', 'shatter', this.sfx);
          }
        }
        this.damageEnemy(e, total, Math.cos(aim) * kb, Math.sin(aim) * kb, {
          col: didShatter ? '#ff3d9a' : '#dfa43a',
          crit: step === 1 || didShatter,
          hitstop: didShatter,
          thrown: step === 1,
          bleed: mantleCount > 0 ? 2 : 0
        });
      }
      this.fx.applyForceArc(p.x, p.y, aim, rad + 4, spread, this.slugs, this.traps, this.needles, step === 1 ? 1.15 : 1);
      this._checkForceCrackDice(p.x, p.y, aim, rad + 4, spread);
    }
  }

  // Q — Spell 1 (1 Energy Pip)
  doSpellQ(aim) {
    const p = this.player;
    const per = this.getActivePersona();
    if (!this.spendEnergy(per.spells.q.cost)) return;
    const bonus = this.consumeUnhingedBonus();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.24; p.atkPortraitTimer = 0.36;

    if (per.id === 'snip') {
      for (let i = -1; i <= 1; i++) {
        const a = aim + i * 0.28;
        const nx = clampVal(p.x + Math.cos(a) * 44, ARENA.bounds.x + 12, ARENA.bounds.x + ARENA.bounds.w - 12);
        const ny = clampVal(p.y + Math.sin(a) * 44, ARENA.bounds.y + 12, ARENA.bounds.y + ARENA.bounds.h - 12);
        this.needles.push(makeNeedle({ x: nx, y: ny, angle: a, mode: 'pin', life: 4.5, dmg: 4 + bonus }));
        this.j.spark(nx, ny, '#ff3d9a', 5, 40, 0.22);
      }
      this.j.floatText(p.x, p.y - 19, 'PIN CUSHION', '#ff3d9a', 0.62);
      this.sfx.slice();
    } else if (per.id === 'rig') {
      for (const side of [-1, 1]) {
        const a = aim + side * 0.36;
        const mx = clampVal(p.x + Math.cos(a) * 42, ARENA.bounds.x + 14, ARENA.bounds.x + ARENA.bounds.w - 14);
        const my = clampVal(p.y + Math.sin(a) * 42, ARENA.bounds.y + 14, ARENA.bounds.y + ARENA.bounds.h - 14);
        this.traps.push(makeTrap({ x: mx, y: my, vx: Math.cos(a) * 48, vy: Math.sin(a) * 48 }));
        this.j.spark(mx, my, '#5ee0a8', 4, 34, 0.2);
      }
      this.j.floatText(p.x, p.y - 19, 'HOUSE CHIPS', '#5ee0a8', 0.62);
      this.sfx.card();
    } else {
      const cx = p.x + Math.cos(aim) * 26;
      const cy = p.y + Math.sin(aim) * 26;
      const rad = per.spells.q.radius;
      this.j.addRing(cx, cy, rad, '#dfa43a', 0.26);
      this.j.bump(3.0, 0.03);
      this.sfx.punch();
      const mantleCount = this.countMantleNeedles();
      for (const e of this.enemies) {
        if (distBetween(cx, cy, e.x, e.y) <= rad + e.r) {
          const pa = angleBetween(e.x, e.y, cx, cy);
          const shatterBonus = this.fx.tryBladeShatter(e, mantleCount);
          this.damageEnemy(e, per.spells.q.dmg + bonus + shatterBonus, Math.cos(pa) * 140, Math.sin(pa) * 140, {
            col: shatterBonus > 0 ? '#ff3d9a' : '#dfa43a', crit: shatterBonus > 0, stun: 0.35
          });
        }
      }
      for (const tr of this.traps) {
        if (distBetween(cx, cy, tr.x, tr.y) <= rad + 8) {
          const pa = angleBetween(tr.x, tr.y, cx, cy);
          tr.vx += Math.cos(pa) * 115; tr.vy += Math.sin(pa) * 115;
        }
      }
      this.fx.applyForceArc(p.x, p.y, aim, rad + 18, 1.4, this.slugs, this.traps, this.needles, 1.1);
      this._checkForceCrackDice(p.x, p.y, aim, rad + 18, 1.4);
      this.j.floatText(p.x, p.y - 19, 'CLAP & CRUSH', '#dfa43a', 0.62);
    }
  }

  // W — Spell 2 (1 Energy Pip — NEW Signature Toys!)
  doSpellW(aim) {
    const p = this.player;
    const per = this.getActivePersona();
    if (!this.spendEnergy(per.spells.w.cost)) return;
    const bonus = this.consumeUnhingedBonus();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.24; p.atkPortraitTimer = 0.36;

    if (per.id === 'snip') {
      // Silk Garrote: snags farthest/nearest enemy in cone & yanks them + nearby constructs into a pile!
      const range = per.spells.w.range;
      let target = null;
      let bestScore = Infinity;
      for (const e of this.enemies) {
        const d = distBetween(p.x, p.y, e.x, e.y);
        if (d <= range && d > 14 && circleHitsArc(e.x, e.y, e.r + 8, p.x, p.y, aim, range, 0.72)) {
          if (d < bestScore) { bestScore = d; target = e; }
        }
      }
      if (!target && this.enemies.length > 0) target = this.enemies[0];
      const hx = target ? target.x : clampVal(p.x + Math.cos(aim) * 76, ARENA.bounds.x + 12, ARENA.bounds.x + ARENA.bounds.w - 12);
      const hy = target ? target.y : clampVal(p.y + Math.sin(aim) * 76, ARENA.bounds.y + 12, ARENA.bounds.y + ARENA.bounds.h - 12);
      this.tethers.push({ x0: p.x, y0: p.y, x1: hx, y1: hy, angle: angleBetween(p.x, p.y, hx, hy), life: 0.28, max: 0.28 });
      if (target) {
        const pullA = angleBetween(target.x, target.y, p.x, p.y);
        this.damageEnemy(target, per.spells.w.dmg + bonus, Math.cos(pullA) * 210, Math.sin(pullA) * 210, {
          col: '#ff3d9a', bleed: 2, stun: 0.45
        });
      }
      // Also yank traps & hanging slugs straight toward SNIP!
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
      this.j.floatText(p.x, p.y - 19, 'SILK GARROTE!', '#ff3d9a', 0.62);
      this.sfx.garrote();
      this.barks.trigger('snip', 'event', 'garrote', this.sfx);
    } else if (per.id === 'rig') {
      // Loaded Dice: toss bouncing brass die that cracks into Slugs/Mine/Jackpot!
      const sp = per.spells.w.speed;
      this.dice.push(makeDie({
        x: p.x + Math.cos(aim) * 10,
        y: p.y + Math.sin(aim) * 10,
        vx: Math.cos(aim) * sp,
        vy: Math.sin(aim) * sp,
        life: 3.4
      }));
      this.j.floatText(p.x, p.y - 19, 'LOADED DICE!', '#5ee0a8', 0.6);
      this.sfx.dice(0);
    } else {
      // Royal Decree: giant overhead crater slam launching all nearby Enemies, Slugs & Needles radially!
      const rad = per.spells.w.radius;
      this.craters.push({ x: p.x, y: p.y, life: 0.45, max: 0.45 });
      this.j.addRing(p.x, p.y, rad, '#dfa43a', 0.28);
      this.j.bump(3.8, 0.032);
      this.sfx.slam();
      const mantleCount = this.countMantleNeedles();
      for (const e of this.enemies) {
        if (distBetween(p.x, p.y, e.x, e.y) <= rad + e.r) {
          const oa = angleBetween(p.x, p.y, e.x, e.y);
          const shatterBonus = this.fx.tryBladeShatter(e, mantleCount);
          this.damageEnemy(e, per.spells.w.dmg + bonus + shatterBonus, Math.cos(oa) * 210, Math.sin(oa) * 210, {
            col: '#ffcb47', crit: true, thrown: true, stun: 0.35
          });
        }
      }
      // Radial launch on ALL nearby slugs & needles!
      for (const s of this.slugs) {
        if (!s.isShrapnel && !s.boosted && distBetween(p.x, p.y, s.x, s.y) <= rad + 8) {
          this.fx.hyperBoostSlug(s, angleBetween(p.x, p.y, s.x, s.y), 1, true);
        }
      }
      for (const n of this.needles) {
        if ((n.mode === 'pin' || n.mode === 'prism') && distBetween(p.x, p.y, n.x, n.y) <= rad + 8) {
          this.fx.launchNeedleLance(n, angleBetween(p.x, p.y, n.x, n.y), 1, true);
        }
      }
      this._checkForceCrackDice(p.x, p.y, aim, rad + 12, Math.PI);
      this.j.floatText(p.x, p.y - 19, 'ROYAL DECREE!', '#ffcb47', 0.65);
    }
  }

  // E — Spell 3 (2 Energy Pips)
  doSpellE(aim) {
    const p = this.player;
    const per = this.getActivePersona();
    if (!this.spendEnergy(per.spells.e.cost)) return;
    const bonus = this.consumeUnhingedBonus();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.26; p.atkPortraitTimer = 0.4;

    if (per.id === 'snip') {
      const sx = p.x, sy = p.y;
      const ex = clampVal(p.x + Math.cos(aim) * per.spells.e.dashDist, ARENA.bounds.x + p.r, ARENA.bounds.x + ARENA.bounds.w - p.r);
      const ey = clampVal(p.y + Math.sin(aim) * per.spells.e.dashDist, ARENA.bounds.y + p.r, ARENA.bounds.y + ARENA.bounds.h - p.r);
      p.x = ex; p.y = ey;
      p.iframes = Math.max(p.iframes, 0.25);
      this.j.addSlash((sx + ex) * 0.5, (sy + ey) * 0.5, aim, 32, 1.5, '#ff3d9a', 0.24, true);
      this.sfx.slice();
      for (let i = 0; i < 2; i++) {
        const u = i === 0 ? 0.35 : 0.72;
        this.needles.push(makeNeedle({
          x: sx + (ex - sx) * u, y: sy + (ey - sy) * u,
          angle: aim + (i === 0 ? 0.6 : -0.6), life: 4.5
        }));
      }
      for (const e of this.enemies) {
        if (distBetween((sx + ex) * 0.5, (sy + ey) * 0.5, e.x, e.y) <= 36 + e.r) {
          this.damageEnemy(e, per.spells.e.dmg + bonus, Math.cos(aim) * 90, Math.sin(aim) * 90, {
            col: '#ff3d9a', crit: true, bleed: 2
          });
        }
      }
      const res = this.fx.applyBladeArc((sx + ex) * 0.5, (sy + ey) * 0.5, aim, 38, Math.PI, this.slugs);
      if (res.slicedCount > 0) {
        this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
        for (const ns of res.newSlugs) this.slugs.push(ns);
      }
      this.j.floatText(p.x, p.y - 19, 'CROSS-STITCH', '#ff3d9a', 0.68);
    } else if (per.id === 'rig') {
      for (let i = 0; i < 4; i++) {
        const a = aim + (i - 1.5) * 0.26;
        this.slugs.push(makeSlug({
          x: p.x + Math.cos(a) * 10, y: p.y + Math.sin(a) * 10,
          vx: Math.cos(a) * 175, vy: Math.sin(a) * 175,
          team: 'p', dmg: 6 + bonus, col: '#5ee0a8', hanging: true, life: 3.6
        }));
      }
      this.j.floatText(p.x, p.y - 19, 'FULL HOUSE', '#5ee0a8', 0.68);
      this.sfx.card();
    } else {
      let target = null;
      let bestD = per.spells.e.grabRange;
      for (const e of this.enemies) {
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
            col: '#ffcb47', crit: true, thrown: true, stun: 0.65
          });
        } else {
          target.ref.vx = Math.cos(aim) * sp;
          target.ref.vy = Math.sin(aim) * sp;
          target.ref.overcharged = true;
        }
        this.j.floatText(p.x, p.y - 19, 'YEET!', '#ffcb47', 0.62);
        this.sfx.boost();
      } else {
        this.j.addRing(p.x + Math.cos(aim) * 20, p.y + Math.sin(aim) * 20, 32, '#dfa43a', 0.22);
        this.fx.applyForceArc(p.x, p.y, aim, 44, 1.3, this.slugs, this.traps, this.needles, 1.25);
        this.j.floatText(p.x, p.y - 19, 'GUST!', '#dfa43a', 0.5);
        this.sfx.punch();
      }
    }
  }

  // R — Spell 4 Overdrive (3 Energy Pips!)
  doSpellR(aim) {
    const p = this.player;
    const per = this.getActivePersona();
    if (!this.spendEnergy(per.spells.r.cost)) return;
    const bonus = this.consumeUnhingedBonus();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.34; p.atkPortraitTimer = 0.55;
    this.sfx.overdrive();
    this.barks.trigger(per.id, 'event', 'overdrive', this.sfx, { force: true, intense: true });

    if (per.id === 'snip') {
      // Grand Hemline: giant shears snap shut after 0.24s at cursor!
      const tx = clampVal(p.x + Math.cos(aim) * 44, ARENA.bounds.x + 24, ARENA.bounds.x + ARENA.bounds.w - 24);
      const ty = clampVal(p.y + Math.sin(aim) * 44, ARENA.bounds.y + 24, ARENA.bounds.y + ARENA.bounds.h - 24);
      this.hemlines.push({ x: tx, y: ty, timer: 0.28, max: 0.28, snapped: false, bonus });
      this.j.floatText(tx, ty - 22, 'GRAND HEMLINE!', '#ff3d9a', 0.72);
    } else if (per.id === 'rig') {
      // All-In Roulette: spin wheel, spawn 6-slug star, fire Bank-Shot through ALL Prisms & Mines!
      this.roulettes.push({ x: p.x, y: p.y, timer: 0.42, max: 0.42 });
      for (let i = 0; i < 6; i++) {
        const a = aim + (i / 6) * Math.PI * 2;
        this.slugs.push(makeSlug({
          x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14,
          vx: Math.cos(a) * 170, vy: Math.sin(a) * 170,
          team: 'p', dmg: 6 + bonus, col: '#5ee0a8', hanging: true, life: 3.8
        }));
      }
      for (const n of this.needles) {
        if (n.mode === 'prism') {
          this.fx.triggerBankShot(
            { x: p.x, y: p.y, baseAngle: aim }, n, this.needles, this.enemies, this.traps,
            (e, d, kx, ky, o) => this.damageEnemy(e, d + bonus, kx, ky, o),
            (amt) => this.addEnergy(amt)
          );
        }
      }
      for (const tr of this.traps) {
        if (tr.detonateTimer < 0) this.fx.queueTrapDetonation(tr, true, 0.08);
      }
      this.j.floatText(p.x, p.y - 22, 'ALL-IN ROULETTE!', '#5ee0a8', 0.76);
    } else {
      // Sovereign Barrage: rapid 4-punch concussive flurry!
      p.barrageTicks = per.spells.r.ticks;
      p.barrageTimer = 0.02;
      p.barrageAim = aim;
      this.j.floatText(p.x, p.y - 22, 'SOVEREIGN BARRAGE!', '#ffcb47', 0.76);
    }
  }

  step(dt, sprites) {
    const t0 = performance.now();
    this.time += dt;
    this.input.tick(dt);
    this.barks.update(dt);

    if (!this.started && this.input.anyActivity && !this.dead) this.started = true;
    if (this.dead) { this.lastSimMs = performance.now() - t0; return; }

    const p = this.player;
    this.physics.beginStep();

    // Timers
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
    if (this.mode === 'sandbox' && this.started) {
      this.addEnergy(16 * dt);
    }
    if (this.clickMarker) {
      this.clickMarker.timer -= dt;
      if (this.clickMarker.timer <= 0) this.clickMarker = null;
    }

    // Active Sovereign Barrage ticks (VON R)
    if (p.barrageTicks > 0) {
      p.barrageTimer -= dt;
      if (p.barrageTimer <= 0) {
        p.barrageTicks--;
        p.barrageTimer = 0.1;
        p.punchAnim = 0.14;
        p.punchSide = p.barrageTicks % 2;
        const a = this.input.getAimAngle(p.x, p.y, this.enemies, p.barrageAim);
        this.j.addSlash(p.x, p.y, a, 32, 1.3, '#ffcb47', 0.14, false, this.countMantleNeedles() > 0 ? 'vonMantleFist' : 'vonFist', p.barrageTicks % 2 === 0);
        this.sfx.punch();
        for (const e of this.enemies) {
          if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, a, 34, 1.35)) {
            const sb = this.fx.tryBladeShatter(e, this.countMantleNeedles());
            this.damageEnemy(e, 7 + sb, Math.cos(a) * 150, Math.sin(a) * 150, {
              col: sb > 0 ? '#ff3d9a' : '#ffcb47', crit: true, thrown: p.barrageTicks === 0
            });
          }
        }
        this.fx.applyForceArc(p.x, p.y, a, 38, 1.35, this.slugs, this.traps, this.needles, 1.2);
        this._checkForceCrackDice(p.x, p.y, a, 38, 1.35);
      }
    }

    const moveVec = this.input.getMoveVector(p.x, p.y);
    const aim = this.input.getAimAngle(p.x, p.y, this.enemies, p.aim);
    if (this.started) {
      p.aim = aim;
      if (this.input.consumeBuffered('moveClick') && this.input.moveGoal) {
        this.clickMarker = { x: this.input.moveGoal.x, y: this.input.moveGoal.y, timer: 0.36, max: 0.36 };
      }
      if (this.input.consumeBuffered('shift')) this.shiftPersona(p.personaIndex + 1, sprites);
      if (this.input.consumeBuffered('shiftPrev')) this.shiftPersona(p.personaIndex - 1, sprites);
      if (this.input.consumeBuffered('shift0')) this.shiftPersona(0, sprites);
      if (this.input.consumeBuffered('shift1')) this.shiftPersona(1, sprites);
      if (this.input.consumeBuffered('shift2')) this.shiftPersona(2, sprites);
      if (this.input.consumeBuffered('ctr')) this.doCounter();
      if (this.input.consumeBuffered('dash')) this.doDash(moveVec);
      if (this.input.consumeBuffered('spQ')) this.doSpellQ(aim);
      if (this.input.consumeBuffered('spW')) this.doSpellW(aim);
      if (this.input.consumeBuffered('spE')) this.doSpellE(aim);
      if (this.input.consumeBuffered('spR')) this.doSpellR(aim);
      if (this.input.consumeBuffered('atk') || this.input.isPrimaryHeld()) this.doPrimary(aim);
    }

    // Fluid locomotion + signature dashes
    const activePer = this.getActivePersona();
    if (p.dashTimer > 0) {
      p.dashTimer -= dt;
      const chainMult = 1 + p.chainDashCount * 0.1;
      const dSpd = activePer.dash.speed * chainMult;
      p.x += p.dashDx * dSpd * dt;
      p.y += p.dashDy * dSpd * dt;
      if (sprites && sprites.getPlayerFrame && Math.random() < 0.72) {
        this.j.addAfterimage(p.x, p.y, sprites.getPlayerFrame(activePer.id, 'dash', p.animTime), p.flip, 0.17);
      }
      if (activePer.id === 'snip') {
        for (const e of this.enemies) {
          if (!p.rushHitIds.has(e.id) && distBetween(p.x, p.y, e.x, e.y) <= p.r + e.r + 4) {
            p.rushHitIds.add(e.id);
            this.damageEnemy(e, activePer.dash.passDmg, p.dashDx * 40, p.dashDy * 40, { col: '#ff3d9a', bleed: 1 });
          }
        }
        for (const n of this.needles) {
          if (n.mode === 'pin' && !n.zipUsed && distBetween(p.x, p.y, n.x, n.y) <= 16) {
            this.fx.triggerNeedleZip(n, p);
          }
        }
      } else if (activePer.id === 'rig') {
        for (const tr of this.traps) {
          if (!p.rushHitIds.has(tr.id) && distBetween(p.x, p.y, tr.x, tr.y) <= p.r + tr.r + 3) {
            p.rushHitIds.add(tr.id);
            p.vx += p.dashDx * 55; p.vy += p.dashDy * 55;
            this.j.floatText(p.x, p.y - 16, 'MINE-HOP!', '#5ee0a8', 0.48);
            this.sfx.wallKick();
          }
        }
      } else if (activePer.id === 'von') {
        const dAng = Math.atan2(p.dashDy, p.dashDx);
        this.fx.applyForceArc(p.x, p.y, dAng, 22, 1.05, this.slugs, this.traps, this.needles, 1.0);
        this._checkForceCrackDice(p.x, p.y, dAng, 24, 1.05);
        for (const e of this.enemies) {
          if (!p.rushHitIds.has(e.id) && distBetween(p.x, p.y, e.x, e.y) <= p.r + e.r + 5) {
            p.rushHitIds.add(e.id);
            this.damageEnemy(e, activePer.dash.ramDmg, p.dashDx * 175, p.dashDy * 175, {
              col: '#dfa43a', thrown: true, stun: 0.25
            });
          }
        }
      }
      if (p.dashTimer <= 0) {
        p.vx += p.dashDx * dSpd * 0.65;
        p.vy += p.dashDy * dSpd * 0.65;
        p.dashGrace = 0.14;
      }
    } else {
      const slow = p.ctrWhiff > 0.08 ? 0.55 : 1;
      const targetVx = moveVec.x * activePer.moveSpeed * slow;
      const targetVy = moveVec.y * activePer.moveSpeed * slow;
      const rate = moveVec.len > 0.1 ? 18 : 14;
      const t = Math.min(1, rate * dt);
      p.moveVx += (targetVx - p.moveVx) * t;
      p.moveVy += (targetVy - p.moveVy) * t;
      p.x += p.moveVx * dt;
      p.y += p.moveVy * dt;
      if (Math.abs(moveVec.x) > 0.1) p.flip = moveVec.x < 0;
    }

    // Character animation state machine (shift poses take top priority during hijacks!)
    let nextAnim = 'idle';
    if (p.shiftTransTimer > 0.08) nextAnim = 'shift';
    else if (p.ctrActive > 0 || p.ctrWhiff > 0.1) nextAnim = 'counter';
    else if (p.dashTimer > 0) nextAnim = 'dash';
    else if (p.atkAnimTimer > 0) nextAnim = 'attack';
    else if (moveVec.len > 0.1 || Math.hypot(p.moveVx, p.moveVy) > 12) nextAnim = 'run';
    if (nextAnim !== p.animState) { p.animState = nextAnim; p.animTime = 0; }
    else { p.animTime += dt; }

    const canWallKick = (p.dashTimer > 0 || p.dashGrace > 0) && p.wallKickCd <= 0;
    this.physics.integrateBody(p, dt, p.dashGrace > 0 ? 0.08 : 0.01);
    this.physics.resolveBounds(p, ARENA.bounds, false, canWallKick);
    for (const box of ARENA.pillars) this.physics.resolveCircleAABB(p, box, false, canWallKick);

    if (this.physics.playerWallHits.length > 0 && p.wallKickCd <= 0) {
      const hit = this.physics.playerWallHits[0];
      const dot = p.dashDx * hit.nx + p.dashDy * hit.ny;
      let rx = p.dashDx - 2 * dot * hit.nx;
      let ry = p.dashDy - 2 * dot * hit.ny;
      const steerX = moveVec.len > 0.1 ? moveVec.x : Math.cos(p.aim);
      const steerY = moveVec.len > 0.1 ? moveVec.y : Math.sin(p.aim);
      rx = rx * 0.65 + steerX * 0.35;
      ry = ry * 0.65 + steerY * 0.35;
      const rl = Math.hypot(rx, ry) || 1;
      p.dashDx = rx / rl; p.dashDy = ry / rl;
      p.dashTimer = 0.13; p.dashGrace = 0.14; p.wallKickCd = 0.24;
      p.vx = p.dashDx * 140; p.vy = p.dashDy * 140;
      if (p.dashCharges === 0) p.dashCharges = 1;
      else p.dashRecharge = Math.min(1.29, p.dashRecharge + 0.75);
      this.j.addRing(hit.x, hit.y, 14, '#f2e5c6', 0.18);
      this.j.spark(hit.x, hit.y, '#dfa43a', 7, 65, 0.22);
      this.j.floatText(p.x, p.y - 18, 'WALL-KICK!', '#f2e5c6', 0.56);
      this.sfx.wallKick();
    }

    // Update bouncing Loaded Dice
    for (let i = this.dice.length - 1; i >= 0; i--) {
      const die = this.dice[i];
      die.life -= dt;
      die.spinTimer -= dt;
      if (die.spinTimer <= 0) {
        die.spinTimer = 0.08;
        die.face = (die.face % 6) + 1;
      }
      die.x += die.vx * dt; die.y += die.vy * dt;
      die.vx *= Math.pow(0.28, dt); die.vy *= Math.pow(0.28, dt);
      let bounced = false;
      if (die.x - die.r < ARENA.bounds.x || die.x + die.r > ARENA.bounds.x + ARENA.bounds.w) {
        die.x = clampVal(die.x, ARENA.bounds.x + die.r, ARENA.bounds.x + ARENA.bounds.w - die.r);
        die.vx *= -0.78; bounced = true;
      }
      if (die.y - die.r < ARENA.bounds.y || die.y + die.r > ARENA.bounds.y + ARENA.bounds.h) {
        die.y = clampVal(die.y, ARENA.bounds.y + die.r, ARENA.bounds.y + ARENA.bounds.h - die.r);
        die.vy *= -0.78; bounced = true;
      }
      if (bounced) { die.bounces++; this.sfx.dice(die.bounces); }
      if (die.life <= 0 || die.bounces >= die.maxBounces || Math.hypot(die.vx, die.vy) < 18) {
        const jp = this.fx.crackLoadedDie(
          die, false, this.enemies, this.slugs, this.traps,
          (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
          (amt) => this.addEnergy(amt)
        );
        if (jp) this.barks.trigger('rig', 'event', 'jackpot', this.sfx);
        this.dice.splice(i, 1);
      }
    }

    // Update SNIP R Grand Hemline closing shear snaps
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
            this.damageEnemy(e, 14 + h.bonus, 0, 0, { col: '#ff3d9a', crit: true, bleed: 3 });
          }
        }
        const res = this.fx.applyBladeArc(h.x, h.y, aim, 52, Math.PI, this.slugs);
        if (res.slicedCount > 0) {
          this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
          for (const ns of res.newSlugs) this.slugs.push(ns);
        }
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          this.needles.push(makeNeedle({
            x: clampVal(h.x + Math.cos(a) * 20, ARENA.bounds.x + 12, ARENA.bounds.x + ARENA.bounds.w - 12),
            y: clampVal(h.y + Math.sin(a) * 16, ARENA.bounds.y + 12, ARENA.bounds.y + ARENA.bounds.h - 12),
            angle: a, mode: 'pin', life: 4.5
          }));
        }
      }
      if (h.timer <= 0) this.hemlines.splice(i, 1);
    }

    // Update short-lived tether / crater / roulette visuals
    for (let i = this.tethers.length - 1; i >= 0; i--) {
      this.tethers[i].life -= dt; if (this.tethers[i].life <= 0) this.tethers.splice(i, 1);
    }
    for (let i = this.craters.length - 1; i >= 0; i--) {
      this.craters[i].life -= dt; if (this.craters[i].life <= 0) this.craters.splice(i, 1);
    }
    for (let i = this.roulettes.length - 1; i >= 0; i--) {
      this.roulettes[i].timer -= dt; if (this.roulettes[i].timer <= 0) this.roulettes.splice(i, 1);
    }

    // Update Needles (pin, mantle [VON-only], lance, prism [RIG])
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
              e.impaledByLance = true;
              this.damageEnemy(e, proj.dmg, (proj.vx / sp) * 245, (proj.vy / sp) * 245, {
                col: '#ff3d9a', crit: true, thrown: true, bleed: 2
              });
              proj.pierce--;
              if (proj.pierce <= 0) return { stop: true, hitEntity: true };
            }
          }
          return null;
        });
        if (res.hitWall) {
          this.j.spark(n.x, n.y, '#ff3d9a', 9, 70, 0.25);
          this.sfx.pin(); this.needles.splice(i, 1); continue;
        }
        if (res.hitEntity) { this.needles.splice(i, 1); continue; }
        continue;
      }

      n.angle += n.spin * dt;
      if (n.mode === 'mantle') {
        if (activePer.id !== 'von') {
          n.mode = activePer.id === 'rig' ? 'prism' : 'pin';
        } else {
          n.orbitAngle += 4.2 * dt;
          n.x = p.x + Math.cos(n.orbitAngle) * n.orbitRadius;
          n.y = p.y + Math.sin(n.orbitAngle) * (n.orbitRadius * 0.66);
        }
      }
      for (const [eid, cd] of n.hitCooldown.entries()) {
        if (cd - dt <= 0) n.hitCooldown.delete(eid);
        else n.hitCooldown.set(eid, cd - dt);
      }
      for (const e of this.enemies) {
        if (n.hitCooldown.has(e.id)) continue;
        if (distBetween(n.x, n.y, e.x, e.y) <= n.r + e.r) {
          n.hitCooldown.set(e.id, 0.45);
          this.damageEnemy(e, n.mode === 'mantle' ? 3 : 4, 0, 0, {
            col: n.mode === 'prism' ? '#5ee0a8' : '#ff3d9a', bleed: 1, noEnergy: true, silent: true
          });
        }
      }
      if (n.mode === 'prism') {
        for (let k = this.slugs.length - 1; k >= 0; k--) {
          const s = this.slugs[k];
          if (s.team !== 'p' || s.isShrapnel || s.boosted) continue;
          if (distBetween(n.x, n.y, s.x, s.y) <= n.r + s.r + 5) {
            this.fx.triggerBankShot(
              s, n, this.needles, this.enemies, this.traps,
              (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
              (amt) => this.addEnergy(amt)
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

    // Update TRAP Chip-Mines
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const tr = this.traps[i];
      tr.life -= dt;
      tr.armTimer = Math.max(0, tr.armTimer - dt);
      this.physics.integrateBody(tr, dt, 0.02);
      this.physics.resolveBounds(tr, ARENA.bounds, false);
      for (const box of ARENA.pillars) this.physics.resolveCircleAABB(tr, box, false);
      if (tr.detonateTimer >= 0) {
        tr.detonateTimer -= dt;
        if (tr.detonateTimer <= 0) {
          this.fx.detonateTrap(tr, this.enemies, this.traps, (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o));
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

    // Update SLUG projectiles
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
              this.damageEnemy(e, proj.dmg, (proj.vx / speed) * kb, (proj.vy / speed) * kb, {
                col: proj.col, crit: proj.boosted, thrown: proj.boosted, bleed: proj.bleedOnHit
              });
              proj.pierce--;
              if (proj.pierce <= 0) return { stop: true, hitEntity: true };
            }
          }
        } else if (distBetween(proj.x, proj.y, p.x, p.y) <= proj.r + p.r) {
          if (this.hurtPlayer(proj.dmg, proj.x, proj.y, null, proj)) return { stop: true, hitEntity: true };
        }
        return null;
      });
      if (stepRes.hitWall) {
        if (s.explosive) {
          this.j.addRing(s.x, s.y, 24, '#ffcb47', 0.22);
          this.j.spark(s.x, s.y, '#dfa43a', 10, 75, 0.26);
          this.j.bump(2.6, 0.025);
          this.sfx.mine();
          for (const e of this.enemies) {
            if (distBetween(s.x, s.y, e.x, e.y) <= 26 + e.r) {
              const ka = angleBetween(s.x, s.y, e.x, e.y);
              this.damageEnemy(e, 6, Math.cos(ka) * 110, Math.sin(ka) * 110, { col: '#ffcb47' });
            }
          }
        } else {
          this.j.spark(s.x, s.y, s.col, 3, 38, 0.14);
        }
        this.slugs.splice(i, 1);
        continue;
      }
      if (stepRes.hitEntity || s.life <= 0) this.slugs.splice(i, 1);
    }

    // Update Enemies & Dummies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0 && !e.isDummy) { this.enemies.splice(i, 1); continue; }
      e.flash = Math.max(0, e.flash - dt);
      e.splatCd = Math.max(0, e.splatCd - dt);
      if (e.pinTimer > 0) {
        e.pinTimer = Math.max(0, e.pinTimer - dt);
        e.vx = 0; e.vy = 0; e.x = e.pinX; e.y = e.pinY;
      }
      if (e.isThrown) {
        e.thrownTimer -= dt;
        if (e.thrownTimer <= 0 || Math.hypot(e.vx, e.vy) < 85) { e.isThrown = false; e.impaledByLance = false; }
      }
      if (e.bleedStacks > 0) {
        e.bleedTimer -= dt; e.bleedTick -= dt;
        if (e.bleedTick <= 0) {
          e.bleedTick = 0.65;
          this.damageEnemy(e, Math.min(6, e.bleedStacks * 2), 0, 0, { col: '#ff3d9a', silent: true, noEnergy: true });
        }
        if (e.bleedTimer <= 0) { e.bleedStacks = 0; e.bleedTimer = 0; }
      }
      if (e.pinTimer > 0) {
        // held stationary
      } else if (e.stunTimer > 0) {
        e.stunTimer -= dt;
      } else if (this.started) {
        this._updateEnemyAI(e, dt);
      }
      if (e.pinTimer <= 0) {
        this.physics.integrateBody(e, dt, 0.015);
        this.physics.resolveBounds(e, ARENA.bounds, true);
        for (const box of ARENA.pillars) this.physics.resolveCircleAABB(e, box, true);
      }
    }

    this.physics.resolveCirclePairs(this.enemies);

    for (const ev of this.physics.wallSplats) {
      ev.body.splatCd = 0.45;
      this.j.addSplatMark(ev.body.x, ev.body.y, ev.nx, ev.ny);
      this.j.addBurst('wallSplat', ev.body.x, ev.body.y, 0.24, 1);
      this.j.spark(ev.body.x, ev.body.y, ev.body.impaledByLance ? '#ff3d9a' : '#dfa43a', 10, 75, 0.28);
      if (ev.body.impaledByLance) {
        ev.body.impaledByLance = false;
        ev.body.pinTimer = 1.35; ev.body.pinX = ev.body.x; ev.body.pinY = ev.body.y;
        ev.body.vx = 0; ev.body.vy = 0;
        this.j.floatText(ev.body.x, ev.body.y - 15, 'WALL-PIN! +6', '#ff3d9a', 0.8);
        this.sfx.pin();
        this.damageEnemy(ev.body, 6, 0, 0, { col: '#ff3d9a', crit: true, silent: true });
      } else {
        this.j.floatText(ev.body.x, ev.body.y - 14, 'SPLAT! +6', '#ffcb47', 0.72);
        this.sfx.splat();
        this.damageEnemy(ev.body, 6, ev.nx * 55, ev.ny * 55, { col: '#ffcb47', stun: 0.45, crit: true, silent: true });
      }
      this.j.bump(3.0, 0.03);
    }

    for (const bh of this.physics.bowlingHits) {
      bh.victim.hitByBowling.add(bh.thrower.id);
      this.damageEnemy(bh.victim, 7, bh.nx * 145, bh.ny * 145, { col: '#dfa43a', stun: 0.35, thrown: true, crit: true });
      this.j.floatText(bh.victim.x, bh.victim.y - 18, 'STRIKE!', '#ffcb47', 0.6);
    }

    if (this.mode === 'combat' && this.enemies.length === 0) {
      this.waveTimer += dt;
      if (this.waveTimer >= 0.85) { this.waveTimer = 0; this.spawnWave(this.wave + 1); }
    }

    this.lastSimMs = performance.now() - t0;
  }

  _updateEnemyAI(e, dt) {
    const p = this.player;
    const d = distBetween(e.x, e.y, p.x, p.y);
    const a = angleBetween(e.x, e.y, p.x, p.y);

    if (e.kind === 'dummy') return;
    if (e.kind === 'turretDummy') {
      e.cd -= dt;
      if (e.cd <= 0.4 && e.state !== 'wind') { e.state = 'wind'; e.stateTimer = 0.4; }
      if (e.cd <= 0) {
        e.state = 'idle'; e.cd = 2.2;
        this.slugs.push(makeSlug({
          x: e.x + Math.cos(a) * 9, y: e.y + Math.sin(a) * 9,
          vx: Math.cos(a) * 66, vy: Math.sin(a) * 66,
          team: 'e', dmg: 1, col: '#e8432e', life: 4.0
        }));
      }
      return;
    }

    if (e.state === 'idle') {
      e.cd -= dt;
      if (e.kind === 'turret') {
        const dir = d < 74 ? -0.6 : (d > 120 ? 0.8 : 0);
        e.x += Math.cos(a) * e.speed * dir * dt; e.y += Math.sin(a) * e.speed * dir * dt;
      } else if (d > (e.kind === 'brute' ? 24 : 38)) {
        e.x += Math.cos(a) * e.speed * dt; e.y += Math.sin(a) * e.speed * dt;
      }
      if (e.cd <= 0) {
        e.state = 'wind'; e.tx = p.x; e.ty = p.y;
        e.stateTimer = e.kind === 'brute' ? 0.58 : 0.45;
        e.attackHit = false;
      }
    } else if (e.state === 'wind') {
      e.stateTimer -= dt;
      if (e.stateTimer <= 0) {
        if (e.kind === 'imp') {
          e.state = 'dash'; e.stateTimer = 0.24;
          const la = angleBetween(e.x, e.y, e.tx, e.ty);
          e.vx = Math.cos(la) * 168; e.vy = Math.sin(la) * 168;
        } else if (e.kind === 'turret') {
          for (let k = -1; k <= 1; k++) {
            const sa = a + k * 0.22;
            this.slugs.push(makeSlug({
              x: e.x, y: e.y, vx: Math.cos(sa) * 86, vy: Math.sin(sa) * 86,
              team: 'e', dmg: 1, col: '#ff3d9a', life: 3.1
            }));
          }
          e.state = 'idle'; e.cd = 1.9;
        } else {
          this.j.addRing(e.x, e.y, 28, '#e8432e', 0.24);
          this.j.bump(2.6, 0);
          if (distBetween(e.x, e.y, p.x, p.y) <= 28 + p.r) this.hurtPlayer(2, e.x, e.y, e, null);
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
