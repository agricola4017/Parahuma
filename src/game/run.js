import { makeRelicState, rollBridgeChoices, rollFootworkChoices, rollRelicChoices } from './relics.js';
import {
  unlockCounterMilestone,
  unlockESpellsMilestone,
  unlockQSpellsMilestone,
  unlockSnipHijack
} from './progression.js';

export const RUN_STEPS = ['lobby', 'fork', 'scene2', 'footwork', 'dress', 'boss'];

export const FORK_OPTIONS_ACT1 = [
  {
    roomId: 'orchestraPit',
    title: 'Orchestra Pit',
    tag: '4 SYMMETRICAL PILLARS',
    rewardTag: 'HIGH ROLLER Q-RELIC BIAS',
    bonus: { biasPair: 'rig_von', preferRelicId: 'high_roller' },
    enemies: 'Hecklers · Prompter · Ticket-Takers (2 waves)',
    accent: '#5ee0a8',
    desc: 'Tight pillar cover and lanes. Favors ranged shots & Loaded Dice setups.'
  },
  {
    roomId: 'cloakroom',
    title: 'The Cloakroom',
    tag: 'SPACED RACK BLOCKS',
    rewardTag: 'TABLE FLIP BIAS + 1 HEART',
    bonus: { biasPair: 'rig_von', preferRelicId: 'table_flip', healBonus: 1 },
    enemies: 'Usher · Brute · Heckler · Ticket-Takers (2 waves)',
    accent: '#dfa43a',
    desc: 'Close quarters with plenty of corners for Wall-Splats and Mine chains.'
  }
];

export const FORK_OPTIONS_ACT2 = [
  {
    roomId: 'propFoundry',
    title: 'Prop Foundry',
    tag: '2 FLASH POTS',
    rewardTag: 'FLASH POTS · +1 HEART',
    bonus: { biasPair: 'rig_von', healBonus: 1, allowRecast: true },
    enemies: 'Choreographer · Puller · Clerk · Ticket-Takers (2 waves)',
    accent: '#dfa43a',
    desc: 'Claim explosive Flash Pots before enemy fire lights their fuse.'
  },
  {
    roomId: 'flyGallery',
    title: 'Fly Gallery',
    tag: '3 HANGING SANDBAGS',
    rewardTag: 'SANDBAGS · FOOTWORK LV.2',
    bonus: { upgradeFootwork: true, allowRecast: true },
    enemies: 'Pullers · Prompter · Clerk · Ticket-Takers (2 waves)',
    accent: '#5ee0a8',
    desc: 'Cut overhead ropes with SNIP or swing sandbags with VON.'
  }
];

export const FORK_OPTIONS = FORK_OPTIONS_ACT1;

export function getForkOptions(act) {
  return act === 2 ? FORK_OPTIONS_ACT2 : FORK_OPTIONS_ACT1;
}

export function makeRunState() {
  return {
    step: 'lobby',
    act: 1,
    sceneIndex: 0,
    roomId: 'mainHall',
    pickedForkRoom: null,
    unpickedForkRoom: null,
    pendingForkBonus: null,
    pendingModal: null, // null | { kind: 'relic'|'bridge', choices, nextStep, healOnClose, healAmount?, title, sub?, slot? } | { kind: 'fork' }
    relics: makeRelicState(),
    clearTime: 0,
    act1Time: 0,
    act2Time: 0,
    totalPayoffs: 0,
    maxCombo: 0
  };
}

export function makeFootworkModal(runState, nextStep = 'dress') {
  return {
    kind: 'relic',
    slot: 'footwork',
    title: 'FOOTWORK — CHOOSE A STAGE STEP',
    choices: rollFootworkChoices(runState.relics),
    nextStep,
    healOnClose: false
  };
}

export function makeIntermissionModal(runState) {
  return {
    kind: 'bridge',
    title: 'ACT 1 CLEARED — INTERMISSION (+3 HEARTS)',
    sub: 'Lord Panning closed the show. Pick 1 Bridge Relic and drop below the boards.',
    choices: rollBridgeChoices(runState.relics),
    nextStep: 'act2_start',
    healAmount: 3
  };
}

export function makePostSceneRelicModal(runState, sceneIdx, prog = null) {
  const act = runState.act || 1;
  if (act === 2 && sceneIdx === 0) {
    return {
      kind: 'relic',
      title: 'TRAP ROOM CLEARED — PICK 1 OF 2',
      choices: rollRelicChoices(runState.relics, true, { allowRecast: true, maxChoices: 2, prog }),
      nextStep: 'fork',
      healOnClose: false
    };
  }
  if (sceneIdx === 0) {
    return {
      kind: 'relic',
      title: 'LOBBY CLEARED — PICK 1 OF 2 HOUSE RULES',
      choices: rollRelicChoices(runState.relics, false, { maxChoices: 2, prog }),
      nextStep: 'fork',
      healOnClose: false
    };
  }
  if (sceneIdx === 1) {
    const bonus = runState.pendingForkBonus || null;
    const healBonus = bonus && bonus.healBonus ? bonus.healBonus : 0;
    const biasPair = bonus ? bonus.biasPair : null;
    return {
      kind: 'relic',
      title: healBonus ? 'SCENE 2 CLEARED — UPGRADE OR RECAST (+' + healBonus + ' HEART)' : 'SCENE 2 CLEARED — UPGRADE OR RECAST',
      choices: rollRelicChoices(runState.relics, true, {
        biasPair,
        allowRecast: true,
        preferQRecast: true,
        preferRelicId: bonus ? bonus.preferRelicId : null,
        maxChoices: 2,
        prog
      }),
      nextStep: 'dress',
      healOnClose: healBonus > 0,
      healAmount: healBonus
    };
  }
  if (sceneIdx === 2) {
    return {
      kind: 'relic',
      title: 'REHEARSAL CLEARED — SNIP HOUSE RULE (+1 HEART)',
      choices: rollRelicChoices(runState.relics, false, {
        preferPairs: ['snip_von', 'snip_rig'],
        maxChoices: 2,
        prog
      }),
      nextStep: 'boss',
      healOnClose: true
    };
  }
  return null;
}

export function getPostClearModal(runState, prog = null) {
  const act = runState.act || 1;
  const idx = runState.sceneIndex;
  const bonus = runState.pendingForkBonus || null;

  if (act === 2) {
    if (idx === 0) {
      if (prog && !prog.fullKit && !prog.slots.e) return unlockESpellsMilestone(prog);
      return makePostSceneRelicModal(runState, 0, prog);
    }
    if (idx === 1) {
      const healBonus = bonus && bonus.healBonus ? bonus.healBonus : 0;
      return {
        kind: 'footwork',
        slot: 'footwork',
        title: healBonus ? 'SCENE 2-2 CLEARED — PICK FOOTWORK (+' + healBonus + ' HEART)' : 'SCENE 2-2 CLEARED — PICK FOOTWORK',
        choices: rollFootworkChoices(runState.relics),
        nextStep: 'dress',
        healOnClose: healBonus > 0,
        healAmount: healBonus
      };
    }
    if (idx === 2) {
      const fw = runState.relics && runState.relics.slots ? runState.relics.slots.footwork : null;
      let choices;
      if (bonus && bonus.upgradeFootwork && fw && fw.level < 2) {
        const fwUp = rollFootworkChoices(runState.relics).slice(0, 1);
        const pairPick = rollRelicChoices(runState.relics, true, { allowRecast: true, maxChoices: 1, prog });
        choices = fwUp.concat(pairPick).slice(0, 2);
      } else {
        choices = rollRelicChoices(runState.relics, true, { allowRecast: true, maxChoices: 2, prog });
      }
      return {
        kind: 'relic',
        title: 'TECH REHEARSAL CLEARED (+1 HEART)',
        choices,
        nextStep: 'boss',
        healOnClose: true
      };
    }
    return null;
  }

  if (idx === 0) {
    if (prog && !prog.fullKit && !prog.counter) return unlockCounterMilestone(prog);
    return makePostSceneRelicModal(runState, 0, prog);
  }
  if (idx === 1) {
    if (prog && !prog.fullKit && !prog.slots.w) return unlockQSpellsMilestone(prog);
    return makePostSceneRelicModal(runState, 1, prog);
  }
  if (idx === 2) {
    if (prog && !prog.fullKit && !prog.personas.snip) return unlockSnipHijack(prog);
    return makePostSceneRelicModal(runState, 2, prog);
  }
  return null;
}

export function getSceneConfig(runState) {
  const act = runState.act || 1;
  const idx = runState.sceneIndex;

  if (act === 2) {
    if (idx === 0) {
      return {
        act: 2,
        sceneNum: 1,
        title: 'Scene 2-1 — Trap Room',
        shortLabel: '2-1 TRAP',
        roomId: 'trapRoom',
        spawns: [
          ['ticketTaker', 182, 74],
          ['ticketTaker', 186, 132],
          ['clerk', 232, 102],
          ['curtainPuller', 278, 102]
        ],
        wave2: [
          ['heckler', 252, 62],
          ['curtainPuller', 278, 140],
          ['ticketTaker', 220, 138]
        ]
      };
    }
    if (idx === 1) {
      const rid = runState.pickedForkRoom || 'propFoundry';
      if (rid === 'flyGallery') {
        return {
          act: 2,
          sceneNum: 2,
          title: 'Scene 2-2 — Fly Gallery',
          shortLabel: '2-2 FLY',
          roomId: 'flyGallery',
          spawns: [
            ['ticketTaker', 174, 102],
            ['curtainPuller', 278, 72],
            ['clerk', 236, 128]
          ],
          wave2: [
            ['prompter', 238, 60],
            ['curtainPuller', 278, 138],
            ['ticketTaker', 210, 64]
          ]
        };
      }
      return {
        act: 2,
        sceneNum: 2,
        title: 'Scene 2-2 — Prop Foundry',
        shortLabel: '2-2 FOUNDRY',
        roomId: 'propFoundry',
        spawns: [
          ['ticketTaker', 190, 72],
          ['clerk', 230, 132],
          ['choreographer', 246, 98]
        ],
        wave2: [
          ['curtainPuller', 278, 102],
          ['ticketTaker', 200, 142],
          ['heckler', 256, 62]
        ]
      };
    }
    if (idx === 2) {
      const rid = runState.unpickedForkRoom || 'flyGallery';
      return {
        act: 2,
        sceneNum: 3,
        title: 'Scene 2-3 — Tech Rehearsal',
        shortLabel: '2-3 TECH',
        roomId: rid,
        spawns: [
          ['usher', 224, 80],
          ['choreographer', 248, 118],
          ['clerk', 204, 136]
        ],
        wave2: [
          ['curtainPuller', 278, 102],
          ['ticketTaker', 196, 68],
          ['heckler', 260, 64]
        ]
      };
    }
    return {
      act: 2,
      sceneNum: 4,
      title: 'Scene 2-4 — Madam Misscue',
      shortLabel: '2-4 MISSCUE',
      roomId: 'promptCorner',
      isBossScene: true,
      bossId: 'misscue',
      spawns: [['boss_misscue', 236, 62]],
      wave2: []
    };
  }

  if (idx === 0) {
    return {
      act: 1,
      sceneNum: 1,
      title: 'Scene 1-1 — The Lobby',
      shortLabel: '1-1 LOBBY',
      roomId: 'mainHall',
      spawns: [
        ['ticketTaker', 188, 72],
        ['ticketTaker', 194, 134],
        ['heckler', 256, 70],
        ['usher', 238, 108]
      ],
      wave2: [
        ['ticketTaker', 252, 62],
        ['ticketTaker', 252, 146],
        ['heckler', 270, 102]
      ]
    };
  }
  if (idx === 1) {
    const rid = runState.pickedForkRoom || 'orchestraPit';
    if (rid === 'cloakroom') {
      return {
        act: 1,
        sceneNum: 2,
        title: 'Scene 1-2 — The Cloakroom',
        shortLabel: '1-2 CLOAK',
        roomId: 'cloakroom',
        spawns: [
          ['ticketTaker', 190, 74],
          ['usher', 246, 102],
          ['brute', 268, 66]
        ],
        wave2: [
          ['ticketTaker', 192, 132],
          ['heckler', 268, 142],
          ['ticketTaker', 252, 102]
        ]
      };
    }
    return {
      act: 1,
      sceneNum: 2,
      title: 'Scene 1-2 — Orchestra Pit',
      shortLabel: '1-2 PIT',
      roomId: 'orchestraPit',
      spawns: [
        ['ticketTaker', 164, 102],
        ['heckler', 258, 60],
        ['prompter', 224, 102]
      ],
      wave2: [
        ['ticketTaker', 238, 102],
        ['heckler', 258, 146],
        ['ticketTaker', 180, 142]
      ]
    };
  }
  if (idx === 2) {
    const rid = runState.unpickedForkRoom || 'cloakroom';
    return {
      act: 1,
      sceneNum: 3,
      title: 'Scene 1-3 — Dress Rehearsal',
      shortLabel: '1-3 DRESS',
      roomId: rid,
      spawns: [
        ['ticketTaker', 178, 102],
        ['usher', 236, 78],
        ['heckler', 274, 102]
      ],
      wave2: [
        ['prompter', 246, 128],
        ['brute', 268, 102],
        ['ticketTaker', 220, 62]
      ]
    };
  }
  return {
    act: 1,
    sceneNum: 4,
    title: 'Scene 1-4 — Lord Panning',
    shortLabel: '1-4 PANNING',
    roomId: 'mainHall',
    isBossScene: true,
    bossId: 'panning',
    spawns: [['boss_panning', 236, 102]],
    wave2: []
  };
}
