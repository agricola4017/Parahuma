// The big combos are strings: spells cast in a set order across the cast.
// 'q' is the right click, 'w' is Q, 'e' is E. Left clicks, dashes and parries don't break one,
// and neither does a stray spell; only running out of time does.
import { angleBetween, distBetween } from '../engine/math.js';
import { pushPointOutOfBlocks } from '../engine/physics.js';
import { makeSlug, makeTrap } from './entities.js';
import { comboName, lightUlt } from './combos.js';
import { COMBO_CODEX } from './progression.js';
import { getRelicLevel } from './relics.js';
import { blast } from './spellcombos.js';
import { ARENA } from './world.js';

export const STEP_SECONDS = 2.5; // to get the next input in
const FOE_NEAR = 140; // a step only counts with a foe around you or your cursor
const FINISH_DELAY = 0.2; // let the last spell show first

export const STRINGS = {
  ricochet: ['snip.q', 'rig.w', 'von.q', 'von.w'],
  confetti: ['rig.w', 'von.w', 'snip.q', 'snip.e'],
  shrapnel_bomb: ['rig.q', 'snip.w', 'snip.e', 'von.q'],
  cats_cradle: ['rig.w', 'snip.w', 'snip.e', 'von.w'],
  loaded_blast: ['snip.w', 'rig.w', 'rig.q', 'von.w', 'von.e'],
  house_wins: ['snip.w', 'snip.e', 'rig.q', 'rig.w', 'von.w', 'von.q']
};

const alive = (e) => (e.hp > 0 || e.isDummy) && !e.hidden;

function foeAround(sim) {
  const p = sim.player;
  const inp = sim.input;
  return sim.enemies.some((e) => alive(e) && (distBetween(p.x, p.y, e.x, e.y) <= FOE_NEAR ||
    (inp.mouseMoved && distBetween(inp.mouseX, inp.mouseY, e.x, e.y) <= FOE_NEAR)));
}

// Called on every spell that goes off.
export function noteCast(sim, id) {
  const p = sim.player;
  if (!foeAround(sim)) return;
  let done = null;
  for (const [key, steps] of Object.entries(STRINGS)) {
    if (!sim.hasComboUnlocked(key)) continue;
    let s = p.strings[key];
    if (s && steps[s.i] === id) { s.i++; s.t = STEP_SECONDS; }
    else if (steps[0] === id) s = p.strings[key] = { i: 1, t: STEP_SECONDS };
    if (s && s.i >= steps.length && (!done || steps.length > STRINGS[done].length)) done = key;
  }
  if (!done) return;
  p.strings = {};
  p.stringFinish = { key: done, t: FINISH_DELAY };
}

export function updateStrings(sim, dt) {
  const p = sim.player;
  for (const [key, s] of Object.entries(p.strings)) if ((s.t -= dt) <= 0) delete p.strings[key];
  if (!p.stringFinish || (p.stringFinish.t -= dt) > 0) return;
  const { key } = p.stringFinish;
  p.stringFinish = null;
  finish(sim, key);
  // rehearsing it asks for it twice, so hand the buttons straight back
  if (sim.drill || sim.tutorial) for (const cds of Object.values(p.cds)) for (const slot of Object.keys(cds)) cds[slot] = 0;
}

// The string furthest along, for the cue on screen.
export function stringHint(sim) {
  let best = null;
  for (const [key, s] of Object.entries(sim.player.strings || {})) {
    const steps = STRINGS[key];
    if (!best || s.i / steps.length > best.i / best.len) {
      const [persona, slot] = steps[s.i].split('.');
      best = { key, name: COMBO_CODEX[key].name, i: s.i, len: steps.length, persona, slot, frac: s.t / STEP_SECONDS };
    }
  }
  return best;
}

// The foe nearest your cursor takes the finisher.
function target(sim) {
  const p = sim.player;
  const at = sim.input.mouseMoved ? { x: sim.input.mouseX, y: sim.input.mouseY } : p;
  const near = sim.enemies.filter(alive).sort((a, b) => distBetween(at.x, at.y, a.x, a.y) - distBetween(at.x, at.y, b.x, b.y));
  return { near, x: near[0] ? near[0].x : at.x, y: near[0] ? near[0].y : at.y };
}

export function spray(sim, x, y, count, dmg) {
  for (let k = 0; k < count; k++) {
    const a = (k / count) * Math.PI * 2;
    const bit = makeSlug({
      x, y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 2.5, team: 'p', dmg, col: '#ff3d9a',
      life: 0.8, sliced: 9, bleedOnHit: 1, pierce: 1, isShrapnel: true, seekBleed: true, comped: true
    });
    bit.fromCombo = true;
    sim.slugs.push(bit);
  }
}

function wipeShots(sim, x, y, radius) {
  sim.slugs = sim.slugs.filter((s) => s.team !== 'e' || s.isSoloist || s.soft || distBetween(x, y, s.x, s.y) > radius);
}

// Draws the props the string laid down in to where it goes off, and uses them up.
function gather(sim, list, x, y, col) {
  for (const o of list) sim.j.addBeam(o.x, o.y, x, y, col, 0.3);
  return list.length;
}

function finish(sim, key) {
  const p = sim.player;
  const relics = sim.run.relics;
  const lv = (id) => getRelicLevel(relics, id);
  const t = target(sim);
  const { x, y } = t;
  let col = '#ffcb47';

  if (key === 'ricochet') {
    let from = p;
    const bounces = 5 + lv('double_take') * 2;
    for (let k = 0; k < bounces && t.near.length; k++) {
      const e = t.near[k % t.near.length];
      if (!sim.enemies.includes(e)) continue;
      sim.j.addBeam(from.x, from.y, e.x, e.y, k % 2 ? '#ff3d9a' : '#ffcb47', 0.45);
      const a = angleBetween(from.x, from.y, e.x, e.y);
      sim.damageEnemy(e, 22, Math.cos(a) * 60, Math.sin(a) * 60, {
        col: '#ffcb47', crit: true, direct: true, dmgClass: 'payoff', payoff: key, poise: 8, ignorePaper: true
      });
      from = { x: e.x + (k % 2 ? 10 : -10), y: e.y - 8 };
    }
  } else if (key === 'confetti') {
    col = '#ff3d9a';
    blast(sim, x, y, 36, 40, key);
    spray(sim, x, y, lv('ticker_tape') ? 22 : 16, 7);
    if (lv('ticker_tape') >= 2) { p.dashCharges = 1; p.dashRecharge = 0; }
  } else if (key === 'shrapnel_bomb') {
    col = '#ff3d9a';
    const mines = sim.traps.filter((m) => m.detonateTimer < 0);
    const n = Math.min(4, gather(sim, mines, x, y, col));
    sim.traps = sim.traps.filter((m) => !mines.includes(m));
    blast(sim, x, y, 70, 60 + n * 12, key);
    spray(sim, x, y, lv('powder_keg') >= 2 ? 14 : 10, 6);
    if (lv('powder_keg')) sim.traps.push(makeTrap({ x, y, armTimer: 0.5, life: 8.5, comped: true }));
  } else if (key === 'loaded_blast') {
    col = '#5ee0a8';
    const dice = sim.dice.filter((d) => !d.cracked);
    gather(sim, dice, x, y, col);
    sim.dice = sim.dice.filter((d) => !dice.includes(d));
    blast(sim, x, y, lv('weighted_die') ? 105 : 80, lv('weighted_die') >= 2 ? 150 : 125, key);
  } else if (key === 'cats_cradle') {
    col = '#ffffff';
    const dice = sim.dice.filter((d) => !d.cracked);
    gather(sim, dice, x, y, '#ff3d9a');
    sim.dice = sim.dice.filter((d) => !dice.includes(d));
    blast(sim, x, y, 84, 95, key);
    wipeShots(sim, x, y, 84);
  } else { // house_wins
    const radius = lv('standing_room') ? 500 : 150;
    blast(sim, x, y, radius, 170, key);
    wipeShots(sim, x, y, radius);
    if (lv('standing_room')) {
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const pt = pushPointOutOfBlocks(x + Math.cos(a) * 24, y + Math.sin(a) * 24, 6, ARENA.bounds, ARENA.pillars);
        const s = makeSlug({ x: pt.x, y: pt.y, vx: 0, vy: 0, team: 'p', dmg: 6, col: '#ffcb47', hanging: true, life: 3.4, comped: true });
        Object.assign(s, { hangPhase: 'hover', hangTimer: 1.8, baseAngle: a });
        sim.slugs.push(s);
      }
    }
    sim.j.addRing(x, y, 120, '#ffffff', 0.5);
  }

  const name = `${COMBO_CODEX[key].name}!`;
  sim.j.addRing(x, y, 46, col, 0.4);
  sim.j.bump(5, 0.06);
  comboName(sim, x, y, name, col);
  lightUlt(sim);
  sim.registerPayoff(key, 'rig');
}
