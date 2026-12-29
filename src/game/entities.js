let _nextEntityId = 1;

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
    r: 7,
    aim: 0,
    flip: false,
    hp: 6,
    maxHp: 6,
    energy: 75,
    maxEnergy: 100,
    personaIndex: 2, // Start on VON so giant brass gauntlets show immediately!
    dashCharges: 2,
    dashRecharge: 0,
    dashTimer: 0,
    dashGrace: 0,
    chainDashCount: 0,
    wallKickCd: 0,
    rushHitIds: new Set(),
    lastDashDirX: 1,
    lastDashDirY: 0,
    dashDx: 1,
    dashDy: 0,
    iframes: 0,
    flash: 0,
    atkCd: 0,
    comboStep: 0,
    comboStepTimer: 0,
    punchAnim: 0,
    punchSide: 0,
    // Timing Counter state
    ctrActive: 0,
    ctrWhiff: 0,
    ctrCd: 0,
    ctrSuccessFlash: 0,
    // Shift brief snap-cancel
    shiftCd: 0,
    shiftFlash: 0,
    // Character animation & portrait expression timers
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
    imp: { hp: 20, r: 6.5, speed: 34, cd: 1.05 + Math.random() * 0.5 },
    turret: { hp: 18, r: 6.5, speed: 18, cd: 1.2 + Math.random() * 0.5 },
    brute: { hp: 42, r: 8.5, speed: 20, cd: 1.55 + Math.random() * 0.5 }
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
    splatCd: 0,
    pinTimer: 0,
    pinX: x,
    pinY: y,
    impaledByLance: false,
    isThrown: false,
    thrownTimer: 0,
    hitByBowling: new Set(),
    isDummy: kind === 'dummy' || kind === 'turretDummy'
  };
}

export function makeSlug(opts) {
  return {
    id: nextId(),
    tag: 'SLUG',
    x: opts.x,
    y: opts.y,
    vx: opts.vx,
    vy: opts.vy,
    r: opts.r ?? 3.5,
    team: opts.team || 'p',
    dmg: opts.dmg ?? 6,
    col: opts.col || '#5ee0a8',
    life: opts.life ?? 2.8,
    maxLife: opts.life ?? 2.8,
    hanging: !!opts.hanging,
    hangPhase: opts.hanging ? 'zip' : 'none', // zip -> hover -> accel
    hangTimer: opts.hanging ? 0.16 : 0,
    baseAngle: Math.atan2(opts.vy, opts.vx),
    boosted: !!opts.boosted,
    sliced: opts.sliced ?? 0, // capped at 2 to avoid exponential spawn
    bleedOnHit: opts.bleedOnHit ?? 0,
    pierce: opts.pierce ?? 1,
    hitIds: new Set(),
    explosive: !!opts.explosive,
    isShrapnel: !!opts.isShrapnel,
    countered: !!opts.countered
  };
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
    ricochetCharges: opts.ricochetCharges ?? 2,
    shieldCharges: 1
  };
}

export function makeTrap(opts) {
  return {
    id: nextId(),
    tag: 'TRAP',
    x: opts.x,
    y: opts.y,
    vx: opts.vx ?? 0,
    vy: opts.vy ?? 0,
    r: 6.5,
    life: opts.life ?? 9.5,
    armTimer: opts.armTimer ?? 0.25,
    detonateTimer: -1, // >=0 means queued chain detonation
    overcharged: false
  };
}
