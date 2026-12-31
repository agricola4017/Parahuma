// Drawing for RIG's FULL DECK: the orbiting cards, and cards in flight.
import { DECK_CARDS, DECK_RADIUS, DECK_SECONDS } from '../game/deck.js';
import { PAL } from './palette.js';
import { pxEllipseRing, pxRect, pxText } from './pixels.js';

function card(ctx, x, y, w, h, red) {
  const x0 = Math.round(x - w / 2);
  const y0 = Math.round(y - h / 2);
  pxRect(ctx, x0 - 1, y0 - 1, w + 2, h + 2, PAL.ink);
  pxRect(ctx, x0, y0, w, h, '#f2e5c6');
  if (w > 2) pxRect(ctx, x0 + Math.floor(w / 2) - 1, y0 + Math.floor(h / 2) - 1, 2, 2, red ? '#e8432e' : '#1d1a26');
}

export function drawDeck(ctx, sim) {
  const p = sim.player;
  for (const s of sim.slugs) if (s.card && s.team === 'p') card(ctx, s.x, s.y, 5, 7, s.id % 2);
  if (!(p.deck > 0)) return;
  if (p.deck < 1 && Math.floor(sim.time * 12) % 2) return; // flickers as it runs out
  pxEllipseRing(ctx, p.x, p.y, DECK_RADIUS, DECK_RADIUS, '#5ee0a8', 3, Math.floor(sim.time * 30));
  // the pot, one chip per bullet caught
  if (p.deckPot > 0) pxText(ctx, `CAUGHT ${p.deckPot}`, p.x, p.y - DECK_RADIUS - 12, p.deckPot >= 6 ? '#ffcb47' : '#f2e5c6', PAL.ink, 'center');
  const grow = Math.min(1, (DECK_SECONDS - p.deck) * 6);
  for (let i = 0; i < DECK_CARDS; i++) {
    const a = sim.time * 7 + (i / DECK_CARDS) * Math.PI * 2;
    const r = DECK_RADIUS * grow;
    // each card turns edge-on and back as it goes round
    card(ctx, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 2 + Math.round(Math.abs(Math.cos(a * 2)) * 4), 9, i % 2);
  }
}
