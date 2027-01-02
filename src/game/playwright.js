// THE PLAYWRIGHT: the author who wrote SNIP, RIG and VON. The last boss.
// A bullet fight in set scenes, one idea each. Shots are colour coded: WHITE breaks to a
// attack (cut your own path), VIOLET is parried or walked around, ORANGE blows up if you hit it.
// GUARD: they raise a shield and you hold your attacks, or the script punishes you.
// Act Break at half health; at zero they fall and you get a victory lap.
import { angleBetween, distBetween } from '../engine/math.js';
import { ARENA, raiseBlocks, dropBlocks, mx, my } from './world.js';
import { makeSlug, setAccel, setBoomerang, setHook } from './entities.js';

export const PW_HOME = [mx(200), my(130)];
// Bombs lobbed during FIRE WALLS: a circle fills on the floor, then it goes off.
export const PW_BOMB = { r: 24, fuse: 1.3, every: [1.3, 1.0], lead: 75 }; // lead: px ahead of you, round the circle the way the walls turn
// FIRE WALLS: each arm drops `skip` shots in every `of`, a narrow slot to squeeze through
// The walls ripple: every shot sways `sway` px either side of its lane as it flies out. They all sway
// alike, so the lanes between two walls bend but never narrow.
const PW_WALL = { speed: 72, sway: 14, freq: 5.5 };
const PW_WALL_HOLD = 0.9; // the walls fire straight down the drawn lines this long before they turn
const PW_STORM = { count: 56, speed: [90, 102], turn: 0.75 };
// Seconds of warning before the first shot of these scenes; [first meeting, after that]. The paths the
// opening shots will take are drawn on the floor meanwhile (see pwWarnPoint).
const PW_WARN = { fire: [4.2, 3.4], redacted: [4.2, 3.4] };
// the first time you meet a scene its opening is slowed, so the rule can be read before it bites
const PW_FIRST = { speed: 0.7, turn: 0.55, secs: 2.5 };
const PW_WALL_GAP = { of: 20, skip: 2, stagger: 7 };
export const PW_GUARD_CHUNK = 340; // damage taken between two guards
export const PW_SHOUT = 0.75; // shield rising: hits bounce, no punishment yet
export const PW_GUARD_TIME = [3.6, 4.2];
export const PW_LAP = 8;
export const PW_ACT_BREAK = 2.8;
// Every few scenes the author loses the thread: nothing fires and everything lands in full.
export const PW_STAGGER = { after: 4, secs: 4 }; // counts set scenes only
const PW_PLAIN = { chase: 7, volley: 6 }; // seconds of ordinary fighting
// TYPEWRITER: a solid spray with one gap that sweeps round
const PW_TYPE = { every: 0.22, count: 24, speed: 105, half: 0.42, omega: [1.05, 1.3], windup: 0.9, live: [3.8, 4.8] };
// Cover, raised for the scenes that need it.
export const PW_SHELVES = [[122, 84], [278, 84], [122, 178], [278, 178]].map(([x, y]) => [mx(x), my(y)]);
const PW_GUARD_SHELVES = [[118, 130], [282, 130]].map(([x, y]) => [mx(x), my(y)]);

const PW_CYCLE = [
  ['chase', 'blank', 'strokes', 'volley', 'redacted', 'talkback', 'chase', 'fire', 'commas', 'volley', 'fourthwall', 'typewriter', 'chase', 'cover', 'volley'],
  ['chase', 'typewriter', 'fire', 'volley', 'strokes', 'blank', 'chase', 'commas', 'fourthwall', 'volley', 'talkback', 'redacted', 'chase', 'cover', 'volley']
];
const PW_LINES = ['HOLD YOUR CUE!', 'NOT IN THE SCRIPT!', 'SILENCE. I AM WRITING.', 'NOT ONE MORE LINE!'];
const RED = '#e8432e';
const VIOLET = '#a855f7';
const WHITE = '#fff6e5';
const ORANGE = '#ff9d2e';

const pwClamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const pwWrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function makePlaywright() {
  const [x, y] = PW_HOME;
  return {
    id: 9003,
    kind: 'boss',
    bossId: 'playwright',
    name: 'THE PLAYWRIGHT',
    victoryTitle: 'THE FINAL CURTAIN!',
    isBoss: true,
    isDummy: false,
    x, y, vx: 0, vy: 0, r: 14,
    hp: 1300, maxHp: 1300, phase2Hp: 650,
    poise: 130, maxPoise: 130, poiseRegenDelay: 0,
    lastPayoffKind: null, hasDerivative: false,
    phase: 1, phase2Triggered: false,
    danmakuActive: true, // bullet fight: the player's hit circle is the small one
    spellTitle: null,
    state: 'intro', stateTimer: 2.2, sub: 0, subTimer: 0,
    cycleStep: 0, spin: 0, scenes: 0, winded: false, orbit: 1,
    met: {}, first: false, warn: 0, warnMax: 0, tell: null, burst: null, bombs: [], antiMelee: false,
    guarding: false, guardCount: 0, lastHp: 1300, sinceGuard: 0, punishCd: 0, blockedAt: -9,
    punishes: 0, lap: false, lapT: 0,
    seen: {},
    facing: Math.PI, telegraph: null,
    invulnTimer: 0, exposedTimer: 0, stunTimer: 0, flash: 0,
    bleedStacks: 0, bleedTimer: 0, bleedTick: 0.65, splatCd: 0,
    pinTimer: 0, pinX: x, pinY: y, impaledByLance: false, isThrown: false, thrownTimer: 0,
    hitByBowling: new Set(), kbMult: 0, carveCd: 0, volleyTimer: 0, volleyHits: 0,
    cardMarkedTimer: 0, lockTurnTimer: 0
  };
}

function pwBanner(sim, text, sub, col = '#ffcb47', secs = 2, pri = 2) {
  sim.stageBanner = { text, sub, timer: secs, max: secs, col, pri };
}

// Banner the first time an attack shows up, so the rule is taught once.
function pwTeach(boss, sim, key, text, sub, col) {
  if (boss.seen[key]) return;
  boss.seen[key] = true;
  pwBanner(sim, text, sub, col, 2.2);
}

// One shot. `kind` is how it moves (see _steerShot). `tone` is 'orange', 'white', 'violet' or 'red'.
function pwShot(sim, x, y, angle, speed, tone = 'red', r = 3.2, dmg = 1, kind = null, extra = null) {
  const off = extra?.at ? 0 : 14;
  const violet = tone === 'violet';
  const s = makeSlug({
    x: x + Math.cos(angle) * off, y: y + Math.sin(angle) * off,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    r, team: 'e', dmg, col: violet ? VIOLET : tone === 'white' ? WHITE : tone === 'red' ? RED : ORANGE, isCurtain: true, heavy: violet
  });
  s.soft = tone === 'white';
  s.bomb = tone === 'orange';
  s.red = tone === 'red';
  if (s.bomb) s.r = 8; // oranges are few and big
  s.fromPattern = true;
  s.life = s.maxLife = extra?.life || 6;
  if (kind) Object.assign(s, { motion: kind, age: 0, dir: angle, speed, turn: 0, bend: 0, back: 0, warp: 0, bounced: false });
  if (extra) Object.assign(s, extra);
  sim.slugs.push(s);
  return s;
}

// An even ring. `tone(i)` picks each shot's colour.
// White is the way through, so there is never much of it: `of` slots, `wide` of them white.
const pwGap = (of, wide) => (i) => (i % of < wide ? 'white' : 'red');

function pwRingShots(sim, boss, count, offset, speed, tone = () => 'red', dmg = 1) {
  for (let i = 0; i < count; i++) pwShot(sim, boss.x, boss.y, offset + (i / count) * Math.PI * 2, speed, tone(i), 3.2, dmg);
  sim.sfx.shot();
}

/* ---------------------------------------------------------------- guard */

function pwStartGuard(boss, sim) {
  boss.sinceGuard = 0;
  boss.guarding = true;
  boss.tell = null;
  boss.burst = null;
  boss.bombs = [];
  boss.antiMelee = false;
  dropBlocks();
  raiseBlocks(PW_GUARD_SHELVES);
  boss.state = 'shout';
  boss.stateTimer = PW_SHOUT;
  boss.spellTitle = 'HOLD YOUR FIRE';
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e');
  // whatever is already in the air or parked was not aimed at the shield
  for (const s of sim.slugs) if (s.team === 'p') s.preGuard = true;
  const line = PW_LINES[boss.guardCount % PW_LINES.length];
  boss.guardCount++;
  pwBanner(sim, line, 'STOP ATTACKING AND DODGE', '#ff3b3b', 2.2, 3);
  sim.j.addRing(boss.x, boss.y, 34, '#ffcb47', PW_SHOUT);
  sim.sfx.curtainRise();
}

function pwEndGuard(boss, sim) {
  boss.guarding = false;
  boss.spellTitle = null;
  boss.lastHp = boss.hp;
  boss.sinceGuard = 0;
  pwRest(boss, 1.0);
  sim.j.floatText(boss.x, boss.y - 24, 'PAGE TURNED', '#ffcb47', 0.8, { kind: 'word' });
}

// Called for every hit on the shield. Only an attack made now counts: mines, parked
// shots, pins and bleeding that were already there just bounce.
export function playwrightGuardHit(boss, sim, opts) {
  const direct = !!(opts.melee || opts.own || opts.direct);
  if (!opts.silent && !(boss.blockedAt > sim.time - 0.4)) {
    boss.blockedAt = sim.time;
    sim.j.floatText(boss.x, boss.y - 18, 'BLOCKED', '#f2e5c6', 0.5, { kind: 'word' });
    sim.sfx.whiff();
  }
  if (!direct || boss.state !== 'guard' || boss.punishCd > 0) return;
  boss.punishCd = 1.6;
  boss.punishes++;
  boss.burst = { wait: 0.4, waves: 3, angle: angleBetween(boss.x, boss.y, sim.player.x, sim.player.y) };
  sim.j.floatText(boss.x, boss.y - 30, 'I DID NOT WRITE THAT!', '#ff3b3b', 1.3, { kind: 'word' });
  sim.j.addRing(boss.x, boss.y, 30, '#ff3b3b', 0.4);
  sim.j.bump(3.5, 0.03);
  sim.sfx.slam();
}

function pwUpdateBombs(boss, sim, dt) {
  for (let i = boss.bombs.length - 1; i >= 0; i--) {
    const b = boss.bombs[i];
    if ((b.t -= dt) > 0) continue;
    boss.bombs.splice(i, 1);
    sim.j.addRing(b.x, b.y, PW_BOMB.r, '#ff9d2e', 0.3);
    sim.j.spark(b.x, b.y, '#ff9d2e', 14, 100, 0.3);
    sim.j.bump(2.5, 0.02);
    sim.sfx.slam();
    const p = sim.player;
    if (distBetween(b.x, b.y, p.x, p.y) <= PW_BOMB.r + 3) sim.hurtPlayer(1, b.x, b.y, null, null, 'BOMB BLASTS');
  }
}

function pwUpdateBurst(boss, sim, dt) {
  const bu = boss.burst;
  if (!bu) return;
  if ((bu.wait -= dt) > 0) return;
  bu.wait = 0.4;
  pwRingShots(sim, boss, 20, bu.angle + bu.waves * (Math.PI / 20), 75, () => 'violet', 2);
  if (--bu.waves <= 0) boss.burst = null;
}

/* ---------------------------------------------------------------- phases */

function pwRest(boss, seconds) {
  boss.state = 'rest';
  boss.stateTimer = seconds;
  boss.spellTitle = null;
}

function pwClear(boss, sim) {
  dropBlocks();
  boss.tell = null;
  boss.burst = null;
  boss.bombs = [];
  boss.gap = null;
  boss.antiMelee = false;
  boss.guarding = false;
  boss.spellTitle = null;
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e');
}

export function triggerPlaywrightPhase2(boss, sim) {
  pwClear(boss, sim);
  boss.phase = 2;
  boss.phase2Triggered = true;
  boss.hp = boss.phase2Hp;
  boss.lastHp = boss.hp;
  boss.sinceGuard = 0;
  boss.stunTimer = 0;
  boss.exposedTimer = 0;
  boss.poise = boss.maxPoise;
  boss.state = 'act_break';
  boss.stateTimer = PW_ACT_BREAK;
  boss.invulnTimer = PW_ACT_BREAK;
  boss.cycleStep = 0;
  boss.scenes = 0;
  boss.winded = false;
  pwBanner(sim, 'ACT BREAK', 'NEW DRAFT. FASTER.', '#c77dff', PW_ACT_BREAK, 3);
  sim.j.addRing(boss.x, boss.y, 90, '#c77dff', 0.6);
  sim.j.bump(6, 0.04);
  sim.sfx.curtainRise();
}

export function startPlaywrightLap(boss, sim) {
  pwClear(boss, sim);
  boss.hp = 0;
  boss.ghostHp = 0;
  boss.lap = true;
  boss.lapT = PW_LAP;
  boss.state = 'lap';
  boss.stunTimer = 0;
  boss.exposedTimer = 0;
  boss.invulnTimer = 0;
  boss.bleedStacks = 0;
  boss.fallTime ??= sim.time; // the clock stops when they fall, not after the lap
  sim.curse = null;
  sim.disarm = null;
  sim.player.disarmed = false;
  sim.player.swapLocked = false;
  pwBanner(sim, 'VICTORY LAP!', 'THEY ARE DOWN. LET THEM HAVE IT.', '#ffcb47', 2.4, 3);
  sim.j.spark(boss.x, boss.y, '#f2e5c6', 40, 130, 0.8);
  sim.j.bump(7, 0.05);
  sim.sfx.slam();
  sim.sfx.jackpot();
}

// A hit during the lap: full value, piling up, changes nothing but the run's numbers.
export function playwrightLapHit(sim, boss, dmg, opts) {
  const n = Math.max(1, Math.round(dmg));
  boss.flash = 0.1;
  sim.combo++;
  sim.comboTimer = 2.8;
  sim.run.maxCombo = Math.max(sim.run.maxCombo || 0, sim.combo);
  sim.creditDamage(n);
  sim.dpsLog.push({ t: sim.time, d: n });
  const col = opts.col || '#ffcb47';
  sim.j.spark(boss.x, boss.y, col, 6, 70, 0.3);
  sim.j.floatText(boss.x + (Math.random() - 0.5) * 34, boss.y - 8 - Math.random() * 18, `${n}`, col, 0.9, { kind: 'num', amount: n, crit: !!opts.crit });
  if (!opts.silent) { sim.sfx.hit(); sim.j.bump(1.2, 0); }
}

function pwUpdateLap(boss, sim, dt) {
  const p = sim.player;
  p.ammo = 8; p.reload = 0; p.reloadJam = false;
  p.heat = 0; p.overheated = false;
  if (p.pendingSwing > 0) p.chargeT = 5; // every swing is fully charged
  boss.spellTitle = `VICTORY LAP ${Math.ceil(Math.max(0, boss.lapT))}`;
  if ((boss.lapT -= dt) > 0) return;
  sim.enemies = sim.enemies.filter((e) => e !== boss);
  sim.run.kills = (sim.run.kills || 0) + 1;
  sim.run.roomsCleared = (sim.run.roomsCleared || 0) + 1;
  sim._startBossFall(boss, true, 99); // already collapsed: straight to the curtain call
}

/* ---------------------------------------------------------------- patterns */

function pwAim(boss, sim) {
  return angleBetween(boss.x, boss.y, sim.player.x, sim.player.y);
}

const pwWalls = (boss) => (boss.phase === 2 ? 4 : 3);
const pwStormSpeed = (boss) => PW_STORM.speed[boss.phase - 1] * (boss.first ? PW_FIRST.speed : 1);
const pwStormWay = (boss) => ((boss.sub + (boss.half ? 1 : 0)) % 2 ? 1 : -1);

// The scene being warned about right now, or null. A guard or a stagger changes the state, which ends it.
export function pwWarning(boss) {
  return boss.warn > 0 && PW_WARN[boss.state] ? boss.state : null;
}

// How many opening paths to draw: every wall, but only some of the storm's shots.
export const pwWarnPaths = (boss) => (boss.state === 'fire' ? pwWalls(boss) : PW_STORM.count / 6);

// Where the opening shot on path `i` will be `t` seconds after it is fired.
export function pwWarnPoint(boss, i, t) {
  const a = boss.spin + (i / pwWarnPaths(boss)) * Math.PI * 2;
  let out, side;
  if (boss.state === 'fire') {
    out = 14 + PW_WALL.speed * t;
    side = PW_WALL.sway * Math.sin(PW_WALL.freq * t);
  } else {
    const turn = pwStormWay(boss) * PW_STORM.turn;
    const round = pwStormSpeed(boss) / turn; // it flies along a circle this wide
    out = 14 + round * Math.sin(turn * t);
    side = round * (1 - Math.cos(turn * t));
  }
  return { x: boss.x + Math.cos(a) * out - Math.sin(a) * side, y: boss.y + Math.sin(a) * out + Math.cos(a) * side };
}

// Counts the warning down with a rising tick; true while it still holds the scene back.
function pwUpdateWarning(boss, sim, dt) {
  if (!pwWarning(boss)) return false;
  const beat = Math.ceil(boss.warn / 0.5);
  boss.warn -= dt;
  if (Math.ceil(boss.warn / 0.5) < beat) {
    const f = 300 + 520 * (1 - Math.max(0, boss.warn) / boss.warnMax);
    sim.sfx.playTone(f, f * 1.2, 0.09, 'square', 0.045);
  }
  return boss.warn > 0;
}

function pwBegin(boss, sim, name) {
  const two = boss.phase === 2;
  dropBlocks();
  boss.antiMelee = false;
  boss.state = name;
  boss.lastPattern = name;
  if (!PW_PLAIN[name]) boss.scenes++;
  boss.sub = 0;
  boss.subTimer = 0.6;
  boss.first = !boss.met[name];
  boss.met[name] = true;
  boss.warn = boss.warnMax = PW_WARN[name] ? PW_WARN[name][boss.first ? 0 : 1] : 0;
  if (boss.warn) {
    // the stage is wiped so the lines can be read and walked to
    for (const s of sim.slugs) if (s.team === 'e') sim.j.spark(s.x, s.y, '#9c8899', 2, 30, 0.18);
    sim.slugs = sim.slugs.filter((s) => s.team !== 'e');
    boss.bombs = [];
  }
  if (PW_PLAIN[name]) {
    boss.stateTimer = PW_PLAIN[name];
    boss.subTimer = 0.9;
    boss.orbit = Math.random() < 0.5 ? -1 : 1;
  } else if (name === 'blank') {
    boss.sub = two ? 5 : 4;
    boss.spellTitle = 'THE BLANK PAGE';
    pwTeach(boss, sim, 'blank', 'THE BLANK PAGE', 'BREAK THE WHITE STRETCH. RED CANNOT BE DASHED', WHITE);
  } else if (name === 'strokes') {
    boss.stateTimer = two ? 6 : 5;
    boss.way = Math.random() < 0.5 ? -1 : 1;
    boss.turned = false;
    boss.spellTitle = 'QUILL STROKES';
    pwTeach(boss, sim, 'strokes', 'QUILL STROKES', 'WALK WITH THE SPIN, OR BREAK A WHITE ARM', '#ffcb47');
  } else if (name === 'commas') {
    boss.sub = two ? 5 : 4;
    boss.spellTitle = 'COMMA, PAUSE';
    pwTeach(boss, sim, 'commas', 'COMMA, PAUSE', 'THEY STOP, THEN DART AT YOU. KEEP MOVING', '#ffcb47');
  } else if (name === 'typewriter') {
    const dir = Math.random() < 0.5 ? -1 : 1;
    boss.gap = { ang: pwAim(boss, sim), dir, wait: PW_TYPE.windup, t: PW_TYPE.live[boss.phase - 1], turn: two ? PW_TYPE.live[1] / 2 : -1 };
    boss.subTimer = 0;
    boss.spellTitle = 'TYPEWRITER';
    pwTeach(boss, sim, 'type', 'TYPEWRITER', 'KEEP UP WITH THE GAP', '#ffcb47');
  } else if (name === 'talkback') {
    boss.sub = two ? 4 : 3;
    boss.half = false;
    boss.subTimer = 1.2;
    boss.spellTitle = 'TALK BACK - VON';
    pwBanner(sim, 'TALK BACK', 'VON [3]: PUNCH THE WHITE BACK AT THEM', '#dfa43a', 1.8);
  } else if (name === 'cover') {
    boss.sub = two ? 7 : 5;
    boss.volley = 0;
    boss.subTimer = boss.first ? 1.8 : 1.0;
    boss.spellTitle = 'BETWEEN THE SHELVES';
    raiseBlocks(PW_SHELVES);
    for (const [x, y] of PW_SHELVES) sim.j.addRing(x, y, 18, '#ffcb47', 0.5);
    sim.sfx.slam();
    pwTeach(boss, sim, 'cover', 'BETWEEN THE SHELVES', 'HIDE BEHIND THEM', '#ffcb47');
  } else if (name === 'redacted') {
    // a violet storm, swirling out in pairs: one parry and one dash will not cover it. SNIP's charged
    // cut will.
    boss.sub = two ? 4 : 3;
    boss.half = false;
    boss.subTimer = 0;
    boss.spellTitle = 'VIOLET STORM - SNIP';
    pwBanner(sim, 'VIOLET STORM', 'BACK AWAY. SNIP [1]: HOLD CLICK TO REFLECT YOUR WAY OUT', '#c77dff', boss.warn);
  } else if (name === 'fire') {
    boss.stateTimer = two ? 8 : 7;
    boss.way = Math.random() < 0.5 ? -1 : 1;
    boss.turned = false;
    boss.subTimer = 0;
    boss.bombIn = boss.first ? 3 : 1.6;
    boss.hold = PW_WALL_HOLD;
    boss.opening = boss.first ? PW_FIRST.secs : 0;
    boss.spin = pwAim(boss, sim) + Math.PI / 3; // never start on top of the player
    boss.spellTitle = 'FIRE WALLS';
    pwBanner(sim, 'FIRE WALLS', 'GET BETWEEN THE LINES. WALK WITH THE ARROWS', '#ff9d2e', boss.warn);
  } else if (name === 'fourthwall') {
    // they close the fourth wall: only RIG's shots reach them
    boss.stateTimer = two ? 8 : 7;
    boss.antiMelee = true;
    boss.way = Math.random() < 0.5 ? -1 : 1;
    boss.subTimer = 0.8;
    boss.ringIn = 1.4;
    boss.opening = boss.first ? PW_FIRST.secs : 0;
    boss.spellTitle = 'FOURTH WALL - RIG';
    pwBanner(sim, 'THE FOURTH WALL', 'ONLY RIG [2] CAN REACH THEM. KEEP YOUR DISTANCE', '#5ee0a8', 1.8);

  }
}

function pwUpdatePattern(boss, sim, dt) {
  const two = boss.phase === 2;
  if (pwUpdateWarning(boss, sim, dt)) return;
  boss.subTimer -= dt;
  if (boss.state === 'chase') {
    // they get up and come after you, throwing a short aimed fan now and then
    if ((boss.stateTimer -= dt) <= 0) { pwRest(boss, 0.8); return; }
    const p = sim.player;
    if (distBetween(boss.x, boss.y, p.x, p.y) > 70) {
      const a = angleBetween(boss.x, boss.y, p.x, p.y);
      boss.x += Math.cos(a) * (two ? 48 : 40) * dt; boss.y += Math.sin(a) * (two ? 48 : 40) * dt;
    }
    if (boss.subTimer > 0) return;
    boss.subTimer = two ? 1.25 : 1.5;
    boss.sub++;
    const aim = pwAim(boss, sim);
    if (boss.sub % 4 === 2) pwShot(sim, boss.x, boss.y, aim + 0.5, 50, 'orange');
    for (let i = -2; i <= 2; i++) {
      const s = pwShot(sim, boss.x, boss.y, aim + i * 0.22, 84, i === 0 && boss.sub % 2 ? 'violet' : 'white');
      if (boss.sub % 3 === 0) setAccel(s);
    }
    sim.sfx.shot();
  } else if (boss.state === 'volley') {
    // strolling across the stage, one readable shape at a time
    if ((boss.stateTimer -= dt) <= 0) { pwRest(boss, 0.8); return; }
    const to = PW_HOME[0] + boss.orbit * mx(90) * 0.6;
    boss.x += pwClamp(to - boss.x, -30 * dt, 30 * dt);
    if (Math.abs(to - boss.x) < 2) boss.orbit = -boss.orbit;
    if (boss.subTimer > 0) return;
    boss.subTimer = two ? 1.2 : 1.45;
    const aim = pwAim(boss, sim);
    const reach = distBetween(boss.x, boss.y, sim.player.x, sim.player.y);
    const kind = boss.sub++ % 3;
    for (let i = -1; i <= 1; i++) {
      if (kind === 0) {
        for (const side of [-1, 1]) if (i === 0) setHook(pwShot(sim, boss.x, boss.y, aim + side * 0.6, 86, 'white'), side * 0.6, reach);
      } else if (kind === 1) setBoomerang(pwShot(sim, boss.x, boss.y, aim + i * 0.3, 150, i ? 'white' : 'violet'), reach);
      else setAccel(pwShot(sim, boss.x, boss.y, aim + i * 0.5, 84, i ? 'white' : 'orange'));
    }
    sim.sfx.shot();
  } else if (boss.state === 'blank') {
    // rings too tight to slip through: find the white stretch and break it. Violet you parry or avoid.
    if (boss.subTimer > 0) return;
    if (boss.sub <= 0) { pwRest(boss, 1.2); return; }
    boss.sub--;
    const slow = boss.first;
    boss.first = false;
    boss.subTimer = slow ? 3 : two ? 1.15 : 1.4;
    boss.spin += 0.55;
    const n = 40;
    pwRingShots(sim, boss, n, boss.spin, (two ? 62 : 54) * (slow ? PW_FIRST.speed : 1), (i) => (i % (n / 2) < 7 ? 'white' : 'red'));
  } else if (boss.state === 'strokes') {
    if ((boss.stateTimer -= dt) <= 0) { pwRest(boss, 1.0); return; }
    // half way through: a breath, then the arms wind back the other way
    if (!boss.turned && boss.stateTimer < (two ? 3 : 2.5)) {
      boss.turned = true;
      boss.way = -boss.way;
      boss.subTimer = 0.9;
    }
    if (boss.subTimer > 0) return;
    boss.subTimer = 0.15;
    boss.spin += (two ? 0.11 : 0.1) * boss.way;
    boss.sub++;
    const arms = two ? 6 : 4;
    for (let i = 0; i < arms; i++) {
      pwShot(sim, boss.x, boss.y, boss.spin + (i / arms) * Math.PI * 2, two ? 76 : 68, i % 2 ? 'white' : 'red', 3.2, 1, 'curve', { turn: boss.way * 0.7, bend: 1.7 });
    }
    if (boss.sub % 2 === 0) sim.sfx.shot();
  } else if (boss.state === 'commas') {
    if (boss.subTimer > 0) return;
    if (boss.sub <= 0) { pwRest(boss, 1.6); return; }
    boss.sub--;
    boss.subTimer = two ? 0.9 : 1.1;
    boss.spin += 0.37;
    const n = two ? 12 : 10;
    for (let i = 0; i < n; i++) {
      // shoot out, stop, then dart at you one after another
      pwShot(sim, boss.x, boss.y, boss.spin + (i / n) * Math.PI * 2, i % 2 ? 150 : 100, i % 3 ? 'white' : 'red', 3.4, 1, 'comma', { brake: 0.7, wait: 1.1 + i * 0.09, dart: two ? 175 : 150 });
    }
    sim.sfx.shot();
  } else if (boss.state === 'typewriter') {
    const g = boss.gap;
    if (!g) { pwRest(boss, 1.0); return; }
    if (g.wait > 0) { g.wait -= dt; return; }
    if ((g.t -= dt) <= 0) { boss.gap = null; return; }
    if (g.turn > 0 && g.t <= g.turn) {
      g.turn = -1;
      g.dir = -g.dir;
      sim.j.floatText(boss.x, boss.y - 28, 'BACKSPACE!', '#ffffff', 0.8, { kind: 'word' });
    }
    g.ang = pwWrap(g.ang + g.dir * PW_TYPE.omega[boss.phase - 1] * dt);
    if (boss.subTimer > 0) return;
    boss.subTimer = PW_TYPE.every;
    boss.spin += 0.13;
    for (let i = 0; i < PW_TYPE.count; i++) {
      const a = boss.spin + (i / PW_TYPE.count) * Math.PI * 2;
      if (Math.abs(pwWrap(a - g.ang)) > PW_TYPE.half) pwShot(sim, boss.x, boss.y, a, PW_TYPE.speed, i % 6 ? 'red' : 'white');
    }
    sim.sfx.shot();
  } else if (boss.state === 'talkback') {
    // white walls in pairs: any click breaks a hole, VON throws them back
    if (boss.subTimer > 0) return;
    if (boss.sub <= 0) { pwRest(boss, 1.2); return; }
    boss.spin += 0.07;
    pwRingShots(sim, boss, 56, boss.spin, two ? 96 : 84, (i) => (i % 14 === 0 ? 'violet' : 'white'));
    boss.half = !boss.half;
    boss.subTimer = boss.half ? 0.3 : (two ? 1.1 : 1.35);
    if (!boss.half) boss.sub--;
  } else if (boss.state === 'redacted') {
    if (boss.subTimer > 0) return;
    if (boss.sub <= 0) { pwRest(boss, 1.2); return; }
    // each wave swirls the other way, so the whole thing churns
    const turn = pwStormWay(boss) * PW_STORM.turn;
    for (let i = 0; i < PW_STORM.count; i++) pwShot(sim, boss.x, boss.y, boss.spin + (i / PW_STORM.count) * Math.PI * 2, pwStormSpeed(boss), 'violet', 3.2, 1, 'curve', { turn, bend: 9 });
    sim.sfx.shot();
    boss.spin += 0.06;
    boss.half = !boss.half;
    boss.subTimer = boss.half ? 0.34 : (boss.first ? 2.2 : two ? 1.3 : 1.55);
    if (!boss.half) { boss.sub--; boss.first = false; }
  } else if (boss.state === 'fire') {
    if ((boss.stateTimer -= dt) <= 0) { pwRest(boss, 1.4); return; }
    if ((boss.bombIn -= dt) <= 0) {
      boss.bombIn = PW_BOMB.every[boss.phase - 1];
      // thrown into your path: you have to circle with the walls, so it lands ahead of you that way
      const p = sim.player, b = ARENA.bounds;
      const r = distBetween(boss.x, boss.y, p.x, p.y);
      const at = angleBetween(boss.x, boss.y, p.x, p.y) + boss.way * Math.min(2, PW_BOMB.lead / Math.max(1, r));
      boss.bombs.push({ x: pwClamp(boss.x + Math.cos(at) * r, b.x + 8, b.x + b.w - 8), y: pwClamp(boss.y + Math.sin(at) * r, b.y + 8, b.y + b.h - 8), t: PW_BOMB.fuse });
      sim.sfx.playTone(520, 260, 0.12, 'square', 0.05);
    }
    // half way: the walls stop, then come round the other way
    if (!boss.turned && boss.stateTimer < (two ? 4.5 : 4)) {
      boss.turned = true;
      boss.way = -boss.way;
      boss.subTimer = 1.2;
      sim.j.floatText(boss.x, boss.y - 28, 'BACKSPACE!', '#ffffff', 0.8, { kind: 'word' });
    }
    if (boss.subTimer > 0) return;
    boss.subTimer = 0.045; // turns about as fast as you can walk and dash
    boss.sub++;
    const walls = pwWalls(boss);
    for (let i = 0; i < walls; i++) {
      if ((boss.sub + i * PW_WALL_GAP.stagger) % PW_WALL_GAP.of < PW_WALL_GAP.skip) continue;
      pwShot(sim, boss.x, boss.y, boss.spin + (i / walls) * Math.PI * 2, PW_WALL.speed, 'red', 3.4, 1, 'wave', { amp: PW_WALL.sway * PW_WALL.freq, freq: PW_WALL.freq });
    }
    if ((boss.hold -= boss.subTimer) > 0) return;
    boss.spin += (two ? 0.083 : 0.09) * boss.way * ((boss.opening -= boss.subTimer) > 0 ? PW_FIRST.turn : 1);
    if (boss.sub % 3 === 0) sim.sfx.shot();
  } else if (boss.state === 'cover') {
    // a line is drawn at you, then a heavy burst follows it. Shelves stop all of it.
    if (boss.volley > 0) {
      if ((boss.volleyWait -= dt) > 0) return;
      boss.volleyWait = 0.12;
      boss.volley--;
      for (let i = -3; i <= 3; i++) pwShot(sim, boss.x, boss.y, boss.volleyAng + i * 0.12, (two ? 185 : 160) * (boss.first ? PW_FIRST.speed : 1));
      sim.sfx.shot();
      if (!boss.volley) { boss.tell = null; boss.first = false; }
      return;
    }
    if (boss.subTimer > 0.55) return;
    if (!boss.tell && boss.sub > 0) boss.tell = { ang: pwAim(boss, sim) };
    if (boss.subTimer > 0) return;
    if (boss.sub <= 0) { pwRest(boss, 1.2); return; }
    boss.sub--;
    boss.subTimer = two ? 1.35 : 1.7;
    boss.volleyAng = boss.tell.ang;
    boss.volley = two ? 4 : 3;
    boss.volleyWait = 0;
    // a slow white ring drifts out between bursts
    if (boss.sub % 2) pwRingShots(sim, boss, 24, boss.sub * 0.2, 42, pwGap(12, 4));
  } else if (boss.state === 'fourthwall') {
    if ((boss.stateTimer -= dt) <= 0) { boss.antiMelee = false; pwRest(boss, 1.2); return; }
    // slow turning arms and a loose ring keep the fight at arm's length
    if ((boss.ringIn -= dt) <= 0) {
      boss.ringIn = two ? 1.2 : 1.6;
      pwRingShots(sim, boss, 22, boss.spin, 48, pwGap(11, 3));
    }
    if (boss.subTimer > 0) return;
    boss.subTimer = 0.06;
    boss.spin += 0.1 * boss.way * ((boss.opening -= boss.subTimer) > 0 ? PW_FIRST.turn : 1);
    boss.sub++;
    for (let i = 0; i < 2; i++) pwShot(sim, boss.x, boss.y, boss.spin + i * Math.PI, 60, 'red', 3.4);
    if (boss.sub % 3 === 0) sim.sfx.shot();

  }
}

// Slow violet arms that all turn the same way: walk round with them, or sit behind a shelf.
function pwUpdateGuard(boss, sim, dt) {
  const two = boss.phase === 2;
  boss.stateTimer -= dt;
  if (boss.state === 'shout') {
    if (boss.stateTimer > 0) return;
    boss.state = 'guard';
    boss.stateTimer = PW_GUARD_TIME[boss.phase - 1];
    boss.subTimer = 0.4;
    return;
  }
  if ((boss.subTimer -= dt) <= 0) {
    boss.subTimer = 0.045;
    boss.spin += (two ? 0.085 : 0.082) * (boss.guardCount % 2 ? 1 : -1);
    boss.sub++;
    const arms = two ? 4 : 3;
    for (let i = 0; i < arms; i++) pwShot(sim, boss.x, boss.y, boss.spin + (i / arms) * Math.PI * 2, 68, 'violet', 3.4);
    if (boss.sub % 3 === 0) sim.sfx.shot();
  }
  if (boss.stateTimer <= 0) pwEndGuard(boss, sim);
}

// His body is solid: shots are born just outside it, so standing inside him would be a safe spot.
// A dash still crosses him.
function pwShove(boss, sim) {
  const p = sim.player;
  if (p.dashTimer > 0) return;
  const min = Math.max(18, boss.r + p.r);
  const d = distBetween(boss.x, boss.y, p.x, p.y);
  if (d >= min) return;
  const a = d > 0.1 ? angleBetween(boss.x, boss.y, p.x, p.y) : Math.PI / 2;
  p.x = boss.x + Math.cos(a) * min; p.y = boss.y + Math.sin(a) * min;
}

export function updatePlaywright(boss, sim, dt) {
  boss.vx = 0; boss.vy = 0;
  if (!PW_PLAIN[boss.state]) {
    // walk back to the desk before the next scene
    const back = distBetween(boss.x, boss.y, PW_HOME[0], PW_HOME[1]);
    if (back < 90 * dt || boss.state !== 'rest') [boss.x, boss.y] = PW_HOME;
    else { boss.x += (PW_HOME[0] - boss.x) / back * 90 * dt; boss.y += (PW_HOME[1] - boss.y) / back * 90 * dt; }
  }
  boss.facing = angleBetween(boss.x, boss.y, sim.player.x, sim.player.y);
  if (boss.lap) { pwUpdateLap(boss, sim, dt); return; }
  pwShove(boss, sim);

  boss.punishCd = Math.max(0, boss.punishCd - dt);
  boss.invulnTimer = Math.max(0, boss.invulnTimer - dt);
  boss.sinceGuard += Math.max(0, boss.lastHp - boss.hp);
  boss.lastHp = boss.hp;

  pwUpdateBurst(boss, sim, dt);
  pwUpdateBombs(boss, sim, dt);
  if (boss.tell && boss.state !== 'cover') boss.tell = null;

  if (boss.stunTimer > 0) {
    if (boss.state !== 'stunned') {
      boss.state = 'stunned';
      boss.volley = 0;
      boss.antiMelee = false;
      boss.tell = null;
      boss.spellTitle = null;
    }
    boss.scenes = 0; // any stagger restarts the count
    boss.stunTimer -= dt;
    if (boss.stunTimer <= 0) {
      boss.poise = boss.maxPoise;
      // what you dealt into the opening does not raise the shield straight after
      if (boss.winded) { boss.winded = false; boss.sinceGuard = 0; boss.lastHp = boss.hp; }
      pwRest(boss, 0.8);
    }
    return;
  }
  if (boss.poiseRegenDelay > 0) boss.poiseRegenDelay -= dt;
  else if (boss.poise < boss.maxPoise) boss.poise = Math.min(boss.maxPoise, boss.poise + 4 * dt);

  if (boss.state === 'shout' || boss.state === 'guard') { pwUpdateGuard(boss, sim, dt); return; }
  if (boss.state === 'act_break') {
    if ((boss.stateTimer -= dt) <= 0) pwRest(boss, 0.4);
    return;
  }
  if (boss.state === 'intro') {
    if (!boss.seen.intro) {
      boss.seen.intro = true;
      pwBanner(sim, 'THE PLAYWRIGHT', 'CURTAIN UP', '#c77dff', 2);
    }
    if ((boss.stateTimer -= dt) <= 0) pwRest(boss, 0.2);
    return;
  }
  // a chunk of damage and the shield goes up
  if (boss.only ? boss.only === 'guard' && boss.state === 'rest' && boss.stateTimer <= 0 : boss.sinceGuard >= PW_GUARD_CHUNK) { pwStartGuard(boss, sim); return; }
  if (boss.state === 'rest') {
    boss.stateTimer -= dt;
    // the next scene waits for the last one's shots to leave the stage
    if (boss.stateTimer > 0 || (boss.stateTimer > -2.5 && sim.slugs.filter((q) => q.team === 'e').length > 8)) return;
    const list = PW_CYCLE[boss.phase - 1];
    if (boss.only === 'guard') return;
    if (!boss.only && boss.scenes >= PW_STAGGER.after) {
      dropBlocks();
      boss.winded = true;
      boss.stunTimer = PW_STAGGER.secs;
      boss.spellTitle = null;
      pwBanner(sim, "WRITER'S BLOCK", 'STAGGERED. HIT THEM NOW', '#ffcb47', 2, 3);
      sim.j.addRing(boss.x, boss.y, 50, '#ffcb47', 0.5);
      sim.j.bump(4, 0.04);
      sim.sfx.bossBreak();
      return;
    }
    pwBegin(boss, sim, boss.only || list[boss.cycleStep++ % list.length]);
    return;
  }
  pwUpdatePattern(boss, sim, dt);
}
