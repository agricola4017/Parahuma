// 3-Persona-Pair Levelled Relics ("House Rules") + Footwork Relics
// Hard caps: max 1 relic per slot, max Lv.2 per relic (zero single-combo snowballing!)

import { isPersonaUnlocked, isSlotUnlocked } from './progression.js';

export const RELIC_PAIRS = ['snip_von', 'rig_von', 'snip_rig'];
export const ALL_SLOTS = ['snip_von', 'rig_von', 'snip_rig', 'footwork', 'bridge'];
export const FOOTWORK_IDS = ['quick_change', 'stage_left'];
export const BRIDGE_IDS = ['plus_one', 'trapdoor_clause', 'lost_property', 'coat_tails', 'side_bet', 'refund_window'];

export const PAIR_META = {
  snip_von: { label: 'SNIP × VON', colors: ['#ff3d9a', '#dfa43a'] },
  rig_von: { label: 'RIG × VON', colors: ['#5ee0a8', '#dfa43a'] },
  snip_rig: { label: 'SNIP × RIG', colors: ['#ff3d9a', '#5ee0a8'] },
  footwork: { label: 'FOOTWORK', colors: ['#5ee0a8', '#f2e5c6'] },
  bridge: { label: 'BRIDGE', colors: ['#ffcb47', '#f2e5c6'] }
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
    unlocksCombo: 'carve',
    requires: { personas: ['snip', 'von'] },
    accent: '#ff3d9a',
    desc1: 'Carve throws a fan of 3 Pins behind the target.',
    desc2: 'The fan is 5 Pins wide.'
  },
  scatter_charge: {
    sign: 'Booms spray chips',
    id: 'scatter_charge',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'Scatter Charge',
    icon: 'dice',
    diagram: 'chain_letter',
    triggerTag: 'BOOM UPGRADE',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'] },
    accent: '#5ee0a8',
    desc1: 'A Boom sprays 4 chips out of the foe it hits.',
    desc2: 'A Boom sprays 8 chips.'
  },
  hooked_line: {
    sign: 'Bank-shots drag foes in',
    id: 'hooked_line',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Hooked Line',
    icon: 'needle',
    diagram: 'long_fuse',
    triggerTag: 'BANK UPGRADE',
    unlocksCombo: null,
    requires: { personas: ['snip', 'rig'] },
    accent: '#ff6cb4',
    desc1: 'A Bank-shot yanks nearby foes into the one it hit.',
    desc2: 'It also leaves a Pin there.'
  },
  loose_thread: {
    sign: 'Wall slams drop a Pin',
    id: 'loose_thread',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Loose Thread',
    icon: 'needle',
    diagram: 'loose_thread',
    triggerTag: 'CARVE UPGRADE',
    unlocksCombo: 'carve',
    requires: { personas: ['snip', 'von'] },
    accent: '#ff3d9a',
    desc1: 'Slamming enemies into walls drops a [1:SNIP] Pin.',
    desc2: 'Dropped [1:SNIP] Pins last +2.5s longer and deal +3 damage.'
  },
  coat_check: {
    sign: 'Swapping off VON flings Pins',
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
    desc1: 'Unlocks Mantle! Shifting off [3:VON] ([K:F]) flings worn Pins forward.',
    desc2: 'Flung [1:SNIP] Pins apply bleed and pull nearby bullets inward.'
  },
  return_stitch: {
    sign: 'Lances stick in walls as Pins',
    id: 'return_stitch',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Return Stitch',
    icon: 'needle',
    diagram: 'return_stitch',
    triggerTag: 'CARVE UPGRADE',
    unlocksCombo: 'carve',
    requires: { personas: ['snip', 'von'] },
    accent: '#ff3d9a',
    desc1: '[3:VON] lances that hit walls stick as fresh Pins.',
    desc2: '[1:SNIP] [K:Q] Silk Garrote reels stuck Pins straight back to you.'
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
    desc1: 'Unlocks Mantle! Blocking a bullet with worn blades drops a Pin.',
    desc2: 'Dropped [1:SNIP] Pin lands 30px closer to the shooter.'
  },
  double_booking: {
    sign: 'Punched bullets bounce',
    id: 'double_booking',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'Double Booking',
    icon: 'ricochet',
    diagram: 'double_booking',
    triggerTag: 'BOOST UPGRADE',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'] },
    accent: '#5ee0a8',
    desc1: 'Boosted bullets ([2:RIG] [K:LMB] + [3:VON] [K:LMB]) bounce off walls once.',
    desc2: 'Bounced shots pierce +1 extra enemy and detonate mines.'
  },
  chain_letter: {
    sign: 'Mine chains drop a bullet',
    id: 'chain_letter',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'Chain Letter',
    icon: 'mine',
    diagram: 'chain_letter',
    triggerTag: 'BOOM UPGRADE',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'] },
    accent: '#dfa43a',
    desc1: 'Chained [2:RIG] [K:RMB] mine blasts spawn a free hovering bullet.',
    desc2: 'Mine blasts shove nearby Chip-Mines closer to enemies.'
  },
  high_roller: {
    sign: 'Punched dice fly far',
    id: 'high_roller',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'High Roller',
    icon: 'dice',
    diagram: 'high_roller',
    triggerTag: 'DIE UPGRADE',
    unlocksCombo: null,
    requires: { personas: ['rig', 'von'], slots: ['w'] },
    accent: '#dfa43a',
    desc1: 'Punching [2:RIG] [K:Q] Loaded Die with [3:VON] [K:LMB] launches it far.',
    desc2: 'Jackpot bonus bullets fly back toward [3:VON] for easy boosts.'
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
    requires: { personas: ['rig', 'von'], slots: ['w'] },
    accent: '#5ee0a8',
    desc1: '[3:VON] [K:Q] Royal Decree flings [2:RIG] [K:RMB] Chip-Mines 70px outward.',
    desc2: 'Flung mines drag the first non-boss enemy along for the blast.'
  },
  house_edge: {
    sign: 'Pin prisms spawn a bullet',
    id: 'house_edge',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'House Edge',
    icon: 'prism',
    diagram: 'house_edge',
    triggerTag: 'BANK-SHOT UPGRADE',
    unlocksCombo: 'bank',
    requires: { personas: ['snip', 'rig'] },
    accent: '#5ee0a8',
    desc1: 'Shooting [1:SNIP] prisms with [2:RIG] [K:LMB] spawns a bullet.',
    desc2: 'Bank-Shot ricochets jump +35px farther between prisms.'
  },
  split_pot: {
    sign: 'Slashed dice split in two',
    id: 'split_pot',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Split the Pot',
    icon: 'dice',
    diagram: 'split_pot',
    triggerTag: 'DIE UPGRADE',
    unlocksCombo: null,
    requires: { personas: ['snip', 'rig'], slots: ['w'] },
    accent: '#ff3d9a',
    desc1: 'Slashing [2:RIG] [K:Q] Loaded Die with [1:SNIP] [K:LMB] splits it in two.',
    desc2: 'Split dice start rolling on face 4+ for faster Jackpots.'
  },
  marked_deck: {
    sign: 'Card hits mark for homing',
    id: 'marked_deck',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Marked Deck',
    icon: 'prism',
    diagram: 'marked_deck',
    triggerTag: 'BANK-SHOT UPGRADE',
    unlocksCombo: 'bank',
    requires: { personas: ['snip', 'rig'] },
    accent: '#5ee0a8',
    desc1: '[2:RIG] [K:LMB] card hits mark enemies for homing shots.',
    desc2: 'Bank-Shots hitting a marked enemy lock its facing for 0.5s.'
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
    desc1: 'Unlocks Cut Fuse! Slashing [2:RIG] [K:RMB] mines with [1:SNIP] [K:LMB] trails a snare.',
    desc2: 'Slash the silk thread again with [1:SNIP] [K:LMB] to detonate.'
  },
  quick_change: {
    sign: 'Swap through bullets to steal',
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
    desc1: 'Shifting ([K:F]) through enemy bullets steals one as a hovering bullet.',
    desc2: 'Dashing ([K:Space]) steals bullets too (max 2 live).'
  },
  stage_left: {
    sign: 'Wall-kicks shove everything',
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
    desc1: 'Wall-Kicking ([K:Space] near walls) shoves nearby bullets, pins, and mines 50px.',
    desc2: 'Shoved objects last +1.0s longer (once per object).'
  },
  plus_one: {
    sign: 'Lances boost a bullet',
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
    requires: {},
    accent: '#ffcb47',
    desc1: '[3:VON] Impale lances also boost the first [2:RIG] bullet crossed (1.5s CD).',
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
    requires: {},
    accent: '#ffcb47',
    desc1: 'Pinning an enemy to a wall drops an armed [2:RIG] Chip-Mine (1.5s CD).',
    desc2: ''
  },
  lost_property: {
    sign: 'Used prisms become Pins',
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
    requires: {},
    accent: '#ffcb47',
    desc1: 'Spent [2:RIG] prisms turn back into [1:SNIP] Pins for 2.5s (1.5s CD).',
    desc2: ''
  },
  coat_tails: {
    sign: 'Shatter leaves a needle',
    id: 'coat_tails',
    pair: 'bridge',
    slot: 'bridge',
    sharedPersona: 'snip',
    maxLevel: 1,
    name: 'Coat Tails',
    icon: 'cloak',
    diagram: 'coat_tails',
    triggerTag: 'BRIDGE',
    unlocksCombo: null,
    requires: {},
    accent: '#ffcb47',
    desc1: '[3:VON] Blade Shatter drops its needle behind the target (1.5s CD).',
    desc2: ''
  },
  side_bet: {
    sign: 'Bank-shots can hit dice',
    id: 'side_bet',
    pair: 'bridge',
    slot: 'bridge',
    sharedPersona: 'rig',
    maxLevel: 1,
    name: 'Side Bet',
    icon: 'dice',
    diagram: 'side_bet',
    triggerTag: 'BRIDGE',
    unlocksCombo: null,
    requires: {},
    accent: '#ffcb47',
    desc1: '[2:RIG] Bank-Shots can target [2:RIG] [K:Q] Loaded Dice for Jackpots (1.5s CD).',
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
    requires: {},
    accent: '#ffcb47',
    desc1: 'Overcharged [2:RIG] [K:RMB] blasts turn 3 enemy bullets into yours (1.5s CD).',
    desc2: ''
  }
};

const RLC_BY_PAIR = {
  snip_von: ['loose_thread', 'coat_check', 'return_stitch', 'lined_coat', 'knife_fan'],
  rig_von: ['double_booking', 'chain_letter', 'high_roller', 'table_flip', 'scatter_charge'],
  snip_rig: ['house_edge', 'split_pot', 'marked_deck', 'long_fuse', 'hooked_line']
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

function RLC_isRelicAllowed(def, prog) {
  if (!def) return false;
  if (!prog || prog.fullKit) return true;
  const req = def.requires;
  if (!req) return true;
  if (req.personas) {
    for (let i = 0; i < req.personas.length; i++) {
      if (!isPersonaUnlocked(prog, req.personas[i])) return false;
    }
  }
  if (req.slots) {
    for (let i = 0; i < req.slots.length; i++) {
      if (!isSlotUnlocked(prog, req.slots[i])) return false;
    }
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
    slots: { snip_von: null, rig_von: null, snip_rig: null, footwork: null, bridge: null }, // { id, level }
    levels: Object.create(null),
    bridgeCd: 0
  };
}

export function getRelicLevel(state, relicId) {
  if (!state || !state.levels) return 0;
  return state.levels[relicId] || 0;
}

export function applyRelicChoice(state, relicId, opts = {}) {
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
  for (let i = 0; i < RELIC_PAIRS.length; i++) {
    const pair = RELIC_PAIRS[i];
    const cur = state.slots[pair];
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

export function rollBridgeChoices(state) {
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

export function rollRelicChoices(state, preferUpgrade = false, opts = {}) {
  const maxChoices = Math.max(1, (opts && opts.maxChoices) || 2);
  const biasPair = opts && opts.biasPair && RELIC_PAIRS.includes(opts.biasPair) ? opts.biasPair : null;
  const preferPairs = opts && Array.isArray(opts.preferPairs)
    ? opts.preferPairs.filter((pair) => RELIC_PAIRS.includes(pair))
    : null;
  const preferQRecast = !!(opts && opts.preferQRecast);
  const preferRelicId = opts && opts.preferRelicId ? opts.preferRelicId : null;
  const allowRecast = !!(opts && opts.allowRecast);
  const prog = opts && opts.prog ? opts.prog : null;
  const choices = [];
  const allowedPool = (pair) => RLC_BY_PAIR[pair].filter((id) => RLC_isRelicAllowed(RELICS[id], prog));
  const openPairs = RELIC_PAIRS.filter((pair) => !state.slots[pair] && allowedPool(pair).length > 0);
  const upgradeable = RELIC_PAIRS
    .map((pair) => state.slots[pair])
    .filter((entry) => entry && entry.level < ((RELICS[entry.id] && RELICS[entry.id].maxLevel) || 2) && RLC_isRelicAllowed(RELICS[entry.id], prog));

  // Special Scene 1-2 Q-unlock roll: Card 1 = Lv.2 upgrade of equipped rig_von relic, Card 2 = Recast into a newly unlocked Q relic
  if (openPairs.length === 0 && allowRecast && preferQRecast && upgradeable.length > 0) {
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
    // 1. Prioritize explicitly preferred open pairs (e.g. SNIP pairs right after Hijack)
    if (preferPairs && preferPairs.length > 0) {
      for (let i = 0; i < preferPairs.length && choices.length < maxChoices; i++) {
        const pair = preferPairs[i];
        if (!openPairs.includes(pair)) continue;
        const pool = allowedPool(pair);
        const pickId = pool[Math.floor(Math.random() * pool.length)];
        choices.push(RLC_makeCard(pickId, pair, 1));
      }
    }

    // 2. Fill remaining slots with 1 Lv.1 choice from other open pairs
    const otherOpen = RLC_shuffle(openPairs.filter((pair) => !choices.some((c) => c.pair === pair)));
    for (let i = 0; i < otherOpen.length && choices.length < maxChoices; i++) {
      const pair = otherOpen[i];
      const pool = allowedPool(pair);
      const pickId = pool[Math.floor(Math.random() * pool.length)];
      choices.push(RLC_makeCard(pickId, pair, 1));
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
      } else if (cur.level < ((RELICS[cur.id] && RELICS[cur.id].maxLevel) || 2) && RLC_isRelicAllowed(RELICS[cur.id], prog)) {
        RLC_replaceNonBias(choices, RLC_makeCard(cur.id, biasPair, cur.level + 1, { isUpgrade: true }), null, maxChoices);
      }
    }

    // 6. Optionally include 1 Recast card swapping any filled pair slot to a different allowed relic at the same level
    if (allowRecast) {
      const recastablePairs = RELIC_PAIRS.filter((pair) => {
        const cur = state.slots[pair];
        if (!cur) return false;
        return allowedPool(pair).some((id) => id !== cur.id && !choices.some((c) => c.id === id));
      });
      if (recastablePairs.length > 0) {
        const recastPair = (biasPair && recastablePairs.includes(biasPair))
          ? biasPair
          : recastablePairs[Math.floor(Math.random() * recastablePairs.length)];
        const cur = state.slots[recastPair];
        const alts = allowedPool(recastPair).filter((id) => id !== cur.id && !choices.some((c) => c.id === id));
        const altId = (preferRelicId && alts.includes(preferRelicId))
          ? preferRelicId
          : alts[Math.floor(Math.random() * alts.length)];
        const recastCard = RLC_makeCard(altId, recastPair, cur.level, { isRecast: true });
        RLC_replaceNonBias(choices, recastCard, biasPair, maxChoices);
      }
    }
  }

  // 7. Fill up to maxChoices distinct cards from open unlocked pairs when fewer pairs are open
  if (choices.length < maxChoices && openPairs.length > 0) {
    const extras = [];
    for (let i = 0; i < openPairs.length; i++) {
      const pair = openPairs[i];
      const pool = allowedPool(pair);
      for (let j = 0; j < pool.length; j++) {
        const id = pool[j];
        if (!choices.some((c) => c.id === id)) extras.push({ id, pair });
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

  // Softlock guard: if all 3 pairs are maxed at Lv.2, offer a recovery card
  if (unique.length === 0) {
    unique.push(RLC_makeHealFallback('snip_von', 'All relic pairs maxed! Restore +2 Hearts and +50 Encore.'));
  }

  return unique;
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
