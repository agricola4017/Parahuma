// The layered combos: each starts from what an older one leaves on the floor.
//   RICOCHET      a boosted shot hits a Pin and leaves it as three
//   CONFETTI      a boosted shot lodges where it ends; SNIP dashes through it
//   SHRAPNEL BOMB sliced pieces set off a mine, which throws them out again
//   LOADED BLAST  a BOOM beside a die loads it: a guaranteed, bigger jackpot
//   HOUSE WINS    the gold mine a jackpot leaves, set off by VON's Clap
import { angleBetween, clampVal, distBetween } from '../engine/math.js';
import { makeSlug } from './entities.js';
import { isPersonaUnlocked } from './progression.js';
import { ARENA } from './world.js';

const RICOCHET_SPEED = 330;
export const ULT_LIT_SECONDS = 3; // how long a three-persona combo keeps R lit
// R's damage by persona: [on its own, while lit]. About 16 and 90 on one foe.
const ULT_POWER = { snip: [0.45, 2.6], rig: [0.28, 1.6], von: [0.17, 1] };

function lightUlt(sim) {
  const p = sim.player;
  p.ultLit = ULT_LIT_SECONDS;
  if (p.encore >= p.maxEncore && !(p.ultHold > 0)) sim.j.floatText(p.x, p.y - 40, 'R IS LIT!', '#ffffff', 1.1, { kind: 'word' });
}

// Called as R is cast: fixes how hard this one hits.
export function castUlt(sim) {
  const p = sim.player;
  const lit = p.ultLit > 0;
  p.ultMult = ULT_POWER[sim.getActivePersona().id][lit ? 1 : 0];
  p.ultLit = 0;
  if (lit) comboName(sim, p.x, p.y, 'SHOWSTOPPER!', '#ffffff');
}

// Ultimate damage is scaled hit by hit, carrying fractions so small hits still add up right.
export function ultDamage(sim, e, dmg) {
  e.ultCarry = (e.ultCarry || 0) + dmg * (sim.player.ultMult ?? 1);
  const out = Math.floor(e.ultCarry);
  e.ultCarry -= out;
  return out;
}
const LODGE_SECONDS = 2.4;
const LOAD_RADIUS = 44;
const HOUSE_RADIUS = 72;
const HOUSE_DMG = 30;

export function comboName(sim, x, y, name, col) {
  sim.j.floatText(x, y - 24, name, col, 1.3, { kind: 'combo' });
  sim.j.addRing(x, y, 30, col, 0.35);
  sim.j.bump(4, 0.05);
  sim.sfx.jackpot();
}

function spray(sim, x, y, count, dmg) {
  for (let k = 0; k < count; k++) {
    const a = (k / count) * Math.PI * 2;
    const bit = makeSlug({
      x, y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 2.5, team: 'p', dmg, col: '#ff3d9a',
      life: 0.8, sliced: 9, bleedOnHit: 1, pierce: 1, isShrapnel: true, seekBleed: true, comped: true
    });
    bit.fromCombo = true; // these can't set off another mine
    sim.slugs.push(bit);
  }
}

// A boosted shot touching this Pin? Three boosted shots leave it, one at each of the nearest foes.
export function tryRicochet(sim, pin) {
  const hit = sim.slugs.find((s) => s.team === 'p' && s.boosted && !s.ricocheted && !s.lodged &&
    distBetween(pin.x, pin.y, s.x, s.y) <= pin.r + s.r + 3);
  if (!hit) return false;
  const near = sim.enemies.filter((e) => e.hp > 0 && !e.hidden)
    .sort((a, b) => distBetween(pin.x, pin.y, a.x, a.y) - distBetween(pin.x, pin.y, b.x, b.y)).slice(0, 3);
  const ahead = Math.atan2(hit.vy, hit.vx);
  for (let k = 0; k < 3; k++) {
    const e = near.length ? near[k % near.length] : null;
    const spread = k < near.length ? 0 : (k - 1) * 0.35;
    const a = (e ? angleBetween(pin.x, pin.y, e.x, e.y) : ahead) + spread;
    const shot = makeSlug({
      x: pin.x, y: pin.y, vx: Math.cos(a) * RICOCHET_SPEED, vy: Math.sin(a) * RICOCHET_SPEED,
      team: 'p', dmg: hit.dmg, col: '#ffcb47', r: 4.5, pierce: 3, life: 1.3,
      boosted: true, explosive: hit.explosive, payoffCredited: true, noBank: true
    });
    shot.ricocheted = true;
    shot.baseAngle = a;
    sim.slugs.push(shot);
  }
  sim.slugs.splice(sim.slugs.indexOf(hit), 1);
  comboName(sim, pin.x, pin.y, 'RICOCHET!', '#ffcb47');
  lightUlt(sim);
  sim.registerPayoff('ricochet', 'snip');
  return true;
}

// A boosted shot that runs out of room stays put for SNIP (only worth it if SNIP is in the cast).
export function lodge(sim, s) {
  if (!s.boosted || s.lodged || s.team !== 'p' || !isPersonaUnlocked(sim.prog, 'snip')) return false;
  s.lodged = true;
  // a step off the wall, so the burst isn't half swallowed by it
  const b = ARENA.bounds;
  s.x = clampVal(s.x, b.x + 14, b.x + b.w - 14);
  s.y = clampVal(s.y, b.y + 14, b.y + b.h - 14);
  s.explosive = false;
  s.vx = 0; s.vy = 0;
  s.life = LODGE_SECONDS; s.maxLife = LODGE_SECONDS;
  return true;
}

export function dashThroughLodged(sim) {
  const p = sim.player;
  for (let i = sim.slugs.length - 1; i >= 0; i--) {
    const s = sim.slugs[i];
    if (!s.lodged || distBetween(p.x, p.y, s.x, s.y) > p.r + s.r + 7) continue;
    sim.slugs.splice(i, 1);
    spray(sim, s.x, s.y, 8, 7);
    comboName(sim, s.x, s.y, 'CONFETTI!', '#ff3d9a');
    lightUlt(sim);
    sim.registerPayoff('confetti', 'snip');
  }
}

export function shrapnelHitsMine(sim, s) {
  if (!s.isShrapnel || s.fromCombo || s.team !== 'p') return false;
  const mine = sim.traps.find((t) => t.detonateTimer < 0 && distBetween(t.x, t.y, s.x, s.y) <= t.r + s.r + 3);
  if (!mine) return false;
  mine.shrapnel = true;
  sim.fx.queueTrapDetonation(mine, true, 0);
  return true;
}

// What else a mine does as it goes off.
export function onMineBlast(sim, mine) {
  if (mine.shrapnel) {
    spray(sim, mine.x, mine.y, 10, 6);
    comboName(sim, mine.x, mine.y, 'SHRAPNEL BOMB!', '#ff3d9a');
    sim.registerPayoff('shrapnel_bomb', 'snip');
  }
  if (mine.houseWins) {
    for (const e of sim.enemies.slice()) {
      if (distBetween(mine.x, mine.y, e.x, e.y) > HOUSE_RADIUS + e.r) continue;
      const a = angleBetween(mine.x, mine.y, e.x, e.y);
      sim.damageEnemy(e, HOUSE_DMG, Math.cos(a) * 200, Math.sin(a) * 200, {
        col: '#ffcb47', crit: true, thrown: true, dmgClass: 'payoff', poise: 30, tearPage: true, direct: true
      });
    }
    sim.slugs = sim.slugs.filter((s) => s.team !== 'e' || s.isSoloist || distBetween(mine.x, mine.y, s.x, s.y) > HOUSE_RADIUS + 16);
    sim.j.addRing(mine.x, mine.y, HOUSE_RADIUS, '#ffcb47', 0.45);
    comboName(sim, mine.x, mine.y, 'HOUSE WINS!', '#ffcb47');
    sim.registerPayoff('house_wins', 'von');
  }
  if (!mine.overcharged) return;
  for (const die of sim.dice) {
    if (die.cracked || die.loaded || distBetween(mine.x, mine.y, die.x, die.y) > LOAD_RADIUS + die.r) continue;
    Object.assign(die, { loaded: true, set: true, locked: true, parked: true, face: 6, flight: 0, vx: 0, vy: 0, life: 3.5 });
    comboName(sim, die.x, die.y, 'LOADED BLAST!', '#5ee0a8');
    sim.registerPayoff('loaded_blast', 'rig');
  }
}
