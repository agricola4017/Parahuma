import { angleBetween, distBetween } from '../engine/math.js';
import { ARENA } from './world.js';
import { makeEnemy, makeSlug } from './entities.js';

const MC_MARKS = [
  [84, 62],
  [236, 62],
  [236, 142],
  [84, 142]
];

function mcAdvanceMark(boss) {
  boss.markIdx = boss.nextMarkIdx;
  const n = boss.marks.length;
  boss.nextMarkIdx = ((boss.markIdx + boss.markDir) % n + n) % n;
}

function mcPickOpenSlots(slotCount, gapCount) {
  const open = new Set();
  const base = Math.floor(Math.random() * Math.max(1, slotCount - gapCount));
  for (let g = 0; g < gapCount; g++) open.add((base + g) % slotCount);
  return open;
}

function mcSpawnEastWall(sim, openSet, speed) {
  const b = ARENA.bounds;
  const slots = 9;
  const stepY = b.h / (slots + 1);
  for (let i = 0; i < slots; i++) {
    if (openSet.has(i)) continue;
    const y = b.y + stepY * (i + 1);
    sim.slugs.push(makeSlug({
      x: b.x + b.w - 8,
      y,
      vx: -speed,
      vy: 0,
      team: 'e',
      dmg: 1,
      col: '#e8432e',
      life: 4.5,
      isCurtain: true,
      heavy: i % 2 === 0
    }));
  }
  sim.sfx.shot();
}

function mcSpawnNorthWall(sim, openSet, speed) {
  const b = ARENA.bounds;
  const slots = 19;
  const stepX = b.w / (slots + 1);
  for (let i = 0; i < slots; i++) {
    if (openSet.has(i)) continue;
    const x = b.x + stepX * (i + 1);
    sim.slugs.push(makeSlug({
      x,
      y: b.y + 8,
      vx: 0,
      vy: speed,
      team: 'e',
      dmg: 1,
      col: '#e8432e',
      life: 3.6,
      isCurtain: true,
      heavy: i % 2 === 0
    }));
  }
  sim.sfx.shot();
}

function mcEnsureStuntDouble(sim) {
  let alive = 0;
  for (let i = 0; i < sim.enemies.length; i++) {
    if (sim.enemies[i].kind === 'understudy') alive++;
  }
  if (alive >= 1) return;
  sim.enemies.push(makeEnemy('understudy', 160, 102));
  sim.j.spark(160, 102, '#ff3d9a', 6, 48, 0.24);
}

function mcPutOffBook(boss, sim, label = 'OFF BOOK!') {
  boss.cards = 0;
  boss.offBookCd = 0.85;
  boss.isSliding = false;
  boss.danmakuActive = false;
  boss.spellTitle = null;
  boss.exposedTimer = 3.0;
  boss.cardsRegenTimer = 3.0;
  boss.state = 'exposed';
  boss.stateTimer = 3.0;
  boss.telegraph = null;
  boss.vx = 0;
  boss.vy = 0;
  sim.j.spark(boss.x, boss.y, '#ffcb47', 14, 88, 0.34);
  sim.j.addRing(boss.x, boss.y, 38, '#5ee0a8', 0.3);
  sim.j.floatText(boss.x, boss.y - 22, label, '#ffcb47', 0.9, { kind: 'word' });
  sim.sfx.bossBreak();
}

export function makeMissCue() {
  return {
    id: 9002,
    kind: 'boss',
    bossId: 'misscue',
    name: 'MISS CUE',
    victoryTitle: 'SHOW STOPPED!',
    isBoss: true,
    isDummy: false,
    x: MC_MARKS[1][0],
    y: MC_MARKS[1][1],
    vx: 0,
    vy: 0,
    r: 10,
    hp: 1000,
    maxHp: 1000,
    phase2Hp: 340,
    poise: 120,
    maxPoise: 120,
    poiseRegenDelay: 0,
    lastPayoffKind: null,
    hasDerivative: false,
    phase: 1,
    phase2Triggered: false,
    marks: MC_MARKS,
    markIdx: 1,
    nextMarkIdx: 2,
    markDir: 1,
    cards: 3,
    maxCards: 3,
    cardCd: 0,
    offBookCd: 0,
    cardsRegenTimer: 0,
    isSliding: false,
    slideTx: MC_MARKS[2][0],
    slideTy: MC_MARKS[2][1],
    danmakuActive: false,
    spellTitle: null,
    spiralAngle: 0,
    spiralTimer: 0,
    soloistFired: false,
    soloistCount: 0,
    facing: Math.PI,
    state: 'mark_idle',
    stateTimer: 1.1,
    cycleStep: 0,
    subCount: 0,
    subTimer: 0,
    openSlots: new Set(),
    openSlotsNorth: new Set(),
    dashChainLeft: 0,
    dashLeg: 0,
    dashMidX: 160,
    dashMidY: 102,
    suctionEaten: 0,
    invulnTimer: 0,
    exposedTimer: 0,
    telegraph: null,
    attackHit: false,
    stunTimer: 0,
    flash: 0,
    bleedStacks: 0,
    bleedTimer: 0,
    bleedTick: 0.65,
    splatCd: 0,
    pinTimer: 0,
    pinX: MC_MARKS[1][0],
    pinY: MC_MARKS[1][1],
    impaledByLance: false,
    isThrown: false,
    thrownTimer: 0,
    hitByBowling: new Set(),
    kbMult: 0.25,
    carveCd: 0,
    volleyTimer: 0,
    volleyHits: 0,
    cardMarkedTimer: 0,
    lockTurnTimer: 0
  };
}

export function tryMissCueCardDodge(boss, payoffKind, sim, opts = {}) {
  if (boss.bossId !== 'misscue') return 'hit';

  // Mine her slide route! Overcharged BOOM mid-slide empties all Cue Cards -> OFF BOOK!
  if (boss.isSliding && payoffKind === 'boom' && (boss.offBookCd || 0) <= 0) {
    mcPutOffBook(boss, sim, 'OFF BOOK!');
    return 'hit';
  }

  // Cannot be dodged or off-booked during CURTAIN CALL except by Soloist Parry!
  if (boss.state === 'spiral_fire' && boss.danmakuActive) {
    return 'spell_armor';
  }

  if (boss.cards > 0 && boss.stunTimer <= 0 && boss.exposedTimer <= 0 && !boss.isSliding) {
    const canDodge = opts.spendsCueCard ||
      payoffKind === 'boost' ||
      payoffKind === 'impale' ||
      payoffKind === 'slice' ||
      payoffKind === 'counter';

    if (canDodge) {
      if (boss.cardCd <= 0) {
        boss.cards--;
        boss.cardCd = 0.6;
        if (boss.phase === 2) boss.markDir = -boss.markDir;
        const target = boss.marks[boss.nextMarkIdx];
        boss.slideTx = target[0];
        boss.slideTy = target[1];
        boss.isSliding = true;
        boss.danmakuActive = false;
        boss.spellTitle = null;
        boss.state = 'card_slide';
        boss.stateTimer = 1.0;
        boss.telegraph = null;
        sim.j.spark(boss.x, boss.y, '#5ee0a8', 7, 56, 0.22);
        sim.j.floatText(boss.x, boss.y - 18, opts.spendsCueCard ? 'CARD SNATCHED!' : 'DODGED!', '#5ee0a8', 0.56, { kind: 'word' });
        sim.sfx.dash(1);
      }
      return 'dodged';
    }

    if (payoffKind === 'boom') {
      if (boss.cardCd <= 0) {
        boss.cards = Math.max(0, boss.cards - 1);
        boss.cardCd = 0.6;
        if (boss.cards === 0) boss.cardsRegenTimer = 3.0;
        sim.j.floatText(boss.x, boss.y - 18, 'CARD SINGED!', '#ffcb47', 0.58, { kind: 'word' });
      }
      return 'card_armored';
    }

    if (payoffKind === 'bank') return 'half_bank';
  }

  return 'hit';
}

export function triggerMissCuePhase2(boss, sim) {
  boss.hp = boss.phase2Hp;
  boss.phase = 2;
  boss.phase2Triggered = true;
  boss.invulnTimer = 1.5;
  boss.poise = boss.maxPoise;
  boss.poiseRegenDelay = 2.0;
  boss.cards = boss.maxCards;
  boss.cardsRegenTimer = 0;
  boss.isSliding = false;
  boss.exposedTimer = 0;
  boss.stunTimer = 0;
  boss.danmakuActive = false;
  boss.spellTitle = null;
  boss.telegraph = null;
  boss.state = 'phase2_intro';
  boss.stateTimer = 1.35;
  boss.cycleStep = 0;
  boss.vx = 0;
  boss.vy = 0;
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e');
  mcEnsureStuntDouble(sim);
  sim.j.addRing(boss.x, boss.y, 64, '#5ee0a8', 0.4);
  sim.j.bump(4.0, 0.032);
  sim.j.floatText(boss.x, boss.y - 24, 'CUE TO CUE!', '#ffcb47', 1.15, { kind: 'word' });
  sim.sfx.overdrive();
  sim.barks.trigger(sim.getActivePersona().id, 'event', 'bossPhase2', sim.sfx, { force: true, intense: true });
}

export function onMissCueCounter(boss, sim, projectile) {
  if (!boss || boss.bossId !== 'misscue') return false;

  // Countering the gleaming Soloist Orb shatters Curtain Call immediately!
  if (projectile && projectile.isSoloist) {
    sim.slugs = sim.slugs.filter((s) => !s.isCurtain && !s.isSoloist);
    mcPutOffBook(boss, sim, 'SHOWSTOPPER!');
    sim.applyPoise(boss, 30, 'counter');
    return true;
  }

  // Melee counter during PLACES! dashes (3rd Phase-2 dash -> instant OFF BOOK!)
  if (boss.state === 'places_dash') {
    if (boss.phase === 2 && boss.dashChainLeft <= 0) {
      mcPutOffBook(boss, sim, 'OFF BOOK!');
      sim.applyPoise(boss, 25, 'counter');
    } else {
      boss.state = 'mark_idle';
      boss.stateTimer = 0.8;
      boss.vx = 0;
      boss.vy = 0;
      sim.applyPoise(boss, 20, 'counter');
    }
    return true;
  }
  return false;
}

export function updateMissCue(boss, sim, dt) {
  const p = sim.player;
  boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);
  boss.exposedTimer = Math.max(0, boss.exposedTimer - dt);
  boss.cardCd = Math.max(0, boss.cardCd - dt);
  boss.offBookCd = Math.max(0, (boss.offBookCd || 0) - dt);
  boss.telegraph = null;

  if (boss.cards <= 0 && boss.stunTimer <= 0) {
    boss.cardsRegenTimer -= dt;
    if (boss.cardsRegenTimer <= 0) {
      boss.cards = boss.maxCards;
      sim.j.spark(boss.x, boss.y, '#ffcb47', 6, 48, 0.22);
    }
  }

  if (boss.poiseRegenDelay > 0) boss.poiseRegenDelay -= dt;
  else if (boss.stunTimer <= 0 && boss.poise < boss.maxPoise) {
    boss.poise = Math.min(boss.maxPoise, boss.poise + 4 * dt);
  }

  if (boss.stunTimer > 0) {
    boss.state = 'broken';
    boss.danmakuActive = false;
    boss.spellTitle = null;
    boss.isSliding = false;
    boss.stunTimer -= dt;
    if (boss.stunTimer <= 0) {
      boss.poise = boss.maxPoise;
      boss.cards = boss.maxCards;
      boss.state = 'mark_idle';
      boss.stateTimer = 1.0;
      boss.cycleStep = 0;
    }
    return;
  }

  if (boss.state === 'phase2_intro') {
    boss.stateTimer -= dt;
    boss.vx = 0; boss.vy = 0;
    if (boss.stateTimer <= 0) {
      boss.state = 'spiral_wind';
      boss.stateTimer = 0.55;
      boss.spiralAngle = 0;
      boss.spiralTimer = 0;
      boss.soloistFired = false;
      boss.soloistCount = 0;
      boss.danmakuActive = true;
      boss.spellTitle = 'CURTAIN CALL';
      boss.cycleStep = 2;
    }
    return;
  }

  if (boss.state === 'exposed') {
    boss.danmakuActive = false;
    boss.spellTitle = null;
    boss.stateTimer -= dt;
    boss.vx = 0; boss.vy = 0;
    if (boss.stateTimer <= 0) {
      boss.state = 'mark_idle';
      boss.stateTimer = 0.9;
    }
    return;
  }

  // Cue-Card dodge slide at 400 px/s (sets vx/vy so mines in path auto-overcharge!)
  if (boss.state === 'card_slide') {
    const d = distBetween(boss.x, boss.y, boss.slideTx, boss.slideTy);
    const ang = angleBetween(boss.x, boss.y, boss.slideTx, boss.slideTy);
    boss.vx = Math.cos(ang) * 400;
    boss.vy = Math.sin(ang) * 400;
    boss.stateTimer -= dt;
    if (d <= 12 || boss.stateTimer <= 0) {
      boss.x = boss.slideTx;
      boss.y = boss.slideTy;
      boss.vx = 0; boss.vy = 0;
      boss.isSliding = false;
      mcAdvanceMark(boss);
      if (boss.cards <= 0) {
        boss.exposedTimer = 3.0;
        boss.cardsRegenTimer = 3.0;
        boss.state = 'exposed';
        boss.stateTimer = 3.0;
        sim.j.floatText(boss.x, boss.y - 20, 'OFF BOOK!', '#ffcb47', 0.85, { kind: 'word' });
      } else {
        boss.state = 'mark_idle';
        boss.stateTimer = 0.9;
      }
    }
    return;
  }

  boss.facing = angleBetween(boss.x, boss.y, p.x, p.y);

  if (boss.state === 'mark_idle') {
    boss.danmakuActive = false;
    boss.spellTitle = null;
    boss.stateTimer -= dt;
    if (boss.stateTimer <= 0) {
      const steps = boss.phase === 1 ? 3 : 4;
      if (boss.cycleStep === 0) {
        boss.state = 'lights_wind';
        boss.stateTimer = 0.7;
        boss.subCount = boss.phase === 1 ? 2 : 2;
        boss.subTimer = 0;
        boss.openSlots = mcPickOpenSlots(9, 2);
        boss.openSlotsNorth = mcPickOpenSlots(19, 3);
        boss.danmakuActive = true;
        boss.spellTitle = boss.phase === 1 ? 'LIGHTS!' : 'LIGHTS! GRID';
      } else if (boss.phase === 2 && boss.cycleStep === 1) {
        boss.state = 'spiral_wind';
        boss.stateTimer = 0.55;
        boss.spiralAngle = 0;
        boss.spiralTimer = 0;
        boss.soloistFired = false;
        boss.soloistCount = 0;
        boss.danmakuActive = true;
        boss.spellTitle = 'CURTAIN CALL';
      } else if ((boss.phase === 1 && boss.cycleStep === 1) || (boss.phase === 2 && boss.cycleStep === 2)) {
        boss.state = 'places_wind';
        boss.stateTimer = boss.phase === 1 ? 0.5 : 0.4;
        boss.dashChainLeft = boss.phase === 1 ? 0 : 2;
        boss.dashMidX = p.x;
        boss.dashMidY = p.y;
        boss.dashLeg = 0;
        boss.attackHit = false;
      } else {
        boss.state = 'suction';
        boss.stateTimer = 1.2;
        boss.suctionEaten = 0;
        if (boss.phase === 2) mcEnsureStuntDouble(sim);
      }
      boss.cycleStep = (boss.cycleStep + 1) % steps;
    }
    return;
  }

  // LIGHTS! (Touhou curtain walls)
  if (boss.state === 'lights_wind') {
    boss.stateTimer -= dt;
    boss.telegraph = {
      kind: 'wall',
      axis: 'east',
      openSlots: boss.openSlots,
      slots: 9,
      progress: 1 - Math.max(0, boss.stateTimer) / 0.7,
      flash: boss.stateTimer <= 0.14
    };
    if (boss.stateTimer <= 0) {
      boss.state = 'lights_fire';
      boss.subTimer = 0;
    }
    return;
  }

  if (boss.state === 'lights_fire') {
    boss.subTimer -= dt;
    if (boss.subTimer <= 0 && boss.subCount > 0) {
      boss.subCount--;
      if (boss.phase === 1) {
        mcSpawnEastWall(sim, boss.subCount === 1 ? boss.openSlots : mcPickOpenSlots(9, 2), 118);
        boss.subTimer = 0.9;
      } else {
        if (boss.subCount === 1) {
          mcSpawnEastWall(sim, boss.openSlots, 118);
          boss.subTimer = 1.0;
        } else {
          mcSpawnNorthWall(sim, boss.openSlotsNorth, 126);
          boss.subTimer = 0.8;
        }
      }
      if (boss.subCount <= 0) {
        boss.state = 'mark_idle';
        boss.stateTimer = 0.9;
      }
    }
    return;
  }

  // CURTAIN CALL (Phase 2 Touhou Movement Spell Card + Soloist Parry Orb!)
  if (boss.state === 'spiral_wind') {
    const cx = 160;
    const cy = 102;
    const d = distBetween(boss.x, boss.y, cx, cy);
    if (d > 4) {
      const a = angleBetween(boss.x, boss.y, cx, cy);
      boss.vx = Math.cos(a) * Math.min(260, d * 5);
      boss.vy = Math.sin(a) * Math.min(260, d * 5);
    } else {
      boss.vx = 0; boss.vy = 0;
    }
    boss.stateTimer -= dt;
    boss.telegraph = { kind: 'ring', x: cx, y: cy, r: 42, progress: 1 - Math.max(0, boss.stateTimer) / 0.55, flash: boss.stateTimer <= 0.14 };
    if (boss.stateTimer <= 0) {
      boss.x = cx; boss.y = cy; boss.vx = 0; boss.vy = 0;
      boss.state = 'spiral_fire';
      boss.stateTimer = 3.2;
      boss.spiralTimer = 0;
      boss.soloistFired = false;
      boss.soloistCount = 0;
    }
    return;
  }

  if (boss.state === 'spiral_fire') {
    boss.stateTimer -= dt;
    boss.spiralAngle += 2.1 * dt;
    boss.spiralTimer -= dt;
    if (boss.spiralTimer <= 0) {
      boss.spiralTimer = 0.17;
      for (let arm = 0; arm < 2; arm++) {
        const a1 = boss.spiralAngle + arm * Math.PI;
        const a2 = -boss.spiralAngle * 0.85 + arm * Math.PI + 0.6;
        sim.slugs.push(makeSlug({
          x: boss.x + Math.cos(a1) * 12, y: boss.y + Math.sin(a1) * 12,
          vx: Math.cos(a1) * 62, vy: Math.sin(a1) * 62,
          r: 3.2, team: 'e', dmg: 1, col: '#e8432e', life: 4.5, isCurtain: true, heavy: arm === 1
        }));
        sim.slugs.push(makeSlug({
          x: boss.x + Math.cos(a2) * 12, y: boss.y + Math.sin(a2) * 12,
          vx: Math.cos(a2) * 62, vy: Math.sin(a2) * 62,
          r: 3.2, team: 'e', dmg: 1, col: '#e8432e', life: 4.5, isCurtain: true, heavy: true
        }));
      }
      sim.sfx.shot();
    }
    // Fire 2 gleaming brass-white Soloist Parry Orbs during Curtain Call!
    if (
      ((boss.soloistCount || 0) === 0 && boss.stateTimer <= 2.2) ||
      (boss.soloistCount === 1 && boss.stateTimer <= 1.1)
    ) {
      boss.soloistCount = (boss.soloistCount || 0) + 1;
      boss.soloistFired = true;
      const aim = angleBetween(boss.x, boss.y, p.x, p.y);
      sim.slugs.push(makeSlug({
        x: boss.x + Math.cos(aim) * 12, y: boss.y + Math.sin(aim) * 12,
        vx: Math.cos(aim) * 88, vy: Math.sin(aim) * 88,
        r: 4.5, team: 'e', dmg: 1, col: '#ffcb47', life: 4.0, isSoloist: true
      }));
      sim.j.floatText(boss.x, boss.y - 20, 'PARRY ORB!', '#ffcb47', 0.72, { kind: 'word' });
      sim.sfx.ricochet(2);
    }
    if (boss.stateTimer <= 0) {
      boss.danmakuActive = false;
      boss.spellTitle = null;
      boss.state = 'mark_idle';
      boss.stateTimer = 1.1;
    }
    return;
  }

  // PLACES! (V-shaped dash through player's spot to lit mark!)
  if (boss.state === 'places_wind') {
    boss.stateTimer -= dt;
    const maxT = boss.phase === 1 ? 0.5 : 0.4;
    const dest = boss.marks[boss.nextMarkIdx];
    boss.telegraph = {
      kind: 'v_dash',
      x0: boss.x, y0: boss.y,
      x1: boss.dashMidX, y1: boss.dashMidY,
      x2: dest[0], y2: dest[1],
      progress: 1 - Math.max(0, boss.stateTimer) / maxT,
      flash: boss.stateTimer <= 0.12
    };
    if (boss.stateTimer <= 0) {
      boss.state = 'places_dash';
      boss.dashLeg = 0;
      boss.stateTimer = 0.75;
      boss.attackHit = false;
      sim.sfx.dash(1);
    }
    return;
  }

  if (boss.state === 'places_dash') {
    const dest = boss.marks[boss.nextMarkIdx];
    const tx = boss.dashLeg === 0 ? boss.dashMidX : dest[0];
    const ty = boss.dashLeg === 0 ? boss.dashMidY : dest[1];
    const ang = angleBetween(boss.x, boss.y, tx, ty);
    boss.vx = Math.cos(ang) * 300;
    boss.vy = Math.sin(ang) * 300;
    boss.stateTimer -= dt;

    if (!boss.attackHit && distBetween(boss.x, boss.y, p.x, p.y) <= boss.r + p.r + 2) {
      boss.attackHit = true;
      sim.hurtPlayer(1, boss.x, boss.y, boss, null);
    }
    if (distBetween(boss.x, boss.y, tx, ty) <= 12) {
      if (boss.dashLeg === 0) {
        boss.dashLeg = 1;
        boss.stateTimer = 0.75;
      } else {
        boss.x = dest[0]; boss.y = dest[1];
        boss.vx = 0; boss.vy = 0;
        mcAdvanceMark(boss);
        if (boss.dashChainLeft > 0) {
          boss.dashChainLeft--;
          boss.state = 'places_wind';
          boss.stateTimer = 0.4;
          boss.dashMidX = p.x;
          boss.dashMidY = p.y;
          boss.attackHit = false;
        } else {
          boss.state = 'mark_idle';
          boss.stateTimer = 1.05;
        }
      }
    } else if (boss.stateTimer <= 0) {
      boss.vx = 0; boss.vy = 0;
      boss.state = 'mark_idle';
      boss.stateTimer = 1.0;
    }
    return;
  }

  // STRIKE THE SET! (pulls idle objects >1.0s; pulling a Chip-Mine wrecks the move!)
  if (boss.state === 'suction') {
    boss.stateTimer -= dt;
    boss.telegraph = { kind: 'suction', x: boss.x, y: boss.y, r: 90, progress: 1 - Math.max(0, boss.stateTimer) / 1.2 };

    // Mines pulled into her wreck the move & put her OFF BOOK!
    for (let i = 0; i < sim.traps.length; i++) {
      const tr = sim.traps[i];
      if (tr.detonateTimer >= 0) continue;
      const d = distBetween(boss.x, boss.y, tr.x, tr.y);
      if (d <= 95) {
        const a = angleBetween(tr.x, tr.y, boss.x, boss.y);
        tr.x += Math.cos(a) * 70 * dt;
        tr.y += Math.sin(a) * 70 * dt;
        if (d <= 18) {
          sim.fx.queueTrapDetonation(tr, true, 0);
          mcPutOffBook(boss, sim, 'SET WRECKED!');
          return;
        }
      }
    }

    if (boss.suctionEaten < 3) {
      for (let i = sim.needles.length - 1; i >= 0; i--) {
        const n = sim.needles[i];
        if (n.mode === 'lance' || n.mode === 'mantle' || (n.maxLife - n.life) < 1.0) continue;
        const d = distBetween(boss.x, boss.y, n.x, n.y);
        if (d <= 110) {
          const a = angleBetween(n.x, n.y, boss.x, boss.y);
          n.x += Math.cos(a) * 70 * dt;
          n.y += Math.sin(a) * 70 * dt;
          if (d <= 14 && boss.suctionEaten < 3) {
            boss.suctionEaten++;
            sim.needles.splice(i, 1);
            const ret = angleBetween(boss.x, boss.y, p.x, p.y);
            sim.slugs.push(makeSlug({
              x: boss.x, y: boss.y, vx: Math.cos(ret) * 110, vy: Math.sin(ret) * 110,
              team: 'e', dmg: 1, col: '#e8432e', life: 3.5, heavy: true
            }));
          }
        }
      }
      for (let i = sim.slugs.length - 1; i >= 0; i--) {
        const s = sim.slugs[i];
        if (s.team !== 'p' || s.boosted || s.isShrapnel || (s.maxLife - s.life) < 1.0) continue;
        const d = distBetween(boss.x, boss.y, s.x, s.y);
        if (d <= 110) {
          const a = angleBetween(s.x, s.y, boss.x, boss.y);
          s.x += Math.cos(a) * 70 * dt;
          s.y += Math.sin(a) * 70 * dt;
          if (d <= 14 && boss.suctionEaten < 3) {
            boss.suctionEaten++;
            sim.slugs.splice(i, 1);
            const ret = angleBetween(boss.x, boss.y, p.x, p.y);
            sim.slugs.push(makeSlug({
              x: boss.x, y: boss.y, vx: Math.cos(ret) * 110, vy: Math.sin(ret) * 110,
              team: 'e', dmg: 1, col: '#e8432e', life: 3.5, heavy: true
            }));
          }
        }
      }
    }

    if (boss.stateTimer <= 0) {
      boss.state = 'mark_idle';
      boss.stateTimer = 1.05;
    }
  }
}
