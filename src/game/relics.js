// 3-Persona-Pair Levelled Relics ("House Rules") + Footwork Relics
// Hard caps: max 1 relic per slot, max Lv.2 per relic (zero single-combo snowballing!)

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
    accent: '#ff3d9a',
    desc1: 'Wall-Splats, Wall-Pins & Lunge crashes drop a Pin (max 2 live).',
    desc2: 'Dropped Pins last +2.5s and deal +3 damage when impaled.'
  },
  coat_check: {
    id: 'coat_check',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Coat Check',
    icon: 'cloak',
    accent: '#dfa43a',
    desc1: 'Leaving VON flings worn Mantle needles 60px along aim as Pins/Prisms.',
    desc2: 'Flung needles apply bleed and tug nearby hanging slugs inward.'
  },
  return_stitch: {
    id: 'return_stitch',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Return Stitch',
    icon: 'needle',
    accent: '#ff3d9a',
    desc1: 'Lance hitting a wall sticks as a Pin for 2.5s (once per needle).',
    desc2: 'Garrote reels stuck Pins to 30px in front of you.'
  },
  lined_coat: {
    id: 'lined_coat',
    pair: 'snip_von',
    slot: 'snip_von',
    name: 'Lined Coat',
    icon: 'cloak',
    accent: '#dfa43a',
    desc1: 'Mantle needle shredding a bullet drops as a Pin.',
    desc2: 'Dropped Pin lands 30px toward shooter lined up for Impale.'
  },
  double_booking: {
    id: 'double_booking',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'Double Booking',
    icon: 'ricochet',
    accent: '#5ee0a8',
    desc1: 'VON-boosted player slugs bounce once off walls/pillars (poise once).',
    desc2: 'Rebounded slugs gain +1 pierce and detonate mines on bounce.'
  },
  chain_letter: {
    id: 'chain_letter',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'Chain Letter',
    icon: 'mine',
    accent: '#dfa43a',
    desc1: 'Each chained mine blast after the first spawns a hovering slug.',
    desc2: 'Chained blasts shove nearby mines 40px toward the nearest enemy.'
  },
  high_roller: {
    id: 'high_roller',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'High Roller',
    icon: 'dice',
    accent: '#dfa43a',
    desc1: 'Punching a die launches it at 280px/s and Jackpots on first body or wall.',
    desc2: 'Its 2 Jackpot slugs fly back toward VON.'
  },
  table_flip: {
    id: 'table_flip',
    pair: 'rig_von',
    slot: 'rig_von',
    name: 'Table Flip',
    icon: 'mine',
    accent: '#5ee0a8',
    desc1: 'Royal Decree flings mines 70px outward, blowing on contact or at end.',
    desc2: 'Flung mine carries first non-boss enemy with it.'
  },
  house_edge: {
    id: 'house_edge',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'House Edge',
    icon: 'prism',
    accent: '#5ee0a8',
    desc1: 'Bank-Shots hitting enemies drop 1 hovering slug beside them (no re-bank).',
    desc2: 'Bank-Shot prism hop range increases by +35px.'
  },
  split_pot: {
    id: 'split_pot',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Split the Pot',
    icon: 'dice',
    accent: '#ff3d9a',
    desc1: 'SNIP slashing a Loaded Die splits it once into 2 dice (shared refund).',
    desc2: 'Split dice start rolling at face 4+ for higher Jackpot odds.'
  },
  marked_deck: {
    id: 'marked_deck',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Marked Deck',
    icon: 'prism',
    accent: '#5ee0a8',
    desc1: 'RIG razor card marks target so Bank-Shots seek it over nearer foes and mines.',
    desc2: 'Banked mark cannot turn for 0.5s.'
  },
  long_fuse: {
    id: 'long_fuse',
    pair: 'snip_rig',
    slot: 'snip_rig',
    name: 'Long Fuse',
    icon: 'needle',
    accent: '#ff3d9a',
    desc1: 'Cut-Fuse mine trails thread for 1.2s dragging crossing enemies 40px to mine.',
    desc2: 'Slashing the thread detonates mine on demand.'
  },
  quick_change: {
    id: 'quick_change',
    pair: 'footwork',
    slot: 'footwork',
    name: 'Quick Change',
    icon: 'cloak',
    accent: '#5ee0a8',
    desc1: 'Shift-Stepping through enemy bullet steals it as hovering slug (1 per shift, excludes Soloist Orb).',
    desc2: 'Dashes steal too (max 2 stolen live).'
  },
  stage_left: {
    id: 'stage_left',
    pair: 'footwork',
    slot: 'footwork',
    name: 'Stage Left',
    icon: 'ricochet',
    accent: '#f2e5c6',
    desc1: 'Wall-Kick shoves slugs/pins/mines within 40px along kick by 50px.',
    desc2: 'Shoved objects last 1.0s longer (once each).'
  },
  plus_one: {
    id: 'plus_one',
    pair: 'bridge',
    slot: 'bridge',
    sharedPersona: 'von',
    maxLevel: 1,
    name: 'Plus One',
    icon: 'ricochet',
    accent: '#ffcb47',
    desc1: 'Impale lance boosts the first hovering slug it crosses (10 dmg, comped, 1.5s CD).',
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
    accent: '#ffcb47',
    desc1: 'Wall-Pins drop an armed Chip-Mine 22px in front of the victim (comped, 1.5s CD).',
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
    accent: '#ffcb47',
    desc1: 'Spent Trick-Pin prisms revert to a Pin for 2.5s (no re-prism, 1.5s CD).',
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
    accent: '#ffcb47',
    desc1: 'Blade Shatter drops its used needle 26px behind target for 3s (comped, 1.5s CD).',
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
    accent: '#ffcb47',
    desc1: 'Bank-Shots can target a Loaded Die after mines to force Jackpot (1.5s CD).',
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
    accent: '#ffcb47',
    desc1: 'Overcharged mine blasts turn up to 3 enemy bullets into hovering slugs (comped, 1.5s CD).',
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

function RLC_makeHealFallback(pair, desc1) {
  return {
    id: '__encore_heal',
    pair,
    slot: pair,
    level: 1,
    isUpgrade: false,
    isFallback: true,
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
  return picked.map((id) => ({
    id,
    pair: 'bridge',
    slot: 'bridge',
    level: 1,
    isUpgrade: false,
    isBridge: true,
    def: RELICS[id]
  }));
}

function RLC_replaceNonBias(choices, card, biasPair) {
  if (choices.length < 3) {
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
  const biasPair = opts && opts.biasPair && RELIC_PAIRS.includes(opts.biasPair) ? opts.biasPair : null;
  const allowRecast = !!(opts && opts.allowRecast);
  const choices = [];
  const openPairs = RELIC_PAIRS.filter((pair) => !state.slots[pair]);
  const upgradeable = RELIC_PAIRS
    .map((pair) => state.slots[pair])
    .filter((entry) => entry && entry.level < ((RELICS[entry.id] && RELICS[entry.id].maxLevel) || 2));

  // Fill open pairs with 1 Lv.1 choice each
  for (let i = 0; i < openPairs.length; i++) {
    const pair = openPairs[i];
    const pool = RLC_BY_PAIR[pair];
    const pickId = pool[Math.floor(Math.random() * pool.length)];
    const def = RELICS[pickId];
    choices.push({ id: pickId, pair, slot: pair, level: 1, isUpgrade: false, def });
  }

  // Add up to 1 Lv.2 upgrade card for an already-equipped Lv.1 relic
  if (upgradeable.length > 0 && (choices.length < 3 || preferUpgrade)) {
    const biasUp = biasPair ? upgradeable.find((entry) => RELICS[entry.id] && RELICS[entry.id].pair === biasPair) : null;
    const up = biasUp || upgradeable[Math.floor(Math.random() * upgradeable.length)];
    const def = RELICS[up.id];
    const card = { id: up.id, pair: def.pair, slot: def.slot || def.pair, level: 2, isUpgrade: true, def };
    RLC_replaceNonBias(choices, card, biasPair);
  }

  // If fewer than 3 cards (e.g. only Lv.2 upgrades left), add any remaining Lv.2 upgrades
  for (let i = 0; i < upgradeable.length && choices.length < 3; i++) {
    const up = upgradeable[i];
    if (choices.some((c) => c.id === up.id)) continue;
    const def = RELICS[up.id];
    choices.push({ id: up.id, pair: def.pair, slot: def.slot || def.pair, level: 2, isUpgrade: true, def });
  }

  // Ensure at least 1 card belongs to biasPair if open or upgradeable
  if (biasPair && !choices.some((c) => c.pair === biasPair)) {
    const cur = state.slots[biasPair];
    if (!cur) {
      const pool = RLC_BY_PAIR[biasPair];
      const pickId = pool[Math.floor(Math.random() * pool.length)];
      const def = RELICS[pickId];
      RLC_replaceNonBias(choices, { id: pickId, pair: biasPair, slot: biasPair, level: 1, isUpgrade: false, def }, null);
    } else if (cur.level < ((RELICS[cur.id] && RELICS[cur.id].maxLevel) || 2)) {
      const def = RELICS[cur.id];
      RLC_replaceNonBias(choices, { id: cur.id, pair: biasPair, slot: biasPair, level: cur.level + 1, isUpgrade: true, def }, null);
    }
  }

  // Optionally include 1 Recast card swapping any filled pair slot to a different relic at the same level
  if (allowRecast) {
    const filledPairs = RELIC_PAIRS.filter((pair) => state.slots[pair]);
    if (filledPairs.length > 0) {
      const recastPair = filledPairs[Math.floor(Math.random() * filledPairs.length)];
      const cur = state.slots[recastPair];
      const alts = RLC_BY_PAIR[recastPair].filter((id) => id !== cur.id);
      if (alts.length > 0) {
        const altId = alts[Math.floor(Math.random() * alts.length)];
        const def = RELICS[altId];
        const recastCard = {
          id: altId,
          pair: recastPair,
          slot: recastPair,
          level: cur.level,
          isUpgrade: false,
          isRecast: true,
          def
        };
        RLC_replaceNonBias(choices, recastCard, biasPair);
      }
    }
  }

  // Softlock guard: if all 3 pairs are maxed at Lv.2, offer a recovery card
  if (choices.length === 0) {
    choices.push(RLC_makeHealFallback('snip_von', 'All relic pairs maxed! Restore +2 Hearts and +50 Encore.'));
  }

  return choices;
}

export function rollFootworkChoices(state) {
  const cur = state && state.slots ? state.slots.footwork : null;
  if (!cur) {
    return FOOTWORK_IDS.map((id) => ({
      id,
      pair: 'footwork',
      slot: 'footwork',
      level: 1,
      isUpgrade: false,
      def: RELICS[id]
    }));
  }
  if (cur.level < 2 && RELICS[cur.id]) {
    return [{
      id: cur.id,
      pair: 'footwork',
      slot: 'footwork',
      level: 2,
      isUpgrade: true,
      def: RELICS[cur.id]
    }];
  }
  return [RLC_makeHealFallback('footwork', 'Footwork slot maxed! Restore +2 Hearts and +50 Encore.')];
}
