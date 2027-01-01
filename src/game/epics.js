// Epic foes: halfway between a mob and a boss. One per act, late in the act.
// No poise and no stagger: you fight them while they keep playing their pattern.
import { angleBetween, clampVal, distBetween } from '../engine/math.js';
import { makeSlug, setAccel, setBoomerang, setPath } from './entities.js';
import { ARENA } from './world.js';

export const EPIC_NAMES = { chandelier: 'THE CHANDELIER', trunk: 'THE COSTUME TRUNK', piano: 'THE GRAND PIANO' };

// what each one does, in order, round and round
const CYCLES = {
  chandelier: ['spin', 'drop', 'drop'],
  trunk: ['spill', 'hop', 'hop', 'charge'],
  piano: ['scale', 'chord', 'crescendo']
};
const RED = '#e8432e';
const VIOLET = '#a855f7';
const WHITE = '#fff6e5';
const TAU = Math.PI * 2;

// Mostly white: red belongs to bosses, so an epic only slips a few in.
function note(sim, violet, red, props) {
  const s = makeSlug({ ...props, team: 'e', dmg: 1, col: violet ? VIOLET : red ? RED : WHITE, heavy: violet });
  s.soft = !violet && !red;
  sim.slugs.push(s);
  return s;
}

function shot(sim, x, y, a, speed, violet = false, red = false, life = 4.5) {
  return note(sim, violet, red, { x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life });
}

// A ring with a hole in it; every fourth shot violet, every eighth red.
function ring(sim, x, y, count, speed, gapAt, gapSize = 0.6, path = null) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU;
    if (gapAt != null && Math.abs(Math.atan2(Math.sin(a - gapAt), Math.cos(a - gapAt))) < gapSize) continue;
    const s = shot(sim, x, y, a, speed, i % 4 === 0, i % 8 === 2);
    if (path) path(s);
  }
}

function begin(e, state, time) {
  e.state = state;
  e.stateTimer = time;
  e.stateDur = time;
}

function inArena(x, y, r) {
  const b = ARENA.bounds;
  return [clampVal(x, b.x + r, b.x + b.w - r), clampVal(y, b.y + r, b.y + b.h - r)];
}

// Leaps and lunges go from where they started to a spot fixed at the windup.
function aimLeap(sim, e, reach = 999) {
  const p = sim.player;
  const d = distBetween(e.x, e.y, p.x, p.y);
  const k = Math.min(1, reach / Math.max(1, d));
  [e.tx, e.ty] = inArena(e.x + (p.x - e.x) * k, e.y + (p.y - e.y) * k, e.r);
  e.sx = e.x;
  e.sy = e.y;
}

function touch(sim, e, pad = 0) {
  const p = sim.player;
  if (!e.attackHit && distBetween(e.x, e.y, p.x, p.y) <= e.r + p.r + pad) {
    e.attackHit = true;
    sim.hurtPlayer(1, e.x, e.y, e, null);
  }
}

function rest(e, time = 0.9) {
  begin(e, 'idle', time);
  e.height = 0;
}

export function updateEpic(sim, e, dt) {
  const p = sim.player;
  if (!e.announced) {
    e.announced = true;
    sim.roomHadEpic = true; // clearing this room heals a heart
    sim.stageBanner = { text: EPIC_NAMES[e.kind], sub: 'AN EPIC FOE', timer: 1.7, max: 1.7, col: '#ffcb47', pri: 2 };
    rest(e, 1.4);
    e.step = 0;
  }
  e.stateTimer -= dt;
  const a = angleBetween(e.x, e.y, p.x, p.y);

  if (e.state === 'idle') {
    if (distBetween(e.x, e.y, p.x, p.y) > 70) {
      [e.x, e.y] = inArena(e.x + Math.cos(a) * e.speed * dt, e.y + Math.sin(a) * e.speed * dt, e.r);
    }
    if (e.stateTimer <= 0) startAttack(sim, e);
    return;
  }

  const done = 1 - Math.max(0, e.stateTimer) / e.stateDur;
  switch (e.state) {
    // THE CHANDELIER: turning arms of flame, one of them violet
    case 'spin': {
      e.shotT -= dt;
      e.spin += dt * 1.5 * e.turn;
      if (e.stateTimer < e.stateDur - 0.5 && e.shotT <= 0) {
        e.shotT = 0.16;
        for (let i = 0; i < 4; i++) {
          const s = shot(sim, e.x, e.y, e.spin + (i / 4) * TAU, 58, i === 0, i === 2 && (e.fans++ % 3 === 0));
          setPath(s, 'curve', { turn: 0.55 * e.turn, bend: 2.4 });
        }
      }
      if (e.stateTimer <= 0) rest(e);
      break;
    }
    // ...then it lets go of the ceiling where you were standing
    case 'drop_wind':
      e.height = 34 * Math.min(1, done * 2);
      if (e.stateTimer <= 0) begin(e, 'drop', 0.22);
      break;
    case 'drop':
      e.x = e.sx + (e.tx - e.sx) * done;
      e.y = e.sy + (e.ty - e.sy) * done;
      e.height = 34 * (1 - done);
      if (e.stateTimer <= 0) {
        touch(sim, e, 14);
        ring(sim, e.x, e.y, 18, 62, angleBetween(e.x, e.y, p.x, p.y) + 0.9, 0.6, setAccel);
        sim.j.addRing(e.x, e.y, 30, '#ffcb47', 0.3);
        sim.j.bump(3, 0.02);
        sim.sfx.mine();
        rest(e, 0.6);
      }
      break;
    // THE TRUNK: flings three fans of props
    case 'spill': {
      e.shotT -= dt;
      if (e.stateTimer < e.stateDur - 0.7 && e.shotT <= 0 && e.fans < 3) {
        e.shotT = 0.42;
        const aim = a + (e.fans - 1) * 0.16;
        for (let i = -3; i <= 3; i++) {
          const s = shot(sim, e.x, e.y, aim + i * 0.26, 74, i === 0, i === 2);
          if (e.fans === 1) setPath(s, 'comma', { brake: 1.1, wait: 1.3, dart: 105 });
        }
        e.fans++;
      }
      if (e.stateTimer <= 0) rest(e);
      break;
    }
    case 'hop_wind':
      if (e.stateTimer <= 0) { begin(e, 'hop', 0.4); }
      break;
    case 'hop':
      e.x = e.sx + (e.tx - e.sx) * done;
      e.y = e.sy + (e.ty - e.sy) * done;
      e.height = Math.sin(done * Math.PI) * 24;
      if (e.stateTimer <= 0) {
        e.height = 0;
        touch(sim, e, 6);
        ring(sim, e.x, e.y, 12, 56, null, 0.6, (s) => setBoomerang(s, 44, 120));
        sim.j.bump(2.6, 0.02);
        rest(e, 0.35);
      }
      break;
    case 'charge_wind':
      if (e.stateTimer <= 0) begin(e, 'charge', 0.42);
      break;
    case 'charge':
    case 'crescendo':
      e.x = e.sx + (e.tx - e.sx) * done;
      e.y = e.sy + (e.ty - e.sy) * done;
      touch(sim, e, 3);
      if (e.stateTimer <= 0) {
        if (e.state === 'crescendo') ring(sim, e.x, e.y, 22, 60, angleBetween(e.x, e.y, p.x, p.y) + 1.2, 0.5);
        rest(e);
      }
      break;
    // THE PIANO: walls of notes from stage right, the gap stepping one place each wall
    case 'scale': {
      e.shotT -= dt;
      if (e.stateTimer < e.stateDur - 0.8 && e.shotT <= 0 && e.fans < 4) {
        e.shotT = 0.95;
        const b = ARENA.bounds;
        const gap = e.gap + e.fans * e.turn;
        for (let i = 0; i < 12; i++) {
          if (Math.abs(i - gap) <= 1) continue;
          const y = b.y + 6 + (i / 11) * (b.h - 12);
          const s = note(sim, i % 3 === 0, i === 7, { x: b.x + b.w - 4, y, vx: -62, vy: 0, life: 6, isCurtain: true });
          setPath(s, 'wave', { amp: 42, freq: 3 });
        }
        e.fans++;
      }
      if (e.stateTimer <= 0) rest(e, 1.2);
      break;
    }
    case 'chord': {
      e.shotT -= dt;
      if (e.stateTimer < e.stateDur - 0.7 && e.shotT <= 0 && e.fans < 3) {
        e.shotT = 0.6;
        e.spin += 0.55 * e.turn;
        for (let i = 0; i < 24; i++) {
          if (i % 12 < 2) continue; // two gaps, opposite each other
          const s = shot(sim, e.x, e.y, e.spin + (i / 24) * TAU, 54, i % 6 === 4, i % 12 === 7);
          setPath(s, 'curve', { turn: (e.fans % 2 ? -0.6 : 0.6) * e.turn, bend: 1.8 });
        }
        e.fans++;
      }
      if (e.stateTimer <= 0) rest(e);
      break;
    }
    case 'crescendo_wind':
      if (e.stateTimer <= 0) begin(e, 'crescendo', 0.5);
      break;
    default:
      rest(e);
  }
}

function startAttack(sim, e) {
  const cycle = CYCLES[e.kind];
  const move = cycle[e.step++ % cycle.length];
  e.attackHit = false;
  e.fans = 0;
  e.shotT = 0;
  e.turn = Math.random() < 0.5 ? -1 : 1;
  e.spin = angleBetween(e.x, e.y, sim.player.x, sim.player.y) + 0.6;
  if (move === 'spin') begin(e, 'spin', 3.0);
  else if (move === 'drop') { aimLeap(sim, e); begin(e, 'drop_wind', 0.85); }
  else if (move === 'spill') begin(e, 'spill', 2.1);
  else if (move === 'hop') { aimLeap(sim, e, 76); begin(e, 'hop_wind', 0.4); }
  else if (move === 'charge') { aimLeap(sim, e, 190); begin(e, 'charge_wind', 0.8); }
  else if (move === 'scale') { e.gap = e.turn > 0 ? 3 : 8; begin(e, 'scale', 4.8); }
  else if (move === 'chord') begin(e, 'chord', 2.8);
  else { aimLeap(sim, e); begin(e, 'crescendo_wind', 0.85); }
}
