// 3-Persona-Pair Levelled Relics ("House Rules")
// Hard caps: max 1 relic per Persona Pair, max Lv.2 per relic (zero single-combo snowballing!)

export const RELIC_PAIRS = ['snip_von', 'rig_von', 'snip_rig'];

export const PAIR_META = {
  snip_von: { label: 'SNIP × VON', colors: ['#ff3d9a', '#dfa43a'] },
  rig_von: { label: 'RIG × VON', colors: ['#5ee0a8', '#dfa43a'] },
  snip_rig: { label: 'SNIP × RIG', colors: ['#ff3d9a', '#5ee0a8'] }
};

export const RELICS = {
  loose_thread: {
    id: 'loose_thread',
    pair: 'snip_von',
    name: 'Loose Thread',
    icon: 'needle',
    accent: '#ff3d9a',
    desc1: 'Wall-Splats, Wall-Pins & Lunge crashes drop a Pin (max 2 live).',
    desc2: 'Dropped Pins last +2.5s and deal +3 damage when impaled.'
  },
  coat_check: {
    id: 'coat_check',
    pair: 'snip_von',
    name: 'Coat Check',
    icon: 'cloak',
    accent: '#dfa43a',
    desc1: 'Leaving VON flings worn Mantle needles 60px along aim as Pins/Prisms.',
    desc2: 'Flung needles apply bleed and tug nearby hanging slugs inward.'
  },
  double_booking: {
    id: 'double_booking',
    pair: 'rig_von',
    name: 'Double Booking',
    icon: 'ricochet',
    accent: '#5ee0a8',
    desc1: 'VON-boosted player slugs bounce once off walls/pillars (poise once).',
    desc2: 'Rebounded slugs gain +1 pierce and detonate mines on bounce.'
  },
  chain_letter: {
    id: 'chain_letter',
    pair: 'rig_von',
    name: 'Chain Letter',
    icon: 'mine',
    accent: '#dfa43a',
    desc1: 'Each chained mine blast after the first spawns a hovering slug.',
    desc2: 'Chained blasts shove nearby mines 40px toward the nearest enemy.'
  },
  house_edge: {
    id: 'house_edge',
    pair: 'snip_rig',
    name: 'House Edge',
    icon: 'prism',
    accent: '#5ee0a8',
    desc1: 'Bank-Shots hitting enemies drop 1 hovering slug beside them (no re-bank).',
    desc2: 'Bank-Shot prism hop range increases by +35px.'
  },
  split_pot: {
    id: 'split_pot',
    pair: 'snip_rig',
    name: 'Split the Pot',
    icon: 'dice',
    accent: '#ff3d9a',
    desc1: 'SNIP slashing a Loaded Die splits it once into 2 dice (shared refund).',
    desc2: 'Split dice start rolling at face 4+ for higher Jackpot odds.'
  }
};

const RLC_BY_PAIR = {
  snip_von: ['loose_thread', 'coat_check'],
  rig_von: ['double_booking', 'chain_letter'],
  snip_rig: ['house_edge', 'split_pot']
};

export function makeRelicState() {
  return {
    slots: { snip_von: null, rig_von: null, snip_rig: null }, // { id, level }
    levels: Object.create(null)
  };
}

export function getRelicLevel(state, relicId) {
  if (!state || !state.levels) return 0;
  return state.levels[relicId] || 0;
}

export function applyRelicChoice(state, relicId) {
  const def = RELICS[relicId];
  if (!def) return false;
  const cur = state.slots[def.pair];
  if (cur && cur.id !== relicId) return false; // Hard cap: 1 relic per Persona Pair
  const nextLv = Math.min(2, (cur ? cur.level : 0) + 1);
  state.slots[def.pair] = { id: relicId, level: nextLv };
  state.levels[relicId] = nextLv;
  return true;
}

export function rollRelicChoices(state, preferUpgrade = false) {
  const choices = [];
  const openPairs = RELIC_PAIRS.filter((pair) => !state.slots[pair]);
  const upgradeable = RELIC_PAIRS
    .map((pair) => state.slots[pair])
    .filter((entry) => entry && entry.level < 2);

  // Fill open pairs with 1 Lv.1 choice each
  for (let i = 0; i < openPairs.length; i++) {
    const pair = openPairs[i];
    const pool = RLC_BY_PAIR[pair];
    const pickId = pool[Math.floor(Math.random() * pool.length)];
    const def = RELICS[pickId];
    choices.push({ id: pickId, pair, level: 1, isUpgrade: false, def });
  }

  // Add up to 1 Lv.2 upgrade card for an already-equipped Lv.1 relic
  if (upgradeable.length > 0 && (choices.length < 3 || preferUpgrade)) {
    const up = upgradeable[Math.floor(Math.random() * upgradeable.length)];
    const def = RELICS[up.id];
    const card = { id: up.id, pair: def.pair, level: 2, isUpgrade: true, def };
    if (choices.length >= 3) choices[choices.length - 1] = card;
    else choices.push(card);
  }

  // If fewer than 3 cards (e.g. only Lv.2 upgrades left), add any remaining Lv.2 upgrades
  for (let i = 0; i < upgradeable.length && choices.length < 3; i++) {
    const up = upgradeable[i];
    if (choices.some((c) => c.id === up.id)) continue;
    const def = RELICS[up.id];
    choices.push({ id: up.id, pair: def.pair, level: 2, isUpgrade: true, def });
  }

  // Softlock guard: if all 3 pairs are maxed at Lv.2, offer a recovery card
  if (choices.length === 0) {
    choices.push({
      id: '__encore_heal',
      pair: 'snip_von',
      level: 1,
      isUpgrade: false,
      isFallback: true,
      def: {
        id: '__encore_heal',
        name: 'Encore Recovery',
        icon: 'cloak',
        accent: '#5ee0a8',
        desc1: 'All relic pairs maxed! Restore +2 Hearts and +50 Encore.'
      }
    });
  }

  return choices;
}
