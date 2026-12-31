// RIG's FULL DECK: cards orbit the gambler, turn every bullet that touches them, and deal themselves at the cursor.
// Every bullet caught raises the pot; when the deck closes (or R again) the whole hand is thrown, bigger for a bigger pot.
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
export const HANDS = [
  { pot: 10, name: 'ROYAL FLUSH!', mult: 2.4 },
  { pot: 6, name: 'FULL HOUSE!', mult: 1.8 },
  { pot: 3, name: 'THREE OF A KIND!', mult: 1.35 },
  { pot: 0, name: 'HIGH CARD', mult: 1 }
];
export const handFor = (pot) => HANDS.find((h) => pot >= h.pot);

export function startDeck(sim, bonus) {
  const p = sim.player;
  p.deck = DECK_SECONDS;
  p.deckDeal = 0;
  p.deckBonus = bonus;
  p.deckPot = 0;
}

// where the cards are headed: the cursor, or far along the aim on touch
function mark(sim, p) {
  const inp = sim.input;
  if (inp.mouseMoved && !inp.touchActive && distBetween(p.x, p.y, inp.mouseX, inp.mouseY) > DECK_RADIUS) return [inp.mouseX, inp.mouseY];
  return [p.x + Math.cos(p.aim) * 90, p.y + Math.sin(p.aim) * 90];
}

function deal(sim, angle, dmg, pierce) {
  const p = sim.player;
  const s = makeSlug({
    x: p.x + Math.cos(angle) * DECK_RADIUS, y: p.y + Math.sin(angle) * DECK_RADIUS,
    vx: Math.cos(angle) * CARD_SPEED, vy: Math.sin(angle) * CARD_SPEED,
    r: 3, team: 'p', dmg, col: CARD_COL, life: 1.6, pierce
  });
  s.card = true; // dealt for you, so it never counts as a deliberate hit on a guard
  s.ult = true;
  sim.slugs.push(s);
}

export function showdown(sim) {
  const p = sim.player;
  p.deck = 0;
  const hand = handFor(p.deckPot || 0);
  const [mx, my] = mark(sim, p);
  const aim = angleBetween(p.x, p.y, mx, my);
  const dmg = Math.round((CARD_DMG + (p.deckBonus || 0)) * hand.mult);
  for (let i = 0; i < DECK_CARDS; i++) deal(sim, aim + (i / (DECK_CARDS - 1) - 0.5) * 0.9, dmg, p.deckPot >= 6 ? 3 : 1);
  sim.j.floatText(p.x, p.y - 30, hand.name, '#ffcb47', 1.2, { kind: 'word' });
  sim.j.addRing(p.x, p.y, 34 + (p.deckPot || 0) * 3, '#ffcb47', 0.35);
  sim.j.bump(3 + (p.deckPot || 0) * 0.3, 0.05);
  sim.sfx.slam();
}

export function updateDeck(sim, dt) {
  const p = sim.player;
  if (!(p.deck > 0)) return;
  if (sim.getActivePersona().id !== 'rig') { showdown(sim); return; }
  p.deck -= dt;
  const [mx, my] = mark(sim, p);

  for (let i = sim.slugs.length - 1; i >= 0; i--) {
    const s = sim.slugs[i];
    if (s.team !== 'e' || s.isSoloist || s.soft || s.warp > 0) continue;
    if (distBetween(p.x, p.y, s.x, s.y) > DECK_RADIUS + s.r + 3) continue;
    sim.j.spark(s.x, s.y, CARD_COL, 5, 60, 0.2);
    sim.sfx.card();
    const before = handFor(p.deckPot);
    p.deckPot++;
    const now = handFor(p.deckPot);
    if (now !== before) sim.j.floatText(p.x, p.y - 30, now.name, '#ffcb47', 0.7, { kind: 'word' });
    if (s.bomb) { sim.slugs.splice(i, 1); continue; } // shuffled away before it can go off
    const a = angleBetween(s.x, s.y, mx, my);
    s.team = 'p';
    s.vx = Math.cos(a) * CARD_SPEED; s.vy = Math.sin(a) * CARD_SPEED;
    s.dmg = TURNED_DMG; s.col = CARD_COL; s.life = 1.6; s.heavy = false; s.motion = null; s.warp = 0;
    s.hanging = false; s.hangPhase = 'none'; s.isCurtain = false; s.card = true; s.ult = true;
    s.hitIds.clear();
  }

  p.deckDeal -= dt;
  if (p.deckDeal <= 0) {
    p.deckDeal = DEAL_EVERY;
    deal(sim, angleBetween(p.x, p.y, mx, my), CARD_DMG + (p.deckBonus || 0), 1);
  }
  if (p.deck <= 0) showdown(sim);
}
