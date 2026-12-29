import { RELIC_PAIRS, makeRelicState, rollBridgeChoices, rollFootworkChoices, rollRelicChoices } from './relics.js';
import {
  PERSONA_LORE,
  unlockCounterMilestone,
  unlockESpellsMilestone,
  unlockEncoreMilestone,
  unlockQSpellsMilestone
} from './progression.js';

export const RUN_STEPS = ['lobby', 'scene2', 'scene3', 'boss'];

const RUN_PAIR_PERSONAS = {
  snip_von: ['snip', 'von'],
  rig_von: ['rig', 'von'],
  snip_rig: ['snip', 'rig']
};

export function makeRunState() {
  return {
    step: 'lobby',
    act: 1,
    sceneIndex: 0,
    roomId: 'mainHall',
    pickedForkRoom: null,
    unpickedForkRoom: null,
    pendingForkBonus: null,
    pendingModal: null,
    relics: makeRelicState(),
    clearTime: 0,
    act1Time: 0,
    act2Time: 0,
    totalPayoffs: 0,
    maxCombo: 0,
    kills: 0,
    dmgDealt: 0,
    roomsCleared: 0,
    counters: 0,
    wallKicks: 0,
    killedBy: null,
    comboCounts: Object.create(null)
  };
}

export function makeFootworkModal(runState, nextStep = 'scene_2_3') {
  return {
    kind: 'footwork',
    slot: 'footwork',
    title: 'FOOTWORK — PICK 1 OF 2 STAGE STEPS',
    choices: rollFootworkChoices(runState.relics),
    nextStep,
    healOnClose: false
  };
}

export function makeIntermissionModal(runState) {
  return {
    kind: 'bridge',
    title: 'ACT 1 CLEARED — PICK 1 BRIDGE RELIC (+3 HEARTS)',
    sub: 'Lord Panning is down. Pick 1 Bridge Relic and drop below the boards.',
    choices: rollBridgeChoices(runState.relics),
    nextStep: 'act2_start',
    healAmount: 3
  };
}

export function getPostClearModal(runState, prog = null) {
  const act = runState.act || 1;
  const idx = runState.sceneIndex;

  if (act === 2) {
    if (idx === 0) {
      const hijackId = (prog && prog.hijackPersona) || null;
      const hijackPairs = hijackId
        ? RELIC_PAIRS.filter((pair) => RUN_PAIR_PERSONAS[pair].includes(hijackId))
        : null;
      const title = (prog && !prog.fullKit && hijackId && PERSONA_LORE[hijackId])
        ? `TRAP ROOM CLEARED — PICK 1 ${PERSONA_LORE[hijackId].name} RELIC`
        : 'TRAP ROOM CLEARED — UPGRADE OR RECAST';
      return {
        kind: 'relic',
        title,
        choices: rollRelicChoices(runState.relics, !(prog && !prog.fullKit), {
          preferPairs: (prog && !prog.fullKit) ? hijackPairs : null,
          allowRecast: !(prog && !prog.fullKit),
          maxChoices: 2,
          prog
        }),
        nextStep: 'scene_2_2',
        healOnClose: false
      };
    }
    if (idx === 1) {
      if (prog && !prog.fullKit && !prog.slots.e) return unlockESpellsMilestone(prog);
      return makeFootworkModal(runState, 'scene_2_3');
    }
    if (idx === 2) {
      if (prog && !prog.fullKit && !prog.slots.r) return unlockEncoreMilestone(prog);
      return {
        kind: 'relic',
        title: 'FLY GALLERY CLEARED — PICK 1 OF 2 (+1 HEART)',
        choices: rollRelicChoices(runState.relics, true, { allowRecast: true, maxChoices: 2, prog }),
        nextStep: 'scene_2_4',
        healOnClose: true
      };
    }
    return null;
  }

  // Act 1 — Strict 1 modal per room clear, ZERO chained popups!
  if (idx === 0) {
    if (prog && !prog.fullKit && !prog.counter) return unlockCounterMilestone(prog);
    return {
      kind: 'relic',
      title: 'LOBBY CLEARED — PICK 1 OF 2 HOUSE RULES',
      choices: rollRelicChoices(runState.relics, false, { maxChoices: 2, prog }),
      nextStep: 'scene_1_2',
      healOnClose: false
    };
  }
  if (idx === 1) {
    return {
      kind: 'relic',
      title: 'ORCHESTRA PIT CLEARED — PICK 1 OF 2 HOUSE RULES',
      choices: rollRelicChoices(runState.relics, false, { allowRecast: true, maxChoices: 2, prog }),
      nextStep: 'scene_1_3',
      healOnClose: false
    };
  }
  if (idx === 2) {
    if (prog && !prog.fullKit && !prog.slots.w) return unlockQSpellsMilestone(prog);
    return {
      kind: 'relic',
      title: 'CLOAKROOM CLEARED — PICK 1 OF 2 (+1 HEART)',
      choices: rollRelicChoices(runState.relics, true, { allowRecast: true, maxChoices: 2, prog }),
      nextStep: 'scene_1_4',
      healOnClose: true
    };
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
      return {
        act: 2,
        sceneNum: 3,
        title: 'Scene 2-3 — Fly Gallery',
        shortLabel: '2-3 FLY',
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
    return {
      act: 1,
      sceneNum: 3,
      title: 'Scene 1-3 — The Cloakroom',
      shortLabel: '1-3 CLOAK',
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
