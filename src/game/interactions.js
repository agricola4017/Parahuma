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
 * TRAP + (FORCE | Boosted SLUG | Flying Enemy) -> Overcharged chain detonation (18!)
 * Active BLADE Needles on Persona Shift -> Orbiting Blade-Mantle (4.5s, bleed + shred 1 weak bullet)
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
      this.hyperBoostSlug(s, arcAngle, dmgMult);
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
      if (n.mode !== 'pin') continue;
      if (!circleHitsArc(n.x, n.y, n.r + 4, ox, oy, arcAngle, arcRadius + 4, halfSpread)) continue;
      this.launchNeedleLance(n, arcAngle, dmgMult);
      impaled++;
    }

    return { boosted, triggered, impaled };
  }

  launchNeedleLance(needle, dirAngle, dmgMult = 1) {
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

    this.j.spark(needle.x, needle.y, '#ff3d9a', 8, 86, 0.28);
    this.j.spark(needle.x, needle.y, '#ffcb47', 6, 72, 0.24);
    this.j.floatText(needle.x, needle.y - 10, 'IMPALE!', '#ff3d9a', 0.65);
    this.j.bump(3.4, 0.05);
    this.sfx.boost();
    this.sfx.slice();
  }

  tryBladeShatter(enemy, mantleCount) {
    if (enemy.bleedStacks <= 0 && mantleCount <= 0) return 0;
    const bonus = Math.min(18, enemy.bleedStacks * 5 + (mantleCount > 0 ? 4 : 0));
    enemy.bleedStacks = 0;
    enemy.bleedTimer = 0;

    this.j.addRing(enemy.x, enemy.y, 24, '#ff3d9a', 0.24);
    this.j.addBurst('shatterBurst', enemy.x, enemy.y, 0.34, 1);
    this.j.spark(enemy.x, enemy.y, '#ff3d9a', 11, 95, 0.34);
    this.j.spark(enemy.x, enemy.y, '#f2e5c6', 7, 82, 0.26);
    this.j.floatText(enemy.x, enemy.y - 17, `SHATTER! +${bonus}`, '#ff3d9a', 0.78);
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

  hyperBoostSlug(slug, dirAngle, dmgMult = 1) {
    slug.team = 'p';
    slug.hanging = false;
    slug.hangPhase = 'none';
    slug.boosted = true;
    slug.explosive = true;
    slug.dmg = Math.round(16 * dmgMult);
    slug.pierce = 3;
    slug.r = 4.5;
    slug.col = '#ffcb47';
    slug.life = Math.max(slug.life, 1.3);
    slug.hitIds.clear();
    slug.vx = Math.cos(dirAngle) * BOOST_SPEED;
    slug.vy = Math.sin(dirAngle) * BOOST_SPEED;
    slug.baseAngle = dirAngle;

    this.j.spark(slug.x, slug.y, '#dfa43a', 9, 86, 0.28);
    this.j.spark(slug.x, slug.y, '#f2e5c6', 4, 65, 0.2);
    this.j.floatText(slug.x, slug.y - 10, 'BOOST!', '#ffcb47', 0.62);
    this.j.bump(3.2, 0.048);
    this.sfx.boost();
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

      const nextDepth = s.sliced + 1;
      const pelletCount = nextDepth >= 2 ? 5 : 3;
      const spreadStep = nextDepth >= 2 ? 0.16 : 0.18;
      const half = (pelletCount - 1) * 0.5;
      const speed = nextDepth >= 2 ? 255 : 220;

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
      this.j.floatText(s.x, s.y - 10, nextDepth >= 2 ? 'SHRED X5!' : 'SLICE X3!', '#ff3d9a', 0.58);
      this.j.bump(2.1, 0.032);
      this.sfx.slice();
    }

    return { newSlugs, removeIds, slicedCount };
  }

  // Hovering blade needle touches a slug
  sliceSingleSlug(slug, dirAngle, outNewSlugs) {
    if (slug.isShrapnel || slug.sliced >= MAX_SLICE_DEPTH) return false;
    const count = slug.sliced >= 1 ? 5 : 3;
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
    this.j.floatText(slug.x, slug.y - 9, 'SLICE!', '#ff3d9a', 0.48);
    this.sfx.slice();
    return true;
  }

  queueTrapDetonation(trap, overcharged, delaySec = TRAP_CHAIN_DELAY) {
    trap.overcharged = trap.overcharged || overcharged;
    if (trap.detonateTimer < 0 || delaySec < trap.detonateTimer) {
      trap.detonateTimer = delaySec;
    }
  }

  detonateTrap(trap, enemies, allTraps, onDamageEnemy) {
    const dmg = trap.overcharged ? 18 : 9;
    const radius = trap.overcharged ? TRAP_BLAST_RADIUS : 26;
    const kb = trap.overcharged ? 195 : 110;
    const col = trap.overcharged ? '#ffcb47' : '#e8432e';

    this.j.addRing(trap.x, trap.y, radius, col, 0.28);
    this.j.addBurst('mineExplosion', trap.x, trap.y, trap.overcharged ? 0.38 : 0.3, trap.overcharged ? 1.15 : 0.85);
    this.j.spark(trap.x, trap.y, col, trap.overcharged ? 16 : 9, trap.overcharged ? 105 : 65, 0.34);
    this.j.spark(trap.x, trap.y, '#f2e5c6', 6, 75, 0.24);
    this.j.floatText(trap.x, trap.y - 12, trap.overcharged ? '18! BOOM!' : '9', col, 0.72);
    this.j.bump(trap.overcharged ? 4.4 : 2.2, trap.overcharged ? 0.055 : 0.02);
    this.sfx.mine();

    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      const d = distBetween(trap.x, trap.y, e.x, e.y);
      if (d <= radius + e.r) {
        const a = angleBetween(trap.x, trap.y, e.x, e.y);
        onDamageEnemy(e, dmg, Math.cos(a) * kb, Math.sin(a) * kb, {
          col,
          crit: trap.overcharged,
          thrown: trap.overcharged,
          stun: trap.overcharged ? 0.45 : 0.2
        });
      }
    }

    // Chain-detonate adjacent traps after a brief 0.06s beat
    for (let i = 0; i < allTraps.length; i++) {
      const other = allTraps[i];
      if (other.id === trap.id || other.detonateTimer >= 0) continue;
      if (distBetween(trap.x, trap.y, other.x, other.y) <= radius + other.r + 6) {
        this.queueTrapDetonation(other, true, TRAP_CHAIN_DELAY);
      }
    }
  }

  // On Persona Shift: convert pinned BLADE needles into an orbiting Blade-Mantle! (leave flying lances alone)
  convertNeedlesToMantle(needles, player) {
    let count = 0;
    for (let i = 0; i < needles.length; i++) {
      const n = needles[i];
      if (n.mode === 'lance') continue;
      n.mode = 'mantle';
      n.life = 4.5;
      n.maxLife = 4.5;
      n.shieldCharges = 1;
      n.orbitAngle = (count / Math.max(1, needles.length)) * Math.PI * 2;
      n.orbitRadius = 21;
      count++;
    }
    if (count > 0) {
      this.j.floatText(player.x, player.y - 18, 'MANTLE!', '#ff3d9a', 0.68);
      this.j.spark(player.x, player.y, '#ff3d9a', 8, 55, 0.25);
    }
    return count;
  }
}
