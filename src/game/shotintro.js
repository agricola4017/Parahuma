// Scene 1-1: the first time each kind of enemy shot closes on you, the game stops, marks that one
// shot and says what you can do about it. Once ever per colour, remembered with the other seen tips.
import { isCounterUnlocked, isPersonaUnlocked } from './progression.js';
import { saveSeenTips } from './record.js';

const INTRO_RANGE = 74;   // about three quarters of a second of flight
const INTRO_MISS = 30;    // only shots that are really coming at you
export const INTRO_SLOW_SECONDS = 1.5; // after you carry on, time crawls so you can act on it
export const INTRO_SLOW_RATE = 0.35;

const toneOf = (s) => (s.heavy || s.isSoloist ? 'violet' : s.bomb ? 'orange' : s.soft ? 'white' : 'red');

function options(tone, prog) {
  if (tone === 'red') {
    return [
      'Walk sideways out of its path.',
      '[K:Space] dash away from it. Never through it: a dash does not pass red.',
      'Nothing can break it or send it back.'
    ];
  }
  const list = ['Walk around it. A dash will not pass through it.'];
  if (isPersonaUnlocked(prog, 'snip')) list.push('Send it back: as [1:SNIP], hold [K:LMB] until it flashes, then let go as the orb arrives.');
  if (isCounterUnlocked(prog)) list.push('Send it back: press [K:Shift] to parry it.');
  if (list.length === 1) list.push('Nothing in your cast can send it back yet.');
  return list;
}

const CARDS = {
  red: { title: 'RED TICKET: DODGE IT', accent: '#e8432e', label: 'DODGE' },
  violet: { title: 'VIOLET ORB: AVOID IT OR SEND IT BACK', accent: '#c77dff', label: 'VIOLET' }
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
