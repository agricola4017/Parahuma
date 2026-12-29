import { angleBetween, circleHitsArc, distBetween } from '../engine/math.js';
import { makeSlug } from './entities.js';

export const MAX_SLICE_DEPTH = 2;
export const BOOST_SPEED = 420;
export const LANCE_SPEED = 460;
export const TRAP_BLAST_RADIUS = 36;
export const TRAP_CHAIN_DELAY = 0.06;

/**
 * Implements Parahuma's 4-tag systemic physics rules:
 * SLUG + FORCE  -> Hyper-Boosted fiery rail-slug (420 px/s, piercing 16!)
 * BLADE + FORCE -> Impale Harpoon lance (460 px/s, piercing 15!, wall-pins enemies!)
 * SLUG + BLADE  -> Multi-Slice shrapnel bleed fan (3 -> 5 pellets, capped at 2)
 * SLUG + PRISM (RIG) -> Trick-Pin Bank-Shot ricochet across prisms into Mines/Enemies!
 * TRAP + (FORCE | Boosted SLUG | Flying Enemy) -> Overcharged chain detonation (18!)
 * VON Shift w/ active BLADE needles -> Orbiting Blade-Mantle (VON-ONLY, 4.5s, bleed + shred 1 weak bullet)
 * VON Heavy Fist / Clap & Crush vs Bleed / Mantle -> Crimson Shatter burst!
 */
export class InteractionSystem {
  constructor(juice, sfx) {
    this.j = juice;
    this.sfx = sfx;
  }

  // FORCE arc (e.g., VON fist punch, Clap & Crush, or Brimstone Rush) interacting with SLUGs, TRAPs, and BLADEs
  applyForceArc(ox, oy, arcAngle, arcRadius, halfSpread, slugs, traps, needles = [], dmgMult = 1) {
    let boosted = 0;
    let triggered = 0;
    let impaled = 0;

    for (let i = 0; i < slugs.length; i++) {
      const s = slugs[i];
      if (s.isShrapnel || s.boosted) continue;
      if (!circleHitsArc(s.x, s.y, s.r + 3, ox, oy, arcAngle, arcRadius + 4, halfSpread)) continue;
      this.hyperBoostSlug(s, arcAngle, dmgMult, true);
      boosted++;
    }

    for (let i = 0; i < traps.length; i++) {
      const tr = traps[i];
      if (tr.detonateTimer >= 0) continue;
      if (!circleHitsArc(tr.x, tr.y, tr.r + 3, ox, oy, arcAngle, arcRadius + 2, halfSpread)) continue;
      this.queueTrapDetonation(tr, true, 0);
      triggered++;
    }

    for (let i = 0; i < needles.length; i++) {
      const n = needles[i];
      if (n.mode !== 'pin' && n.mode !== 'prism') continue;
      if (!circleHitsArc(n.x, n.y, n.r + 4, ox, oy, arcAngle, arcRadius + 4, halfSpread)) continue;
      this.launchNeedleLance(n, arcAngle, dmgMult, true);
      impaled++;
    }

    // Coalesce multi-bullet/needle feedback into one crisp hitstop, sound, and popup
    if (boosted > 0) {
      this.j.floatText(ox + Math.cos(arcAngle) * 20, oy + Math.sin(arcAngle) * 20 - 12, boosted > 1 ? `BOOST X${boosted}!` : 'BOOST!', '#ffcb47', 0.6, { kind: 'word' });
      this.j.bump(3.0, 0.03);
      this.sfx.boost();
    }
    if (impaled > 0) {
      this.j.floatText(ox + Math.cos(arcAngle) * 20, oy + Math.sin(arcAngle) * 20 - 20, impaled > 1 ? `IMPALE X${impaled}!` : 'IMPALE!', '#ff3d9a', 0.62, { kind: 'word' });
      if (boosted === 0) this.j.bump(3.2, 0.03);
      this.sfx.slice();
    }

    return { boosted, triggered, impaled };
  }

  launchNeedleLance(needle, dirAngle, dmgMult = 1, silent = false) {
    needle.mode = 'lance';
    needle.vx = Math.cos(dirAngle) * LANCE_SPEED;
    needle.vy = Math.sin(dirAngle) * LANCE_SPEED;
    needle.angle = dirAngle;
    needle.spin = 0;
    needle.life = 1.25;
    needle.maxLife = 1.25;
    needle.dmg = Math.round(15 * dmgMult);
    needle.pierce = 2;
    needle.hitIds.clear();

    this.j.spark(needle.x, needle.y, '#ff3d9a', silent ? 4 : 8, 80, 0.25);
    this.j.spark(needle.x, needle.y, '#ffcb47', silent ? 3 : 6, 68, 0.22);
    if (!silent) {
      this.j.floatText(needle.x, needle.y - 10, 'IMPALE!', '#ff3d9a', 0.65);
      this.j.bump(3.4, 0.03);
      this.sfx.boost();
      this.sfx.slice();
    }
  }

  tryBladeShatter(enemy, needles = []) {
    let mantleNeedle = null;
    for (let i = 0; i < needles.length; i++) {
      const n = needles[i];
      if (n.mode === 'mantle' && n.life > 0) { mantleNeedle = n; break; }
    }
    if (enemy.bleedStacks <= 0 && !mantleNeedle) return 0;
    const bonus = Math.min(18, enemy.bleedStacks * 5 + (mantleNeedle ? 4 : 0));
    if (mantleNeedle) mantleNeedle.life = 0;
    enemy.bleedStacks = 0;
    enemy.bleedTimer = 0;

    this.j.addRing(enemy.x, enemy.y, 24, '#ff3d9a', 0.24);
    this.j.addBurst('shatterBurst', enemy.x, enemy.y, 0.34, 1);
    this.j.spark(enemy.x, enemy.y, '#ff3d9a', 11, 95, 0.34);
    this.j.spark(enemy.x, enemy.y, '#f2e5c6', 7, 82, 0.26);
    this.j.floatText(enemy.x, enemy.y - 17, `SHATTER! +${bonus}`, '#ff3d9a', 0.78, { kind: 'word' });
    this.j.bump(3.8, 0.055);
    this.sfx.shatter();
    return bonus;
  }

  triggerNeedleZip(needle, player) {
    needle.zipUsed = true;
    player.dashCharges = Math.min(2, player.dashCharges + 1);
    player.dashRecharge = 0;
    player.vx += player.dashDx * 65;
    player.vy += player.dashDy * 65;
    this.j.addRing(needle.x, needle.y, 16, '#ff3d9a', 0.2);
    this.j.spark(needle.x, needle.y, '#f2e5c6', 7, 68, 0.24);
    this.j.floatText(player.x, player.y - 18, 'ZIP!', '#ff3d9a', 0.56);
    this.sfx.zip();
  }

  hyperBoostSlug(slug, dirAngle, dmgMult = 1, silent = false) {
    const fromEnemy = slug.team === 'e';
    slug.team = 'p';
    slug.hanging = false;
    slug.hangPhase = 'none';
    slug.boosted = true;
    slug.fromEnemyBoost = fromEnemy;
    slug.explosive = !fromEnemy;
    slug.dmg = Math.round((fromEnemy ? 8 : 16) * dmgMult);
    slug.pierce = fromEnemy ? 2 : 3;
    slug.r = 4.5;
    slug.col = '#ffcb47';
    slug.life = Math.max(slug.life, 1.3);
    slug.hitIds.clear();
    slug.vx = Math.cos(dirAngle) * BOOST_SPEED;
    slug.vy = Math.sin(dirAngle) * BOOST_SPEED;
    slug.baseAngle = dirAngle;

    this.j.spark(slug.x, slug.y, '#dfa43a', silent ? 4 : 8, 78, 0.24);
    this.j.spark(slug.x, slug.y, '#f2e5c6', silent ? 2 : 4, 62, 0.18);
    if (!silent) {
      this.j.floatText(slug.x, slug.y - 10, 'BOOST!', '#ffcb47', 0.62, { kind: 'word' });
      this.j.bump(3.0, 0.03);
      this.sfx.boost();
    }
  }

  // SNIP slash hook: cut a Chip-Mine fuse to slide it forward overcharged!
  cutFuseTraps(ox, oy, arcAngle, arcRadius, halfSpread, traps) {
    let slid = 0;
    for (let i = 0; i < traps.length; i++) {
      const tr = traps[i];
      if (tr.detonateTimer >= 0) continue;
      if (!circleHitsArc(tr.x, tr.y, tr.r + 3, ox, oy, arcAngle, arcRadius + 3, halfSpread)) continue;
      tr.vx += Math.cos(arcAngle) * 195;
      tr.vy += Math.sin(arcAngle) * 195;
      tr.overcharged = true;
      slid++;
      this.j.spark(tr.x, tr.y, '#ff3d9a', 6, 56, 0.22);
      this.j.floatText(tr.x, tr.y - 10, 'CUT FUSE!', '#ff3d9a', 0.56, { kind: 'word' });
      this.sfx.slice();
    }
    return slid;
  }

  // BLADE arc (e.g., SNIP slash or Cross-Stitch) slicing SLUGs into bleed shrapnel fans!
  applyBladeArc(ox, oy, arcAngle, arcRadius, halfSpread, slugs) {
    const newSlugs = [];
    const removeIds = new Set();
    let slicedCount = 0;

    for (let i = 0; i < slugs.length; i++) {
      const s = slugs[i];
      if (s.isShrapnel || s.sliced >= MAX_SLICE_DEPTH) continue;
      if (!circleHitsArc(s.x, s.y, s.r + 3, ox, oy, arcAngle, arcRadius + 3, halfSpread)) continue;

      const isSuper = s.boosted || s.sliced >= 1;
      const pelletCount = isSuper ? 5 : 3;
      const spreadStep = isSuper ? 0.16 : 0.18;
      const half = (pelletCount - 1) * 0.5;
      const speed = isSuper ? 255 : 220;

      for (let k = 0; k < pelletCount; k++) {
        const a = arcAngle + (k - half) * spreadStep;
        newSlugs.push(makeSlug({
          x: s.x + Math.cos(a) * 3,
          y: s.y + Math.sin(a) * 3,
          vx: Math.cos(a) * speed,
          vy: Math.sin(a) * speed,
          r: 2.5,
          team: 'p',
          dmg: 4,
          col: '#ff3d9a',
          life: 0.72,
          sliced: MAX_SLICE_DEPTH, // shrapnel itself cannot recursively split
          bleedOnHit: 1,
          pierce: 1,
          isShrapnel: true
        }));
      }

      removeIds.add(s.id);
      slicedCount++;
      this.j.spark(s.x, s.y, '#ff3d9a', 8, 72, 0.25);
      this.j.floatText(s.x, s.y - 10, isSuper ? 'SHRED X5!' : 'SLICE X3!', '#ff3d9a', 0.58, { kind: 'word' });
      this.j.bump(2.1, 0.032);
      this.sfx.slice();
    }

    return { newSlugs, removeIds, slicedCount };
  }

  // Hovering blade needle touches a slug
  sliceSingleSlug(slug, dirAngle, outNewSlugs) {
    if (slug.isShrapnel || slug.sliced >= MAX_SLICE_DEPTH) return false;
    const isSuper = slug.boosted || slug.sliced >= 1;
    const count = isSuper ? 5 : 3;
    const half = (count - 1) * 0.5;
    for (let k = 0; k < count; k++) {
      const a = dirAngle + (k - half) * 0.17;
      outNewSlugs.push(makeSlug({
        x: slug.x,
        y: slug.y,
        vx: Math.cos(a) * 230,
        vy: Math.sin(a) * 230,
        r: 2.5,
        team: 'p',
        dmg: 4,
        col: '#ff3d9a',
        life: 0.65,
        sliced: MAX_SLICE_DEPTH,
        bleedOnHit: 1,
        pierce: 1,
        isShrapnel: true
      }));
    }
    this.j.spark(slug.x, slug.y, '#ff3d9a', 6, 56, 0.22);
    this.j.floatText(slug.x, slug.y - 9, isSuper ? 'SHRED X5!' : 'SLICE!', '#ff3d9a', 0.48, { kind: 'word' });
    this.sfx.slice();
    return true;
  }

  queueTrapDetonation(trap, overcharged, delaySec = TRAP_CHAIN_DELAY) {
    trap.overcharged = trap.overcharged || overcharged;
    if (trap.detonateTimer < 0 || delaySec < trap.detonateTimer) {
      trap.detonateTimer = delaySec;
    }
  }

  detonateTrap(trap, enemies, allTraps, onDamageEnemy, onPayoff = null) {
    const dmg = trap.overcharged ? 18 : 9;
    const radius = trap.overcharged ? TRAP_BLAST_RADIUS : 26;
    const kb = trap.overcharged ? 195 : 110;
    const col = trap.overcharged ? '#ffcb47' : '#e8432e';

    this.j.addRing(trap.x, trap.y, radius, col, 0.28);
    this.j.addBurst('mineExplosion', trap.x, trap.y, trap.overcharged ? 0.38 : 0.3, trap.overcharged ? 1.15 : 0.85);
    this.j.spark(trap.x, trap.y, col, trap.overcharged ? 16 : 9, trap.overcharged ? 105 : 65, 0.34);
    this.j.spark(trap.x, trap.y, '#f2e5c6', 6, 75, 0.24);
    this.j.floatText(trap.x, trap.y - 12, trap.overcharged ? 'BOOM!' : '9', col, 0.72, { kind: trap.overcharged ? 'word' : 'num' });
    this.j.bump(trap.overcharged ? 4.4 : 2.2, trap.overcharged ? 0.055 : 0.02);
    this.sfx.mine();

    let hitAny = false;
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const d = distBetween(trap.x, trap.y, e.x, e.y);
      if (d <= radius + e.r) {
        hitAny = true;
        const a = angleBetween(trap.x, trap.y, e.x, e.y);
        onDamageEnemy(e, dmg, Math.cos(a) * kb, Math.sin(a) * kb, {
          col,
          crit: trap.overcharged,
          thrown: trap.overcharged,
          stun: trap.overcharged ? 0.45 : 0.2,
          dmgClass: trap.overcharged ? 'payoff' : 'spell',
          payoff: trap.overcharged ? 'boom' : null,
          poise: trap.overcharged ? 20 : 0,
          tearPage: trap.overcharged,
          srcX: trap.x,
          srcY: trap.y
        });
      }
    }
    if (trap.overcharged && hitAny && onPayoff) onPayoff('boom', 'rig', trap.x, trap.y);

    // Chain-detonate adjacent traps after a brief 0.06s beat
    for (let i = 0; i < allTraps.length; i++) {
      const other = allTraps[i];
      if (other.id === trap.id || other.detonateTimer >= 0) continue;
      if (distBetween(trap.x, trap.y, other.x, other.y) <= radius + other.r + 6) {
        this.queueTrapDetonation(other, true, TRAP_CHAIN_DELAY);
      }
    }
  }

  // Persona shift needle handling:
  // - VON  -> orbiting Blade-Mantle (VON-ONLY spinning knives!)
  // - RIG  -> grounded Trick-Pin ricochet prisms for Bank-Shot combos!
  // - SNIP -> stationary Pin-Needles (stops orbiting immediately when leaving VON)
  handleNeedlesOnShift(needles, player, newPersonaId) {
    const active = needles.filter((n) => n.mode !== 'lance');
    if (active.length === 0) return 0;

    if (newPersonaId === 'von') {
      // Stand IN needles (<=30px) to wear Mantle; stand OFF them (>30px) to punch/impale lances!
      let wrapped = 0;
      active.forEach((n) => {
        if (distBetween(player.x, player.y, n.x, n.y) <= 30) {
          n.mode = 'mantle';
          n.life = 4.5;
          n.maxLife = 4.5;
          n.shieldCharges = 1;
          n.orbitRadius = 21;
          wrapped++;
        } else {
          n.mode = 'pin';
        }
      });
      if (wrapped > 0) {
        let idx = 0;
        for (let i = 0; i < active.length; i++) {
          if (active[i].mode === 'mantle') {
            active[i].orbitAngle = (idx / wrapped) * Math.PI * 2;
            idx++;
          }
        }
        this.j.floatText(player.x, player.y - 18, 'MANTLE!', '#ff3d9a', 0.68, { kind: 'word' });
        this.j.spark(player.x, player.y, '#ff3d9a', 7, 52, 0.24);
      }
      return wrapped;
    }

    if (newPersonaId === 'rig') {
      let dropped = 0;
      active.forEach((n) => {
        if (n.mode === 'mantle') {
          const a = (dropped / active.length) * Math.PI * 2 + 0.35;
          n.x = Math.max(24, Math.min(296, player.x + Math.cos(a) * 24));
          n.y = Math.max(42, Math.min(170, player.y + Math.sin(a) * 20));
          dropped++;
        }
        n.mode = 'prism';
        n.life = Math.max(n.life, 5.5);
        n.maxLife = 5.5;
        n.ricochetCharges = 2;
      });
      this.j.floatText(player.x, player.y - 18, 'TRICK-PINS!', '#5ee0a8', 0.68);
      this.j.spark(player.x, player.y, '#5ee0a8', 7, 52, 0.24);
      return active.length;
    }

    // SNIP: restore any mantle/prism back into stationary pin needles
    active.forEach((n) => {
      n.mode = 'pin';
      n.life = Math.max(n.life, 4.0);
    });
    return active.length;
  }

  // RIG Bank-Shot Ricochet: shooting a Trick-Pin prism chains across nearby prisms
  // and snaps straight into a Chip-Mine (BANK-BOOM!) or enemy (BANK-SHOT!)
  triggerBankShot(slug, hitNeedle, allNeedles, enemies, traps, onDamageEnemy, onPayoff = null) {
    const visited = new Set([hitNeedle.id]);
    const chain = [hitNeedle];
    hitNeedle.ricochetCharges = Math.max(0, (hitNeedle.ricochetCharges ?? 2) - 1);
    if (hitNeedle.ricochetCharges <= 0) hitNeedle.life = 0;

    // Hop to up to 2 other prism needles within 165px
    let cur = hitNeedle;
    for (let hop = 0; hop < 2; hop++) {
      let best = null;
      let bestD = 165;
      for (const n of allNeedles) {
        if (n.mode !== 'prism' || visited.has(n.id) || (n.ricochetCharges ?? 1) <= 0 || n.life <= 0) continue;
        const d = distBetween(cur.x, cur.y, n.x, n.y);
        if (d < bestD) { bestD = d; best = n; }
      }
      if (!best) break;
      visited.add(best.id);
      best.ricochetCharges = Math.max(0, (best.ricochetCharges ?? 2) - 1);
      if (best.ricochetCharges <= 0) best.life = 0;
      chain.push(best);
      cur = best;
    }

    // Draw incoming beam segment from slug entry + hop beams across prisms
    this.j.addBeam(slug.x, slug.y, chain[0].x, chain[0].y, '#5ee0a8', 0.16);
    for (let i = 0; i < chain.length - 1; i++) {
      this.j.addBeam(chain[i].x, chain[i].y, chain[i + 1].x, chain[i + 1].y, '#5ee0a8', 0.24);
      this.j.spark(chain[i + 1].x, chain[i + 1].y, '#a6ffe0', 4, 48, 0.2);
    }

    const extraHops = chain.length - 1;
    const end = chain[chain.length - 1];
    this.j.spark(hitNeedle.x, hitNeedle.y, '#5ee0a8', 6, 56, 0.22);
    this.sfx.ricochet(extraHops);

    // 1. Prioritize nearest armed Chip-Mine within 105px for a BANK-BOOM!
    let bestTrap = null;
    let bestTrapD = 105;
    for (const tr of traps) {
      if (tr.detonateTimer >= 0) continue;
      const d = distBetween(end.x, end.y, tr.x, tr.y);
      if (d < bestTrapD) { bestTrapD = d; bestTrap = tr; }
    }
    if (bestTrap) {
      this.j.addBeam(end.x, end.y, bestTrap.x, bestTrap.y, '#ffcb47', 0.26);
      this.j.floatText(bestTrap.x, bestTrap.y - 14, extraHops > 0 ? `BANK X${chain.length} BOOM!` : 'BANK-BOOM!', '#ffcb47', 0.72, { kind: 'word' });
      this.queueTrapDetonation(bestTrap, true, 0);
      if (onPayoff) onPayoff('bank', 'snip', end.x, end.y);
      this.j.bump(2.6, 0.024);
      return;
    }

    // 2. Otherwise snap straight to nearest enemy within 190px!
    let bestEnemy = null;
    let bestEnemyD = 190;
    for (const e of enemies) {
      const d = distBetween(end.x, end.y, e.x, e.y);
      if (d < bestEnemyD) { bestEnemyD = d; bestEnemy = e; }
    }
    if (bestEnemy) {
      const dmg = 12 + extraHops * 4;
      const a = angleBetween(end.x, end.y, bestEnemy.x, bestEnemy.y);
      this.j.addBeam(end.x, end.y, bestEnemy.x, bestEnemy.y, '#ffcb47', 0.24);
      onDamageEnemy(bestEnemy, dmg, Math.cos(a) * 95, Math.sin(a) * 95, {
        col: '#5ee0a8',
        crit: true,
        bleed: 1,
        dmgClass: 'payoff',
        payoff: 'bank',
        poise: 10,
        srcX: end.x,
        srcY: end.y
      });
      if (onPayoff) onPayoff('bank', 'snip', end.x, end.y);
      this.j.floatText(bestEnemy.x, bestEnemy.y - 19, extraHops > 0 ? `BANK X${chain.length}!` : 'BANK-SHOT!', '#5ee0a8', 0.68, { kind: 'word' });
      this.j.bump(2.4, 0.024);
      return;
    }

    // 3. Fallback exit flash so ricochet always reads visually
    const ex = end.x + Math.cos(slug.baseAngle) * 58;
    const ey = end.y + Math.sin(slug.baseAngle) * 58;
    this.j.addBeam(end.x, end.y, ex, ey, '#5ee0a8', 0.18);
  }

  // Cracking RIG's Loaded Die (natural stop OR VON FORCE punch for instant JACKPOT!)
  crackLoadedDie(die, forcedJackpot, enemies, slugs, traps, onDamageEnemy, onPayoff = null) {
    if (die.cracked) return false;
    die.cracked = true;
    const roll = forcedJackpot ? 6 : die.face;
    const baseA = die.lastAngle ?? 0;

    if (roll >= 5 || forcedJackpot) {
      this.j.addBurst('mineExplosion', die.x, die.y, 0.36, 1.0);
      this.j.addRing(die.x, die.y, 38, '#ffcb47', 0.3);
      this.j.floatText(die.x, die.y - 16, forcedJackpot ? 'FORCE JACKPOT!' : 'JACKPOT!', '#ffcb47', 0.85, { kind: 'word' });
      this.j.bump(3.6, 0.03);
      this.sfx.jackpot();
      if (onPayoff) onPayoff('jackpot', 'rig', die.x, die.y);
      for (const e of enemies) {
        if (distBetween(die.x, die.y, e.x, e.y) <= 42 + e.r) {
          const a = angleBetween(die.x, die.y, e.x, e.y);
          onDamageEnemy(e, 16, Math.cos(a) * 165, Math.sin(a) * 165, {
            col: '#ffcb47',
            crit: true,
            thrown: true,
            dmgClass: 'payoff',
            payoff: 'jackpot',
            poise: 15,
            tearPage: true,
            srcX: die.x,
            srcY: die.y
          });
        }
      }
      // Bonus 2 Hanging Slugs fanned around die's velocity + 1 Chip-Mine!
      for (const side of [-1, 1]) {
        const a = baseA + side * 0.55;
        slugs.push(makeSlug({
          x: die.x, y: die.y, vx: Math.cos(a) * 155, vy: Math.sin(a) * 155,
          team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.4
        }));
      }
      traps.push({
        id: die.id + 50000, tag: 'TRAP', x: die.x, y: die.y, vx: 0, vy: 0,
        r: 6.5, life: 8.5, armTimer: 0.25, detonateTimer: -1, overcharged: false
      });
      return true;
    }

    if (roll >= 3) {
      for (let i = -1; i <= 1; i++) {
        const a = baseA + i * 0.45;
        slugs.push(makeSlug({
          x: die.x, y: die.y, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165,
          team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.2
        }));
      }
      this.j.floatText(die.x, die.y - 12, `ROLL ${roll}: +3`, '#5ee0a8', 0.68, { kind: 'word' });
      this.sfx.card();
      return false;
    }

    traps.push({
      id: die.id + 50000, tag: 'TRAP', x: die.x, y: die.y, vx: 0, vy: 0,
      r: 6.5, life: 8.5, armTimer: 0.15, detonateTimer: -1, overcharged: false
    });
    this.j.floatText(die.x, die.y - 12, `ROLL ${roll}: MINE`, '#dfa43a', 0.62, { kind: 'word' });
    this.sfx.dice(2);
    return false;
  }
}
