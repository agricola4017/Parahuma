// Progressive kit & combo codex unlocks (resets on reload during dev while PERSIST_UNLOCKS = false)

export const PERSIST_UNLOCKS = false;

export const COMBO_ORDER = ['boost', 'boom', 'counter', 'impale', 'slice', 'bank', 'mantle', 'jackpot', 'carve', 'cut_fuse'];

export const COMBO_CODEX = {
  boost: {
    id: 'boost',
    name: 'BOOST',
    tier: 'core',
    personas: ['rig', 'von'],
    formula: 'RIG SLUG + VON FIST',
    diagram: 'boost',
    spiel: 'Fast 16! rail-slug pierces 3 foes & blasts mines.',
    accent: '#ffcb47',
    relicIds: []
  },
  boom: {
    id: 'boom',
    name: 'BOOM',
    tier: 'core',
    personas: ['rig', 'von'],
    formula: 'FORCE / BOOST + CHIP-MINE',
    diagram: 'boom',
    spiel: 'Armor breaker. Tears shields & boss pages from any angle.',
    accent: '#ffcb47',
    relicIds: []
  },
  counter: {
    id: 'counter',
    name: 'COUNTER',
    tier: 'core',
    personas: ['rig', 'von', 'snip'],
    formula: 'SHIFT PARRY',
    diagram: 'counter',
    spiel: '0.22s parry negates hits, reflects shots & staggers melee.',
    accent: '#5ee0a8',
    relicIds: []
  },
  impale: {
    id: 'impale',
    name: 'IMPALE',
    tier: 'core',
    personas: ['snip', 'von'],
    formula: 'SNIP PIN + VON FIST',
    diagram: 'impale',
    spiel: 'Harpoon lance silences channels & pins foes to walls.',
    accent: '#ff3d9a',
    relicIds: []
  },
  slice: {
    id: 'slice',
    name: 'SLICE',
    tier: 'core',
    personas: ['snip', 'rig'],
    formula: 'BULLET / SLUG + SNIP BLADE',
    diagram: 'slice',
    spiel: 'Splits bullets into a bleed fan & reverses enemy fire.',
    accent: '#ff3d9a',
    relicIds: []
  },
  bank: {
    id: 'bank',
    name: 'BANK-SHOT',
    tier: 'relic',
    personas: ['snip', 'rig'],
    formula: 'PIN (RIG) + SLUG',
    diagram: 'bank',
    spiel: 'Ricochets through prisms to flank shields & cover.',
    accent: '#5ee0a8',
    relicIds: ['house_edge', 'marked_deck']
  },
  mantle: {
    id: 'mantle',
    name: 'BLADE MANTLE',
    tier: 'relic',
    personas: ['snip', 'von'],
    formula: 'NEAR PINS + SHIFT VON',
    diagram: 'mantle',
    spiel: 'Orbiting blades shred shots & detonate via Shatter.',
    accent: '#ff3d9a',
    relicIds: ['coat_check', 'lined_coat']
  },
  jackpot: {
    id: 'jackpot',
    name: 'FORCE JACKPOT',
    tier: 'relic',
    personas: ['rig', 'von'],
    formula: 'LOADED DIE + VON FIST',
    diagram: 'jackpot',
    spiel: 'Launches die into an instant 42px blast & mine.',
    accent: '#dfa43a',
    relicIds: ['high_roller', 'split_pot']
  },
  carve: {
    id: 'carve',
    name: 'CARVE',
    tier: 'relic',
    personas: ['snip', 'von'],
    formula: 'BROKEN FOE + SNIP BLADE',
    diagram: 'carve',
    spiel: '14! cash-out hit on stunned foes; drops a fresh Pin.',
    accent: '#ff3d9a',
    relicIds: ['loose_thread', 'return_stitch']
  },
  cut_fuse: {
    id: 'cut_fuse',
    name: 'CUT FUSE',
    tier: 'relic',
    personas: ['snip', 'rig'],
    formula: 'CHIP-MINE + SNIP BLADE',
    diagram: 'cut_fuse',
    spiel: 'Slides mine overcharged with a 40px snare thread.',
    accent: '#ff3d9a',
    relicIds: ['long_fuse']
  }
};

const PRG_STORE_KEY = 'parahuma_prog_v1';

export function makeProgression(fullKit = false) {
  const prog = {
    fullKit: !!fullKit,
    personas: { snip: !!fullKit, rig: true, von: true },
    slots: { q: true, w: !!fullKit, e: !!fullKit, r: !!fullKit },
    counter: !!fullKit,
    discovered: new Set()
  };

  if (PERSIST_UNLOCKS && !fullKit && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(PRG_STORE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && typeof saved === 'object') {
          if (saved.personas && typeof saved.personas === 'object') {
            prog.personas.snip = !!saved.personas.snip;
            prog.personas.rig = saved.personas.rig !== false;
            prog.personas.von = saved.personas.von !== false;
          }
          if (saved.slots && typeof saved.slots === 'object') {
            prog.slots.q = saved.slots.q !== false;
            prog.slots.w = !!saved.slots.w;
            prog.slots.e = !!saved.slots.e;
            prog.slots.r = !!saved.slots.r;
          }
          prog.counter = !!saved.counter;
          if (Array.isArray(saved.discovered)) {
            prog.discovered = new Set(saved.discovered.filter((k) => !!COMBO_CODEX[k]));
          }
        }
      }
    } catch (_err) {
      // Ignore storage read errors in restricted environments
    }
  }

  return prog;
}

export function saveProgression(prog) {
  if (!PERSIST_UNLOCKS || !prog || prog.fullKit || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(PRG_STORE_KEY, JSON.stringify({
      personas: prog.personas,
      slots: prog.slots,
      counter: prog.counter,
      discovered: Array.from(prog.discovered)
    }));
  } catch (_err) {
    // Ignore storage write errors in restricted environments
  }
}

export function isPersonaUnlocked(prog, pid) {
  return !prog || prog.fullKit || !!(prog.personas && prog.personas[pid]);
}

export function isSlotUnlocked(prog, slotKey) {
  return !prog || prog.fullKit || !!(prog.slots && prog.slots[slotKey]);
}

export function isCounterUnlocked(prog) {
  return !prog || prog.fullKit || !!prog.counter;
}

export function makeOpeningIntroModal() {
  return {
    kind: 'intro',
    title: 'PARAHUMA — OPENING NIGHT',
    sub: 'ACT I · THE UNDERSTUDY',
    lines: [
      'You are the Understudy — an empty actor onstage.',
      'Two theatre departments hijacked your head: RIG (Box Office) and VON (Royal Box).',
      'One seat in the skull is still empty. Survive the Critic.'
    ],
    tip: 'Shoot with RIG, punch & blast with VON. Press F or Scroll to shift.',
    cta: '[Space / Enter] STEP ONTO STAGE'
  };
}

export function unlockCounterMilestone(prog) {
  if (prog) {
    prog.counter = true;
    saveProgression(prog);
  }
  return {
    kind: 'unlock',
    compact: true,
    title: 'NEW SKILL — TIMING COUNTER',
    sub: 'Deflect shots and break attackers right before impact.',
    items: [
      { name: 'Timing Counter [Shift]', diagram: 'counter', accent: '#5ee0a8', desc: '0.22s parry reflects bullets & staggers melee attackers.' }
    ],
    nextStep: 'relic_after_s1'
  };
}

export function unlockQSpellsMilestone(prog) {
  if (prog) {
    prog.slots.w = true;
    saveProgression(prog);
  }
  return {
    kind: 'unlock',
    title: 'NEW SLOT — Q SPELLS UNLOCKED',
    sub: 'RIG and VON unlock their signature Q setups.',
    items: [
      { name: 'Loaded Dice [RIG Q]', diagram: 'jackpot', accent: '#5ee0a8', desc: 'Bouncing die spawns slugs, mines, or Jackpot blasts.' },
      { name: 'Royal Decree [VON Q]', diagram: 'table_flip', accent: '#dfa43a', desc: 'Shockwave slam stuns foes & detonates nearby mines.' }
    ],
    nextStep: 'relic_after_s2'
  };
}

export function unlockSnipHijack(prog) {
  if (prog) {
    prog.personas.snip = true;
    saveProgression(prog);
  }
  return {
    kind: 'hijack',
    personaId: 'snip',
    quote: 'TERRIBLE FIT. MOVE OVER.',
    title: 'HIJACK! SNIP TAKES THE STAGE',
    sub: 'Wardrobe claims the empty seat right before Lord Panning!',
    items: [
      { name: 'Shear Slash [SNIP LMB]', diagram: 'slice', accent: '#ff3d9a', desc: 'Slices bullets into bleed fans & reverses enemy fire.' },
      { name: 'Pin Cushion [RMB] & Garrote [Q]', diagram: 'impale', accent: '#ff3d9a', desc: 'Drops 3 spinning Pins for VON Impale & reels guards open.' }
    ],
    nextStep: 'relic_after_s3'
  };
}

export function unlockEncoreMilestone(prog) {
  if (prog) {
    prog.slots.r = true;
    saveProgression(prog);
  }
  return {
    kind: 'unlock',
    compact: true,
    title: 'ENCORE EARNED — R OVERDRIVES',
    sub: 'Silencing the Critic unlocks the 100-Encore ultimate meter.',
    items: [
      { name: 'Encore Overdrives [R]', diagram: 'unlock_r', accent: '#ffcb47', desc: 'Land payoffs to fill Encore to 100, then unleash R.' }
    ],
    nextStep: 'intermission'
  };
}

export function unlockESpellsMilestone(prog) {
  if (prog) {
    prog.slots.e = true;
    saveProgression(prog);
  }
  return {
    kind: 'unlock',
    compact: true,
    title: 'NEW SLOT — E SPELLS UNLOCKED',
    sub: 'Full backstage kit unlocked for all three personas.',
    items: [
      { name: 'Signature E Spells [E]', diagram: 'unlock_e', accent: '#5ee0a8', desc: 'Cross-Stitch snap-back, Double or Nothing stake, Dismissed gauntlet.' }
    ],
    nextStep: 'relic_after_2_1'
  };
}

export function recordComboDiscovery(prog, rawKind) {
  const key = rawKind === 'shatter' ? 'mantle' : rawKind;
  if (prog && COMBO_CODEX[key] && !prog.discovered.has(key)) {
    prog.discovered.add(key);
    saveProgression(prog);
    return COMBO_CODEX[key];
  }
  return null;
}
