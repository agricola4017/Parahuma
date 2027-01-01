// Scene 1-1: the first time each kind of enemy shot closes on you, the game stops, marks that one
// shot and says what you can do about it. Once ever per colour, remembered with the other seen tips.
import { isCounterUnlocked, isPersonaUnlocked } from './progression.js';
import { saveSeenTips } from './record.js';

const INTRO_RANGE = 74;   // about three quarters of a second of flight
const INTRO_MISS = 30;    // only shots that are really coming at you
export const INTRO_SLOW_SECONDS = 1.5; // after you carry on, time crawls so you can act on it
export const INTRO_SLOW_RATE = 0.35;

const toneOf = (s) => (s.heavy || s.isSoloist ? 'violet' : s.bomb ? 'orange' : s.soft ? 'white' : 'red');

// One short entry per answer, ✗ where it does not work. Dodging is not listed: it always works.
function options(tone, prog) {
  const violet = tone === 'violet';
  const list = [
    violet && isPersonaUnlocked(prog, 'snip') ? 'REFLECT: [1:SNIP] hold [K:LMB]' : 'REFLECT ✗',
    violet && isCounterUnlocked(prog) ? 'PARRY: [K:Shift]' : 'PARRY ✗',
    tone === 'white' ? 'DASH: [K:Space] through it' : 'DASH ✗'
  ];
  if (tone === 'white') list.push('[K:LMB] breaks it');
  return list;
}

const CARDS = {
  red: { title: 'RED TICKET', accent: '#e8432e', label: 'RED' },
  white: { title: 'WHITE TICKET', accent: '#fff6e5', label: 'WHITE' },
  violet: { title: 'VIOLET ORB', accent: '#c77dff', label: 'VIOLET' }
};

export function findShotIntro(sim) {
  if (sim.mode !== 'run' || !sim.started || sim.dead || sim.dyingTimer > 0) return null;
  if ((sim.run.act || 1) !== 1 || (sim.run.sceneIndex || 0) !== 0) return null;
  const p = sim.player;
  let best = null;
  let bestD = INTRO_RANGE;
  for (const s of sim.slugs) {
    if (s.team !== 'e') continue;
    const tone = toneOf(s);
    if (!CARDS[tone] || sim._seenTips.has(`shot:${tone}`)) continue;
    const dx = p.x - s.x;
    const dy = p.y - s.y;
    const d = Math.hypot(dx, dy);
    const v = Math.hypot(s.vx, s.vy);
    if (d >= bestD || v < 1 || dx * s.vx + dy * s.vy <= 0) continue;
    if (Math.abs(dx * s.vy - dy * s.vx) / v > INTRO_MISS) continue;
    best = { shot: s, tone };
    bestD = d;
  }
  if (!best) return null;
  sim._seenTips.add(`shot:${best.tone}`);
  saveSeenTips(sim._seenTips);
  return { ...best, ...CARDS[best.tone], options: options(best.tone, sim.prog) };
}
