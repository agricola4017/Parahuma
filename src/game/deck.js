// RIG's FULL DECK: cards orbit him, turn every bullet that touches them, and deal themselves at the cursor.
import { angleBetween, distBetween } from '../engine/math.js';
import { makeSlug } from './entities.js';

export const DECK_SECONDS = 5;
export const DECK_RADIUS = 26;
export const DECK_CARDS = 12;
const DEAL_EVERY = 0.11;
const CARD_SPEED = 300;
const CARD_DMG = 6;
const TURNED_DMG = 8;
const CARD_COL = '#f2e5c6';

export function startDeck(sim, bonus) {
  const p = sim.player;
  p.deck = DECK_SECONDS;
  p.deckDeal = 0;
  p.deckBonus = bonus;
}

// where the cards are headed: the cursor, or far along the aim on touch
function mark(sim, p) {
  const inp = sim.input;
  if (inp.mouseMoved && !inp.touchActive && distBetween(p.x, p.y, inp.mouseX, inp.mouseY) > DECK_RADIUS) return [inp.mouseX, inp.mouseY];
  return [p.x + Math.cos(p.aim) * 90, p.y + Math.sin(p.aim) * 90];
}

export function updateDeck(sim, dt) {
  const p = sim.player;
  if (!(p.deck > 0)) return;
  if (sim.getActivePersona().id !== 'rig') { p.deck = 0; return; }
  p.deck -= dt;
  const [mx, my] = mark(sim, p);

  for (let i = sim.slugs.length - 1; i >= 0; i--) {
    const s = sim.slugs[i];
    if (s.team !== 'e' || s.isSoloist || s.warp > 0) continue;
    if (distBetween(p.x, p.y, s.x, s.y) > DECK_RADIUS + s.r + 3) continue;
    sim.j.spark(s.x, s.y, CARD_COL, 5, 60, 0.2);
    sim.sfx.card();
    if (s.bomb) { sim.slugs.splice(i, 1); continue; } // shuffled away before it can go off
    const a = angleBetween(s.x, s.y, mx, my);
    s.team = 'p';
    s.vx = Math.cos(a) * CARD_SPEED; s.vy = Math.sin(a) * CARD_SPEED;
    s.dmg = TURNED_DMG; s.col = CARD_COL; s.life = 1.6; s.heavy = false; s.motion = null; s.warp = 0;
    s.hanging = false; s.hangPhase = 'none'; s.isCurtain = false; s.card = true;
    s.hitIds.clear();
  }

  p.deckDeal -= dt;
  if (p.deckDeal <= 0) {
    p.deckDeal = DEAL_EVERY;
    const out = angleBetween(p.x, p.y, mx, my);
    const x = p.x + Math.cos(out) * DECK_RADIUS;
    const y = p.y + Math.sin(out) * DECK_RADIUS;
    const s = makeSlug({
      x, y, vx: Math.cos(out) * CARD_SPEED, vy: Math.sin(out) * CARD_SPEED,
      r: 3, team: 'p', dmg: CARD_DMG + (p.deckBonus || 0), col: CARD_COL, life: 1.6
    });
    s.card = true; // dealt on its own, so it never counts as a deliberate hit on a guard
    sim.slugs.push(s);
  }
}
