import { angleBetween, distBetween } from '../engine/math.js';
import { ARENA, mx, my } from './world.js';
import { makeEnemy, makeSlug, setAccel, setBoomerang, setHook } from './entities.js';

const BOSS_TURN_RATE = (240 * Math.PI) / 180;
const BOSS_PHASE1_ARC = (70 * Math.PI) / 180; // half of 140 deg
const BOSS_PHASE2_ARC = (50 * Math.PI) / 180; // half of 100 deg

function bossWrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function bossMoveAngleToward(cur, target, maxDelta) {
  const diff = bossWrapAngle(target - cur);
  if (Math.abs(diff) <= maxDelta) return target;
  return cur + Math.sign(diff) * maxDelta;
}

function bossSegHitsAABB(x0, y0, x1, y1, box) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  let t0 = 0;
  let t1 = 1;
  const checks = [
    [-dx, x0 - box.x],
    [dx, box.x + box.w - x0],
    [-dy, y0 - box.y],
    [dy, box.y + box.h - y0]
  ];
  for (let i = 0; i < 4; i++) {
    const p = checks[i][0];
    const q = checks[i][1];
    if (Math.abs(p) < 1e-6) {
      if (q < 0) return null;
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > t1) return null;
        if (r > t0) t0 = r;
      } else {
        if (r < t0) return null;
        if (r < t1) t1 = r;
      }
    }
  }
  return t0;
}

export function getBossLOSPoint(x0, y0, x1, y1, pillars) {
  let bestT = 1;
  let blocked = false;
  for (let i = 0; i < pillars.length; i++) {
    const b = pillars[i];
    if (!(b.blocksLOS ?? (b.kind === 'pillar'))) continue;
    const hitT = bossSegHitsAABB(x0, y0, x1, y1, b);
    if (hitT !== null && hitT < bestT) {
      bestT = hitT;
      blocked = true;
    }
  }
  return {
    blocked,
    x: x0 + (x1 - x0) * bestT,
    y: y0 + (y1 - y0) * bestT
  };
}

export function makeLordPanning() {
  return {
    id: 9001,
    kind: 'boss',
    bossId: 'panning',
    name: 'LORD PANNING',
    victoryTitle: 'CRITIC SILENCED!',
    phase2Hp: 320,
    hasDerivative: true,
    danmakuActive: false,
    spellTitle: null,
    isBoss: true,
    isDummy: false,
    x: mx(297),
    y: my(125),
    vx: 0,
    vy: 0,
    r: 17,
    hp: 900,
    maxHp: 900,
    poise: 100,
    maxPoise: 100,
    poiseRegenDelay: 0,
    lastPayoffKind: null,
    phase: 1,
    phase2Triggered: false,
    understudiesSpawned: false,
    pages: 3,
    paperUp: true,
    paperRegenTimer: 0,
    plates: [],
    plateAngle: 0,
    facing: Math.PI,
    speed: 30,
    state: 'reading',
    stateTimer: 1.8,
    cycleStep: 0,
    subCount: 0,
    subTimer: 0,
    lungeAngle: Math.PI,
    invulnTimer: 0,
    exposedTimer: 0,
    telegraph: null,
    tx: mx(297),
    ty: my(125),
    attackHit: false,
    stunTimer: 0,
    flash: 0,
    bleedStacks: 0,
    bleedTimer: 0,
    bleedTick: 0.65,
    splatCd: 0,
    pinTimer: 0,
    pinX: mx(297),
    pinY: my(125),
    impaledByLance: false,
    isThrown: false,
    thrownTimer: 0,
    hitByBowling: new Set(),
    kbMult: 0.12,
    carveCd: 0,
    volleyTimer: 0,
    volleyHits: 0,
    cardMarkedTimer: 0,
    lockTurnTimer: 0
  };
}

export function isBlockedByGuard(e, srcX, srcY) {
  if (e.stunTimer > 0 || e.exposedTimer > 0) {
    return { blocked: false, plateIdx: -1 };
  }
  if (e.isBoss) {
    return isBlockedByNewspaper(e, srcX, srcY);
  }
  if (e.hasShield && e.shieldUp) {
    const hitAngle = angleBetween(e.x, e.y, srcX, srcY);
    const diff = Math.abs(bossWrapAngle(hitAngle - e.facing));
    return { blocked: diff <= (e.shieldArc ?? 1.05), plateIdx: 0 };
  }
  return { blocked: false, plateIdx: -1 };
}

export function isBlockedByNewspaper(boss, srcX, srcY) {
  if (!boss.isBoss || (boss.bossId && boss.bossId !== 'panning') || boss.stunTimer > 0 || boss.exposedTimer > 0) {
    return { blocked: false, plateIdx: -1 };
  }
  const hitAngle = angleBetween(boss.x, boss.y, srcX, srcY);

  if (boss.phase === 1) {
    if (!boss.paperUp || boss.pages <= 0) return { blocked: false, plateIdx: -1 };
    const diff = Math.abs(bossWrapAngle(hitAngle - boss.facing));
    return { blocked: diff <= BOSS_PHASE1_ARC, plateIdx: 0 };
  }

  for (let i = 0; i < boss.plates.length; i++) {
    const pl = boss.plates[i];
    if (pl.downTimer > 0) continue;
    const plateDir = boss.plateAngle + pl.offset;
    const diff = Math.abs(bossWrapAngle(hitAngle - plateDir));
    if (diff <= BOSS_PHASE2_ARC) return { blocked: true, plateIdx: i };
  }
  return { blocked: false, plateIdx: -1 };
}

export function tearBossPage(boss, plateIdx, juice, sfx) {
  if (!boss || !boss.isBoss || (boss.bossId && boss.bossId !== 'panning')) return false;
  if (boss.phase === 1) {
    if (boss.pages <= 0) return false;
    boss.pages--;
    if (boss.pages === 0) {
      boss.paperRegenTimer = 8.0;
      boss.exposedTimer = Math.max(boss.exposedTimer, 2.0);
    }
  } else {
    if (!Array.isArray(boss.plates)) return false;
    const idx = plateIdx >= 0 ? plateIdx : boss.plates.findIndex((pl) => pl.downTimer <= 0);
    if (idx < 0 || !boss.plates[idx] || boss.plates[idx].downTimer > 0) return false;
    boss.plates[idx].downTimer = 6.0;
  }
  juice.spark(boss.x, boss.y, '#f2e5c6', 10, 74, 0.3);
  juice.floatText(boss.x, boss.y - 21, 'PAGE TORN!', '#f2e5c6', 0.72, { kind: 'word' });
  sfx.pageTear();
  return true;
}

export function spawnBossUnderstudies(sim, maxCount = 2) {
  let alive = 0;
  for (let i = 0; i < sim.enemies.length; i++) {
    if (sim.enemies[i].kind === 'understudy') alive++;
  }
  const spots = [
    [mx(195), my(72)],
    [mx(195), my(177)],
    [mx(322), my(75)],
    [mx(322), my(175)]
  ];
  let idx = 0;
  while (alive < maxCount && idx < spots.length) {
    const [sx, sy] = spots[idx++];
    const u = makeEnemy('understudy', sx, sy);
    sim.enemies.push(u);
    sim.j.spark(sx, sy, '#ff3d9a', 6, 48, 0.24);
    alive++;
  }
}

export function triggerBossPhase2(boss, sim) {
  boss.phase = 2;
  boss.phase2Triggered = true;
  boss.hp = boss.phase2Hp ?? 210;
  boss.invulnTimer = 2.0;
  boss.poise = boss.maxPoise;
  boss.poiseRegenDelay = 2.5;
  boss.exposedTimer = 0;
  boss.stunTimer = 0;
  boss.paperUp = false;
  boss.pages = 2;
  boss.plates = [
    { offset: 0, downTimer: 0 },
    { offset: Math.PI, downTimer: 0 }
  ];
  boss.plateAngle = boss.facing;
  boss.state = 'phase2_intro';
  boss.stateTimer = 2.0;
  boss.cycleStep = 0;
  boss.telegraph = null;
  boss.vx = 0;
  boss.vy = 0;
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e');
  spawnBossUnderstudies(sim, 2);
  sim.j.addRing(boss.x, boss.y, 64, '#ff3d9a', 0.4);
  sim.j.bump(4.2, 0.032);
  sim.j.floatText(boss.x, boss.y - 24, 'SECOND EDITION!', '#ffcb47', 1.15, { kind: 'word' });
  sim.sfx.overdrive();
  sim.barks.trigger(sim.getActivePersona().id, 'event', 'bossPhase2', sim.sfx, { force: true, intense: true });
}

// One of his pages. White unless `tone` says violet or orange; orange bundles are big and few.
function page(sim, boss, angle, speed, tone = 'white', life = 4) {
  const s = makeSlug({
    x: boss.x + Math.cos(angle) * 19, y: boss.y + Math.sin(angle) * 19,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    team: 'e', dmg: 1, col: tone === 'violet' ? '#a855f7' : tone === 'orange' ? '#ff9d2e' : '#e8432e', life,
    heavy: tone === 'violet'
  });
  if (tone === 'orange') { s.bomb = true; s.r = 8; }
  sim.slugs.push(s);
  return s;
}

function ring(sim, boss, count, offset, speed, each = null) {
  for (let i = 0; i < count; i++) {
    const s = page(sim, boss, offset + (i / count) * Math.PI * 2, speed, i % 4 === 0 ? 'violet' : 'white');
    if (each) each(s, i);
  }
  sim.sfx.shot();
}

export function updateLordPanning(boss, sim, dt) {
  const p = sim.player;
  boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);
  boss.exposedTimer = Math.max(0, boss.exposedTimer - dt);
  boss.telegraph = null;

  if (boss.phase === 1 && boss.pages <= 0) {
    boss.paperRegenTimer -= dt;
    if (boss.paperRegenTimer <= 0) {
      boss.pages = 3;
      boss.paperUp = true;
      sim.j.spark(boss.x, boss.y, '#f2e5c6', 6, 44, 0.22);
    }
  }
  if (boss.phase === 2) {
    boss.plateAngle += 1.05 * dt;
    for (let i = 0; i < boss.plates.length; i++) {
      if (boss.plates[i].downTimer > 0) boss.plates[i].downTimer = Math.max(0, boss.plates[i].downTimer - dt);
    }
  }

  if (boss.poiseRegenDelay > 0) {
    boss.poiseRegenDelay -= dt;
  } else if (boss.stunTimer <= 0 && boss.poise < boss.maxPoise) {
    boss.poise = Math.min(boss.maxPoise, boss.poise + 4 * dt);
  }

  // Broken / crashed pause
  if (boss.stunTimer > 0) {
    boss.state = 'broken';
    boss.paperUp = false;
    boss.stunTimer -= dt;
    if (boss.stunTimer <= 0) {
      boss.poise = boss.maxPoise;
      boss.pages = boss.phase === 1 ? 3 : 2;
      if (boss.phase === 2) {
        for (let i = 0; i < boss.plates.length; i++) boss.plates[i].downTimer = 0;
      }
      boss.paperUp = boss.phase === 1;
      boss.state = 'reading';
      boss.stateTimer = 1.6;
      boss.cycleStep = 0;
    }
    return;
  }

  if (boss.state === 'phase2_intro') {
    boss.stateTimer -= dt;
    boss.vx = 0;
    boss.vy = 0;
    if (boss.stateTimer <= 0) {
      boss.state = 'reading';
      boss.stateTimer = 1.4;
      boss.cycleStep = 0;
    }
    return;
  }

  const targetA = angleBetween(boss.x, boss.y, p.x, p.y);
  const d = distBetween(boss.x, boss.y, p.x, p.y);

  if (boss.state === 'reading') {
    boss.paperUp = boss.phase === 1 && boss.pages > 0;
    if (!(boss.lockTurnTimer > 0)) {
      boss.facing = bossMoveAngleToward(boss.facing, targetA, BOSS_TURN_RATE * dt);
    }
    if (d > 48) {
      boss.x += Math.cos(targetA) * boss.speed * dt;
      boss.y += Math.sin(targetA) * boss.speed * dt;
    }
    boss.stateTimer -= dt;
    if (boss.stateTimer <= 0) {
      if (boss.only) { // rehearsal drills one attack
        const step = { review: 0, monologue: 1, swat: 2, lunge: 2, headlines: 3 }[boss.only];
        if (step === undefined) { boss.stateTimer = 0.5; return; }
        boss.cycleStep = step;
      }
      if (boss.phase === 2 && !boss.only) spawnBossUnderstudies(sim, 2);
      if (boss.cycleStep === 0) {
        boss.state = 'review_wind';
        boss.stateTimer = boss.phase === 1 ? 0.6 : 0.55;
        boss.subCount = 0;
        boss.subTimer = 0;
      } else if (boss.cycleStep === 1) {
        boss.state = 'monologue';
        boss.stateTimer = boss.phase === 1 ? 2.6 : 2.2;
        boss.subTimer = 0.5;
      } else if (boss.cycleStep === 3) {
        boss.state = 'headlines';
        boss.subCount = boss.phase === 1 ? 3 : 4;
        boss.subTimer = 0.4;
      } else {
        if (boss.phase === 1) {
          boss.state = 'swat_wind';
          boss.stateTimer = 0.55;
        } else {
          boss.state = 'lunge_wind';
          boss.stateTimer = 0.8;
          boss.lungeAngle = targetA;
          boss.facing = targetA;
          boss.attackHit = false;
        }
      }
      boss.cycleStep = (boss.cycleStep + 1) % 4;
    }
    return;
  }

  if (boss.state === 'exposed') {
    boss.paperUp = false;
    boss.stateTimer -= dt;
    if (boss.stateTimer <= 0) {
      boss.state = 'reading';
      boss.stateTimer = boss.phase === 1 ? 1.1 : 0.9;
    }
    return;
  }

  // Review (Phase 1: 3 fans of 7 bullets; Phase 2: 3 offset rings of 12 bullets)
  if (boss.state === 'review_wind') {
    boss.paperUp = false;
    if (!(boss.lockTurnTimer > 0)) {
      boss.facing = bossMoveAngleToward(boss.facing, targetA, BOSS_TURN_RATE * dt);
    }
    const maxT = boss.phase === 1 ? 0.6 : 0.55;
    boss.stateTimer -= dt;
    const progress = 1 - Math.max(0, boss.stateTimer) / maxT;
    boss.telegraph = boss.phase === 1
      ? { kind: 'fan', x: boss.x, y: boss.y, angle: boss.facing, spread: 0.72, range: 96, progress, flash: boss.stateTimer <= 0.12 }
      : { kind: 'ring', x: boss.x, y: boss.y, r: 44, progress, flash: boss.stateTimer <= 0.12 };
    if (boss.stateTimer <= 0) {
      boss.state = 'review_fire';
      boss.subCount = 3;
      boss.subTimer = 0;
    }
    return;
  }

  if (boss.state === 'review_fire') {
    boss.paperUp = false;
    boss.subTimer -= dt;
    if (boss.subTimer <= 0 && boss.subCount > 0) {
      boss.subCount--;
      boss.subTimer = boss.phase === 1 ? 0.45 : 0.42;
      const nth = 2 - boss.subCount; // 0, 1, 2
      const baseA = angleBetween(boss.x, boss.y, p.x, p.y);
      const reach = distBetween(boss.x, boss.y, p.x, p.y);
      if (boss.phase === 1) {
        boss.facing = baseA;
        // a straight fan, then one that comes back, then one that hangs and rushes
        const wide = nth === 1 ? 2 : 3;
        for (let k = -wide; k <= wide; k++) {
          const s = page(sim, boss, baseA + k * (nth === 1 ? 0.3 : 0.22), nth === 1 ? 140 : 84, k % 2 === 0 && nth !== 1 ? 'violet' : 'white');
          if (nth === 1) setBoomerang(s, reach, 140);
          if (nth === 2) setAccel(s);
        }
        sim.sfx.shot();
      } else {
        // rings that curl one way, then the other, then hang and rush
        const way = nth % 2 ? 1 : -1;
        ring(sim, boss, 16, nth * (Math.PI / 16), 82, (s) => (nth === 2 ? setAccel(s) : setHook(s, way * 0.5, reach)));
      }
      if (boss.subCount <= 0) {
        boss.state = 'review_rec';
        boss.stateTimer = boss.phase === 1 ? 0.9 : 0.75;
        boss.exposedTimer = Math.max(boss.exposedTimer, boss.stateTimer);
      }
    }
    return;
  }

  // HEADLINES: big orange bundles thrown at you, with pages curling round either side
  if (boss.state === 'headlines') {
    boss.paperUp = boss.phase === 1 && boss.pages > 0;
    boss.facing = bossMoveAngleToward(boss.facing, targetA, BOSS_TURN_RATE * dt);
    if ((boss.subTimer -= dt) > 0) return;
    if (boss.subCount <= 0) {
      boss.state = 'review_rec';
      boss.stateTimer = 0.9;
      boss.exposedTimer = Math.max(boss.exposedTimer, 0.9);
      return;
    }
    boss.subCount--;
    boss.subTimer = boss.phase === 1 ? 0.7 : 0.55;
    const reach = distBetween(boss.x, boss.y, p.x, p.y);
    setAccel(page(sim, boss, targetA, 90, 'orange', 5));
    for (const side of [-1, 1]) {
      setHook(page(sim, boss, targetA + side * 0.75, 92), side * 0.75, reach);
      if (boss.phase === 2) page(sim, boss, targetA + side * 0.32, 72, 'violet');
    }
    sim.sfx.shot();
    return;
  }

  if (boss.state === 'review_rec') {
    boss.paperUp = false;
    boss.stateTimer -= dt;
    if (boss.stateTimer <= 0) {
      boss.state = 'reading';
      boss.stateTimer = boss.phase === 1 ? 0.9 : 0.7;
    }
    return;
  }

  // Monologue (interruptible by Impale Lance! Hide behind pillars to break LOS!)
  if (boss.state === 'monologue') {
    boss.paperUp = boss.phase === 1 && boss.pages > 0;
    if (!(boss.lockTurnTimer > 0)) {
      boss.facing = bossMoveAngleToward(boss.facing, targetA, BOSS_TURN_RATE * dt);
    }
    const maxT = boss.phase === 1 ? 2.6 : 2.2;
    boss.stateTimer -= dt;
    const los = getBossLOSPoint(boss.x, boss.y, p.x, p.y, ARENA.pillars);
    if ((boss.subTimer -= dt) <= 0 && boss.stateTimer > 0.4) {
      boss.subTimer = boss.phase === 1 ? 0.75 : 0.55;
      for (const side of [-1, 1]) setHook(page(sim, boss, targetA + side * 0.9, 80), side * 0.9, d);
      sim.sfx.shot();
    }
    boss.telegraph = {
      kind: 'beam',
      x0: boss.x,
      y0: boss.y,
      x1: los.x,
      y1: los.y,
      blocked: los.blocked,
      progress: 1 - Math.max(0, boss.stateTimer) / maxT,
      flash: boss.stateTimer <= 0.18
    };
    if (boss.stateTimer <= 0) {
      sim.j.addBeam(boss.x, boss.y, los.x, los.y, los.blocked ? '#5ee0a8' : '#e8432e', 0.28);
      if (!los.blocked) sim.hurtPlayer(2, boss.x, boss.y, boss, null);
      else sim.j.floatText(p.x, p.y - 18, 'LOS BLOCKED!', '#5ee0a8', 0.65, { kind: 'word' });
      if (boss.phase === 2) spawnBossUnderstudies(sim, 2);
      boss.state = 'reading';
      boss.stateTimer = boss.phase === 1 ? 1.0 : 0.8;
    }
    return;
  }

  // Phase 1 Swat
  if (boss.state === 'swat_wind') {
    boss.paperUp = boss.pages > 0;
    boss.stateTimer -= dt;
    boss.telegraph = {
      kind: 'circle',
      x: boss.x,
      y: boss.y,
      r: 38,
      progress: 1 - Math.max(0, boss.stateTimer) / 0.55,
      flash: boss.stateTimer <= 0.12
    };
    if (boss.stateTimer <= 0) {
      sim.j.addRing(boss.x, boss.y, 38, '#e8432e', 0.22);
      sim.j.bump(2.6, 0);
      if (distBetween(boss.x, boss.y, p.x, p.y) <= 38 + p.r) {
        sim.hurtPlayer(1, boss.x, boss.y, boss, null);
      }
      ring(sim, boss, 16, targetA, 70); // the swat scatters the pages
      boss.state = 'swat_rec';
      boss.stateTimer = 0.7;
      boss.exposedTimer = Math.max(boss.exposedTimer, 0.7);
    }
    return;
  }

  if (boss.state === 'swat_rec') {
    boss.paperUp = false;
    boss.stateTimer -= dt;
    if (boss.stateTimer <= 0) {
      boss.state = 'reading';
      boss.stateTimer = 1.2;
    }
    return;
  }

  // Phase 2 Front-Row Lunge (reapplies velocity every tick; crashing into pillar/wall deals 30 poise!)
  if (boss.state === 'lunge_wind') {
    boss.stateTimer -= dt;
    boss.telegraph = {
      kind: 'lunge',
      x: boss.x,
      y: boss.y,
      angle: boss.lungeAngle,
      len: 180,
      w: 26,
      progress: 1 - Math.max(0, boss.stateTimer) / 0.8,
      flash: boss.stateTimer <= 0.12
    };
    if (boss.stateTimer <= 0) {
      boss.state = 'lunge_go';
      boss.stateTimer = 0.9;
      boss.attackHit = false;
      boss.subTimer = 0;
      sim.sfx.dash(1);
    }
    return;
  }

  if (boss.state === 'lunge_go') {
    boss.stateTimer -= dt;
    boss.vx = Math.cos(boss.lungeAngle) * 200;
    boss.vy = Math.sin(boss.lungeAngle) * 200;
    if ((boss.subTimer -= dt) <= 0) { // pages fly off either side as he charges
      boss.subTimer = 0.14;
      for (const side of [-1, 1]) page(sim, boss, boss.lungeAngle + side * Math.PI / 2, 46, 'white', 2.4);
    }
    if (!boss.attackHit && distBetween(boss.x, boss.y, p.x, p.y) <= boss.r + p.r + 2) {
      boss.attackHit = true;
      sim.hurtPlayer(1, boss.x, boss.y, boss, null);
    }
    if (boss.stateTimer <= 0) {
      boss.vx = 0;
      boss.vy = 0;
      ring(sim, boss, 14, boss.lungeAngle, 74);
      boss.state = 'reading';
      boss.stateTimer = 0.9;
    }
  }
}
