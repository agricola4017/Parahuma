// Progressive kit & combo codex unlocks (resets on reload during dev while PERSIST_UNLOCKS = false)

export const PERSIST_UNLOCKS = false;

export const PERSONA_LORE = {
  snip: {
    id: 'snip',
    num: 1,
    name: 'SNIP',
    dept: 'Wardrobe',
    theme: 'CHARGED BLADES',
    how: 'Hold [K:LMB] to charge. A full charge cuts twice, breaks guards and turns shots back.',
    bio: 'Forty years in Wardrobe. Never once took a bow.',
    accent: '#ff3d9a',
    token: '[1:SNIP]',
    quote: 'TERRIBLE REVIEW. MOVE OVER.',
    introRole: 'Wardrobe ([1:SNIP])',
    qName: '[1:SNIP] [K:Q] Silk Garrote',
    qDiagram: 'impale',
    qDesc: 'Pulls enemies closer, breaks front shields, and leaves a bullet-slicing wire.',
    lmbName: '[1:SNIP] [K:LMB] Shear Slash',
    lmbDiagram: 'slice',
    lmbDesc: 'Hold to charge: a full charge cuts twice and turns red and violet bullets.',
    rmbQName: '[1:SNIP] [K:RMB] Thrown Shears',
    rmbQDiagram: 'impale',
    rmbQDesc: 'Fly to your cursor and boomerang back. Punch or shoot them.'
  },
  rig: {
    id: 'rig',
    num: 2,
    name: 'RIG',
    dept: 'Box Office',
    theme: 'EIGHT ROUNDS, COUNTED TWICE',
    how: '8 rounds, [K:X] reloads. Crits at the very edge of your range.',
    bio: 'Ran the box office. And the card game behind it.',
    accent: '#5ee0a8',
    token: '[2:RIG]',
    quote: 'TERRIBLE ODDS. MOVE OVER.',
    introRole: 'Box Office ([2:RIG])',
    qName: '[2:RIG] [K:Q] Loaded Dice',
    qDiagram: 'jackpot',
    qDesc: 'A die that waits forever, growing stronger. [K:Q] sets the roll, [K:Q] again cracks it.',
    lmbName: '[2:RIG] [K:LMB] Revolver & Card',
    lmbDiagram: 'boost',
    lmbDesc: 'Deal slugs, then punch or slice.',
    rmbQName: '[2:RIG] [K:RMB] House Chips',
    rmbQDiagram: 'boom',
    rmbQDesc: 'Mines never expire and hit harder the longer they sit. Punch them to blow up.'
  },
  von: {
    id: 'von',
    num: 3,
    name: 'VON',
    dept: 'Royal Box',
    theme: 'RUNNING HOT',
    how: 'Fast punches build heat. Ease off before you overheat.',
    bio: 'Minor royalty. Haunted gauntlets, mortal arms.',
    accent: '#dfa43a',
    token: '[3:VON]',
    quote: 'TERRIBLE FORM. MOVE OVER.',
    introRole: 'Royal Box ([3:VON])',
    qName: '[3:VON] [K:Q] Royal Decree',
    qDiagram: 'table_flip',
    qDesc: 'Leaps to your cursor and slams a seismic crack that launches props and vents Heat.',
    lmbName: '[3:VON] [K:LMB] Haunted Fist',
    lmbDiagram: 'boost',
    lmbDesc: 'Punches bullets, Shears, Pins and mines.',
    rmbQName: '[3:VON] [K:RMB] Clap & Crush',
    rmbQDiagram: 'boom',
    rmbQDesc: 'Clap sweeps foes into a Clash.'
  }
};

export const COMBO_ORDER = ['boost', 'boom', 'counter', 'jackpot', 'impale', 'slice', 'bank', 'cash_out', 'mantle', 'carve', 'cut_fuse', 'ricochet', 'confetti', 'shrapnel_bomb', 'loaded_blast', 'house_wins',
  'clothesline', 'snake_eyes', 'return_sender', 'tumbler', 'all_in', 'sewn_shut', 'hemline', 'cats_cradle'];

export const COMBO_CODEX = {
  boost: {
    id: 'boost',
    name: 'BOOST',
    tier: 'core',
    personas: ['rig', 'von'],
    formula: '[2:RIG] [K:LMB] ▶ [3:VON] [K:LMB]',
    diagram: 'boost',
    how: 'Shoot a bullet with [2:RIG] [K:LMB], then punch it mid-air with [3:VON] [K:LMB].',
    effect: 'Launches a fast 16-damage piercing shot that also detonates mines.',
    spiel: 'Launches a fast 16-damage piercing shot that also detonates mines.',
    accent: '#ffcb47',
    relicIds: []
  },
  boom: {
    id: 'boom',
    name: 'BOOM',
    tier: 'core',
    personas: ['rig', 'von'],
    formula: '[2:RIG] [K:RMB] ▶ [3:VON] [K:LMB]',
    diagram: 'boom',
    how: 'Drop a Chip-Mine with [2:RIG] [K:RMB], then punch ([3:VON] [K:LMB]) or slam ([3:VON] [K:Q]) it.',
    effect: 'Big blast that shatters shields and boss armor from any angle.',
    spiel: 'Big blast that shatters shields and boss armor from any angle.',
    accent: '#ffcb47',
    relicIds: []
  },
  counter: {
    id: 'counter',
    name: 'PARRY',
    tier: 'core',
    personas: ['snip', 'rig', 'von'],
    formula: '[K:Shift] PARRY',
    diagram: 'counter',
    how: 'Tap [K:Shift] right before ANY melee swing or bullet hits you (360° guard on all personas).',
    effect: 'Unlike [K:LMB], stops melee & Soloist orbs, reflects nearby bullets (14!), violet ones too, breaks boss armor, restores 1 Dash & cuts all cooldowns by 1.5s.',
    spiel: 'Unlike [K:LMB], stops melee & Soloist orbs, reflects nearby bullets (14!), violet ones too, breaks boss armor, restores 1 Dash & cuts all cooldowns by 1.5s.',
    accent: '#5ee0a8',
    relicIds: []
  },
  jackpot: {
    id: 'jackpot',
    name: 'FORCE JACKPOT',
    tier: 'core',
    personas: ['rig', 'von'],
    formula: '[2:RIG] [K:Q] ▶ [3:VON] [K:LMB]',
    diagram: 'jackpot',
    how: 'Toss a Loaded Die with [2:RIG] [K:Q], then punch it with [3:VON] [K:LMB].',
    effect: 'Detonates the die immediately for a 42px blast and drops a free mine.',
    spiel: 'Detonates the die immediately for a 42px blast and drops a free mine.',
    accent: '#dfa43a',
    relicIds: []
  },
  impale: {
    id: 'impale',
    name: 'IMPALE',
    tier: 'core',
    personas: ['snip', 'von'],
    formula: '[1:SNIP] [K:RMB] ▶ [3:VON] [K:LMB]',
    diagram: 'impale',
    how: 'Throw Shears with [1:SNIP] [K:RMB], then punch them with [3:VON] [K:LMB].',
    effect: 'Fires harpoon lances that interrupt channels and pin enemies to walls.',
    spiel: 'Fires harpoon lances that interrupt channels and pin enemies to walls.',
    accent: '#ff3d9a',
    relicIds: []
  },
  slice: {
    id: 'slice',
    name: 'SLICE',
    tier: 'core',
    personas: ['snip', 'rig'],
    formula: 'BULLET ▶ [1:SNIP] [K:LMB]',
    diagram: 'slice',
    how: 'Slash hovering [2:RIG] slugs with [1:SNIP] [K:LMB], or enemy bullets with a full charge.',
    effect: 'Reverses enemy fire and splits shots into a bleeding fan.',
    spiel: 'Reverses enemy fire and splits shots into a bleeding fan.',
    accent: '#ff3d9a',
    relicIds: []
  },
  bank: {
    id: 'bank',
    name: 'BANK-SHOT',
    tier: 'core',
    personas: ['snip', 'rig'],
    formula: '[1:SNIP] [K:RMB] ▶ [2:RIG] [K:LMB]',
    diagram: 'bank',
    how: 'Throw Shears with [1:SNIP] [K:RMB], switch to [2:RIG], and shoot them with [K:LMB].',
    effect: 'Ricochets shots through prisms to flank shields and hit around pillars.',
    spiel: 'Ricochets shots through prisms to flank shields and hit around pillars.',
    accent: '#5ee0a8',
    relicIds: []
  },
  cash_out: {
    id: 'cash_out',
    name: 'CASH OUT',
    tier: 'core',
    personas: ['rig', 'snip'],
    formula: 'BLEED / MARK ▶ [2:RIG] [K:RMB]',
    diagram: 'cash_out',
    how: 'Apply Bleed ([1:SNIP]) or Mark, then cast [2:RIG] [K:RMB] House Chips near the target.',
    effect: 'Cashes out Bleed into a gold-chip blast (12 + 4/stack, tears armor, 18 poise), detonates nearby mines & drops 2 slugs.',
    spiel: 'Cashes out Bleed into a gold-chip blast (12 + 4/stack, tears armor, 18 poise), detonates nearby mines & drops 2 slugs.',
    accent: '#ffcb47',
    relicIds: []
  },
  mantle: {
    id: 'mantle',
    name: 'BLADE MANTLE',
    tier: 'relic',
    personas: ['snip', 'von'],
    formula: '[1:SNIP] [K:RMB] ▶ SWAP TO [3:VON]',
    diagram: 'mantle',
    how: 'Stand near [1:SNIP] [K:RMB] Shears or Pins and shift to [3:VON] with [K:F] to wear orbiting blades.',
    effect: 'Blocks enemy shots and explodes via Shatter on your next punch.',
    spiel: 'Blocks enemy shots and explodes via Shatter on your next punch.',
    accent: '#ff3d9a',
    relicIds: ['coat_check', 'lined_coat']
  },
  carve: {
    id: 'carve',
    name: 'CARVE',
    tier: 'core',
    personas: ['snip', 'von'],
    formula: '[3:VON] [K:LMB]×3 ▶ [1:SNIP] [K:LMB]',
    diagram: 'carve',
    how: 'Daze a foe ([3:VON] [K:LMB] three times, or [3:VON] [K:RMB]), or pin, throw or stack 2+ Bleed, then press [1:SNIP] [K:LMB] within 44px.',
    effect: '[1:SNIP] [K:LMB] auto-lunges up to 44px toward stunned, pinned, thrown, or 2+ Bleed foes for 24 damage, 12 poise, and drops a fresh Pin.',
    spiel: '[1:SNIP] [K:LMB] auto-lunges up to 44px toward stunned, pinned, thrown, or 2+ Bleed foes for 24 damage, 12 poise, and drops a fresh Pin.',
    accent: '#ff3d9a',
    relicIds: []
  },
  ricochet: {
    id: 'ricochet',
    name: 'RICOCHET',
    tier: 'core',
    personas: ['snip', 'rig', 'von'],
    formula: '[1:SNIP] [K:RMB] ▶ [2:RIG] [K:Q] ▶ [3:VON] [K:RMB] ▶ [3:VON] [K:Q]',
    diagram: 'ricochet',
    how: 'Cast these in order, a foe nearby, within 2.5s of each other.',
    effect: 'A shot bounces between foes five times, 22 a hit.',
    spiel: 'A shot bounces between foes five times, 22 a hit.',
    accent: '#ffcb47',
    relicIds: []
  },
  confetti: {
    id: 'confetti',
    name: 'CONFETTI',
    tier: 'core',
    personas: ['snip', 'rig', 'von'],
    formula: '[2:RIG] [K:Q] ▶ [3:VON] [K:Q] ▶ [1:SNIP] [K:RMB] ▶ [1:SNIP] [K:E]',
    diagram: 'confetti',
    how: 'Cast these in order, a foe nearby, within 2.5s of each other.',
    effect: 'The foe at your cursor bursts into seeking, bleeding scraps.',
    spiel: 'The foe at your cursor bursts into seeking, bleeding scraps.',
    accent: '#ff3d9a',
    relicIds: []
  },
  shrapnel_bomb: {
    id: 'shrapnel_bomb',
    name: 'SHRAPNEL BOMB',
    tier: 'core',
    personas: ['snip', 'rig', 'von'],
    formula: '[2:RIG] [K:RMB] ▶ [1:SNIP] [K:Q] ▶ [1:SNIP] [K:E] ▶ [3:VON] [K:RMB]',
    diagram: 'shrapnel_bomb',
    how: 'Cast these in order, a foe nearby, within 2.5s of each other.',
    effect: 'Your mines are gathered into one huge blast.',
    spiel: 'Your mines are gathered into one huge blast.',
    accent: '#ff3d9a',
    relicIds: []
  },
  loaded_blast: {
    id: 'loaded_blast',
    name: 'LOADED BLAST',
    tier: 'core',
    personas: ['snip', 'rig', 'von'],
    formula: '[1:SNIP] [K:Q] ▶ [2:RIG] [K:Q] ▶ [2:RIG] [K:RMB] ▶ [3:VON] [K:Q] ▶ [3:VON] [K:E]',
    diagram: 'loaded_blast',
    how: 'Cast these in order, a foe nearby, within 2.5s of each other.',
    effect: 'A double-size dice explosion at your cursor.',
    spiel: 'A double-size dice explosion at your cursor.',
    accent: '#5ee0a8',
    relicIds: []
  },
  house_wins: {
    id: 'house_wins',
    name: 'HOUSE WINS',
    tier: 'core',
    personas: ['snip', 'rig', 'von'],
    formula: '[1:SNIP] [K:Q] ▶ [1:SNIP] [K:E] ▶ [2:RIG] [K:RMB] ▶ [2:RIG] [K:Q] ▶ [3:VON] [K:Q] ▶ [3:VON] [K:RMB]',
    diagram: 'house_wins',
    how: 'Cast these in order, a foe nearby, within 2.5s of each other.',
    effect: 'The biggest hit in the game, and it clears the bullets.',
    spiel: 'The biggest hit in the game, and it clears the bullets.',
    accent: '#ffcb47',
    relicIds: []
  },
  cut_fuse: {
    id: 'cut_fuse',
    name: 'CUT FUSE',
    tier: 'relic',
    personas: ['snip', 'rig'],
    formula: '[2:RIG] [K:RMB] ▶ [1:SNIP] [K:LMB]',
    diagram: 'cut_fuse',
    how: 'Drop a Chip-Mine with [2:RIG] [K:RMB], then slash it with [1:SNIP] [K:LMB].',
    effect: 'Slides the armed mine forward trailing an enemy-snaring silk thread.',
    spiel: 'Slides the armed mine forward trailing an enemy-snaring silk thread.',
    accent: '#ff3d9a',
    relicIds: ['long_fuse']
  },
  clothesline: {
    id: 'clothesline',
    name: 'CLOTHESLINE',
    tier: 'core',
    personas: ['snip', 'von'],
    formula: '[1:SNIP] [K:Q] ▶ [3:VON] [K:Q]',
    diagram: 'clothesline',
    how: 'Leave a wire with [1:SNIP] [K:Q], then slam it with [3:VON] [K:Q].',
    effect: 'The wire snaps and lashes everything along it.',
    spiel: 'The wire snaps and lashes everything along it.',
    accent: '#ff3d9a',
    relicIds: []
  },
  snake_eyes: {
    id: 'snake_eyes',
    name: 'SNAKE EYES',
    tier: 'core',
    personas: ['rig', 'von'],
    formula: '[2:RIG] [K:Q] ▶ [3:VON] [K:Q]',
    diagram: 'snake_eyes',
    how: 'Throw a die with [2:RIG] [K:Q], then slam it with [3:VON] [K:Q].',
    effect: 'The die rolls a 6 and the blast runs down the crack.',
    spiel: 'The die rolls a 6 and the blast runs down the crack.',
    accent: '#5ee0a8',
    relicIds: []
  },
  return_sender: {
    id: 'return_sender',
    name: 'RETURN TO SENDER',
    tier: 'core',
    personas: ['snip', 'von'],
    formula: '[1:SNIP] [K:Q] ▶ [3:VON] [K:E]',
    diagram: 'return_sender',
    how: 'Yank a small foe with [1:SNIP] [K:Q], then throw it with [3:VON] [K:E].',
    effect: 'It flies back through the group, hitting all in its way.',
    spiel: 'It flies back through the group, hitting all in its way.',
    accent: '#ffcb47',
    relicIds: []
  },
  tumbler: {
    id: 'tumbler',
    name: 'TUMBLER',
    tier: 'core',
    personas: ['snip', 'rig'],
    formula: '[2:RIG] [K:Q] ▶ [1:SNIP] [K:E]',
    diagram: 'tumbler',
    how: 'Throw a die with [2:RIG] [K:Q], then stitch through it with [1:SNIP] [K:E].',
    effect: 'The die drags behind you and hits each foe it passes.',
    spiel: 'The die drags behind you and hits each foe it passes.',
    accent: '#5ee0a8',
    relicIds: []
  },
  all_in: {
    id: 'all_in',
    name: 'ALL IN',
    tier: 'core',
    personas: ['rig', 'von'],
    formula: '[2:RIG] [K:E] ▶ [3:VON] [K:E]',
    diagram: 'all_in',
    how: 'Bet with [2:RIG] [K:E], then throw the gauntlet through your bullets with [3:VON] [K:E].',
    effect: 'The gauntlet scoops them up and bursts them where it lands.',
    spiel: 'The gauntlet scoops them up and bursts them where it lands.',
    accent: '#ffcb47',
    relicIds: []
  },
  sewn_shut: {
    id: 'sewn_shut',
    name: 'SEWN SHUT',
    tier: 'core',
    personas: ['snip', 'von'],
    formula: '[3:VON] [K:Q] ▶ [1:SNIP] [K:E]',
    diagram: 'sewn_shut',
    how: 'Slam foes with [3:VON] [K:Q], then stitch through two or more with [1:SNIP] [K:E].',
    effect: 'They are sewn together: damage to one hits all.',
    spiel: 'They are sewn together: damage to one hits all.',
    accent: '#ff3d9a',
    relicIds: []
  },
  hemline: {
    id: 'hemline',
    name: 'HEMLINE',
    tier: 'core',
    personas: ['snip', 'rig'],
    formula: '[1:SNIP] [K:E] ▶ [2:RIG] [K:E]',
    diagram: 'hemline',
    how: 'Stitch with [1:SNIP] [K:E], then bet with [2:RIG] [K:E] before the snap-back.',
    effect: 'Enemy bullets on the stitch line join your bet.',
    spiel: 'Enemy bullets on the stitch line join your bet.',
    accent: '#ffcb47',
    relicIds: []
  },
  cats_cradle: {
    id: 'cats_cradle',
    name: "CAT'S CRADLE",
    tier: 'core',
    personas: ['snip', 'rig', 'von'],
    formula: '[2:RIG] [K:Q] ▶ [1:SNIP] [K:Q] ▶ [1:SNIP] [K:E] ▶ [3:VON] [K:Q]',
    diagram: 'cats_cradle',
    how: 'Cast these in order, a foe nearby, within 2.5s of each other.',
    effect: 'A huge blast at your cursor that wipes bullets.',
    spiel: 'A huge blast at your cursor that wipes bullets.',
    accent: '#ffffff',
    relicIds: []
  }
};

// Everyone gets SLICE, IMPALE and BOOST (one per pair). These are learned from relic picks, each run.
export const DRAFT_COMBOS = {
  carve: {}, bank: {}, cash_out: {}, boom: {},
  ricochet: { spells: ['snip.q', 'rig.w', 'von.q', 'von.w'] },
  confetti: { spells: ['rig.w', 'von.w', 'snip.q', 'snip.e'] },
  shrapnel_bomb: { spells: ['rig.q', 'snip.w', 'snip.e', 'von.q'] },
  jackpot: { spells: ['rig.w'] },
  loaded_blast: { spells: ['snip.w', 'rig.w', 'rig.q', 'von.w', 'von.e'] },
  house_wins: { spells: ['snip.w', 'snip.e', 'rig.q', 'rig.w', 'von.w', 'von.q'] },
  clothesline: { spells: ['snip.w', 'von.w'] },
  snake_eyes: { spells: ['rig.w', 'von.w'] },
  return_sender: { spells: ['snip.w', 'von.e'] },
  tumbler: { spells: ['rig.w', 'snip.e'] },
  all_in: { spells: ['rig.e', 'von.e'] },
  sewn_shut: { spells: ['von.w', 'snip.e'] },
  hemline: { spells: ['snip.e', 'rig.e'] },
  cats_cradle: { spells: ['rig.w', 'snip.w', 'snip.e', 'von.w'] }
};

const PRG_STORE_KEY = 'paraphrenia_prog_v1';
const PRG_OLD_STORE_KEY = 'parahuma_prog_v1';
const PRG_COMBO_MEM_KEY = 'paraphrenia_combo_mem_v1';
const PRG_OLD_COMBO_MEM_KEY = 'parahuma_combo_mem_v1';
const PRG_ALL_PERSONAS = ['snip', 'rig', 'von'];

export function loadComboMemory() {
  const mem = {
    discovered: new Set(),
    mutedCombos: new Set(),
    disableAllTooltips: false,
    lifetimeCounts: Object.create(null)
  };
  if (typeof localStorage === 'undefined') return mem;
  try {
    const raw = localStorage.getItem(PRG_COMBO_MEM_KEY) ?? localStorage.getItem(PRG_OLD_COMBO_MEM_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        if (Array.isArray(saved.discovered)) {
          mem.discovered = new Set(saved.discovered.filter((k) => !!COMBO_CODEX[k]));
        }
        if (Array.isArray(saved.mutedCombos)) {
          mem.mutedCombos = new Set(saved.mutedCombos.filter((k) => !!COMBO_CODEX[k]));
        }
        mem.disableAllTooltips = !!saved.disableAllTooltips;
        if (saved.lifetimeCounts && typeof saved.lifetimeCounts === 'object') {
          for (const k of COMBO_ORDER) {
            const v = Number(saved.lifetimeCounts[k] || 0);
            if (v > 0) mem.lifetimeCounts[k] = Math.floor(v);
          }
        }
      }
    }
  } catch (_err) {
    // Ignore storage read errors in restricted environments
  }
  return mem;
}

export function saveComboMemory(prog) {
  if (!prog || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(PRG_COMBO_MEM_KEY, JSON.stringify({
      discovered: Array.from(prog.discovered || []),
      mutedCombos: Array.from(prog.mutedCombos || []),
      disableAllTooltips: !!prog.disableAllTooltips,
      lifetimeCounts: prog.lifetimeCounts || {}
    }));
  } catch (_err) {
    // Ignore storage write errors in restricted environments
  }
}

export function setComboMuted(prog, comboId, muted) {
  if (!prog || !COMBO_CODEX[comboId]) return;
  if (!prog.mutedCombos) prog.mutedCombos = new Set();
  if (muted) prog.mutedCombos.add(comboId);
  else prog.mutedCombos.delete(comboId);
  saveComboMemory(prog);
}

export function setDisableAllTooltips(prog, disabled) {
  if (!prog) return;
  prog.disableAllTooltips = !!disabled;
  saveComboMemory(prog);
}

export function resetComboMemory(prog) {
  if (prog) {
    prog.discovered = new Set();
    prog.mutedCombos = new Set();
    prog.disableAllTooltips = false;
    prog.lifetimeCounts = Object.create(null);
  }
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(PRG_COMBO_MEM_KEY);
      localStorage.removeItem(PRG_OLD_COMBO_MEM_KEY);
    } catch (_err) {}
  }
  if (prog) saveComboMemory(prog);
}

export function getSuggestedCombos(prog, runComboCounts = {}, hasComboUnlockedFn = null, maxCount = 2) {
  const counts = runComboCounts || {};
  const lifetime = (prog && prog.lifetimeCounts) || {};
  const discovered = (prog && prog.discovered) || new Set();
  const candidates = [];

  for (let i = 0; i < COMBO_ORDER.length; i++) {
    const id = COMBO_ORDER[i];
    if ((counts[id] || 0) > 0) continue;
    const entry = COMBO_CODEX[id];
    if (!entry) continue;
    const personasReady = id === 'counter'
      ? isCounterUnlocked(prog)
      : (entry.personas || []).every((pid) => isPersonaUnlocked(prog, pid));
    const usableNow = personasReady && (!hasComboUnlockedFn || hasComboUnlockedFn(id));
    let tier = 3;
    if (usableNow) tier = 1;
    else if (personasReady) tier = 2;
    else if (entry.tier !== 'core') tier = 4;

    const undiscScore = discovered.has(id) ? 1 : 0;
    const lifeScore = lifetime[id] || 0;
    candidates.push({ entry, tier, undiscScore, lifeScore, order: i });
  }

  candidates.sort((a, b) =>
    (a.tier - b.tier) ||
    (a.undiscScore - b.undiscScore) ||
    (a.lifeScore - b.lifeScore) ||
    (a.order - b.order)
  );
  return candidates.slice(0, maxCount).map((c) => c.entry);
}

export function makeProgression(fullKit = false, lockedOverride = null) {
  let locked = null;
  if (!fullKit) {
    locked = PRG_ALL_PERSONAS.includes(lockedOverride)
      ? lockedOverride
      : PRG_ALL_PERSONAS[Math.floor(Math.random() * PRG_ALL_PERSONAS.length)];
  }
  const startingPersonas = fullKit
    ? PRG_ALL_PERSONAS.slice()
    : PRG_ALL_PERSONAS.filter((id) => id !== locked);

  const mem = loadComboMemory();
  const prog = {
    fullKit: !!fullKit,
    personas: {
      snip: fullKit || locked !== 'snip',
      rig: fullKit || locked !== 'rig',
      von: fullKit || locked !== 'von'
    },
    startingPersonas,
    hijackPersona: locked,
    slots: { q: true, w: !!fullKit, e: !!fullKit, r: !!fullKit },
    // Q and E are learned per persona, from the draft
    spells: Object.fromEntries(PRG_ALL_PERSONAS.map((id) => [id, { w: !!fullKit, e: !!fullKit }])),
    counter: !!fullKit,
    discovered: mem.discovered,
    mutedCombos: mem.mutedCombos,
    disableAllTooltips: mem.disableAllTooltips,
    lifetimeCounts: mem.lifetimeCounts
  };

  if (PERSIST_UNLOCKS && !fullKit && typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(PRG_STORE_KEY) ?? localStorage.getItem(PRG_OLD_STORE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved && typeof saved === 'object') {
          if (saved.personas && typeof saved.personas === 'object') {
            prog.personas.snip = !!saved.personas.snip;
            prog.personas.rig = !!saved.personas.rig;
            prog.personas.von = !!saved.personas.von;
          }
          if (saved.slots && typeof saved.slots === 'object') {
            prog.slots.q = saved.slots.q !== false;
            prog.slots.w = !!saved.slots.w;
            prog.slots.e = !!saved.slots.e;
            prog.slots.r = !!saved.slots.r;
          }
          prog.counter = !!saved.counter;
          if (saved.spells) for (const id of PRG_ALL_PERSONAS) Object.assign(prog.spells[id], saved.spells[id]);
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
      spells: prog.spells,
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

// Q ('w') and E belong to a persona; with none named, asks whether anyone has one.
export function isSlotUnlocked(prog, slotKey, personaId = null) {
  if (!prog || prog.fullKit) return true;
  if (slotKey === 'w' || slotKey === 'e') {
    const ids = personaId ? [personaId] : PRG_ALL_PERSONAS;
    return ids.some((id) => !!(prog.spells && prog.spells[id] && prog.spells[id][slotKey]));
  }
  return !!(prog.slots && prog.slots[slotKey]);
}

export function isCounterUnlocked(prog) {
  return !prog || prog.fullKit || !!prog.counter;
}

export function makeOpeningIntroModal(prog = null) {
  const startIds = (prog && Array.isArray(prog.startingPersonas) && prog.startingPersonas.length >= 2)
    ? prog.startingPersonas
    : ['rig', 'von'];
  const locked = (prog && prog.hijackPersona && PERSONA_LORE[prog.hijackPersona]) ? PERSONA_LORE[prog.hijackPersona] : null;
  return {
    kind: 'intro',
    lockedPersona: locked ? locked.id : null,
    title: 'PARAPHRENIA — OPENING NIGHT',
    sub: 'ACT I · THE UNDERSTUDY',
    cast: prog && prog.fullKit ? PRG_ALL_PERSONAS.slice() : startIds.slice(0, 2),
    story: 'You are the Understudy, an empty actor. Tonight, they moved into your head.',
    goal: locked ? `Beat the Critic to fill seat ${locked.num}.` : 'Beat the Critic.',
    controls: [
      ['[K:LMB]', 'attack'],
      ['[K:RMB] [K:Q] [K:E] [K:R]', 'abilities'],
      ['[K:Shift]', 'parry'],
      ['[K:Space]', 'dash, wall-kick'],
      ['[K:F]', 'swap'],
      ['[K:Esc]', 'pause']
    ],
    unlocks: prog && prog.fullKit ? [] : [
      ['[K:Shift] parry', 'after room 1'],
      ['[K:Q] [K:E] and combos', 'from relics'],
      ['[K:R]', 'after boss 1']
    ],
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
    title: 'NEW SKILL — PARRY',
    sub: 'Parry right before impact to reflect shots and stun attackers.',
    items: [
      {
        name: 'Parry [K:Shift]',
        diagram: 'counter',
        accent: '#5ee0a8',
        desc: '360° parry on all personas! Unlike [K:LMB], stops melee & Soloist orbs, reflects nearby bullets (14!), violet ones too, breaks boss armor, restores 1 Dash & cuts cooldowns by 1.5s.'
      }
    ],
    nextStep: 'scene_1_2'
  };
}

export function unlockQSpellsMilestone(prog) {
  if (prog) {
    prog.slots.w = true;
    saveProgression(prog);
  }
  const duo = (prog && Array.isArray(prog.startingPersonas) && prog.startingPersonas.length > 0)
    ? prog.startingPersonas.slice(0, 2)
    : ['rig', 'von'];
  return {
    kind: 'unlock',
    title: 'NEW SLOT — [K:Q] SPELLS UNLOCKED',
    sub: 'Your active personas unlock their signature [K:Q] setups. (+1 Heart)',
    items: duo.map((pid) => {
      const L = PERSONA_LORE[pid] || PERSONA_LORE.rig;
      return { name: L.qName, diagram: L.qDiagram, accent: L.accent, desc: L.qDesc };
    }),
    healAmount: 1,
    nextStep: 'scene_1_4'
  };
}

export function applyBonusUnlock(prog, unlockType) {
  if (!prog) return;
  if (unlockType === 'counter') {
    prog.counter = true;
  } else if (unlockType === 'w' || unlockType === 'e' || unlockType === 'r') {
    if (!prog.slots) prog.slots = { q: true, w: false, e: false, r: false };
    prog.slots[unlockType] = true;
  } else {
    return;
  }
  saveProgression(prog);
}

export function makeBonusUnlockRibbon(prog, unlockType) {
  if (unlockType === 'counter') {
    return {
      unlockType: 'counter',
      badge: 'BONUS UNLOCK',
      name: 'Parry [K:Shift]',
      desc: 'Tap just before a hit. Violet orbs work too, at a long cooldown.',
      diagram: 'counter',
      accent: '#5ee0a8'
    };
  }
  if (unlockType === 'w') {
    const duo = (prog && Array.isArray(prog.startingPersonas) && prog.startingPersonas.length > 0)
      ? prog.startingPersonas.slice(0, 2)
      : ['rig', 'von'];
    const names = duo.map((pid) => (PERSONA_LORE[pid] || PERSONA_LORE.rig).qName).join(' & ');
    return {
      unlockType: 'w',
      badge: 'BONUS UNLOCK',
      name: '[K:Q] Spells Unlocked',
      desc: names,
      diagram: duo.includes('snip') ? 'impale' : 'jackpot',
      accent: '#dfa43a'
    };
  }
  if (unlockType === 'e') {
    return {
      unlockType: 'e',
      badge: 'BONUS UNLOCK',
      name: 'Signature [K:E] Spells',
      desc: '[1:SNIP] [K:E] Stitch · [2:RIG] [K:E] Stake · [3:VON] [K:E] Dismiss',
      diagram: 'unlock_e',
      accent: '#5ee0a8'
    };
  }
  if (unlockType === 'r') {
    return {
      unlockType: 'r',
      badge: 'BONUS UNLOCK',
      name: 'Encore Overdrives [K:R]',
      desc: 'Combos fill Encore. At 100, press [K:R].',
      diagram: 'unlock_r',
      accent: '#ffcb47'
    };
  }
  return null;
}

export function makeHijackPayload(prog) {
  const hid = (prog && prog.hijackPersona && PERSONA_LORE[prog.hijackPersona])
    ? prog.hijackPersona
    : 'snip';
  const L = PERSONA_LORE[hid];
  return {
    personaId: hid,
    name: L.name,
    dept: L.dept,
    num: L.num,
    accent: L.accent,
    quote: L.quote,
    items: [
      { name: L.lmbName, diagram: L.lmbDiagram, accent: L.accent, desc: L.lmbDesc },
      { name: L.rmbQName, diagram: L.rmbQDiagram, accent: L.accent, desc: L.rmbQDesc }
    ]
  };
}

export function unlockHijackPersona(prog) {
  const hid = (prog && prog.hijackPersona && PERSONA_LORE[prog.hijackPersona])
    ? prog.hijackPersona
    : 'snip';
  if (prog) {
    prog.personas[hid] = true;
    saveProgression(prog);
  }
  const L = PERSONA_LORE[hid];
  return {
    kind: 'hijack',
    personaId: hid,
    accent: L.accent,
    quote: L.quote,
    title: `HIJACK! ${L.name} TAKES THE STAGE`,
    sub: `Lord Panning is down — ${L.dept} claims Seat ${L.num}!`,
    items: [
      { name: L.lmbName, diagram: L.lmbDiagram, accent: L.accent, desc: L.lmbDesc },
      { name: L.rmbQName, diagram: L.rmbQDiagram, accent: L.accent, desc: L.rmbQDesc }
    ],
    healAmount: 3,
    nextStep: 'act2_start'
  };
}

export const unlockSnipHijack = unlockHijackPersona;

export function unlockESpellsMilestone(prog) {
  if (prog) {
    prog.slots.e = true;
    saveProgression(prog);
  }
  return {
    kind: 'unlock',
    compact: true,
    title: 'NEW SLOT — [K:E] SPELLS UNLOCKED',
    sub: 'Every persona gains a signature movement or gamble tool.',
    items: [
      {
        name: 'Signature [K:E] Spells',
        diagram: 'unlock_e',
        accent: '#5ee0a8',
        desc: '[1:SNIP] [K:E] Cross-Stitch dashes & snaps back. [2:RIG] [K:E] Double or Nothing bets bullets: stay unhit and they double and seek. [3:VON] [K:E] Dismissed throws enemies or your gauntlet.'
      }
    ],
    nextStep: 'scene_2_3'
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
    title: 'ENCORE EARNED — [K:R] OVERDRIVES',
    sub: 'Fill Encore to 100 by landing combos, then unleash [K:R]. (+1 Heart)',
    items: [
      {
        name: 'Encore Overdrives [K:R]',
        diagram: 'unlock_r',
        accent: '#ffcb47',
        desc: 'Unlocks your 100-Encore ultimate for [1:SNIP] [K:R], [2:RIG] [K:R], and [3:VON] [K:R]. You start Madam Misscue at 50 Encore.'
      }
    ],
    healAmount: 1,
    nextStep: 'scene_2_4'
  };
}

export function recordComboDiscovery(prog, rawKind) {
  const key = rawKind === 'shatter' ? 'mantle' : rawKind;
  if (!prog || !COMBO_CODEX[key]) return null;
  if (!prog.discovered) prog.discovered = new Set();
  if (!prog.mutedCombos) prog.mutedCombos = new Set();
  if (!prog.lifetimeCounts) prog.lifetimeCounts = Object.create(null);
  const wasDiscovered = prog.discovered.has(key);
  prog.discovered.add(key);
  prog.lifetimeCounts[key] = (prog.lifetimeCounts[key] || 0) + 1;
  saveComboMemory(prog);
  const shouldPopup = !wasDiscovered && !prog.disableAllTooltips && !prog.mutedCombos.has(key);
  return { entry: COMBO_CODEX[key], shouldPopup, key };
}
