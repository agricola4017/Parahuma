import { angleBetween, distBetween } from '../engine/math.js';
import { ARENA, mx, my } from './world.js';
import { makeEnemy, makeSlug } from './entities.js';

const MC_MARKS = [
  [mx(103), my(78)],
  [mx(297), my(78)],
  [mx(297), my(177)],
  [mx(103), my(177)]
];

function mcAdvanceMark(boss) {
  boss.markIdx = boss.nextMarkIdx;
  const n = boss.marks.length;
  boss.nextMarkIdx = ((boss.markIdx + boss.markDir) % n + n) % n;
}

const MC_STRIKE_R = 30;   // reach of the slash when she lands
const MC_LINE_LEN = 430;
const MC_MINE_LOCKOUT = 6; // seconds before another mine on her mark can catch her
const MC_BLACKOUT_EVERY = [7, 6]; // teleports between half-stage blasts, by phase
const MC_BLACKOUT_WIND = [1.6, 1.3]; // warning time after she lands
const MC_BLACKOUT_FIRE = 0.45;

function mcPuff(sim, x, y) {
  sim.j.spark(x, y, '#5ee0a8', 10, 80, 0.26);
  sim.j.addRing(x, y, 18, '#5ee0a8', 0.2);
}

function mcRing(sim, x, y, count, offset, speed, heavyEvery = 0) {
  for (let i = 0; i < count; i++) {
    const a = offset + (i / count) * Math.PI * 2;
    sim.slugs.push(makeSlug({
      x: x + Math.cos(a) * 12, y: y + Math.sin(a) * 12, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      r: 3.2, team: 'e', dmg: 1, col: '#e8432e', life: 4.0, isCurtain: true, heavy: heavyEvery > 0 && i % heavyEvery === 0
    }));
  }
  sim.sfx.shot();
}

function mcVanish(boss, sim) {
  if (!boss.hidden) mcPuff(sim, boss.x, boss.y);
  boss.hidden = true;
  boss.invulnTimer = Math.max(boss.invulnTimer, 0.1);
  boss.vx = 0; boss.vy = 0;
}

function mcAppear(boss, sim, x, y) {
  boss.x = x; boss.y = y; boss.vx = 0; boss.vy = 0;
  boss.blinks = (boss.blinks || 0) + 1;
  boss.hidden = false;
  boss.invulnTimer = 0;
  mcPuff(sim, x, y);
  sim.sfx.dash(1);
}

// Teleport to the lit mark. A mine waiting there catches her: returns false.
function mcBlinkToMark(boss, sim) {
  const [x, y] = boss.marks[boss.nextMarkIdx];
  mcAppear(boss, sim, x, y);
  mcAdvanceMark(boss);
  if (boss.offBookCd > 0) return true;
  const mine = sim.traps.find((t) => t.detonateTimer < 0 && distBetween(x, y, t.x, t.y) <= 22);
  if (!mine) return true;
  sim.fx.queueTrapDetonation(mine, true, 0);
  mcPutOffBook(boss, sim, 'WRONG MARK!');
  boss.offBookCd = MC_MINE_LOCKOUT;
  return false;
}

// Drop whatever trick is mid-way: lines, doubles, and being unseen.
export function mcClearTricks(boss, sim) {
  boss.lines = [];
  boss.doubles = [];
  if (boss.hidden) { boss.hidden = false; boss.invulnTimer = 0; mcPuff(sim, boss.x, boss.y); }
  sim.enemies = sim.enemies.filter((e) => e.kind !== 'cueDouble');
}

function mcRest(boss, seconds) {
  boss.state = 'mark_idle';
  boss.stateTimer = seconds;
  boss.spellTitle = null;
  boss.danmakuActive = false;
}

function mcNextStrike(boss, p) {
  const b = ARENA.bounds;
  // aim where the player is heading, so running in a straight line is punished
  boss.strikeX = Math.max(b.x + 12, Math.min(b.x + b.w - 12, p.x + p.moveVx * 0.28));
  boss.strikeY = Math.max(b.y + 12, Math.min(b.y + b.h - 12, p.y + p.moveVy * 0.28));
  boss.state = 'strike_wind';
  boss.stateTimer = boss.phase === 1 ? 0.55 : 0.42;
}

function mcPutOffBook(boss, sim, label = 'OFF BOOK!') {
  mcClearTricks(boss, sim);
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
    hidden: false,
    blinks: 0,
    lines: [],
    doubles: [],
    strikesLeft: 0,
    strikeX: mx(200),
    strikeY: my(125),
    monteHp: 0,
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

  // Cannot be dodged or off-booked during CURTAIN CALL except by Soloist Parry!
  if (boss.state === 'curtain') {
    return 'spell_armor';
  }

  // caught mid shell game: no card can save her
  if (boss.state === 'monte' || boss.state === 'half_wind' || boss.state === 'half_fire') return 'hit';

  if (boss.cards > 0 && boss.stunTimer <= 0 && boss.exposedTimer <= 0) {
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
        mcClearTricks(boss, sim);
        mcRest(boss, 0.6);
        mcPuff(sim, boss.x, boss.y);
        if (mcBlinkToMark(boss, sim) && boss.cards <= 0) {
          boss.exposedTimer = 3.0;
          boss.cardsRegenTimer = 3.0;
          boss.state = 'exposed';
          boss.stateTimer = 3.0;
          sim.j.floatText(boss.x, boss.y - 20, 'OFF BOOK!', '#ffcb47', 0.85, { kind: 'word' });
        }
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
  mcClearTricks(boss, sim);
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

  // Parrying her as she lands staggers her; parry the last one in Act 2's chain and she is off book
  if (boss.state === 'strike_wind') {
    if (boss.phase === 2 && boss.strikesLeft <= 0) {
      mcPutOffBook(boss, sim, 'OFF BOOK!');
    } else {
      boss.state = 'exposed';
      boss.stateTimer = 1.4;
      boss.exposedTimer = 1.4;
      boss.spellTitle = null;
    }
    sim.applyPoise(boss, 25, 'counter');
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
  for (const l of boss.lines) l.lit = Math.max(0, (l.lit || 0) - dt);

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
    if (boss.state !== 'broken') mcClearTricks(boss, sim);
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
      boss.state = 'curtain_wind';
      boss.stateTimer = 0.55;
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

  boss.facing = angleBetween(boss.x, boss.y, p.x, p.y);

  if (boss.state === 'mark_idle') {
    boss.danmakuActive = false;
    boss.spellTitle = null;
    boss.stateTimer -= dt;
    // the last attack's shots clear the stage before the next one is called
    if (boss.stateTimer > 0 || (boss.stateTimer > -1.5 && sim.slugs.filter((s) => s.team === 'e').length > 4)) return;
    const cycle = boss.phase === 1 ? ['strike', 'lines', 'monte'] : ['strike', 'curtain', 'lines', 'monte'];
    if (boss.only ? boss.only === 'half' : boss.blinks >= MC_BLACKOUT_EVERY[boss.phase - 1]) {
      // HOUSE LIGHTS: she takes the far side from you and burns the half you are standing in
      const mid = ARENA.bounds.x + ARENA.bounds.w / 2;
      const spots = boss.marks.filter(([x]) => (x > mid) !== (p.x > mid));
      const [x, y] = spots[Math.floor(Math.random() * spots.length)];
      mcPuff(sim, boss.x, boss.y);
      mcAppear(boss, sim, x, y);
      boss.blinks = 0;
      boss.hitSide = x > mid ? -1 : 1; // the half she is not on
      boss.spellTitle = 'HOUSE LIGHTS';
      boss.state = 'half_wind';
      boss.stateTimer = MC_BLACKOUT_WIND[boss.phase - 1];
      boss.beepT = 0;
      sim.stageBanner = { text: `GET TO THE ${boss.hitSide < 0 ? 'RIGHT' : 'LEFT'}!`, sub: 'HALF THE STAGE IS ABOUT TO BURN', timer: boss.stateTimer, max: boss.stateTimer, col: '#ff3b3b', pri: 3 };
      return;
    }
    // rehearsal drills one attack; a house rule or the like is drilled by waiting for it
    if (boss.only && !['strike', 'curtain', 'lines', 'monte'].includes(boss.only)) { boss.stateTimer = 0.5; return; }
    const move = boss.only || cycle[boss.cycleStep % cycle.length];
    boss.cycleStep++;
    if (move === 'strike') {
      boss.spellTitle = 'ON YOUR MARK';
      boss.strikesLeft = boss.phase === 1 ? 1 : 2; // follow-up dives
      mcVanish(boss, sim);
      mcNextStrike(boss, p);
    } else if (move === 'lines') {
      boss.spellTitle = 'CUE LINES';
      boss.lines = [];
      boss.subCount = boss.phase === 1 ? 4 : 7;
      boss.subTimer = 0;
      boss.state = 'lines_set';
    } else if (move === 'monte') {
      boss.spellTitle = 'WHICH MARK?';
      mcVanish(boss, sim);
      boss.state = 'monte_wind';
      boss.stateTimer = 0.45;
    } else {
      boss.spellTitle = 'CURTAIN CALL';
      boss.danmakuActive = true;
      boss.state = 'curtain_wind';
      boss.stateTimer = 0.55;
    }
    return;
  }

  if (boss.state === 'half_wind' || boss.state === 'half_fire') {
    const b = ARENA.bounds;
    const w = b.w / 2;
    const x = boss.hitSide < 0 ? b.x : b.x + w;
    const max = MC_BLACKOUT_WIND[boss.phase - 1];
    boss.stateTimer -= dt;
    const firing = boss.state === 'half_fire';
    boss.telegraph = { kind: 'half', x, y: b.y, w, h: b.h, side: boss.hitSide, firing, progress: firing ? 1 : 1 - Math.max(0, boss.stateTimer) / max, fromX: boss.x, fromY: boss.y };
    if (!firing) {
      if ((boss.beepT -= dt) <= 0) { // the beeps close up as it charges
        boss.beepT = 0.08 + 0.22 * Math.max(0, boss.stateTimer / max);
        sim.sfx.playTone(880, 880, 0.05, 'square', 0.05);
      }
      if (boss.stateTimer > 0) return;
      boss.state = 'half_fire';
      boss.stateTimer = MC_BLACKOUT_FIRE;
      sim.j.bump(7, 0.04);
      sim.sfx.slam();
      sim.sfx.overdrive();
      return;
    }
    if (p.x > x && p.x < x + w) sim.hurtPlayer(1, boss.x, boss.y, boss, null, null, 'beam');
    if (boss.state === 'half_fire' && boss.stateTimer <= 0) mcRest(boss, 0.6);
    return;
  }

  // ON YOUR MARK: gone, then down on top of you with a slash
  if (boss.state === 'strike_wind') {
    mcVanish(boss, sim);
    boss.stateTimer -= dt;
    const maxT = boss.phase === 1 ? 0.55 : 0.42;
    boss.telegraph = { kind: 'strike', x: boss.strikeX, y: boss.strikeY, r: MC_STRIKE_R, progress: 1 - Math.max(0, boss.stateTimer) / maxT, flash: boss.stateTimer <= 0.14 };
    if (boss.stateTimer > 0) return;
    mcAppear(boss, sim, boss.strikeX, boss.strikeY);
    sim.j.addRing(boss.x, boss.y, MC_STRIKE_R, '#ff3d9a', 0.22);
    sim.j.bump(3.0, 0);
    if (distBetween(boss.x, boss.y, p.x, p.y) <= MC_STRIKE_R + p.r - 4) sim.hurtPlayer(1, boss.x, boss.y, boss, null);
    if (boss.state !== 'strike_wind') return; // parried
    boss.state = 'strike_hold';
    boss.stateTimer = 0.28;
    return;
  }

  if (boss.state === 'strike_hold') {
    boss.stateTimer -= dt;
    if (boss.stateTimer > 0) return;
    // the landing throws a ring: keep moving after you dodge the slash
    mcRing(sim, boss.x, boss.y, boss.phase === 1 ? 9 : 12, boss.strikesLeft * 0.33, boss.phase === 1 ? 62 : 72, boss.phase === 1 ? 0 : 3);
    if (boss.strikesLeft > 0) {
      boss.strikesLeft--;
      mcVanish(boss, sim);
      mcNextStrike(boss, p);
    } else {
      // out of breath: the opening for your combo
      boss.state = 'exposed';
      boss.stateTimer = 0.9;
      boss.exposedTimer = 0.9;
      boss.spellTitle = null;
    }
    return;
  }

  // CUE LINES: she blinks mark to mark drawing a line at you each time; they fire in the order drawn
  if (boss.state === 'lines_set') {
    boss.subTimer -= dt;
    if (boss.subTimer <= 0) {
      if (boss.subCount > 0) {
        boss.subCount--;
        mcPuff(sim, boss.x, boss.y);
        if (!mcBlinkToMark(boss, sim)) return;
        // every other line leads you, so running straight is no longer safe
        const lead = boss.lines.length % 2 ? 0.35 : 0;
        const a = angleBetween(boss.x, boss.y, p.x + p.moveVx * lead, p.y + p.moveVy * lead);
        boss.lines.push({ x0: boss.x, y0: boss.y, x1: boss.x + Math.cos(a) * MC_LINE_LEN, y1: boss.y + Math.sin(a) * MC_LINE_LEN, lit: 0, done: false });
        boss.subTimer = boss.phase === 1 ? 0.34 : 0.24;
      } else {
        boss.state = 'lines_fire';
        boss.subTimer = 0.35;
      }
    }
    boss.telegraph = { kind: 'cuelines', lines: boss.lines };
    return;
  }

  if (boss.state === 'lines_fire') {
    boss.telegraph = { kind: 'cuelines', lines: boss.lines };
    boss.subTimer -= dt;
    if (boss.subTimer > 0) return;
    const line = boss.lines.find((l) => !l.done);
    if (!line) {
      boss.lines = [];
      mcRest(boss, 0.45);
      return;
    }
    line.done = true;
    line.lit = 0.16;
    boss.subTimer = boss.phase === 1 ? 0.24 : 0.18;
    sim.sfx.ricochet(2);
    const dx = line.x1 - line.x0;
    const dy = line.y1 - line.y0;
    const k = Math.max(0, Math.min(1, ((p.x - line.x0) * dx + (p.y - line.y0) * dy) / (dx * dx + dy * dy)));
    if (distBetween(p.x, p.y, line.x0 + dx * k, line.y0 + dy * k) <= p.r + 3) sim.hurtPlayer(1, line.x0, line.y0, boss, null, null, 'beam');
    return;
  }

  // WHICH MARK?: three of her, one real. Only the real one is in the light.
  if (boss.state === 'monte_wind') {
    mcVanish(boss, sim);
    boss.stateTimer -= dt;
    if (boss.stateTimer > 0) return;
    const spots = [0, 1, 2, 3].sort(() => Math.random() - 0.5).slice(0, 3).map((i) => boss.marks[i]);
    mcAppear(boss, sim, spots[0][0], spots[0][1]);
    boss.doubles = spots.slice(1).map(([x, y]) => {
      const d = makeEnemy('cueDouble', x, y);
      sim.enemies.push(d);
      mcPuff(sim, x, y);
      return d;
    });
    boss.monteHp = boss.hp;
    boss.state = 'monte';
    boss.stateTimer = boss.phase === 1 ? 1.2 : 0.95;
    return;
  }

  if (boss.state === 'monte') {
    boss.stateTimer -= dt;
    if (boss.hp < boss.monteHp) {
      mcClearTricks(boss, sim);
      boss.state = 'exposed';
      boss.stateTimer = 1.8;
      boss.exposedTimer = 1.8;
      boss.spellTitle = null;
      sim.j.floatText(boss.x, boss.y - 22, 'CAUGHT!', '#ffcb47', 0.9, { kind: 'word' });
      sim.sfx.bossBreak();
      return;
    }
    // hit a fake and it bursts
    boss.doubles = boss.doubles.filter((d) => {
      if (d.hp > 0) return true;
      mcRing(sim, d.x, d.y, 10, Math.random(), 70);
      return false;
    });
    if (boss.stateTimer > 0) return;
    for (const from of [boss, ...boss.doubles]) {
      const aim = angleBetween(from.x, from.y, p.x, p.y);
      for (let i = -1; i <= 1; i++) {
        sim.slugs.push(makeSlug({
          x: from.x + Math.cos(aim) * 12, y: from.y + Math.sin(aim) * 12,
          vx: Math.cos(aim + i * 0.3) * 105, vy: Math.sin(aim + i * 0.3) * 105,
          team: 'e', dmg: 1, col: '#e8432e', life: 3.5, heavy: boss.phase === 2 && i === 0
        }));
      }
    }
    sim.sfx.shot();
    mcClearTricks(boss, sim);
    mcRest(boss, 0.45);
    return;
  }

  // CURTAIN CALL: a ring of shot from every mark she blinks to, with two parry orbs
  if (boss.state === 'curtain_wind') {
    boss.stateTimer -= dt;
    boss.telegraph = { kind: 'ring', x: boss.x, y: boss.y, r: 26, progress: 1 - Math.max(0, boss.stateTimer) / 0.55, flash: boss.stateTimer <= 0.14 };
    if (boss.stateTimer <= 0) {
      boss.state = 'curtain';
      boss.subCount = 6;
      boss.subTimer = 0;
    }
    return;
  }

  if (boss.state === 'curtain') {
    boss.subTimer -= dt;
    if (boss.subTimer > 0) return;
    if (boss.subCount <= 0) {
      mcRest(boss, 0.6);
      return;
    }
    boss.subCount--;
    mcPuff(sim, boss.x, boss.y);
    if (!mcBlinkToMark(boss, sim)) return;
    mcRing(sim, boss.x, boss.y, 14, boss.subCount * 0.22, 64, 3);
    if (boss.subCount === 3 || boss.subCount === 1) {
      const aim = angleBetween(boss.x, boss.y, p.x, p.y);
      sim.slugs.push(makeSlug({
        x: boss.x + Math.cos(aim) * 12, y: boss.y + Math.sin(aim) * 12,
        vx: Math.cos(aim) * 88, vy: Math.sin(aim) * 88,
        r: 4.5, team: 'e', dmg: 1, col: '#ffcb47', life: 4.0, isSoloist: true
      }));
      sim.j.floatText(boss.x, boss.y - 20, 'PARRY ORB!', '#ffcb47', 0.72, { kind: 'word' });
    }
    boss.subTimer = 0.6;
  }
}
