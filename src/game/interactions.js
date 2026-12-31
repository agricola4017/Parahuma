import { angleBetween, circleHitsArc, distBetween } from '../engine/math.js';
import { pushPointOutOfBlocks } from '../engine/physics.js';
import { ARENA } from './world.js';
import { makeDie, makeSlug, makeTrap } from './entities.js';
import { getRelicLevel } from './relics.js';

export const MAX_SLICE_DEPTH = 2;
export const BOOST_SPEED = 420;
export const LANCE_SPEED = 460;
export const TRAP_BLAST_RADIUS = 36;
export const TRAP_CHAIN_DELAY = 0.06;

function INT_bridgeReady(relics, id) {
  return !!(relics && (relics.bridgeCd || 0) <= 0 && getRelicLevel(relics, id) >= 1);
}

/**
 * Implements Paraphrenia's 4-tag systemic physics rules:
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
    let boostedStaked = false;

    for (let i = 0; i < slugs.length; i++) {
      const s = slugs[i];
      if (s.isShrapnel || s.boosted || s.isSoloist || s.heavy) continue;
      if (!circleHitsArc(s.x, s.y, s.r + 3, ox, oy, arcAngle, arcRadius + 4, halfSpread)) continue;
      if (s.staked) boostedStaked = true;
      this.hyperBoostSlug(s, arcAngle, dmgMult, true);
      boosted++;
    }

    for (let i = 0; i < traps.length; i++) {
      const tr = traps[i];
      if (tr.detonateTimer >= 0) continue;
      if (!circleHitsArc(tr.x, tr.y, tr.r + 3, ox, oy, arcAngle, arcRadius + 2, halfSpread)) continue;
      tr.by = 'von';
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

    return { boosted, triggered, impaled, boostedStaked };
  }

  launchNeedleLance(needle, dirAngle, dmgMult = 1, silent = false) {
    needle.mode = 'lance';
    needle.vx = Math.cos(dirAngle) * LANCE_SPEED;
    needle.vy = Math.sin(dirAngle) * LANCE_SPEED;
    needle.angle = dirAngle;
    needle.spin = 0;
    needle.life = 1.25;
    needle.maxLife = 1.25;
    needle.dmg = Math.round(15 * dmgMult) + (needle.lanceBonusDmg || 0);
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

  tryBladeShatter(enemy, needles = [], relics = null, sourcePos = null) {
    let mantleNeedle = null;
    for (let i = 0; i < needles.length; i++) {
      const n = needles[i];
      if (n.mode === 'mantle' && n.life > 0) { mantleNeedle = n; break; }
    }
    if (enemy.bleedStacks <= 0 && !mantleNeedle) return 0;
    const bonus = Math.min(18, enemy.bleedStacks * 5 + (mantleNeedle ? 4 : 0));
    if (mantleNeedle) {
      if (!mantleNeedle.fromBridge && !mantleNeedle.noMantle && INT_bridgeReady(relics, 'coat_tails')) {
        const dir = sourcePos
          ? angleBetween(sourcePos.x, sourcePos.y, enemy.x, enemy.y)
          : (enemy.facing ?? 0) + Math.PI;
        const pt = pushPointOutOfBlocks(
          enemy.x + Math.cos(dir) * 26,
          enemy.y + Math.sin(dir) * 26,
          6,
          ARENA.bounds,
          ARENA.pillars
        );
        mantleNeedle.x = pt.x;
        mantleNeedle.y = pt.y;
        mantleNeedle.vx = 0;
        mantleNeedle.vy = 0;
        mantleNeedle.mode = 'pin';
        mantleNeedle.life = 3.0;
        mantleNeedle.maxLife = 3.0;
        mantleNeedle.noMantle = true;
        mantleNeedle.comped = true;
        mantleNeedle.fromBridge = true;
        mantleNeedle.shieldCharges = 0;
        mantleNeedle.zipUsed = false;
        relics.bridgeCd = 1.5;
        this.j.floatText(pt.x, pt.y - 10, 'COAT TAILS!', '#ffcb47', 0.58, { kind: 'word' });
        this.j.spark(pt.x, pt.y, '#ffcb47', 6, 48, 0.22);
      } else {
        mantleNeedle.life = 0;
      }
    }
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
    player.dashCharges = 1;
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
  cutFuseTraps(ox, oy, arcAngle, arcRadius, halfSpread, traps, relics = null, onCutFuse = null) {
    const lfLv = getRelicLevel(relics, 'long_fuse');
    let slid = 0;
    let lastX = ox;
    let lastY = oy;
    for (let i = 0; i < traps.length; i++) {
      const tr = traps[i];
      if (tr.detonateTimer >= 0) continue;
      if (!circleHitsArc(tr.x, tr.y, tr.r + 3, ox, oy, arcAngle, arcRadius + 3, halfSpread)) continue;
      tr.vx += Math.cos(arcAngle) * 195;
      tr.vy += Math.sin(arcAngle) * 195;
      tr.overcharged = true;
      tr.by = 'snip';
      if (lfLv >= 1) {
        tr.threadTimer = 1.2;
        tr.threadX = ox;
        tr.threadY = oy;
      }
      lastX = tr.x;
      lastY = tr.y;
      slid++;
      this.j.spark(tr.x, tr.y, '#ff3d9a', 6, 56, 0.22);
    }
    if (slid > 0) {
      this.j.floatText(lastX, lastY - 10, slid > 1 ? `CUT FUSE X${slid}!` : 'CUT FUSE!', '#ff3d9a', 0.56, { kind: 'word' });
      this.sfx.slice();
      if (onCutFuse) onCutFuse(slid);
    }
    return slid;
  }

  // BLADE arc (e.g., SNIP slash or Cross-Stitch) slicing SLUGs into bleed shrapnel fans!
  applyBladeArc(ox, oy, arcAngle, arcRadius, halfSpread, slugs, relics = null, { enemyShots = true, violet = false } = {}) {
    const pcLv = getRelicLevel(relics, 'paper_cut');
    const newSlugs = [];
    const removeIds = new Set();
    let slicedCount = 0;

    for (let i = 0; i < slugs.length; i++) {
      const s = slugs[i];
      if (s.isShrapnel || s.sliced >= MAX_SLICE_DEPTH || s.isSoloist) continue;
      // a tap only cuts our own rounds; turning theirs takes a charged swing, violet included
      if (s.team === 'e' ? (!enemyShots || (s.heavy && !violet)) : s.heavy) continue;
      if (!circleHitsArc(s.x, s.y, s.r + 3, ox, oy, arcAngle, arcRadius + 3, halfSpread)) continue;
      // A fresh homing shot can't be cut: the blade only knocks it away, and the sim loops it back.
      if (s.motion === 'homing' && !s.bounced && s.team === 'e') { s.team = 'p'; this.sfx.slice(); continue; }

      const isSuper = s.boosted || s.sliced >= 1;
      const pelletCount = isSuper ? 5 : 3;
      const spreadStep = isSuper ? 0.16 : 0.18;
      const half = (pelletCount - 1) * 0.5;
      const speed = isSuper ? 255 : 220;
      const seekBleed = pcLv >= 1 && s.team === 'p';
      const markOnHit = seekBleed && pcLv >= 2 && isSuper ? 3.0 : 0;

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
          life: seekBleed ? 0.9 : 0.72,
          sliced: MAX_SLICE_DEPTH, // shrapnel itself cannot recursively split
          bleedOnHit: 1,
          pierce: 1,
          isShrapnel: true,
          comped: !!s.comped,
          seekBleed,
          markOnHit
        }));
        if (s.sender) newSlugs[newSlugs.length - 1].returnId = s.id;
        if (s.team === 'p' && !s.comped && !s.countered) newSlugs[newSlugs.length - 1].potSetup = 'rig:shot';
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
  sliceSingleSlug(slug, dirAngle, outNewSlugs, relics = null) {
    if (slug.isShrapnel || slug.sliced >= MAX_SLICE_DEPTH) return false;
    const pcLv = getRelicLevel(relics, 'paper_cut');
    const isSuper = slug.boosted || slug.sliced >= 1;
    const seekBleed = pcLv >= 1 && slug.team === 'p';
    const markOnHit = seekBleed && pcLv >= 2 && isSuper ? 3.0 : 0;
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
        life: seekBleed ? 0.9 : 0.65,
        sliced: MAX_SLICE_DEPTH,
        bleedOnHit: 1,
        pierce: 1,
        isShrapnel: true,
        comped: !!slug.comped,
        seekBleed,
        markOnHit
      }));
      if (slug.sender) outNewSlugs[outNewSlugs.length - 1].returnId = slug.id;
      if (slug.team === 'p' && !slug.comped && !slug.countered) outNewSlugs[outNewSlugs.length - 1].potSetup = 'rig:shot';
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

  detonateTrap(trap, enemies, allTraps, onDamageEnemy, onPayoff = null, relics = null, slugs = null) {
    const sdLv = getRelicLevel(relics, 'stacked_deck');
    const dmg = (trap.overcharged ? 18 : 9) + (sdLv >= 2 ? 2 : 0);
    const radius = (trap.overcharged ? TRAP_BLAST_RADIUS : 26) + (sdLv >= 1 ? 6 : 0);
    const kb = trap.overcharged ? 195 : 110;
    const col = trap.overcharged ? '#ffcb47' : '#e8432e';
    const clLv = getRelicLevel(relics, 'chain_letter');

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
        // a mine someone set off counts for them as well as for RIG, who laid it
        const by = !trap.by ? {} : { move: trap.by === 'snip' ? 'snip:fuse' : 'von:boom', setup: trap.fromBridge || trap.comped ? null : 'rig:mine' };
        onDamageEnemy(e, dmg, Math.cos(a) * kb, Math.sin(a) * kb, {
          ...by,
          bank: trap.by === 'von' && clLv >= 1,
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
    if (trap.overcharged && hitAny && onPayoff) onPayoff('boom', 'rig', { comped: !!trap.comped });

    // Refund Window bridge relic: overcharged blasts convert up to 3 enemy bullets into hovering slugs
    if (trap.overcharged && !trap.fromBridge && INT_bridgeReady(relics, 'refund_window') && slugs) {
      let converted = 0;
      for (let i = 0; i < slugs.length && converted < 3; i++) {
        const s = slugs[i];
        if (s.life <= 0 || s.team !== 'e' || s.isSoloist || s.heavy) continue;
        if (distBetween(trap.x, trap.y, s.x, s.y) > 52) continue;
        s.team = 'p';
        s.hanging = true;
        s.hangPhase = 'hover';
        s.hangTimer = 2.0;
        s.life = 3.4;
        s.maxLife = 3.4;
        s.vx = 0;
        s.vy = 0;
        s.col = '#5ee0a8';
        s.dmg = 6;
        s.comped = true;
        s.fromBridge = true;
        s.isCurtain = false;
        if (s.hitIds) s.hitIds.clear();
        this.j.spark(s.x, s.y, '#ffcb47', 4, 42, 0.2);
        converted++;
      }
      if (converted > 0) {
        relics.bridgeCd = 1.5;
        this.j.floatText(trap.x, trap.y - 20, 'REFUND!', '#ffcb47', 0.62, { kind: 'word' });
      }
    }

    // Cash on Delivery Lv.2: chained blasts leave a hovering slug and shove nearby mines
    if (!trap.comped && (trap.chainDepth || 0) >= 1 && clLv >= 2 && slugs) {
      const pt = pushPointOutOfBlocks(trap.x, trap.y, 6, ARENA.bounds, ARENA.pillars);
      const sl = makeSlug({
        x: pt.x, y: pt.y, vx: 6, vy: 0, team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.4, comped: true
      });
      sl.hangPhase = 'hover';
      sl.hangTimer = 1.8;
      slugs.push(sl);
      if (enemies.length > 0) {
        for (let i = 0; i < allTraps.length; i++) {
          const m = allTraps[i];
          if (m.id === trap.id || m.detonateTimer >= 0) continue;
          if (distBetween(trap.x, trap.y, m.x, m.y) > 68) continue;
          let near = enemies[0];
          let bestD = distBetween(m.x, m.y, near.x, near.y);
          for (let j = 1; j < enemies.length; j++) {
            const d = distBetween(m.x, m.y, enemies[j].x, enemies[j].y);
            if (d < bestD) { bestD = d; near = enemies[j]; }
          }
          const a = angleBetween(m.x, m.y, near.x, near.y);
          m.vx += Math.cos(a) * 145;
          m.vy += Math.sin(a) * 145;
        }
      }
    }

    // Chain-detonate adjacent traps after a brief 0.06s beat
    for (let i = 0; i < allTraps.length; i++) {
      const other = allTraps[i];
      if (other.id === trap.id || other.detonateTimer >= 0) continue;
      if (distBetween(trap.x, trap.y, other.x, other.y) <= radius + other.r + 6) {
        other.chainDepth = (trap.chainDepth || 0) + 1;
      other.by = trap.by;
        this.queueTrapDetonation(other, true, TRAP_CHAIN_DELAY);
      }
    }
  }

  // Persona shift needle handling:
  // - VON  -> orbiting Blade-Mantle (VON-ONLY spinning knives within 30px!)
  // - RIG  -> grounded Trick-Pin ricochet prisms for Bank-Shot combos!
  // - SNIP -> stationary Pin-Needles (Coat Check flings worn needles 60px along aim!)
  handleNeedlesOnShift(needles, player, newPersonaId, relics = null, enemies = [], slugs = [], allowMantle = true, allowPrism = true) {
    const active = needles.filter((n) => n.mode !== 'lance');
    if (active.length === 0) return 0;

    if (newPersonaId === 'von') {
      if (!allowMantle) {
        active.forEach((n) => {
          n.mode = 'pin';
        });
        return 0;
      }
      let wrapped = 0;
      active.forEach((n) => {
        if (!n.noMantle && distBetween(player.x, player.y, n.x, n.y) <= 30) {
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

    const coatLv = getRelicLevel(relics, 'coat_check');
    let flungIdx = 0;
    let prismCount = 0;
    const mantleCount = active.filter((n) => n.mode === 'mantle').length;
    active.forEach((n) => {
      if (n.mode === 'mantle') {
        if (coatLv >= 1) {
          const spread = mantleCount > 1 ? (flungIdx - (mantleCount - 1) * 0.5) * 0.34 : 0;
          const a = player.aim + spread;
          const rawX = player.x + Math.cos(a) * 60;
          const rawY = player.y + Math.sin(a) * 60;
          const pt = pushPointOutOfBlocks(rawX, rawY, 8, ARENA.bounds, ARENA.pillars);
          if (coatLv >= 2) {
            for (const e of enemies) {
              if (distBetween(pt.x, pt.y, e.x, e.y) <= 22 + e.r) {
                e.bleedStacks = Math.min(5, e.bleedStacks + 1);
                e.bleedTimer = Math.max(e.bleedTimer, e.isBoss ? 6.0 : 3.2);
              }
            }
            for (const sl of slugs) {
              if (sl.team === 'p' && !sl.isShrapnel && distBetween(pt.x, pt.y, sl.x, sl.y) <= 48) {
                const ta = angleBetween(sl.x, sl.y, pt.x, pt.y);
                sl.vx = Math.cos(ta) * 55;
                sl.vy = Math.sin(ta) * 55;
              }
            }
          }
          n.x = pt.x;
          n.y = pt.y;
          this.j.addBeam(player.x, player.y, pt.x, pt.y, '#dfa43a', 0.14);
          this.j.spark(pt.x, pt.y, '#dfa43a', 5, 42, 0.2);
        } else if (newPersonaId === 'rig') {
          const a = (flungIdx / Math.max(1, mantleCount)) * Math.PI * 2 + 0.35;
          const pt = pushPointOutOfBlocks(player.x + Math.cos(a) * 24, player.y + Math.sin(a) * 20, 8, ARENA.bounds, ARENA.pillars);
          n.x = pt.x;
          n.y = pt.y;
        }
        flungIdx++;
      }
      if (newPersonaId === 'rig' && allowPrism) {
        if (n.noPrism) {
          n.mode = 'pin';
        } else {
          n.mode = 'prism';
          n.life = Math.max(n.life, 5.5);
          n.maxLife = 5.5;
          n.ricochetCharges = 2;
          prismCount++;
        }
      } else {
        n.mode = 'pin';
        n.life = Math.max(n.life, 4.0);
      }
    });

    if (newPersonaId === 'rig' && !allowPrism) {
      if (coatLv >= 1 && flungIdx > 0) {
        this.j.floatText(player.x, player.y - 18, 'COAT CHECK!', '#dfa43a', 0.6, { kind: 'word' });
      }
      return 0;
    }

    if (newPersonaId === 'rig' && prismCount > 0) {
      this.j.floatText(player.x, player.y - 18, 'TRICK-PINS!', '#5ee0a8', 0.68, { kind: 'word' });
      this.j.spark(player.x, player.y, '#5ee0a8', 7, 52, 0.24);
    } else if (coatLv >= 1 && flungIdx > 0) {
      this.j.floatText(player.x, player.y - 18, 'COAT CHECK!', '#dfa43a', 0.6, { kind: 'word' });
    }
    return active.length;
  }

  // RIG Bank-Shot Ricochet: shooting a Trick-Pin prism chains across nearby prisms
  // and snaps straight into a Chip-Mine (BANK-BOOM!) or enemy (BANK-SHOT!)
  triggerBankShot(slug, hitNeedle, allNeedles, enemies, traps, onDamageEnemy, onPayoff = null, relics = null, slugs = null, dice = null) {
    const heLv = getRelicLevel(relics, 'house_edge');
    const mdLv = getRelicLevel(relics, 'marked_deck');
    const hopRange = 165 + (heLv >= 2 ? 35 : 0);
    const visited = new Set([hitNeedle.id]);
    const chain = [hitNeedle];
    const spendPrism = (n) => {
      n.ricochetCharges = Math.max(0, (n.ricochetCharges ?? 2) - 1);
      if (n.ricochetCharges <= 0) {
        if (!n.fromBridge && !n.noPrism && INT_bridgeReady(relics, 'lost_property')) {
          n.mode = 'pin';
          n.life = 2.5;
          n.maxLife = 2.5;
          n.noPrism = true;
          n.comped = true;
          n.fromBridge = true;
          relics.bridgeCd = 1.5;
          this.j.floatText(n.x, n.y - 11, 'LOST PROP!', '#ffcb47', 0.58, { kind: 'word' });
          this.j.spark(n.x, n.y, '#ffcb47', 6, 48, 0.22);
        } else {
          n.life = 0;
        }
      }
    };
    spendPrism(hitNeedle);

    let cur = hitNeedle;
    for (let hop = 0; hop < 2; hop++) {
      let best = null;
      let bestD = hopRange;
      for (const n of allNeedles) {
        if (n.mode !== 'prism' || visited.has(n.id) || (n.ricochetCharges ?? 1) <= 0 || n.life <= 0) continue;
        const d = distBetween(cur.x, cur.y, n.x, n.y);
        if (d < bestD) { bestD = d; best = n; }
      }
      if (!best) break;
      visited.add(best.id);
      spendPrism(best);
      chain.push(best);
      cur = best;
    }

    this.j.addBeam(slug.x, slug.y, chain[0].x, chain[0].y, '#5ee0a8', 0.16);
    for (let i = 0; i < chain.length - 1; i++) {
      this.j.addBeam(chain[i].x, chain[i].y, chain[i + 1].x, chain[i + 1].y, '#5ee0a8', 0.24);
      this.j.spark(chain[i + 1].x, chain[i + 1].y, '#a6ffe0', 4, 48, 0.2);
    }

    const extraHops = chain.length - 1;
    const end = chain[chain.length - 1];
    const isComped = !!(slug.comped || hitNeedle.comped);
    this.j.spark(hitNeedle.x, hitNeedle.y, '#5ee0a8', 6, 56, 0.22);
    this.sfx.ricochet(extraHops);

    let markedTarget = null;
    if (mdLv >= 1) {
      let bestMarkedD = Infinity;
      for (const e of enemies) {
        if ((e.hp <= 0 && !e.isDummy) || !(e.cardMarkedTimer > 0)) continue;
        const d = distBetween(end.x, end.y, e.x, e.y);
        if (d < bestMarkedD) { bestMarkedD = d; markedTarget = e; }
      }
    }

    if (!markedTarget) {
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
        if (onPayoff) onPayoff('bank', 'snip', { comped: isComped });
        this.j.bump(2.6, 0.024);
        return;
      }
    }

    if (INT_bridgeReady(relics, 'side_bet') && dice) {
      let bestDie = null;
      let bestDieD = Infinity;
      for (let i = 0; i < dice.length; i++) {
        const die = dice[i];
        if (!die.set) continue;
        if (die.cracked) continue;
        const d = distBetween(end.x, end.y, die.x, die.y);
        if (d <= 175 && d < bestDieD) { bestDieD = d; bestDie = die; }
      }
      if (bestDie) {
        this.j.addBeam(end.x, end.y, bestDie.x, bestDie.y, '#ffcb47', 0.26);
        bestDie.sideBetTrigger = true;
        relics.bridgeCd = 1.5;
        this.j.floatText(bestDie.x, bestDie.y - 14, 'SIDE BET!', '#ffcb47', 0.68, { kind: 'word' });
        if (onPayoff) onPayoff('bank', 'snip', { comped: true });
        this.j.bump(2.6, 0.024);
        return;
      }
    }

    let bestEnemy = markedTarget;
    if (!bestEnemy) {
      let bestEnemyD = 190;
      for (const e of enemies) {
        const d = distBetween(end.x, end.y, e.x, e.y);
        if (d < bestEnemyD) { bestEnemyD = d; bestEnemy = e; }
      }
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
      // House Edge relic: spawn 1 hovering slug beside the hit enemy (cannot bank again!)
      if (!isComped && heLv >= 1 && slugs) {
        const pt = pushPointOutOfBlocks(bestEnemy.x - Math.cos(a) * 16, bestEnemy.y - Math.sin(a) * 16, 6, ARENA.bounds, ARENA.pillars);
        const drop = makeSlug({
          x: pt.x, y: pt.y, vx: 6, vy: 0, team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.4, noBank: true, comped: true
        });
        drop.hangPhase = 'hover';
        drop.hangTimer = 1.9;
        slugs.push(drop);
      }
      if (onPayoff) onPayoff('bank', 'snip', { comped: isComped });
      this.j.floatText(bestEnemy.x, bestEnemy.y - 19, extraHops > 0 ? `BANK X${chain.length}!` : 'BANK-SHOT!', '#5ee0a8', 0.68, { kind: 'word' });
      this.j.bump(2.4, 0.024);
      return;
    }

    const ex = end.x + Math.cos(slug.baseAngle) * 58;
    const ey = end.y + Math.sin(slug.baseAngle) * 58;
    this.j.addBeam(end.x, end.y, ex, ey, '#5ee0a8', 0.18);
  }

  // Split the Pot relic: SNIP slashing a Loaded Die splits it ONCE into 2 dice (shared refund!)
  splitLoadedDice(ox, oy, arcAngle, arcRadius, halfSpread, dice, relics) {
    const spLv = getRelicLevel(relics, 'split_pot');
    if (spLv < 1) return 0;
    let splits = 0;
    const added = [];
    for (let i = dice.length - 1; i >= 0; i--) {
      const die = dice[i];
      if (die.cracked || die.isSplit || !die.set) continue;
      if (!circleHitsArc(die.x, die.y, die.r + 4, ox, oy, arcAngle, arcRadius + 4, halfSpread)) continue;
      const key = `split_${die.id}`;
      const minFace = spLv >= 2 ? 4 : 1;
      for (let k = 0; k < 2; k++) {
        const a = arcAngle + (k === 0 ? -0.42 : 0.42);
        const f = minFace + Math.floor(Math.random() * (7 - minFace));
        added.push({ set: true, ...makeDie({
          x: die.x, y: die.y,
          vx: Math.cos(a) * 165, vy: Math.sin(a) * 165,
          life: 3.2, face: f, isSplit: true, sharedPayoffKey: key, noMine: k === 1, comped: k === 1 || !!die.comped
        }) });
      }
      dice.splice(i, 1);
      splits++;
      this.j.spark(die.x, die.y, '#ff3d9a', 8, 65, 0.25);
      this.j.floatText(die.x, die.y - 12, 'SPLIT!', '#ff3d9a', 0.56, { kind: 'word' });
      this.sfx.slice();
    }
    for (let i = 0; i < added.length; i++) dice.push(added[i]);
    return splits;
  }

  // Cracking RIG's Loaded Die (natural stop OR VON FORCE punch for instant JACKPOT!)
  crackLoadedDie(die, forcedJackpot, enemies, slugs, traps, onDamageEnemy, onPayoff = null, sharedSeen = null, player = null, relics = null) {
    if (die.cracked) return false;
    die.cracked = true;
    const roll = forcedJackpot ? 6 : die.face;
    const baseA = die.lastAngle ?? 0;
    const dmg = die.isSplit ? 10 : 16;
    const hrLv = getRelicLevel(relics, 'high_roller');

    if (roll >= 5 || forcedJackpot) {
      this.j.addBurst('mineExplosion', die.x, die.y, 0.36, 1.0);
      this.j.addRing(die.x, die.y, 38, '#ffcb47', 0.3);
      this.j.floatText(die.x, die.y - 16, forcedJackpot ? 'FORCE JACKPOT!' : 'JACKPOT!', '#ffcb47', 0.85, { kind: 'word' });
      this.j.bump(3.6, 0.03);
      this.sfx.jackpot();
      let hitAny = false;
      for (const e of enemies) {
        if (distBetween(die.x, die.y, e.x, e.y) <= 42 + e.r) {
          hitAny = true;
          const a = angleBetween(die.x, die.y, e.x, e.y);
          onDamageEnemy(e, dmg, Math.cos(a) * 165, Math.sin(a) * 165, {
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
      // Hit-only payoff & deduplicate split pair refunds
      const alreadyCredited = die.sharedPayoffKey && sharedSeen && sharedSeen.has(die.sharedPayoffKey);
      if (hitAny && onPayoff && !alreadyCredited) {
        if (die.sharedPayoffKey && sharedSeen) sharedSeen.add(die.sharedPayoffKey);
        onPayoff('jackpot', 'rig', { comped: !!die.comped });
      }
      const returnToPlayer = hrLv >= 2 && die.highRoller && player;
      const slugBaseA = returnToPlayer ? angleBetween(die.x, die.y, player.x, player.y) : baseA;
      const slugSpread = returnToPlayer ? 0.18 : 0.55;
      for (const side of [-1, 1]) {
        const a = slugBaseA + side * slugSpread;
        slugs.push(makeSlug({
          x: die.x, y: die.y, vx: Math.cos(a) * 155, vy: Math.sin(a) * 155,
          team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.4, comped: !!die.comped
        }));
      }
      if (!die.noMine) {
        traps.push(makeTrap({
          x: die.x, y: die.y, life: 8.5, armTimer: 0.25, comped: !!die.comped
        }));
      }
      return true;
    }

    if (roll >= 3) {
      for (let i = -1; i <= 1; i++) {
        const a = baseA + i * 0.45;
        slugs.push(makeSlug({
          x: die.x, y: die.y, vx: Math.cos(a) * 165, vy: Math.sin(a) * 165,
          team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.2, comped: !!die.comped
        }));
      }
      this.j.floatText(die.x, die.y - 12, `ROLL ${roll}: +3`, '#5ee0a8', 0.68, { kind: 'word' });
      this.sfx.card();
      return false;
    }

    if (!die.noMine) {
      traps.push(makeTrap({
        x: die.x, y: die.y, life: 8.5, armTimer: 0.15, comped: !!die.comped
      }));
    }
    this.j.floatText(die.x, die.y - 12, `ROLL ${roll}: MINE`, '#dfa43a', 0.62, { kind: 'word' });
    this.sfx.dice(2);
    return false;
  }
}
