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
    ['Third punch ([3:VON] [K:LMB]) sends a ticket back as a rail shot.', 'von'],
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
  playwright: { name: 'THE PLAYWRIGHT', why: 'Left click breaks white, violet parries, orange blows up if you hit it. Keep swapping.', tips: [
    ['White shots break to a left click, and nothing else. When there is no gap, click through one.'],
    ['Orange blows up if you punch, cut or parry it. RIG can shoot past it safely.'],
    ['Solid violet: [1:SNIP] holds [K:LMB] and cuts a way out.', 'snip'],
    ['Fire walls: move with them, and step out of the bomb circles.'],
    ['Red walls: the [3:VON] haymaker sends them back, or [1:SNIP] charged cut. Green shield: only [2:RIG] hurts them.'],
    ['They learn whoever keeps hitting. Swap [K:F] to get full damage back.'],
    ['Shelves stop shots. Stand behind one when the red line points at you.'],
    ['When the shield is up, stop attacking. Walk round with the violet arms.'],
    ['Violet: step around it, [K:Shift] parry, or a full-charge [1:SNIP] cut.', 'parry']
  ] },
  shot: { name: 'ENEMY FIRE', why: 'Bullets are your biggest problem.', tips: [
    ['Violet spiked orbs: move, [K:Space] dash, or a full-charge [1:SNIP] cut.'],
    ['[K:Shift] reflects bullets around you. A violet one leaves it cooling for longer.', 'parry'],
    ['A full-charge [1:SNIP] [K:LMB] cuts bullets back, violet too.', 'snip'],
    ['[3:VON] haymaker (third punch) sends bullets back.', 'von'],
    ['Hold [K:Space] dashes for the walls, not for moving around.']
  ] },
  hazard: { name: 'STAGE HAZARD', why: 'The room itself is hitting you.', tips: [
    ['Watch the floor warnings before you commit to a combo.']
  ] }
};

export function foeName(key) {
  return FOES[key] ? FOES[key].name : null;
}

// Every attack that can end a run, by name, with how to beat that one. Tips read like FOES tips.
const MOVES = {
  strike: { name: 'ON YOUR MARK', tips: [['The circle fills where she will land. Leave it, then keep going: a ring follows.'], ['[K:Shift] as she lands to stagger her.', 'parry']] },
  lines: { name: 'CUE LINES', tips: [['The lines fire in the order drawn. Step off the oldest one first.']] },
  monte: { name: 'WHICH MARK?', tips: [['Only the real one stands in a spotlight. Hit that one.']] },
  curtain: { name: 'CURTAIN CALL', tips: [['Circle with the spiral and take the gaps.'], ['[K:Shift] the gleaming orb to end it at once.', 'parry']] },
  half: { name: 'HOUSE LIGHTS', tips: [['Half the stage burns. Cross to the other half as soon as it turns red.']] },
  return: { name: 'RETURN TO SENDER', tips: [
    ['Send her red shots back with the [3:VON] haymaker (third punch).', 'von'],
    ['Shoot her red shots with [2:RIG] [K:LMB] to turn them.', 'rig'],
    ['Cut them back with a full-charge [1:SNIP] swing.', 'snip'],
    ['[K:Shift] reflects the ones around you.', 'parry']] },
  review: { name: 'THE REVIEW', tips: [['Three volleys. Step out of the red fan, or far enough back to slip between shots.'], ['[K:Shift] reflects them and tears a page.', 'parry']] },
  monologue: { name: 'THE MONOLOGUE', tips: [['Put a pillar between you before the beam fires.']] },
  swat: { name: 'THE SWAT', tips: [['Back out of the circle before it fills.']] },
  lunge: { name: 'THE CHARGE', tips: [['Step sideways off the lane. Make him hit a wall and he crashes.']] },
  presses: { name: 'STOP THE PRESSES', tips: [
    ['Be level with the red print before the wall arrives, then cut it with [1:SNIP] or [3:VON] and walk through.'],
    ['[2:RIG] has no blade: three shots into the red print open it.', 'rig']] },
  disarm: { name: 'PROPS DOWN', tips: [['You cannot attack. Walk with the gap in the violet rings.']] },
  blank: { name: 'THE BLANK PAGE', tips: [['Find the white stretch in the ring and left click through it.']] },
  strokes: { name: 'QUILL STROKES', tips: [['Walk round with the arms, or left click the white one.']] },
  cover: { name: 'BETWEEN THE SHELVES', tips: [['Stand behind a shelf when the red line points at you.']] },
  redacted: { name: 'VIOLET STORM', tips: [['Swap to [1:SNIP], hold [K:LMB] and cut a way out.', 'snip'], ['[K:Shift] and [K:Space] buy one wave each.']] },
  fire: { name: 'FIRE WALLS', tips: [['Move with the walls, staying between two of them, and step out of the bomb circles.']] },
  talkback: { name: 'TALK BACK', tips: [['Time the [3:VON] haymaker (third punch) to send the red wall back.', 'von'], ['Cut the red wall with a full-charge [1:SNIP] swing.', 'snip']] },
  fourthwall: { name: 'THE FOURTH WALL', tips: [['Only [2:RIG] can hurt them now. Stay far out and circle with the arms.', 'rig']] },
  margins: { name: 'THE MARGINS', tips: [['Keep off the edges and slip between the shots that peel inward. Never hit orange.']] },
  guard: { name: 'HOLD YOUR FIRE', tips: [['Stop attacking. Walk round with the violet arms, or sit behind a shelf.']] },
  'trick:curve': { name: 'CURVING SHOTS', tips: [['The pair crosses where you stood. Keep moving.']] },
  'trick:ghost': { name: 'GHOST SHOTS', tips: [['Pillars will not stop these. Sidestep them.']] },
  'trick:homing': { name: 'HOMING SHOTS', tips: [['Outturn them.'], ['[K:Shift] parries them.', 'parry']] },
  'trick:bomb': { name: 'BOMB BLASTS', tips: [['Dodge the orange ones. Never hit or parry one up close.']] },
  'trick:boomerang': { name: 'BOOMERANGS', tips: [['It comes back. Step aside, do not back away along its path.']] },
  'trick:accel': { name: 'SPEEDING SHOTS', tips: [['They start slow. Leave the lane early.']] },
  'trick:portal': { name: 'PORTAL SHOTS', tips: [['Watch where it comes out, not where it goes in.']] }
};

const FOE_MOVES = {
  usher: 'SHIELD SHOVE', brute: 'HEAVY SLAM', ticketTaker: 'CHARGE', imp: 'CHARGE', understudy: 'CHARGE', heckler: 'TICKET FAN',
  prompter: 'SPOTLIGHT BEAM', choreographer: 'FLURRY', curtainPuller: 'BULLET WALL'
};

// What landed the last hit: who, which attack, and the advice for it that your cast can follow.
export function describeBlow(blow, prog) {
  if (!blow || !FOES[blow.by]) return null;
  const has = (need) => {
    if (need === 'parry') return isCounterUnlocked(prog);
    if (need === 'q') return isSlotUnlocked(prog, 'w');
    return isPersonaUnlocked(prog, need);
  };
  const foe = FOES[blow.by];
  const move = MOVES[blow.att];
  const fits = (list) => list.filter(([, ...needs]) => needs.every(has));
  let tips = move ? fits(move.tips) : [];
  if (!tips.length) tips = fits(foe.tips);
  return {
    by: blow.by,
    foe: foe.name,
    attack: move ? move.name : (FOE_MOVES[blow.by] || blow.type || ''),
    tips: tips.slice(0, 2).map(([text]) => text)
  };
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
