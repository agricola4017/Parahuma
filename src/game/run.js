import { makeRelicState } from './relics.js';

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
    sceneIndex: 0,
    roomId: 'mainHall',
    pickedForkRoom: null,
    unpickedForkRoom: null,
    pendingModal: null, // null | { kind: 'relic', choices, nextStep, healOnClose, title } | { kind: 'fork' }
    relics: makeRelicState(),
    clearTime: 0,
    totalPayoffs: 0
  };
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
