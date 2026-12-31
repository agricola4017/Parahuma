// 3-Persona-Pair Levelled Relics ("House Rules") + Footwork Relics
// Hard caps: max 1 relic per slot, max Lv.2 per relic (zero single-combo snowballing!)

import { COMBO_CODEX, DRAFT_COMBOS, isCounterUnlocked, isPersonaUnlocked, isSlotUnlocked, saveProgression } from './progression.js';

export const RELIC_PAIRS = ['snip_von', 'rig_von', 'snip_rig'];
export const DRAFT_SLOTS = ['snip_von', 'rig_von', 'snip_rig', 'soloist', 'spotlight'];
export const ALL_SLOTS = ['snip_von', 'rig_von', 'snip_rig', 'soloist', 'spotlight', 'footwork', 'bridge'];
export const FOOTWORK_IDS = ['quick_change', 'stage_left'];
export const BRIDGE_IDS = ['plus_one', 'trapdoor_clause', 'lost_property', 'standing_room', 'curtain_call', 'refund_window'];

export const PAIR_META = {
  snip_von: { label: 'SNIP × VON', colors: ['#ff3d9a', '#dfa43a'] },
  rig_von: { label: 'RIG × VON', colors: ['#5ee0a8', '#dfa43a'] },
  snip_rig: { label: 'SNIP × RIG', colors: ['#ff3d9a', '#5ee0a8'] },
  soloist: { label: 'SOLOIST', colors: ['#ffcb47', '#ff85c0'] },
  spotlight: { label: 'SPOTLIGHT', colors: ['#c77dff', '#7df9ff'] },
  footwork: { label: 'FOOTWORK', colors: ['#5ee0a8', '#f2e5c6'] },
  bridge: { label: 'BRIDGE', colors: ['#ffcb47', '#f2e5c6'] },
  trio: { label: 'ALL THREE', colors: ['#ffcb47', '#ffffff'] }
};

export const RELICS = {
  knife_fan: {
    sign: 'Carve throws Pins',
    id: 'knife_fan',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Knife Fan',
    icon: 'needle',
    diagram: 'loose_thread',
    triggerTag: 'CARVE UPGRADE',
    unlocksCombo: null,
    requires: { personas: ['snip', 'von'], combos: ['carve'] },
    accent: '#ff3d9a',
    desc1: 'Carve also throws 3 Pins.',
    desc2: 'Carve throws 5 Pins.'
  },
  scatter_charge: {
    sign: 'Booms leave bullets',
    id: 'scatter_charge',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'Scatter Charge',
    icon: 'dice',
    diagram: 'scatter_charge',
    triggerTag: 'MINE BLASTS',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'], combos: ['boom'] },
    accent: '#5ee0a8',
    desc1: 'Big mine blasts leave 2 floating bullets.',
    desc2: 'They leave 4.'
  },
  double_take: {
    sign: 'Ricochet keeps the Pin',
    id: 'double_take',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Double Take',
    icon: 'ricochet',
    diagram: 'double_take',
    triggerTag: 'RICOCHET',
    unlocksCombo: null,
    requires: { personas: ['snip', 'rig', 'von'], combos: ['ricochet'] },
    accent: '#ffcb47',
    desc1: 'Ricochet leaves its Pin for a second go.',
    desc2: 'Ricochet fires 5 shots.'
  },
  loose_thread: {
    sign: 'Wall slams drop a Pin',
    id: 'loose_thread',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Loose Thread',
    icon: 'needle',
    diagram: 'loose_thread',
    triggerTag: 'PINS',
    unlocksCombo: null,
    requires: { personas: ['snip', 'von'] },
    accent: '#ff3d9a',
    desc1: 'Foes slammed into walls drop a Pin.',
    desc2: 'Those Pins last longer and hit harder.'
  },
  coat_check: {
    sign: 'Swapping off VON fires Pins',
    id: 'coat_check',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Coat Check',
    icon: 'cloak',
    diagram: 'coat_check',
    triggerTag: 'UNLOCKS MANTLE',
    unlocksCombo: 'mantle',
    requires: { personas: ['snip', 'von'] },
    accent: '#dfa43a',
    desc1: 'Swap off [3:VON] to fire your worn Pins as lances.',
    desc2: 'Those lances hit harder.'
  },
  return_stitch: {
    sign: 'Lances stick in walls as Pins',
    id: 'return_stitch',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Return Stitch',
    icon: 'needle',
    diagram: 'return_stitch',
    triggerTag: 'PINS',
    unlocksCombo: null,
    requires: { personas: ['snip', 'von'], spells: ['snip.w'] },
    accent: '#ff3d9a',
    desc1: '[3:VON] Pin lances stick in walls.',
    desc2: '[1:SNIP] [K:Q] reels them back to you.'
  },
  lined_coat: {
    sign: 'Blade blocks drop a Pin',
    id: 'lined_coat',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Lined Coat',
    icon: 'cloak',
    diagram: 'lined_coat',
    triggerTag: 'UNLOCKS MANTLE',
    unlocksCombo: 'mantle',
    requires: { personas: ['snip', 'von'] },
    accent: '#dfa43a',
    desc1: 'Worn Pins that block a bullet drop to the floor.',
    desc2: 'Instead, they fire back at the shooter.'
  },
  double_booking: {
    sign: 'Punched bullets bounce',
    id: 'double_booking',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'Double Booking',
    icon: 'ricochet',
    diagram: 'double_booking',
    triggerTag: 'PUNCHED BULLETS',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'] },
    accent: '#5ee0a8',
    desc1: '[2:RIG] bullets you punch bounce off walls once.',
    desc2: 'After a bounce: hit 1 more foe, set off mines.'
  },
  weighted_die: {
    sign: 'Loaded dice hop to foes',
    id: 'weighted_die',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'Weighted Die',
    icon: 'dice',
    diagram: 'weighted_die',
    triggerTag: 'LOADED BLAST',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'], spells: ['rig.w'], combos: ['loaded_blast'] },
    accent: '#5ee0a8',
    desc1: 'A Loaded Blast die hops to the nearest foe.',
    desc2: 'Its jackpot blasts much wider.'
  },
  high_roller: {
    sign: 'Punched dice fly far',
    id: 'high_roller',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'High Roller',
    icon: 'dice',
    diagram: 'high_roller',
    triggerTag: 'DICE',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'], spells: ['rig.w'], combos: ['jackpot'] },
    accent: '#dfa43a',
    desc1: 'Punch a [2:RIG] die to launch it far.',
    desc2: 'Launched dice blast wider.'
  },
  table_flip: {
    sign: 'Decree flings your mines',
    id: 'table_flip',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'Table Flip',
    icon: 'mine',
    diagram: 'table_flip',
    triggerTag: 'DECREE UPGRADE',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'], spells: ['von.w'] },
    accent: '#5ee0a8',
    desc1: '[3:VON] [K:Q] flings [2:RIG] mines outward.',
    desc2: 'Flung mines carry a foe with them.'
  },
  ticker_tape: {
    sign: 'Bigger Confetti',
    id: 'ticker_tape',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Ticker Tape',
    icon: 'needle',
    diagram: 'ticker_tape',
    triggerTag: 'CONFETTI',
    unlocksCombo: null,
    requires: { personas: ['snip', 'rig', 'von'], combos: ['confetti'] },
    accent: '#ff3d9a',
    desc1: 'Confetti throws 12 pieces, not 8.',
    desc2: 'Confetti also refills your Dash.'
  },
  split_pot: {
    sign: 'Slashed dice split in two',
    id: 'split_pot',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Split the Pot',
    icon: 'dice',
    diagram: 'split_pot',
    triggerTag: 'DICE',
    unlocksCombo: null,
    requires: { personas: ['snip', 'rig'], spells: ['rig.w'] },
    accent: '#ff3d9a',
    desc1: 'Slash a [2:RIG] die to split it in two.',
    desc2: 'Split dice start at 4 or higher.'
  },
  powder_keg: {
    sign: 'Shrapnel Bomb re-arms',
    id: 'powder_keg',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Powder Keg',
    icon: 'mine',
    diagram: 'powder_keg',
    triggerTag: 'SHRAPNEL BOMB',
    unlocksCombo: null,
    requires: { personas: ['snip', 'rig'], combos: ['shrapnel_bomb'] },
    accent: '#ff3d9a',
    desc1: 'Shrapnel Bomb leaves a fresh mine.',
    desc2: 'It throws 14 pieces, not 10.'
  },
  long_fuse: {
    sign: 'Slash mines into snares',
    id: 'long_fuse',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Long Fuse',
    icon: 'needle',
    diagram: 'long_fuse',
    triggerTag: 'UNLOCKS CUT FUSE',
    unlocksCombo: 'cut_fuse',
    requires: { personas: ['snip', 'rig'] },
    accent: '#ff3d9a',
    desc1: 'Slash a [2:RIG] mine to drag a tripwire.',
    desc2: 'Slash the wire again to detonate.'
  },
  quick_change: {
    sign: 'Swap near a bullet to steal it',
    id: 'quick_change',
    pair: 'footwork',
    slot: 'footwork',
    name: 'Quick Change',
    icon: 'cloak',
    diagram: 'quick_change',
    triggerTag: 'FOOTWORK',
    unlocksCombo: null,
    requires: {},
    accent: '#5ee0a8',
    desc1: 'Swap near a red bullet to steal it.',
    desc2: 'Dashing through a bullet steals it too.'
  },
  stage_left: {
    sign: 'Wall-kicks punch nearby',
    id: 'stage_left',
    pair: 'footwork',
    slot: 'footwork',
    name: 'Stage Left',
    icon: 'ricochet',
    diagram: 'stage_left',
    triggerTag: 'FOOTWORK',
    unlocksCombo: null,
    requires: {},
    accent: '#f2e5c6',
    desc1: 'Wall-kicks punch nearby bullets, Pins and mines.',
    desc2: 'They also hit nearby foes.'
  },
  plus_one: {
    sign: 'Lances boost bullets',
    id: 'plus_one',
    pair: 'bridge',
    slot: 'bridge',
    sharedPersona: 'von',
    maxLevel: 1,
    name: 'Plus One',
    icon: 'ricochet',
    diagram: 'plus_one',
    triggerTag: 'BRIDGE',
    unlocksCombo: null,
    requires: { personas: ['snip', 'rig', 'von'] },
    accent: '#ffcb47',
    desc1: 'Pin lances boost every bullet of yours they cross.',
    desc2: ''
  },
  trapdoor_clause: {
    sign: 'Wall pins drop a mine',
    id: 'trapdoor_clause',
    pair: 'bridge',
    slot: 'bridge',
    sharedPersona: 'von',
    maxLevel: 1,
    name: 'Trapdoor Clause',
    icon: 'mine',
    diagram: 'trapdoor_clause',
    triggerTag: 'BRIDGE',
    unlocksCombo: null,
    requires: { personas: ['snip', 'von'] },
    accent: '#ffcb47',
    desc1: 'Pinning a foe to a wall drops a mine.',
    desc2: ''
  },
  lost_property: {
    sign: 'Bank shots hit harder',
    id: 'lost_property',
    pair: 'bridge',
    slot: 'bridge',
    sharedPersona: 'snip',
    maxLevel: 1,
    name: 'Lost Property',
    icon: 'needle',
    diagram: 'lost_property',
    triggerTag: 'BRIDGE',
    unlocksCombo: null,
    requires: { personas: ['snip', 'rig'] },
    accent: '#ffcb47',
    desc1: 'Bank shots hit much harder.',
    desc2: ''
  },
  standing_room: {
    sign: 'Bigger House Wins',
    id: 'standing_room',
    pair: 'bridge',
    slot: 'bridge',
    sharedPersona: 'rig',
    maxLevel: 1,
    name: 'Standing Room',
    icon: 'mine',
    diagram: 'standing_room',
    triggerTag: 'HOUSE WINS',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'], spells: ['rig.w'], combos: ['house_wins'] },
    accent: '#ffcb47',
    desc1: 'House Wins is wider and leaves 6 bullets.',
    desc2: ''
  },
  curtain_call: {
    sign: 'Combos keep R lit longer',
    id: 'curtain_call',
    pair: 'bridge',
    slot: 'bridge',
    sharedPersona: 'snip',
    maxLevel: 1,
    name: 'Curtain Call',
    icon: 'prism',
    diagram: 'curtain_call',
    triggerTag: 'ULTIMATE',
    unlocksCombo: null,
    requires: { personas: ['snip', 'rig', 'von'], anyCombo: ['ricochet', 'confetti'] },
    accent: '#ffcb47',
    desc1: 'Ricochet and Confetti keep [K:R] lit for 6s.',
    desc2: ''
  },
  refund_window: {
    sign: 'Big blasts turn bullets yours',
    id: 'refund_window',
    pair: 'bridge',
    slot: 'bridge',
    sharedPersona: 'rig',
    maxLevel: 1,
    name: 'Refund Window',
    icon: 'prism',
    diagram: 'refund_window',
    triggerTag: 'BRIDGE',
    unlocksCombo: null,
    requires: { personas: ['rig'], combos: ['boom'] },
    accent: '#ffcb47',
    desc1: 'Big mine blasts turn 3 enemy bullets into yours.',
    desc2: ''
  },
  paper_cut: {
    sign: 'Sliced slugs seek foes',
    id: 'paper_cut',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Paper Cut',
    icon: 'needle',
    diagram: 'paper_cut',
    triggerTag: 'SLICE UPGRADE',
    unlocksCombo: null,
    requires: { personas: ['snip', 'rig'] },
    accent: '#ff3d9a',
    desc1: 'Slashed [2:RIG] bullets break into seeking, bleeding bits.',
    desc2: 'The bits hit harder.'
  },
  all_in_punch: {
    sign: 'Punch staked shots to pay out',
    id: 'all_in_punch',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'All-In Punch',
    icon: 'ricochet',
    diagram: 'all_in_punch',
    triggerTag: 'STAKE UPGRADE',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'], spells: ['rig.e'] },
    accent: '#ffcb47',
    desc1: 'Punch a staked bullet to win the bet at once.',
    desc2: 'Winnings fly where you punched.'
  },
  sixth_chamber: {
    sign: 'Last 3 rounds pierce & break guards',
    id: 'sixth_chamber',
    pair: 'soloist',
    slot: 'soloist',
    name: 'Last Chamber',
    icon: 'ricochet',
    diagram: 'sixth_chamber',
    triggerTag: 'RIG SOLOIST',
    unlocksCombo: null,
    requires: { personas: ['rig'] },
    accent: '#5ee0a8',
    desc1: 'Your last 3 bullets pierce and break shields.',
    desc2: 'An edge crit with one of them reloads at once.'
  },
  loaded_odds: {
    sign: 'Setting 4-6 refunds Dice CD',
    id: 'loaded_odds',
    pair: 'soloist',
    slot: 'soloist',
    name: 'Loaded Odds',
    icon: 'dice',
    diagram: 'loaded_odds',
    triggerTag: 'RIG SOLOIST',
    unlocksCombo: null,
    requires: { personas: ['rig'], spells: ['rig.w'] },
    accent: '#5ee0a8',
    desc1: 'Stop a die on 4, 5 or 6 to get it back sooner.',
    desc2: 'Press [K:Q] again to crack it: fires 2 shots.'
  },
  white_hot: {
    sign: 'Hot Haymakers shatter guards',
    id: 'white_hot',
    pair: 'soloist',
    slot: 'soloist',
    name: 'White Hot',
    icon: 'mine',
    diagram: 'white_hot',
    triggerTag: 'VON SOLOIST',
    unlocksCombo: null,
    requires: { personas: ['von'] },
    accent: '#dfa43a',
    desc1: 'Above 50% heat, your 3rd punch breaks shields.',
    desc2: 'Landing it also pauses heat.'
  },
  final_cut: {
    sign: 'Full Draw Cut drops 2 Pins & resets Dash',
    id: 'final_cut',
    pair: 'soloist',
    slot: 'soloist',
    name: 'Final Cut',
    icon: 'needle',
    diagram: 'final_cut',
    triggerTag: 'SNIP SOLOIST',
    unlocksCombo: null,
    requires: { personas: ['snip'] },
    accent: '#ff3d9a',
    desc1: 'A full Draw Cut drops 2 Pins and refills Dash.',
    desc2: 'It also cuts red bullets along the way.'
  },
  extra_pins: {
    sign: 'Throw a second pair of Shears',
    id: 'extra_pins',
    pair: 'soloist',
    slot: 'soloist',
    name: 'Second Pair',
    icon: 'needle',
    diagram: 'extra_pins',
    triggerTag: 'SNIP ABILITY',
    unlocksCombo: null,
    requires: { personas: ['snip'] },
    accent: '#ff3d9a',
    desc1: '[1:SNIP] [K:RMB] throws two pairs of Shears.',
    desc2: 'Both pairs hit harder.'
  },
  stacked_deck: {
    sign: 'House Chips arm fast & blast wider',
    id: 'stacked_deck',
    pair: 'soloist',
    slot: 'soloist',
    name: 'Stacked Deck',
    icon: 'mine',
    diagram: 'stacked_deck',
    triggerTag: 'RIG ABILITY',
    unlocksCombo: null,
    requires: { personas: ['rig'] },
    accent: '#5ee0a8',
    desc1: '[2:RIG] mines arm faster with a bigger blast.',
    desc2: 'Mines hit harder and last longer.'
  },
  heavy_crown: {
    sign: 'Wider Clap & longer Decree crack',
    id: 'heavy_crown',
    pair: 'soloist',
    slot: 'soloist',
    name: 'Heavy Crown',
    icon: 'cloak',
    diagram: 'heavy_crown',
    triggerTag: 'VON ABILITY',
    unlocksCombo: null,
    requires: { personas: ['von'], spells: ['von.w'] },
    accent: '#dfa43a',
    desc1: '[3:VON] [K:RMB] and [K:Q] reach farther.',
    desc2: 'Both hit harder.'
  },
  violet_encore: {
    sign: 'Violet parries break guards & give Encore',
    id: 'violet_encore',
    pair: 'spotlight',
    slot: 'spotlight',
    name: 'Violet Encore',
    icon: 'prism',
    diagram: 'violet_encore',
    triggerTag: 'PARRY SPOTLIGHT',
    unlocksCombo: null,
    requires: { counter: true },
    accent: '#c77dff',
    desc1: 'Parry a violet orb: break guards, gain Encore.',
    desc2: 'Combos bring Parry back sooner.'
  },
  second_wind: {
    sign: 'Big combos boost a spell',
    id: 'second_wind',
    pair: 'spotlight',
    slot: 'spotlight',
    name: 'Second Wind',
    icon: 'cloak',
    diagram: 'second_wind',
    triggerTag: 'COMBO SPOTLIGHT',
    unlocksCombo: null,
    requires: {},
    accent: '#7df9ff',
    desc1: 'A big combo boosts your next spell.',
    desc2: 'Slice, boost and bank-shots count too.'
  }
};

// What each relic makes better, shown at the top of its card and hallway sign
const BUFFS = {
  knife_fan: '[1:SNIP] CARVE', scatter_charge: 'BOOM', double_take: 'RICOCHET', loose_thread: '[1:SNIP] PINS', coat_check: '[1:SNIP] PINS',
  return_stitch: '[3:VON] PIN PUNCH', lined_coat: '[3:VON] BLADE SHIELD', double_booking: 'BOOST', weighted_die: 'LOADED BLAST', high_roller: '[2:RIG] DICE',
  table_flip: '[3:VON] [K:Q] SLAM', ticker_tape: 'CONFETTI', split_pot: '[2:RIG] DICE', powder_keg: 'SHRAPNEL BOMB', long_fuse: '[2:RIG] MINES',
  quick_change: 'SWAPPING [K:F]', stage_left: 'WALL-KICKS [K:Space]', plus_one: 'PIN LANCES', trapdoor_clause: '[1:SNIP] PINS', lost_property: 'BANK-SHOT',
  standing_room: 'HOUSE WINS', curtain_call: 'ENCORE [K:R]', refund_window: 'BOOM', paper_cut: 'SLICE', all_in_punch: '[2:RIG] [K:E] BET',
  sixth_chamber: '[2:RIG] GUN [K:LMB]', loaded_odds: '[2:RIG] DICE [K:Q]', white_hot: '[3:VON] PUNCH [K:LMB]', final_cut: '[1:SNIP] CHARGED CUT [K:LMB]',
  extra_pins: '[1:SNIP] SHEARS [K:RMB]', stacked_deck: '[2:RIG] MINES [K:RMB]', heavy_crown: '[3:VON] CLAP + SLAM', violet_encore: 'PARRY [K:Shift]',
  second_wind: 'YOUR SPELLS'
};
for (const [id, buffs] of Object.entries(BUFFS)) RELICS[id].buffs = buffs;

// The headline for any reward card: what you are getting, in as few words as possible
export function cardHeadline(card) {
  const def = card.def || RELICS[card.id] || {};
  if (card.isSpell) { const [, pid, slot] = card.id.split(':'); return ['NEW BUTTON', `[${SPELL_NUM[pid]}:${pid.toUpperCase()}] [K:${slot === 'w' ? 'Q' : 'E'}]`]; }
  if (card.isCombo) return ['NEW COMBO', COMBO_CODEX[card.unlocksCombo].formula];
  if (card.isFallback) return ['RESTORES', 'HEARTS'];
  const verb = card.isRecast ? 'SWAPS IN · BUFFS' : card.isUpgrade ? 'UPGRADES' : 'BUFFS';
  return [verb, def.buffs || def.name];
}

const RLC_BY_SLOT = {
  snip_von: ['loose_thread', 'coat_check', 'return_stitch', 'lined_coat', 'knife_fan'],
  rig_von: ['double_booking', 'weighted_die', 'high_roller', 'table_flip', 'scatter_charge', 'all_in_punch'],
  snip_rig: ['ticker_tape', 'split_pot', 'powder_keg', 'long_fuse', 'double_take', 'paper_cut'],
  soloist: ['sixth_chamber', 'loaded_odds', 'white_hot', 'final_cut', 'extra_pins', 'stacked_deck', 'heavy_crown'],
  spotlight: ['violet_encore', 'second_wind']
};

const RLC_PAIR_PERSONAS = {
  snip_von: ['snip', 'von'],
  rig_von: ['rig', 'von'],
  snip_rig: ['snip', 'rig']
};

function RLC_shuffle(arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

function RLC_isRelicAllowed(def, prog, state) {
  if (!def) return false;
  if (!prog || prog.fullKit) return true;
  const req = def.requires;
  if (!req) return true;
  if (req.counter && !isCounterUnlocked(prog)) return false;
  if (req.personas) {
    for (let i = 0; i < req.personas.length; i++) {
      if (!isPersonaUnlocked(prog, req.personas[i])) return false;
    }
  }
  const knows = (key) => getRelicLevel(state, `combo:${key}`) > 0;
  if (req.combos && !req.combos.every(knows)) return false;
  if (req.anyCombo && !req.anyCombo.some(knows)) return false;
  for (const spell of req.spells || []) {
    const [pid, slot] = spell.split('.');
    if (!isSlotUnlocked(prog, slot, pid)) return false;
  }
  return true;
}

function RLC_makeCard(id, pair, level, extra = {}) {
  const def = RELICS[id];
  const card = {
    id,
    pair,
    slot: (def && def.slot) || pair,
    level,
    isUpgrade: !!extra.isUpgrade,
    unlocksCombo: (def && def.unlocksCombo) || null,
    def
  };
  if (extra.isRecast) card.isRecast = true;
  if (extra.isBridge) card.isBridge = true;
  return card;
}

function RLC_makeHealFallback(pair, desc1) {
  return {
    id: '__encore_heal',
    pair,
    slot: pair,
    level: 1,
    isUpgrade: false,
    isFallback: true,
    unlocksCombo: null,
    def: {
      id: '__encore_heal',
      name: 'Encore Recovery',
      icon: 'cloak',
      accent: '#5ee0a8',
      sign: 'Heal 2 hearts, +50 Encore',
      desc1
    }
  };
}

export function makeRelicState() {
  return {
    slots: { snip_von: null, rig_von: null, snip_rig: null, soloist: null, spotlight: null, footwork: null, bridge: null }, // { id, level }
    levels: Object.create(null),
    bridgeCd: 0
  };
}

export function getRelicLevel(state, relicId) {
  if (!state || !state.levels) return 0;
  return state.levels[relicId] || 0;
}

export function applyRelicChoice(state, relicId, opts = {}) {
  if (String(relicId).startsWith('combo:')) { state.levels[relicId] = 1; return true; } // combos take no slot
  const def = RELICS[relicId];
  if (!def) return false;
  const slotKey = def.slot || def.pair;
  const cur = state.slots[slotKey];
  if (opts.recast && cur) {
    state.levels[cur.id] = 0;
    state.levels[relicId] = cur.level;
    state.slots[slotKey] = { id: relicId, level: cur.level };
    return true;
  }
  if (cur && cur.id !== relicId) return false; // Hard cap: 1 relic per slot
  const maxLv = def.maxLevel || 2;
  const nextLv = Math.min(maxLv, (cur ? cur.level : 0) + 1);
  state.slots[slotKey] = { id: relicId, level: nextLv };
  state.levels[relicId] = nextLv;
  return true;
}

export function upgradeFirstLv1Relic(state, prog = null) {
  if (!state || !state.slots) return { upgraded: false };
  for (let i = 0; i < DRAFT_SLOTS.length; i++) {
    const slotKey = DRAFT_SLOTS[i];
    const cur = state.slots[slotKey];
    if (!cur || cur.level !== 1) continue;
    const def = RELICS[cur.id];
    if (!def) continue;
    const maxLv = def.maxLevel || 2;
    if (cur.level >= maxLv) continue;
    cur.level = 2;
    if (!state.levels) state.levels = Object.create(null);
    state.levels[cur.id] = 2;
    return { upgraded: true, id: cur.id, name: def.name, level: 2 };
  }
  return { upgraded: false };
}

export function rollBridgeChoices(state, prog = null) {
  const slots = (state && state.slots) || {};
  const counts = Object.create(null);
  for (let i = 0; i < RELIC_PAIRS.length; i++) {
    const pair = RELIC_PAIRS[i];
    if (!slots[pair]) continue;
    const personas = RLC_PAIR_PERSONAS[pair];
    for (let k = 0; k < personas.length; k++) {
      counts[personas[k]] = (counts[personas[k]] || 0) + 1;
    }
  }
  const preferred = [];
  const others = [];
  for (let i = 0; i < BRIDGE_IDS.length; i++) {
    const id = BRIDGE_IDS[i];
    if (!RLC_isRelicAllowed(RELICS[id], prog, state)) continue;
    const sp = RELICS[id].sharedPersona;
    if ((counts[sp] || 0) >= 2) preferred.push(id);
    else others.push(id);
  }
  const picked = RLC_shuffle(preferred).concat(RLC_shuffle(others)).slice(0, 2);
  return picked.map((id) => RLC_makeCard(id, 'bridge', 1, { isBridge: true }));
}

function RLC_replaceNonBias(choices, card, biasPair, maxChoices = 2) {
  if (choices.length < maxChoices) {
    choices.push(card);
    return;
  }
  if (biasPair) {
    for (let i = choices.length - 1; i >= 0; i--) {
      if (choices[i].pair !== biasPair) {
        choices[i] = card;
        return;
      }
    }
  }
  choices[choices.length - 1] = card;
}

// The new buttons a draft can teach: each persona's Q and E.
const SPELL_CARDS = {
  snip: {
    w: ['Silk Garrote', 'impale', 'New: SNIP hooks foes', 'Hook a foe and pull them in. Breaks front shields.'],
    e: ['Cross-Stitch', 'unlock_e', 'New: SNIP dashes through', 'Dash through a foe, then snap back.']
  },
  rig: {
    w: ['Loaded Dice', 'jackpot', 'New: RIG throws dice', 'Throw a die; press again to set the roll.'],
    e: ['Double or Nothing', 'unlock_e', 'New: RIG bets bullets', 'Bet your floating bullets. Stay unhit and they double and seek.']
  },
  von: {
    w: ['Royal Decree', 'table_flip', 'New: VON slams', 'Leap to your cursor and slam. Vents Heat.'],
    e: ['Dismissed', 'unlock_e', 'New: VON throws', 'Grab and throw a foe, or your gauntlet.']
  }
};
const SPELL_ACCENT = { snip: '#ff3d9a', rig: '#5ee0a8', von: '#dfa43a' };
const SPELL_NUM = { snip: 1, rig: 2, von: 3 };

// A spell not yet learned by anyone on stage, or null. `favour` is the newest persona.
export function rollSpellCard(prog, favour = null) {
  if (!prog || prog.fullKit) return null;
  let open = [];
  for (const pid of Object.keys(SPELL_CARDS)) {
    if (!isPersonaUnlocked(prog, pid)) continue;
    for (const slot of ['w', 'e']) if (!isSlotUnlocked(prog, slot, pid)) open.push([pid, slot]);
  }
  if (favour && open.some(([pid]) => pid === favour)) open = open.filter(([pid]) => pid === favour);
  if (!open.length) return null;
  const [pid, slot] = open[Math.floor(Math.random() * open.length)];
  const [name, diagram, sign, desc] = SPELL_CARDS[pid][slot];
  const id = `spell:${pid}:${slot}`;
  const def = {
    id, name, diagram, sign, accent: SPELL_ACCENT[pid], triggerTag: 'NEW SPELL',
    desc1: `[${SPELL_NUM[pid]}:${pid.toUpperCase()}] [K:${slot === 'w' ? 'Q' : 'E'}]: ${desc}`
  };
  return { id, pair: pid, slot: 'spell', level: 1, isUpgrade: false, isSpell: true, unlocksCombo: null, def };
}

export function learnSpell(prog, cardId) {
  const [kind, pid, slot] = String(cardId).split(':');
  if (kind !== 'spell' || !prog || !prog.spells || !prog.spells[pid]) return false;
  prog.spells[pid][slot] = true;
  saveProgression(prog);
  return true;
}

// A combo not yet learned this run, or null. With a full cast and no three-persona
// combo yet (the ones that light R), it is one of those.
export function rollComboCard(state, prog) {
  if (!prog || prog.fullKit) return null;
  const knows = (key) => getRelicLevel(state, `combo:${key}`) > 0;
  let open = Object.keys(DRAFT_COMBOS).filter((key) => {
    const need = DRAFT_COMBOS[key];
    return !knows(key) && (!need.after || knows(need.after))
      && COMBO_CODEX[key].personas.every((id) => isPersonaUnlocked(prog, id))
      && (need.spells || []).every((spell) => { const [pid, slot] = spell.split('.'); return isSlotUnlocked(prog, slot, pid); });
  });
  if (!knows('ricochet') && !knows('confetti') && !knows('cats_cradle')) {
    const trio = open.filter((key) => COMBO_CODEX[key].personas.length === 3);
    if (trio.length) open = trio;
  }
  if (!open.length) return null;
  const key = open[Math.floor(Math.random() * open.length)];
  const entry = COMBO_CODEX[key];
  const pair = entry.personas.length === 3 ? 'trio' : RELIC_PAIRS.find((p) => RLC_PAIR_PERSONAS[p].every((id) => entry.personas.includes(id)));
  const id = `combo:${key}`;
  const def = { id, name: entry.name, diagram: entry.diagram, accent: entry.accent, sign: `New combo: ${entry.name}`, triggerTag: 'NEW COMBO', desc1: entry.how };
  return { id, pair, slot: 'combo', level: 1, isUpgrade: false, isCombo: true, unlocksCombo: key, def };
}

// One stronger relic, plus whatever new things there are to learn: a spell, a combo.
export function rollRelicChoices(state, preferUpgrade = false, opts = {}) {
  const picks = rollRelicOnly(state, preferUpgrade, opts);
  if (opts.noSpells) return picks;
  const fresh = [rollSpellCard(opts.prog, opts.favour), rollComboCard(state, opts.prog)].filter(Boolean);
  if (!fresh.length) return picks;
  const real = picks.filter((c) => !c.isFallback);
  const keep = real.length ? real[Math.floor(Math.random() * real.length)] : picks[0];
  return [keep, ...fresh];
}

function rollRelicOnly(state, preferUpgrade = false, opts = {}) {
  const maxChoices = Math.max(1, (opts && opts.maxChoices) || 2);
  const biasPair = opts && opts.biasPair && DRAFT_SLOTS.includes(opts.biasPair) ? opts.biasPair : null;
  const preferPairs = opts && Array.isArray(opts.preferPairs)
    ? opts.preferPairs.filter((pair) => DRAFT_SLOTS.includes(pair))
    : null;
  const preferQRecast = !!(opts && opts.preferQRecast);
  const preferRelicId = opts && opts.preferRelicId ? opts.preferRelicId : null;
  const allowRecast = !!(opts && opts.allowRecast);
  const prog = opts && opts.prog ? opts.prog : null;
  const choices = [];
  const allowedPool = (slotKey) => RLC_BY_SLOT[slotKey].filter((id) => RLC_isRelicAllowed(RELICS[id], prog, state));
  const openSlots = DRAFT_SLOTS.filter((slotKey) => !state.slots[slotKey] && allowedPool(slotKey).length > 0);
  const upgradeable = DRAFT_SLOTS
    .map((slotKey) => state.slots[slotKey])
    .filter((entry) => entry && entry.level < ((RELICS[entry.id] && RELICS[entry.id].maxLevel) || 2) && RLC_isRelicAllowed(RELICS[entry.id], prog, state));

  // Special Scene 1-2 Q-unlock roll: Card 1 = Lv.2 upgrade of equipped rig_von relic, Card 2 = Recast into a newly unlocked Q relic
  if (openSlots.length === 0 && allowRecast && preferQRecast && upgradeable.length > 0) {
    const cur = state.slots.rig_von || upgradeable[0];
    if (cur && RELICS[cur.id] && cur.level < ((RELICS[cur.id] && RELICS[cur.id].maxLevel) || 2)) {
      const def = RELICS[cur.id];
      choices.push(RLC_makeCard(cur.id, def.pair, cur.level + 1, { isUpgrade: true }));
    }
    const rvCur = state.slots.rig_von;
    if (rvCur) {
      const qAlts = allowedPool('rig_von').filter((id) => {
        if (id === rvCur.id) return false;
        const req = RELICS[id] && RELICS[id].requires;
        return !!(req && req.slots && req.slots.includes('w'));
      });
      if (qAlts.length > 0) {
        const pickId = (preferRelicId && qAlts.includes(preferRelicId))
          ? preferRelicId
          : qAlts[Math.floor(Math.random() * qAlts.length)];
        choices.push(RLC_makeCard(pickId, 'rig_von', rvCur.level, { isRecast: true }));
      }
    }
  } else {
    // 1. Prioritize explicitly preferred open slots (e.g. SNIP pairs right after Hijack)
    if (preferPairs && preferPairs.length > 0) {
      for (let i = 0; i < preferPairs.length && choices.length < maxChoices; i++) {
        const slotKey = preferPairs[i];
        if (!openSlots.includes(slotKey)) continue;
        const pool = allowedPool(slotKey);
        const pickId = pool[Math.floor(Math.random() * pool.length)];
        choices.push(RLC_makeCard(pickId, slotKey, 1));
      }
    }

    // 2. Fill remaining choices with 1 Lv.1 choice from other open slots
    const otherOpen = RLC_shuffle(openSlots.filter((slotKey) => !choices.some((c) => c.pair === slotKey)));
    for (let i = 0; i < otherOpen.length && choices.length < maxChoices; i++) {
      const slotKey = otherOpen[i];
      const pool = allowedPool(slotKey);
      const pickId = pool[Math.floor(Math.random() * pool.length)];
      choices.push(RLC_makeCard(pickId, slotKey, 1));
    }

    // 3. Add up to 1 Lv.2 upgrade card for an already-equipped Lv.1 relic
    if (upgradeable.length > 0 && (choices.length < maxChoices || (preferUpgrade && !(preferPairs && preferPairs.length > 0)))) {
      const biasUp = biasPair ? upgradeable.find((entry) => RELICS[entry.id] && RELICS[entry.id].pair === biasPair) : null;
      const up = biasUp || upgradeable[Math.floor(Math.random() * upgradeable.length)];
      const def = RELICS[up.id];
      const card = RLC_makeCard(up.id, def.pair, 2, { isUpgrade: true });
      if (!choices.some((c) => c.id === card.id)) {
        RLC_replaceNonBias(choices, card, biasPair, maxChoices);
      }
    }

    // 4. Add remaining Lv.2 upgrades if still under maxChoices
    for (let i = 0; i < upgradeable.length && choices.length < maxChoices; i++) {
      const up = upgradeable[i];
      if (choices.some((c) => c.id === up.id)) continue;
      const def = RELICS[up.id];
      choices.push(RLC_makeCard(up.id, def.pair, 2, { isUpgrade: true }));
    }

    // 5. Ensure at least 1 card belongs to biasPair if open or upgradeable
    if (biasPair && !choices.some((c) => c.pair === biasPair)) {
      const cur = state.slots[biasPair];
      if (!cur) {
        const pool = allowedPool(biasPair);
        if (pool.length > 0) {
          const pickId = (preferRelicId && pool.includes(preferRelicId))
            ? preferRelicId
            : pool[Math.floor(Math.random() * pool.length)];
          RLC_replaceNonBias(choices, RLC_makeCard(pickId, biasPair, 1), null, maxChoices);
        }
      } else if (cur.level < ((RELICS[cur.id] && RELICS[cur.id].maxLevel) || 2) && RLC_isRelicAllowed(RELICS[cur.id], prog, state)) {
        RLC_replaceNonBias(choices, RLC_makeCard(cur.id, biasPair, cur.level + 1, { isUpgrade: true }), null, maxChoices);
      }
    }

    // 6. Optionally include 1 Recast card swapping any filled draft slot to a different allowed relic at the same level
    if (allowRecast) {
      const recastableSlots = DRAFT_SLOTS.filter((slotKey) => {
        const cur = state.slots[slotKey];
        if (!cur) return false;
        return allowedPool(slotKey).some((id) => id !== cur.id && !choices.some((c) => c.id === id));
      });
      if (recastableSlots.length > 0) {
        const recastSlot = (biasPair && recastableSlots.includes(biasPair))
          ? biasPair
          : recastableSlots[Math.floor(Math.random() * recastableSlots.length)];
        const cur = state.slots[recastSlot];
        const alts = allowedPool(recastSlot).filter((id) => id !== cur.id && !choices.some((c) => c.id === id));
        const altId = (preferRelicId && alts.includes(preferRelicId))
          ? preferRelicId
          : alts[Math.floor(Math.random() * alts.length)];
        const recastCard = RLC_makeCard(altId, recastSlot, cur.level, { isRecast: true });
        RLC_replaceNonBias(choices, recastCard, biasPair, maxChoices);
      }
    }
  }

  // 7. Fill up to maxChoices distinct cards from open unlocked slots when fewer slots are open
  if (choices.length < maxChoices && openSlots.length > 0) {
    const extras = [];
    for (let i = 0; i < openSlots.length; i++) {
      const slotKey = openSlots[i];
      const pool = allowedPool(slotKey);
      for (let j = 0; j < pool.length; j++) {
        const id = pool[j];
        if (!choices.some((c) => c.id === id)) extras.push({ id, pair: slotKey });
      }
    }
    const shuffled = RLC_shuffle(extras);
    for (let i = 0; i < shuffled.length && choices.length < maxChoices; i++) {
      choices.push(RLC_makeCard(shuffled[i].id, shuffled[i].pair, 1));
    }
  }

  // Deduplicate and enforce maxChoices cap
  const unique = [];
  for (let i = 0; i < choices.length && unique.length < maxChoices; i++) {
    if (!unique.some((c) => c.id === choices[i].id)) unique.push(choices[i]);
  }

  // A lone card is no choice (e.g. only a Recast left): pair it with a recovery card
  if (unique.length === 1 && maxChoices > 1) {
    unique.push(RLC_makeHealFallback(unique[0].pair, 'Skip the Recast. Restore +2 Hearts and +50 Encore.'));
  }

  // Softlock guard: if all draft slots are maxed at Lv.2, offer a recovery card
  if (unique.length === 0) {
    unique.push(RLC_makeHealFallback('snip_von', 'All relic slots maxed! Restore +2 Hearts and +50 Encore.'));
  }

  return unique;
}

// Hallway rewards are plain boosts: one button or your footwork. Combos and spells come from the cards.
export function rollBoostChoices(state, prog = null) {
  const offers = (slotKey, ids) => {
    const cur = state.slots[slotKey];
    if (cur) return cur.level < 2 && RELICS[cur.id] ? [RLC_makeCard(cur.id, slotKey, 2, { isUpgrade: true })] : [];
    return RLC_shuffle(ids.filter((id) => RLC_isRelicAllowed(RELICS[id], prog, state))).map((id) => RLC_makeCard(id, slotKey, 1));
  };
  const solo = offers('soloist', RLC_BY_SLOT.soloist);
  const feet = offers('footwork', FOOTWORK_IDS);
  // one of each where possible
  const picks = [solo[0], feet[0], solo[1], feet[1]].filter(Boolean).slice(0, 2);
  while (picks.length < 2) picks.push(RLC_makeHealFallback('soloist', 'Restore +2 Hearts and +50 Encore.'));
  return picks;
}

export function rollFootworkChoices(state) {
  const cur = state && state.slots ? state.slots.footwork : null;
  if (!cur) {
    return FOOTWORK_IDS.map((id) => RLC_makeCard(id, 'footwork', 1));
  }
  if (cur.level < 2 && RELICS[cur.id]) {
    return [RLC_makeCard(cur.id, 'footwork', 2, { isUpgrade: true })];
  }
  return [RLC_makeHealFallback('footwork', 'Footwork slot maxed! Restore +2 Hearts and +50 Encore.')];
}
