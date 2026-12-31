// Run-end coaching: how to beat whatever hurt you most, using only what you had unlocked.
import { isCounterUnlocked, isPersonaUnlocked, isSlotUnlocked } from './progression.js';

// A tip is [text, ...needs]. Needs: persona ids, 'q' (the [Q] spells) or 'parry'.
const FOES = {
  usher: { name: 'BRASS USHER', why: 'The front rope shield blocks everything, and it turns to face you.', tips: [
    ['Break the shield from any side: drop a mine ([2:RIG] [K:RMB]), then punch it ([3:VON] [K:LMB]).', 'rig', 'von'],
    ['Go through the shield: throw Shears ([1:SNIP] [K:RMB]), then punch them into a lance ([3:VON] [K:LMB]).', 'snip', 'von'],
    ['Stand a few steps back so your Shears ([1:SNIP] [K:RMB]) spin on it, then cast [2:RIG] [K:RMB]: Cash Out breaks the shield.', 'snip', 'rig'],
    ['Rip the guard away with [1:SNIP] [K:Q] Garrote, then hit while it is open.', 'snip', 'q'],
    ['It turns slowly. [K:Space] dash past and hit its back.'],
    ['Let the swing miss, then hit it with SNIP or VON while the gold arrow is up: PUNISH goes through the shield.'],
    ['When the red circle flashes white, press [K:Shift]: it stuns the Usher and drops the shield.', 'parry'],
    ['Back out of the red circle before it fills.']
  ] },
  brute: { name: 'STAGEHAND BRUTE', why: 'A slow, wide slam that costs 2 hearts.', tips: [
    ['The violet slam cannot be parried. [K:Space] dash out before it fills.'],
    ['After it misses, PUNISH the gold arrow with [1:SNIP] [K:LMB].', 'snip'],
    ['After it misses, PUNISH the gold arrow with [3:VON] [K:LMB].', 'von'],
    ['A stun cancels the windup: overcharged mine blasts and broken poise both work.']
  ] },
  ticketTaker: { name: 'TICKET-TAKER', why: 'A straight charge along the dashed line.', tips: [
    ['Step sideways off the dashed line. The charge cannot turn.'],
    ['[K:Shift] as the line flashes white.', 'parry'],
    ['Punch them into each other with [3:VON] [K:LMB].', 'von']
  ] },
  heckler: { name: 'HECKLER', why: 'A fan of tickets from range.', tips: [
    ['Violet orbs: step around, [K:Shift] parry, or a full-charge [1:SNIP] cut.'],
    ['Hold [1:SNIP] [K:LMB] to full charge, then cut the tickets back.', 'snip'],
    ['Punch a ticket with [3:VON] [K:LMB] to send it back as a rail shot.', 'von'],
    ['[K:Shift] reflects red tickets near you.', 'parry'],
    ['Close the distance: it backs away but gets stuck on walls.']
  ] },
  prompter: { name: 'SPOTLIGHT PROMPTER', why: 'A long charged beam that needs a clear line to you.', tips: [
    ['Stand behind a pillar while it charges. Blocked long enough, it gives up and moves.'],
    ['Interrupt it with an Impale: Shears ([1:SNIP] [K:RMB]), then punch ([3:VON] [K:LMB]).', 'snip', 'von']
  ] },
  choreographer: { name: 'FIGHT CHOREOGRAPHER', why: 'A three-hit flurry, and it sidesteps your first Boost or Impale.', tips: [
    ['Walk out of the circle after the first hit. Do not trade.'],
    ['Bait the sidestep, then use your real payoff while it is flat-footed.'],
    ['[K:Shift] into the flurry to stun it.', 'parry']
  ] },
  curtainPuller: { name: 'CURTAIN PULLER', why: 'Sweeping bullet walls with two gaps.', tips: [
    ['Find the two open lanes as the warning appears.'],
    ['Kill the Puller first: it hugs the east wall.']
  ] },
  chandelier: { name: 'THE CHANDELIER', why: 'Turning arms of flame, then a drop on your head.', tips: [
    ['Circle with the arms as they turn, staying between two of them.'],
    ['It drops where you stood: keep walking, then leave through the gap in the ring.']
  ] },
  trunk: { name: 'THE COSTUME TRUNK', why: 'Fans of props, hops and a charge.', tips: [
    ['Stand between two spokes of the fan, farther out where they spread.'],
    ['The dashed lane is its charge. Step across it, not along it.']
  ] },
  piano: { name: 'THE GRAND PIANO', why: 'Walls of notes, chords and a lunge.', tips: [
    ['The gap in each wall of notes moves one step the same way. Walk with it.'],
    ['Violet notes: step around them, or cut with a full-charge [1:SNIP] swing.']
  ] },
  panning: { name: 'LORD PANNING', why: 'The newspaper blocks from the front.', tips: [
    ['An overcharged mine blast tears pages: [2:RIG] [K:RMB], then [3:VON] [K:LMB].', 'rig', 'von'],
    ['Circle behind him with [K:Space] dash and hit where there is no paper.'],
    ['In Phase 2, vary your combos. Repeating one does half poise damage.'],
    ['[K:Shift] his attacks to tear a page and leave him open.', 'parry']
  ] },
  misscue: { name: 'MISS CUE', why: 'She teleports: the lit X is where she goes next.', tips: [
    ['Put a [2:RIG] mine on the lit X. Arriving on it knocks her off book.', 'rig'],
    ['In WHICH MARK?, only the real one stands in a spotlight. Hit that one.'],
    ['CUE LINES fire in the order drawn: step aside after the first ones.'],
    ['[K:Shift] as she lands ON YOUR MARK to stagger her.', 'parry']
  ] },
  playwright: { name: 'THE PLAYWRIGHT', why: 'White breaks, violet parries, orange blows up if you hit it. Keep swapping.', tips: [
    ['White shots break to any attack. When there is no gap, punch one.'],
    ['Orange blows up if you punch, cut or parry it. RIG can shoot past it safely.'],
    ['Solid violet: [1:SNIP] holds [K:LMB] and cuts a way out.', 'snip'],
    ['Fire walls: move with them, and step out of the bomb circles.'],
    ['Red walls: [3:VON] punches them back, or [1:SNIP] charged cut. Green shield: only [2:RIG] hurts them.'],
    ['They learn whoever keeps hitting. Swap [K:F] to get full damage back.'],
    ['Shelves stop shots. Stand behind one when the red line points at you.'],
    ['When the shield is up, stop attacking. Walk round with the violet arms.'],
    ['Violet: step around it, [K:Shift] parry, or a full-charge [1:SNIP] cut.', 'parry']
  ] },
  shot: { name: 'ENEMY FIRE', why: 'Bullets are your biggest problem.', tips: [
    ['Violet spiked orbs: move, [K:Space] dash, or a full-charge [1:SNIP] cut.'],
    ['[K:Shift] reflects bullets around you. A violet one leaves it cooling for longer.', 'parry'],
    ['A full-charge [1:SNIP] [K:LMB] cuts bullets back, violet too.', 'snip'],
    ['Punch bullets with [3:VON] [K:LMB] to send them back.', 'von'],
    ['Hold [K:Space] dashes for the walls, not for moving around.']
  ] },
  hazard: { name: 'STAGE HAZARD', why: 'The room itself is hitting you.', tips: [
    ['Watch the floor warnings before you commit to a combo.']
  ] }
};

export function foeName(key) {
  return FOES[key] ? FOES[key].name : null;
}

export function getRunTips(run, prog) {
  const taken = (run && run.damageBy) || {};
  let worst = null;
  for (const key of Object.keys(taken)) {
    if (!FOES[key]) continue;
    if (!worst || taken[key] > taken[worst] || (taken[key] === taken[worst] && key === run.killerKey)) worst = key;
  }
  if (!worst) return null;
  const has = (need) => {
    if (need === 'parry') return isCounterUnlocked(prog);
    if (need === 'q') return isSlotUnlocked(prog, 'w');
    return isPersonaUnlocked(prog, need);
  };
  const foe = FOES[worst];
  return {
    name: foe.name,
    why: foe.why,
    hearts: taken[worst],
    tips: foe.tips.filter(([, ...needs]) => needs.every(has)).slice(0, 3).map(([text]) => text)
  };
}

// Shown once ever, the first time each thing happens to you. The game keeps running.
export const FIRST_TIPS = {
  locked: { title: 'STUCK IN THE ROLE', accent: '#ff6cb4', text: 'The boss has taken your swaps. Get by on one persona until it lifts, or break the boss to get free.' },
  charge: { title: 'CHARGED SWING', accent: '#ff3d9a', text: 'Hold [K:LMB] to wind up. A full charge cuts twice and tears guards. [K:Space] mid-charge, then let go, for a Draw Cut.' },
  ammo: { title: 'RELOADING', accent: '#5ee0a8', text: 'Eight rounds to a clip. Press [K:X] in the gold band — or wall-kick mid-reload — for an Active Reload with Hot Rounds.' },
  overheat: { title: 'OVERHEATED', accent: '#e8432e', text: 'The fists are locked until they cool. Ease off sooner, or swap out: heat drains on anyone.' },
  frenzy: { title: 'FRENZY', accent: '#ffcb47', text: 'You hit a foe your partner set up. For 8s:', perks: { snip: '[1:SNIP] charges twice as fast.', rig: 'Hold as [2:RIG]: rapid fire, no ammo used.', von: '[3:VON] runs cold.' } },
  encore: { title: 'ENCORE FULL: FURY TIME', accent: '#ffcb47', text: 'Press [K:R] for your finisher (PATTERN!, DECK! or FURY!). It spends the whole bar. It is weak on its own: use it right after RICOCHET, CONFETTI or CAT\'S CRADLE while the slot says NOW.' },
  disarm: { title: 'DISARMED', accent: '#c77dff', text: 'No attacks for now. Walk the gap in the violet rings. Survive it and the boss is winded.' }
};
