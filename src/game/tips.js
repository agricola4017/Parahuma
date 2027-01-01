// Run-end coaching: how to beat whatever hurt you most, using only what you had unlocked.
import { isCounterUnlocked, isPersonaUnlocked, isSlotUnlocked } from './progression.js';

// A tip is [text, ...needs]. Needs: persona ids, 'q' (the [Q] spells) or 'parry'. A colour is not an
// unlock: it marks a tip as being about that shot, so a death to another colour never shows it.
const FOES = {
  usher: { name: 'BRASS USHER', why: 'The front rope shield blocks everything, and it turns to face you.', tips: [
    ['Break the shield from any side: drop a mine ([2:RIG] [K:RMB]), then punch it ([3:VON] [K:LMB]).', 'rig', 'von'],
    ['Go through the shield: plant Pins ([1:SNIP] [K:RMB]), then punch them into a lance ([3:VON] [K:LMB]).', 'snip', 'von'],
    ['Stand a few steps back so your Pins ([1:SNIP] [K:RMB]) sit by it, then cast [2:RIG] [K:RMB]: Cash Out breaks the shield.', 'snip', 'rig'],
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
    ['White tickets: any left click breaks them.'],
    ['Violet tickets: [K:Space] dash through, or send back with a full-charge [1:SNIP] [K:LMB].', 'snip'],
    ['Close the distance: it backs away but gets stuck on walls.']
  ] },
  prompter: { name: 'SPOTLIGHT PROMPTER', why: 'A long charged beam that needs a clear line to you.', tips: [
    ['Stand behind a pillar while it charges. Blocked long enough, it gives up and moves.'],
    ['Interrupt it with an Impale: Pins ([1:SNIP] [K:RMB]), then punch ([3:VON] [K:LMB]).', 'snip', 'von']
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
    ['Violet notes: step around them, or cut with a full-charge [1:SNIP] swing.', 'violet', 'snip']
  ] },
  panning: { name: 'LORD PANNING', why: 'The newspaper blocks from the front.', tips: [
    ['An overcharged mine blast tears pages: [2:RIG] [K:RMB], then [3:VON] [K:LMB].', 'rig', 'von'],
    ['Circle behind him with [K:Space] dash and hit where there is no paper.'],
    ['In Phase 2, vary your combos. Repeating one does half poise damage.'],
    ['[K:Shift] his swings to tear a page and leave him open.', 'parry']
  ] },
  misscue: { name: 'MISS CUE', why: 'She teleports: the lit X is where she goes next.', tips: [
    ['Put a [2:RIG] mine on the lit X. Arriving on it knocks her off book.', 'rig'],
    ['She can be hit while she crouches to leap and while she calls her lines.'],
    ['CUE LINES fire in the order drawn: step aside after the first ones.'],
    ['[K:Shift] as she lands ON YOUR MARK to stagger her.', 'parry']
  ] },
  playwright: { name: 'THE PLAYWRIGHT', why: 'Set scenes between plain fights. White breaks, orange blows up.', tips: [
    ['White shots break to a left click. When there is no gap, click through one.'],
    ['Orange blows up if you cut or punch it. RIG can shoot past it safely.'],
    ['Violet Storm: [1:SNIP] holds [K:LMB] and cuts a way out.', 'snip'],
    ['Fourth Wall: only [2:RIG] can hurt them.', 'rig'],
    ['Shelves stop shots. Stand behind one when the red line points at you.'],
    ['When the shield is up, stop attacking. Walk round with the violet arms.']
  ] },
  shot: { name: 'ENEMY FIRE', why: 'Bullets are your biggest problem.', tips: [
    ['RED: only moving out of the way works.'],
    ['WHITE: any left click breaks it, and [3:VON] punches it back.'],
    ['VIOLET: a full-charge [1:SNIP] [K:LMB] sends it back.', 'snip'],
    ['[K:Space] dash or [K:Shift] parry gets through everything but red.']
  ] },
  hazard: { name: 'STAGE HAZARD', why: 'The room itself is hitting you.', tips: [
    ['Watch the floor warnings before you commit to a combo.']
  ] }
};

export function foeName(key) {
  return FOES[key] ? FOES[key].name : null;
}

// Is the player able to follow this tip? A colour is never an unlock.
const TONES = ['red', 'violet', 'white', 'orange'];

function canUse(need, prog) {
  if (TONES.includes(need)) return true;
  if (need === 'parry') return isCounterUnlocked(prog);
  if (need === 'q') return isSlotUnlocked(prog, 'w');
  return isPersonaUnlocked(prog, need);
}

// Every attack that can end a run, by name, with how to beat that one. Tips read like FOES tips.
const MOVES = {
  strike: { name: 'ON YOUR MARK', tips: [['The circle fills where she will land. Leave it, then keep going: a ring follows.'], ['[K:Shift] as she lands to stagger her.', 'parry']] },
  lines: { name: 'CUE LINES', tips: [['The lines fire in the order drawn. Step off the oldest one first.']] },
  curtain: { name: 'CURTAIN CALL', tips: [['Circle with the spiral and take the gaps.'], ['[K:Shift] the gleaming orb to end it at once.', 'parry']] },
  half: { name: 'HOUSE LIGHTS', tips: [['Half the stage burns. Cross to the other half as soon as it turns red.']] },
  return: { name: 'RETURN TO SENDER', tips: [
    ['Cut them back with a full-charge [1:SNIP] swing.', 'violet', 'snip'],
    ['[K:Shift] parry or [K:Space] dash gets through them.', 'violet', 'parry']] },
  review: { name: 'THE REVIEW', tips: [['Three volleys. Step out of the red fan, or far enough back to slip between shots.'], ['Red can only be dodged.', 'red']] },
  monologue: { name: 'THE MONOLOGUE', tips: [['Put a pillar between you before the beam fires.']] },
  swat: { name: 'THE SWAT', tips: [['Back out of the circle before it fills, then slip the ring that follows.']] },
  headlines: { name: 'HEADLINES', tips: [['A left click sets the orange bundles off. Do it from range.', 'orange'], ['Keep moving: the white pages curl back round.']] },
  lunge: { name: 'THE CHARGE', tips: [['Step sideways off the lane. Make him hit a wall and he crashes.']] },
  presses: { name: 'STOP THE PRESSES', tips: [
    ['Be level with the red print before the wall arrives, then cut it with [1:SNIP] or [3:VON] and walk through.'],
    ['[2:RIG] has no blade: three shots into the red print open it.', 'rig']] },
  disarm: { name: 'PROPS DOWN', tips: [['You cannot attack. Walk with the gap in the violet rings.']] },
  blank: { name: 'THE BLANK PAGE', tips: [['Find the white stretch in the ring and left click through it. [3:VON] sends it back.']] },
  cover: { name: 'BETWEEN THE SHELVES', tips: [['Stand behind a shelf when the red line points at you.']] },
  strokes: { name: 'QUILL STROKES', tips: [['Walk round with the spin, or left click through a white arm.']] },
  commas: { name: 'COMMA, PAUSE', tips: [['They stop, then dart where you are. Move just after they stop.']] },
  typewriter: { name: 'TYPEWRITER', tips: [['Stay in the gap and walk round with it.']] },
  talkback: { name: 'TALK BACK', tips: [['Punch a hole with [3:VON]: what you punch flies back.', 'von'], ['Left click a hole in the white wall.']] },
  redacted: { name: 'VIOLET STORM', tips: [['Back away while the ring closes: the first wave flies when it lands.'], ['Swap to [1:SNIP], hold [K:LMB] and cut a way out.', 'violet', 'snip'], ['[K:Shift] buys one wave.', 'violet', 'parry']] },
  fire: { name: 'FIRE WALLS', tips: [['Get between the drawn lines, then walk the way the arrows point. Step out of the bomb circles.']] },
  fourthwall: { name: 'THE FOURTH WALL', tips: [['Only [2:RIG] can hurt them now. Stay far out and circle with the arms.', 'rig']] },
  guard: { name: 'HOLD YOUR FIRE', tips: [['Stop attacking. Walk round with the violet arms, or sit behind a shelf.']] },
  'trick:curve': { name: 'CURVING SHOTS', tips: [['The pair crosses where you stood. Keep moving.']] },
  'trick:ghost': { name: 'GHOST SHOTS', tips: [['Pillars will not stop these. Sidestep them.']] },
  'trick:homing': { name: 'HOMING SHOTS', tips: [['Outturn them.'], ['[K:Shift] gets through the violet ones.', 'violet', 'parry']] },
  'trick:bomb': { name: 'BOMB BLASTS', tips: [['A left click sets an orange one off. Do it from range, or dash through.', 'orange']] },
  'trick:boomerang': { name: 'BOOMERANGS', tips: [['It comes back. Step aside, do not back away along its path.']] },
  'trick:accel': { name: 'SPEEDING SHOTS', tips: [['They start slow. Leave the lane early.']] },
  'trick:portal': { name: 'PORTAL SHOTS', tips: [['Watch where it comes out, not where it goes in.']] }
};

const FOE_MOVES = {
  usher: 'SHIELD SHOVE', brute: 'HEAVY SLAM', ticketTaker: 'CHARGE', imp: 'CHARGE', understudy: 'CHARGE', heckler: 'TICKET FAN',
  prompter: 'SPOTLIGHT BEAM', choreographer: 'FLURRY', curtainPuller: 'BULLET WALL'
};

// What that colour asks of you, when the attack has no tip of its own for it.
function toneTip(tone, prog) {
  if (tone === 'red') return 'Red can only be dodged by moving: no dash through it, no parry.';
  if (tone === 'white') return 'White: any left click breaks it, and [3:VON] sends it back.';
  if (tone === 'orange') return 'Orange: a left click sets it off. Do it from range.';
  const ways = [canUse('parry', prog) && '[K:Shift] parry', canUse('snip', prog) && 'a full-charge [1:SNIP] cut sends it back'].filter(Boolean);
  return ways.length ? `Violet: [K:Space] dash through, ${ways.join(', or ')}.` : 'Violet: [K:Space] dash through it.';
}

// What landed the last hit: who, which attack, and the advice for it that your cast can follow.
export function describeBlow(blow, prog) {
  if (!blow || !FOES[blow.by]) return null;
  const foe = FOES[blow.by];
  const move = MOVES[blow.att];
  const colours = (needs) => needs.filter((n) => TONES.includes(n));
  // nothing about another colour, and the tips about this one first
  const fits = (list) => {
    const ok = list.filter(([, ...needs]) => needs.every((n) => canUse(n, prog)) && (!blow.tone || colours(needs).every((c) => c === blow.tone)));
    return [...ok.filter(([, ...needs]) => colours(needs).length), ...ok.filter(([, ...needs]) => !colours(needs).length)];
  };
  let list = move ? fits(move.tips) : [];
  if (!list.length) list = fits(foe.tips);
  const tips = list.map(([text]) => text);
  if (blow.tone && !list.some(([, ...needs]) => needs.includes(blow.tone))) tips.unshift(toneTip(blow.tone, prog));
  return {
    by: blow.by,
    foe: foe.name,
    attack: move ? move.name : (FOE_MOVES[blow.by] || blow.type || ''),
    tips: tips.slice(0, 2)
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
  const foe = FOES[worst];
  return {
    name: foe.name,
    why: foe.why,
    hearts: taken[worst],
    tips: foe.tips.filter(([, ...needs]) => needs.every((n) => canUse(n, prog))).slice(0, 3).map(([text]) => text)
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
