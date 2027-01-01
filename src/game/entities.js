let _nextEntityId = 1;

export const peekEntityId = () => _nextEntityId;
export const restoreEntityIds = (next) => { _nextEntityId = next; };

export function resetEntityIds() {
  _nextEntityId = 1;
}

export function nextId() {
  return _nextEntityId++;
}

export function makePlayer(x, y) {
  return {
    id: nextId(),
    x, y,
    vx: 0, vy: 0,
    moveVx: 0, moveVy: 0,
    r: 5.5, // hit circle; shrunk along with the drawn size
    aim: 0,
    flip: false,
    hp: 6,
    maxHp: 6,
    encore: 0,
    maxEncore: 100,
    recentPayoffs: [],
    payoffSinceShift: false,
    cds: {
      snip: { q: 0, w: 0, e: 0 },
      rig: { q: 0, w: 0, e: 0 },
      von: { q: 0, w: 0, e: 0 }
    },
    personaIndex: 2, // Start on VON so giant brass gauntlets show immediately
    prevPersonaId: 'von',
    dashCharges: 1,
    ammo: 8,
    reload: 0,
    reloadJam: false,
    wallReloadBonus: false,
    hotRounds: 0,
    heat: 0, // VON's gauntlets: 0..1
    overheated: false,
    heatHold: 0,
    whiteHotCoolTimer: 0,
    violetParryLock: false,
    secondWindReady: false,
    decreeLeap: null,
    tagT: 0, // tag-in: swap right after a partner's hit and the first strike is stronger
    drawCut: 0, // SNIP: time left in which releasing a held swing cuts the whole dash path
    dashFromX: 0,
    dashFromY: 0,
    frenzyArmed: {}, // per persona, re-armed by leaving them, so frenzy takes a real handoff
    frenzyReadyAt: {},
    strings: {}, // big-combo progress (strings.js)
    stringFinish: null,
    frenzyWho: null,
    dashRecharge: 0,
    dashTimer: 0,
    dashGrace: 0,
    chainDashCount: 0,
    wallKickCd: 0,
    wallKickBoostTimer: 0,
    wallKickStacks: 0,
    rushHitIds: new Set(),
    lastDashDirX: 1,
    lastDashDirY: 0,
    dashDx: 1,
    dashDy: 0,
    iframes: 0,
    parryGuard: 0,
    dashGuard: 0, // the dash itself: covers blows, white and orange
    flash: 0,
    atkCd: 0,
    comboStep: 0,
    comboStepTimer: 0,
    punchAnim: 0,
    punchSide: 0,
    cardFlip: false,
    // Timing Counter state
    ctrActive: 0,
    ctrWhiff: 0,
    ctrCd: 0,
    ctrSuccessFlash: 0,
    // Multi-persona "losing control" transition & Fracture Heat
    shiftCd: 0,
    shiftFlash: 0,
    shiftTransTimer: 0,
    shiftTransMax: 0.34,
    shiftDirX: -1,
    shiftDirY: 0,
    fractureHeat: 0,
    fractureTimer: 0,
    sceneStealReady: false,
    refundCd: { snip: 0, rig: 0, von: 0 },
    phraseChain: [], phraseRank: 0, phraseTimer: 0, phraseAt: 0,
    stakeState: null,
    stitchAnchor: null,
    oneHandTimer: 0,
    boomerang: null,
    carryObj: null,
    quickChangeUsed: false,
    // VON R Sovereign Barrage state
    barrageTimer: 0,
    barrageTicks: 0,
    barrageMaxTicks: 14,
    barrageAim: 0,
    // Animation & reactive portrait timers
    animState: 'idle',
    animTime: 0,
    atkAnimTimer: 0,
    atkPortraitTimer: 0,
    hurtPortraitTimer: 0
  };
}

export function makeEnemy(kind, x, y) {
  const defs = {
    dummy: { hp: 999, r: 8, speed: 0, cd: 999 },
    turretDummy: { hp: 999, r: 8, speed: 0, cd: 1.5 },
    imp: { hp: 36, r: 6.5, speed: 34, cd: 1.05 + Math.random() * 0.5 },
    understudy: { hp: 28, r: 6.5, speed: 36, cd: 1.15 + Math.random() * 0.4 },
    ticketTaker: { hp: 28, r: 6.5, speed: 38, cd: 1.0 + Math.random() * 0.4 },
    cueDouble: { hp: 1, r: 10, speed: 0, cd: 999 },
    heckler: { hp: 44, r: 7, speed: 20, cd: 1.15 + Math.random() * 0.45 },
    turret: { hp: 34, r: 6.5, speed: 18, cd: 1.2 + Math.random() * 0.5 },
    usher: {
      hp: 48, r: 8.5, speed: 22, cd: 1.35 + Math.random() * 0.4,
      isElite: true, maxPoise: 50, hasShield: true, shieldArc: 1.05, turnRate: (100 * Math.PI) / 180, kbMult: 0.45
    },
    prompter: {
      hp: 36, r: 7.5, speed: 16, cd: 1.25 + Math.random() * 0.4,
      isElite: true, maxPoise: 40, kbMult: 0.6
    },
    brute: {
      hp: 70, r: 8.5, speed: 20, cd: 1.55 + Math.random() * 0.5,
      isElite: true, maxPoise: 60, kbMult: 0.45
    },
    clerk: { hp: 56, r: 6.5, speed: 62, cd: 0.6, isClerk: true },
    curtainPuller: { hp: 72, r: 7.5, speed: 18, cd: 1.4, isPuller: true },
    choreographer: {
      hp: 82, r: 8, speed: 40, cd: 1.2,
      isElite: true, maxPoise: 70, kbMult: 0.5, isChoreographer: true
    },
    // epic foes (epics.js): no poise, barely pushed
    chandelier: { hp: 320, r: 15, speed: 14, cd: 1, isElite: true, isEpic: true, kbMult: 0.05 },
    trunk: { hp: 460, r: 15, speed: 16, cd: 1, isElite: true, isEpic: true, kbMult: 0.05 },
    piano: { hp: 620, r: 17, speed: 10, cd: 1, isElite: true, isEpic: true, kbMult: 0.05 }
  };
  const d = defs[kind] || defs.imp;
  return {
    id: nextId(),
    kind,
    x, y,
    vx: 0, vy: 0,
    r: d.r,
    hp: d.hp,
    maxHp: d.hp,
    poise: d.maxPoise ?? 0,
    maxPoise: d.maxPoise ?? 0,
    poiseRegenDelay: 0,
    isElite: !!d.isElite,
    isEpic: !!d.isEpic,
    hasShield: !!d.hasShield,
    shieldUp: !!d.hasShield,
    shieldArc: d.shieldArc ?? 1.05,
    turnRate: d.turnRate ?? Math.PI * 2,
    kbMult: d.kbMult ?? 1,
    facing: Math.PI,
    exposedTimer: 0,
    telegraph: null,
    perchIdx: 0,
    blockedTimer: 0,
    speed: d.speed,
    cd: d.cd,
    state: 'idle',
    stateTimer: 0,
    tx: x, ty: y,
    attackHit: false,
    stunTimer: 0,
    flash: 0,
    bleedStacks: 0,
    bleedTimer: 0,
    bleedTick: 0.45,
    cardMarkedTimer: 0,
    lockTurnTimer: 0,
    splatCd: 0,
    pinTimer: 0,
    pinX: x,
    pinY: y,
    impaledByLance: false,
    isThrown: false,
    thrownTimer: 0,
    hitByBowling: new Set(),
    carveCd: 0,
    volleyTimer: 0,
    volleyHits: 0,
    isClerk: !!d.isClerk,
    carriedItems: [],
    grabTimer: 0,
    grabTargetId: null,
    fleeing: false,
    isPuller: !!d.isPuller,
    openSlots: new Set(),
    isChoreographer: !!d.isChoreographer,
    sidestepCd: 0,
    flatFootedTimer: 0,
    flurryLeft: 0,
    flurryTimer: 0,
    isBoss: false,
    isDummy: kind === 'dummy' || kind === 'turretDummy'
  };
}

export function makeToy(kind, x, y) {
  if (kind === 'flashPot') {
    return {
      id: nextId(),
      kind: 'flashPot',
      x, y,
      r: 7,
      active: true,
      fuseTimer: -1,
      resetTimer: 0,
      enemyLit: false
    };
  }
  return {
    id: nextId(),
    kind: 'sandbag',
    x, y,
    homeX: x,
    homeY: y,
    r: 7,
    state: 'hanging',
    timer: 0,
    resetTimer: 0,
    swingVx: 0,
    swingVy: 0,
    hitIds: new Set()
  };
}

const ENEMY_SHOT_REACH = 1.25; // shots last long enough to cross the arena

export function makeSlug(opts) {
  return {
    id: nextId(),
    tag: 'SLUG',
    x: opts.x,
    y: opts.y,
    vx: opts.vx,
    vy: opts.vy,
    r: opts.r ?? (opts.heavy ? 4.5 : 3.5),
    heavy: !!opts.heavy, // violet: only a SNIP charged cut or a parry sends it back. Red is only ever dodged
    team: opts.team || 'p',
    born: opts.born || opts.team || 'p', // 'e' on a player shot means it was reflected: it hurts, but nothing combos off it
    dmg: opts.dmg ?? 6,
    col: opts.col || '#5ee0a8',
    life: (opts.life ?? 2.8) * (opts.team === 'e' ? ENEMY_SHOT_REACH : 1),
    maxLife: (opts.life ?? 2.8) * (opts.team === 'e' ? ENEMY_SHOT_REACH : 1),
    hanging: !!opts.hanging,
    hangPhase: opts.hanging ? 'zip' : 'none',
    hangTimer: opts.hanging ? 0.16 : 0,
    baseAngle: Math.atan2(opts.vy, opts.vx),
    boosted: !!opts.boosted,
    sliced: opts.sliced ?? 0,
    bleedOnHit: opts.bleedOnHit ?? 0,
    pierce: opts.pierce ?? 1,
    hitIds: new Set(),
    explosive: !!opts.explosive,
    isShrapnel: !!opts.isShrapnel,
    countered: !!opts.countered,
    bouncedOnce: !!opts.bouncedOnce,
    poiseCredited: !!opts.poiseCredited,
    payoffCredited: !!opts.payoffCredited,
    noBank: !!opts.noBank,
    comped: !!opts.comped,
    fromBridge: !!opts.fromBridge,
    staked: false,
    shovedOnce: false,
    isCurtain: !!opts.isCurtain,
    isSoloist: !!opts.isSoloist,
    lastRound: !!opts.lastRound,
    reloadedClip: false,
    seekBleed: !!opts.seekBleed
  };
}

// Give a shot a path other than straight (see _steerShot). It keeps the heading and speed it was fired with.
export function setPath(s, motion, extra = {}) {
  return Object.assign(s, {
    motion, age: 0, dir: Math.atan2(s.vy, s.vx), speed: Math.hypot(s.vx, s.vy),
    turn: 0, bend: 0, back: 0, warp: 0, bounced: false
  }, extra);
}

// Bends a shot fired `off` radians wide of a spot `reach` away, so that it arcs back through it.
export function setHook(s, off, reach) {
  const v = Math.hypot(s.vx, s.vy);
  const turn = (2 * v * Math.sin(Math.abs(off))) / Math.max(40, reach);
  return setPath(s, 'curve', { turn: -Math.sign(off) * turn, bend: (2 * Math.abs(off)) / turn });
}

// Out past a spot `reach` away, stops, and comes back the way it went.
export function setBoomerang(s, reach, speed = 150) {
  const back = (2 * (reach + 22)) / speed;
  const a = Math.atan2(s.vy, s.vx);
  s.vx = Math.cos(a) * speed; s.vy = Math.sin(a) * speed;
  s.life = s.maxLife = back * 2 + 0.4;
  return setPath(s, 'boomerang', { back });
}

// Hangs almost still, then picks up speed.
export function setAccel(s) {
  return setPath(s, 'accel', { speed: 22 });
}

export function makeNeedle(opts) {
  return {
    id: nextId(),
    tag: 'BLADE',
    x: opts.x,
    y: opts.y,
    vx: opts.vx ?? 0,
    vy: opts.vy ?? 0,
    r: 5,
    angle: opts.angle ?? 0,
    spin: opts.spin ?? 11,
    life: opts.life ?? 4.2,
    maxLife: opts.life ?? 4.2,
    mode: opts.mode || 'pin', // pin | mantle | lance | prism
    orbitAngle: opts.orbitAngle ?? 0,
    orbitRadius: opts.orbitRadius ?? 21,
    hitCooldown: new Map(),
    hitIds: new Set(),
    pierce: opts.pierce ?? 2,
    dmg: opts.dmg ?? 4,
    zipUsed: false,
    shieldCharges: 1,
    fromLooseThread: !!opts.fromLooseThread,
    comped: !!opts.comped,
    fromBridge: !!opts.fromBridge,
    noPrism: !!opts.noPrism,
    noMantle: !!opts.noMantle,
    returnStitchUsed: !!opts.returnStitchUsed,
    shovedOnce: false,
    payoffCredited: false,
    lanceBonusDmg: opts.lanceBonusDmg ?? 0
  };
}

// RIG's mines and dice grow to 3x damage over 8s. Dice wait forever; mines last twice their listed life.
export const SETUP_RIPE_SECONDS = 8;
export const setupGrowth = (o) => 1 + 2 * Math.min(1, (o.age || 0) / SETUP_RIPE_SECONDS);

const MINE_LIFE = 2;

export function makeTrap(opts) {
  return {
    id: nextId(),
    tag: 'TRAP',
    x: opts.x,
    y: opts.y,
    vx: opts.vx ?? 0,
    vy: opts.vy ?? 0,
    lastAngle: Math.atan2(opts.vy ?? 0, opts.vx ?? 1),
    r: 6.5,
    life: (opts.life ?? 9.5) * MINE_LIFE,
    age: 0,
    armTimer: opts.armTimer ?? 0.25,
    detonateTimer: -1,
    overcharged: false,
    chainDepth: opts.chainDepth ?? 0,
    comped: !!opts.comped,
    fromBridge: !!opts.fromBridge,
    threadTimer: 0,
    threadX: opts.x,
    threadY: opts.y,
    flungTimer: 0,
    dragEnemyId: null,
    shovedOnce: false
  };
}

export function makeDie(opts) {
  return {
    id: nextId(),
    tag: 'DICE',
    x: opts.x,
    y: opts.y,
    vx: opts.vx ?? 0,
    vy: opts.vy ?? 0,
    lastAngle: Math.atan2(opts.vy ?? 0, opts.vx ?? 1),
    r: 6.5,
    bounces: 0,
    maxBounces: 3,
    face: opts.face ?? (1 + Math.floor(Math.random() * 6)),
    spinTimer: 0.08,
    life: opts.life ?? 4.2,
    age: 0,
    cracked: false,
    isSplit: !!opts.isSplit,
    sharedPayoffKey: opts.sharedPayoffKey ?? null,
    noMine: !!opts.noMine,
    highRoller: false,
    comped: !!opts.comped
  };
}
