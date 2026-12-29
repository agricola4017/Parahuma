import { makeRelicState, rollFootworkChoices, rollRelicChoices } from './relics.js';

export const RUN_STEPS = ['lobby', 'fork', 'scene2', 'footwork', 'dress', 'boss'];

export const FORK_OPTIONS = [
  {
    roomId: 'orchestraPit',
    title: 'Orchestra Pit',
    tag: '4 SYMMETRICAL PILLARS',
    enemies: '2 Hecklers · 1 Prompter · 2 Ticket-Takers',
    accent: '#5ee0a8',
    desc: 'Tight bank-shot lanes and pillar cover. Best for ranged bounces and LOS games.'
  },
  {
    roomId: 'cloakroom',
    title: 'The Cloakroom',
    tag: 'SPACED RACK BLOCKS',
    enemies: '1 Usher · 1 Brute · 1 Heckler · 2 Ticket-Takers',
    accent: '#dfa43a',
    desc: 'Close quarters with plenty of corners for Wall-Splats, Wall-Pins, and Mine chains.'
  }
];

export function makeRunState() {
  return {
    step: 'lobby',
    sceneIndex: 0,
    roomId: 'mainHall',
    pickedForkRoom: null,
    unpickedForkRoom: null,
    pendingModal: null, // null | { kind: 'relic', choices, nextStep, healOnClose, title, slot? } | { kind: 'fork' }
    relics: makeRelicState(),
    clearTime: 0,
    totalPayoffs: 0
  };
}

export function makeFootworkModal(runState) {
  return {
    kind: 'relic',
    slot: 'footwork',
    title: 'FOOTWORK — CHOOSE A STAGE STEP',
    choices: rollFootworkChoices(runState.relics),
    nextStep: 'dress',
    healOnClose: false
  };
}

export function getPostClearModal(runState) {
  if (runState.sceneIndex === 0) {
    return {
      kind: 'relic',
      title: 'LOBBY CLEARED — CHOOSE A HOUSE RULE',
      choices: rollRelicChoices(runState.relics, false),
      nextStep: 'fork',
      healOnClose: false
    };
  }
  if (runState.sceneIndex === 1) {
    return {
      kind: 'relic',
      title: 'SCENE 2 CLEARED — FILL OR UPGRADE',
      choices: rollRelicChoices(runState.relics, true),
      nextStep: 'footwork',
      healOnClose: false
    };
  }
  if (runState.sceneIndex === 2) {
    return {
      kind: 'relic',
      title: 'REHEARSAL CLEARED (+1 HEART)',
      choices: rollRelicChoices(runState.relics, true),
      nextStep: 'boss',
      healOnClose: true
    };
  }
  return null;
}

export function getSceneConfig(runState) {
  const idx = runState.sceneIndex;
  if (idx === 0) {
    return {
      title: 'Scene 1 — The Lobby',
      shortLabel: '1:LOBBY',
      roomId: 'mainHall',
      spawns: [
        ['ticketTaker', 188, 72],
        ['ticketTaker', 194, 134],
        ['heckler', 256, 70],
        ['usher', 238, 108]
      ]
    };
  }
  if (idx === 1) {
    const rid = runState.pickedForkRoom || 'orchestraPit';
    if (rid === 'cloakroom') {
      return {
        title: 'Scene 2 — The Cloakroom',
        shortLabel: '2:CLOAK',
        roomId: 'cloakroom',
        spawns: [
          ['ticketTaker', 190, 74],
          ['ticketTaker', 192, 132],
          ['usher', 246, 102],
          ['brute', 268, 66],
          ['heckler', 268, 142]
        ]
      };
    }
    return {
      title: 'Scene 2 — Orchestra Pit',
      shortLabel: '2:PIT',
      roomId: 'orchestraPit',
      spawns: [
        ['ticketTaker', 164, 102],
        ['ticketTaker', 238, 102],
        ['heckler', 258, 60],
        ['heckler', 258, 146],
        ['prompter', 224, 102]
      ]
    };
  }
  if (idx === 2) {
    const rid = runState.unpickedForkRoom || 'cloakroom';
    return {
      title: 'Scene 3 — Dress Rehearsal',
      shortLabel: '3:DRESS',
      roomId: rid,
      spawns: [
        ['ticketTaker', 178, 102],
        ['usher', 236, 78],
        ['prompter', 246, 128],
        ['heckler', 274, 102]
      ]
    };
  }
  return {
    title: 'Finale — Main Stage',
    shortLabel: 'FINALE',
    roomId: 'mainHall',
    isBossScene: true,
    spawns: [['boss', 236, 102]]
  };
}
