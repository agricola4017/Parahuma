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
  loose_thread: {
    id: 'loose_thread',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Loose Thread',
    icon: 'needle',
    diagram: 'loose_thread',
    triggerTag: 'UNLOCKS CARVE',
    unlocksCombo: 'carve',
    requires: { personas: ['snip', 'von'] },
    accent: '#ff3d9a',
    desc1: 'Unlocks CARVE! (14!). Wall-Splats drop a Pin.',
    desc2: 'Dropped Pins last +2.5s & deal +3.'
  },
  coat_check: {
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
    desc1: 'Unlocks MANTLE! Leaving VON flings needles 60px.',
    desc2: 'Flung Pins apply bleed & tug slugs.'
  },
  return_stitch: {
    id: 'return_stitch',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Return Stitch',
    icon: 'needle',
    diagram: 'return_stitch',
    triggerTag: 'UNLOCKS CARVE',
    unlocksCombo: 'carve',
    requires: { personas: ['snip', 'von'] },
    accent: '#ff3d9a',
    desc1: 'Unlocks CARVE! Wall-hit lances stick as Pins.',
    desc2: 'Garrote reels stuck Pins to you.'
  },
  lined_coat: {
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
    desc1: 'Unlocks MANTLE! Shredded bullets drop a Pin.',
    desc2: 'Dropped Pin lands 30px toward shooter.'
  },
  double_booking: {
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
    desc1: 'Boosted slugs bounce once off walls & pillars.',
    desc2: 'Rebounds add +1 pierce & blast mines.'
  },
  chain_letter: {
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
    desc1: 'Chained mine blasts drop a hovering slug.',
    desc2: 'Blasts shove nearby mines toward foes.'
  },
  high_roller: {
    id: 'high_roller',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'High Roller',
    icon: 'dice',
    diagram: 'high_roller',
    triggerTag: 'UNLOCKS JACKPOT',
    unlocksCombo: 'jackpot',
    requires: { personas: ['rig', 'von'], slots: ['w'] },
    accent: '#dfa43a',
    desc1: 'Punching a Die launches it into a JACKPOT blast.',
    desc2: 'Jackpot slugs fly back toward VON.'
  },
  table_flip: {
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
    desc1: 'Royal Decree flings mines 70px outward.',
    desc2: 'Flung mine drags first non-boss foe.'
  },
  house_edge: {
    id: 'house_edge',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'House Edge',
    icon: 'prism',
    diagram: 'house_edge',
    triggerTag: 'UNLOCKS BANK-SHOT',
    unlocksCombo: 'bank',
    requires: { personas: ['snip', 'rig'] },
    accent: '#5ee0a8',
    desc1: 'Unlocks BANK-SHOT! Bank hits drop a slug.',
    desc2: 'Bank-Shot chains +35px farther.'
  },
  split_pot: {
    id: 'split_pot',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Split the Pot',
    icon: 'dice',
    diagram: 'split_pot',
    triggerTag: 'UNLOCKS JACKPOT',
    unlocksCombo: 'jackpot',
    requires: { personas: ['snip', 'rig'], slots: ['w'] },
    accent: '#ff3d9a',
    desc1: 'Unlocks JACKPOT! Slash a Die to split into 2.',
    desc2: 'Split dice start rolling at 4+.'
  },
  marked_deck: {
    id: 'marked_deck',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Marked Deck',
    icon: 'prism',
    diagram: 'marked_deck',
    triggerTag: 'UNLOCKS BANK-SHOT',
    unlocksCombo: 'bank',
    requires: { personas: ['snip', 'rig'] },
    accent: '#5ee0a8',
    desc1: 'Unlocks BANK-SHOT! Card hits mark homing targets.',
    desc2: 'Banked mark cannot turn for 0.5s.'
  },
  long_fuse: {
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
    desc1: 'Unlocks CUT FUSE! Slashed mines trail snare thread.',
    desc2: 'Slash thread to detonate on demand.'
  },
  quick_change: {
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
    desc1: 'Shift-Step through bullets to steal as slugs.',
    desc2: 'Dashes steal too (max 2 live).'
  },
  stage_left: {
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
    desc1: 'Wall-Kick shoves nearby setups 50px forward.',
    desc2: 'Shoved objects last +1.0s once.'
  },
  plus_one: {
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
    desc1: 'Impale lance boosts first crossed slug (1.5s CD).',
    desc2: ''
  },
  trapdoor_clause: {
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
    desc1: 'Wall-Pins drop an armed Chip-Mine (1.5s CD).',
    desc2: ''
  },
  lost_property: {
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
    desc1: 'Spent Trick-Pins revert to Pins for 2.5s (1.5s CD).',
    desc2: ''
  },
  coat_tails: {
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
    desc1: 'Blade Shatter drops its needle behind target (1.5s CD).',
    desc2: ''
  },
  side_bet: {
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
    desc1: 'Bank-Shots can trigger Loaded Die Jackpots (1.5s CD).',
    desc2: ''
  },
  refund_window: {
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
    desc1: 'Overcharged blasts convert 3 bullets to slugs (1.5s CD).',
    desc2: ''
  }
};

const RLC_BY_PAIR = {
  snip_von: ['loose_thread', 'coat_check', 'return_stitch', 'lined_coat'],
  rig_von: ['double_booking', 'chain_letter', 'high_roller', 'table_flip'],
  snip_rig: ['house_edge', 'split_pot', 'marked_deck', 'long_fuse']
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
  const picked = RLC_shuffle(preferred).concat(RLC_shuffle(others)).slice(0, 3);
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
