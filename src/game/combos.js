// What the big combos share: their callout, and how they light R.
import { getRelicLevel } from './relics.js';

export const ULT_LIT_SECONDS = 3; // how long a three-persona combo keeps R lit
// R's damage by persona: [on its own, while lit]. About 16 and 90 on one foe.
const ULT_POWER = { snip: [0.45, 2.6], rig: [0.28, 1.6], von: [0.17, 1] };

export function lightUlt(sim) {
  const p = sim.player;
  p.ultLit = getRelicLevel(sim.run.relics, 'curtain_call') ? 6 : ULT_LIT_SECONDS;
  if (p.encore >= p.maxEncore && !(p.ultHold > 0)) sim.j.floatText(p.x, p.y - 40, 'R IS LIT!', '#ffffff', 1.1, { kind: 'word' });
}

// Called as R is cast: fixes how hard this one hits.
export function castUlt(sim) {
  const p = sim.player;
  const lit = p.ultLit > 0;
  p.ultMult = ULT_POWER[sim.getActivePersona().id][lit ? 1 : 0];
  p.ultLit = 0;
  if (lit) {
    comboName(sim, p.x, p.y, 'SHOWSTOPPER!', '#ffffff');
    sim.celebrate('SHOWSTOPPER!', '#ffffff', p.x, p.y);
  }
}

// Ultimate damage is scaled hit by hit, carrying fractions so small hits still add up right.
export function ultDamage(sim, e, dmg) {
  e.ultCarry = (e.ultCarry || 0) + dmg * (sim.player.ultMult ?? 1);
  const out = Math.floor(e.ultCarry);
  e.ultCarry -= out;
  return out;
}
export function comboName(sim, x, y, name, col) {
  sim.cheerAt = { x, y, at: sim.time };
  sim.j.floatText(x, y - 24, name, col, 1.3, { kind: 'combo' });
  sim.j.addRing(x, y, 30, col, 0.35);
  sim.j.bump(4, 0.05);
  sim.sfx.jackpot();
}
