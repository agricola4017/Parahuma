import { DRAFT_SLOTS, RELIC_PAIRS, makeRelicState, rollBridgeChoices, rollComboCard, rollFootworkChoices, rollRelicChoices, rollSpellCard } from './relics.js';
import {
  PERSONA_LORE,
  makeBonusUnlockRibbon,
  makeHijackPayload
} from './progression.js';

export const RUN_STEPS = ['lobby', 'scene2', 'scene3', 'boss'];
// which sceneIndex is each act's boss; the scenes before it each end in a pick
export const BOSS_SCENE = { 1: 5, 2: 5, 3: 2 };
export const RUN_STAGES = 15;

const RUN_PAIR_PERSONAS = {
  snip_von: ['snip', 'von'],
  rig_von: ['rig', 'von'],
  snip_rig: ['snip', 'rig']
};

function RUN_withCurseWave2(wave2, act, idx, runState) {
  const out = wave2.map((entry) => entry.slice());
  if (act === 2 && idx < BOSS_SCENE[2] && runState && runState.criticCurse) {
    out.push(idx % 2 === 0 ? ['clerk', 228, 122] : ['heckler', 246, 84]);
  }
  return out;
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
    pendingModal: null,
    criticCurse: false,
    intermissionPicked: null,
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
    killerKey: null,
    damageBy: Object.create(null),
    // per persona: damage dealt and hearts lost while on stage; hitTypes: hearts lost by what hit
    byPersona: { snip: { dealt: 0, lost: 0 }, rig: { dealt: 0, lost: 0 }, von: { dealt: 0, lost: 0 } },
    hitTypes: Object.create(null),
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

export function makeForkModal(runState, prog, act) {
  if (act === 2) {
    const spell = rollSpellCard(prog);
    const fw = rollFootworkChoices(runState.relics);
    const quick = fw.find((c) => c && c.id === 'quick_change');
    const stage = fw.find((c) => c && c.id === 'stage_left');
    const foundryRelic = (quick && stage) ? quick : (fw[0] || null);
    const flyRelic = rollComboCard(runState.relics, prog) || spell || ((quick && stage) ? stage : (fw[1] || fw[0] || null));
    return {
      kind: 'fork',
      act: 2,
      title: 'PICK NEXT DOOR — SCENE 2-2',
      sub: 'Choose your next room & reward. The other door returns as Tech Rehearsal.',
      doors: [
        {
          roomId: 'propFoundry',
          otherRoomId: 'flyGallery',
          title: 'PROP FOUNDRY',
          hazardTag: 'FLASH POTS',
          castLine: 'Choreographer · Clerk · Curtain Puller',
          diagram: 'fork_foundry',
          accent: '#ffcb47',
          relicChoice: foundryRelic
        },
        {
          roomId: 'flyGallery',
          otherRoomId: 'propFoundry',
          title: 'FLY GALLERY',
          hazardTag: 'SANDBAGS & WALLS',
          castLine: 'Curtain Pullers · Prompter · Clerk',
          diagram: 'fork_fly',
          accent: '#ff3d9a',
          relicChoice: flyRelic
        }
      ],
      nextSceneIndex: 1
    };
  }

  const rolled = rollRelicChoices(runState.relics, false, { maxChoices: 2, prog });
  const r0 = rolled[0] || null;
  const r1 = rolled[rolled.length - 1] || r0; // a new combo is listed last
  return {
    kind: 'fork',
    act: 1,
    title: 'PICK NEXT DOOR — SCENE 1-2',
    sub: 'Choose your next room & House Rule. The other door returns as Dress Rehearsal.',
    doors: [
      {
        roomId: 'orchestraPit',
        otherRoomId: 'cloakroom',
        title: 'ORCHESTRA PIT',
        hazardTag: 'SNIPERS & COVER',
        castLine: 'Prompter · Heckler · Ticket-Takers',
        diagram: 'fork_pit',
        accent: '#5ee0a8',
        relicChoice: r0
      },
      {
        roomId: 'cloakroom',
        otherRoomId: 'orchestraPit',
        title: 'THE CLOAKROOM',
        hazardTag: 'SHIELDS & BRUTE',
        castLine: 'Brass Usher · Brute · Ticket-Takers',
        diagram: 'fork_cloak',
        accent: '#dfa43a',
        relicChoice: r1
      }
    ],
    nextSceneIndex: 1,
    bonusUnlock: (!prog || prog.fullKit || prog.counter) ? null : makeBonusUnlockRibbon(prog, 'counter')
  };
}

export function makeIntermissionModal(runState, prog = null) {
  const bridges = rollBridgeChoices(runState.relics, prog);
  const b1 = bridges[0] || null;
  const b2 = bridges[1] || b1;
  const hijack = (prog && !prog.fullKit && prog.hijackPersona && (!prog.personas || !prog.personas[prog.hijackPersona]))
    ? makeHijackPayload(prog)
    : null;
  const deals = [];
  if (b1 && b1.def) {
    deals.push({
      id: 'bridge_a',
      title: b1.def.name,
      tag: 'BRIDGE · SAFE',
      accent: '#ffcb47',
      diagram: b1.def.diagram,
      desc: b1.def.desc1,
      bridgeChoice: b1,
      healAmount: 0,
      upgradeEquipped: false,
      curse: false
    });
  }
  if (b2 && b2.def) {
    deals.push({
      id: 'bridge_b',
      title: b2.def.name,
      tag: 'BRIDGE · SAFE',
      accent: '#ffcb47',
      diagram: b2.def.diagram,
      desc: b2.def.desc1,
      bridgeChoice: b2,
      healAmount: 0,
      upgradeEquipped: false,
      curse: false
    });
  }
  // The Dare must always pay out a Lv.2: with no Lv.1 relic left to upgrade, bring a new one for an open slot
  const hasLv1 = DRAFT_SLOTS.some((slotKey) => runState.relics.slots[slotKey] && runState.relics.slots[slotKey].level === 1);
  let newRelic = null;
  if (!hasLv1) {
    const after = hijack ? { ...prog, personas: { ...prog.personas, [hijack.personaId]: true } } : prog;
    newRelic = rollRelicChoices(runState.relics, false, { prog: after, noSpells: true })
      .find((c) => c && !c.isFallback && !c.isRecast && !c.isUpgrade) || null;
  }
  if (b1 && b1.def && (hasLv1 || newRelic)) {
    deals.push({
      id: 'critic_dare',
      title: "CRITIC'S DARE",
      tag: 'RISK / REWARD',
      accent: '#e8432e',
      diagram: 'critic_dare',
      desc: `Take ${b1.def.name} + ${newRelic ? `a Lv.2 ${newRelic.def.name}` : 'upgrade 1 Lv.1 relic to Lv.2'}. Act 2: +1 foe per room.`,
      bridgeChoice: b1,
      newRelic,
      healAmount: 0,
      upgradeEquipped: true,
      curse: true
    });
  }
  return {
    kind: 'intermission',
    title: 'INTERMISSION — ACT 1 CLEARED',
    sub: (hijack ? `${hijack.name} joins. ` : '') +
      (prog && !prog.fullKit ? 'R finishers unlocked. ' : '') +
      'Full heal and +1 max heart. Pick 1 deal.',
    nextStep: 'act2_start',
    hijack,
    deals
  };
}

// The breather between Miss Cue and the last boss: no deals, just a full heal.
export function makeFinaleModal() {
  return {
    kind: 'unlock',
    title: 'INTERMISSION — ACT 2 CLEARED',
    sub: 'Full heal. One act left.',
    nextStep: 'act3_start',
    healAmount: 99,
    items: [{
      name: 'THE PLAYWRIGHT',
      accent: '#c77dff',
      diagram: 'playwright',
      desc: 'They wrote all three of you. Stage light cannot be blocked: move. When their guard is up, stop attacking.'
    }]
  };
}

export function getPostClearModal(runState, prog = null) {
  const act = runState.act || 1;
  const idx = runState.sceneIndex;

  const pick = (title, nextStep, healOnClose = false) => ({
    kind: 'relic',
    title,
    choices: rollRelicChoices(runState.relics, true, { allowRecast: true, maxChoices: 2, prog }),
    nextStep,
    healOnClose
  });
  if (idx >= BOSS_SCENE[act]) return null; // bosses hand out their own rewards
  if (act === 3) return pick('PICK 1 BEFORE THE LAST ACT', idx === 0 ? 'scene_3_2' : 'boss', true);
  if (idx === 3) return pick('PICK 1 REWARD', `scene_${act}_5`);
  if (idx === 4) return pick('LAST PICK BEFORE THE BOSS (+1 HEART)', 'boss', true);

  if (act === 2) {
    if (idx === 0) {
      return makeForkModal(runState, prog, 2);
    }
    if (idx === 1) {
      const hijackId = (prog && prog.hijackPersona) || null;
      const hijackPairs = hijackId
        ? RELIC_PAIRS.filter((pair) => RUN_PAIR_PERSONAS[pair].includes(hijackId))
        : null;
      const roomName = (runState.pickedForkRoom === 'flyGallery') ? 'FLY GALLERY' : 'PROP FOUNDRY';
      const title = (prog && !prog.fullKit && hijackId && PERSONA_LORE[hijackId])
        ? `${roomName} CLEARED — PICK 1 ${PERSONA_LORE[hijackId].name} RELIC`
        : `${roomName} CLEARED — UPGRADE OR RECAST`;
      return {
        kind: 'relic',
        title,
        choices: rollRelicChoices(runState.relics, true, {
          preferPairs: hijackPairs,
          favour: hijackId,
          allowRecast: true,
          maxChoices: 2,
          prog
        }),
        nextStep: 'scene_2_3',
        healOnClose: false
      };
    }
    if (idx === 2) {
      return {
        kind: 'relic',
        title: 'TECH REHEARSAL CLEARED — PICK 1 OF 2 (+1 HEART)',
        choices: rollRelicChoices(runState.relics, true, { allowRecast: true, maxChoices: 2, prog }),
        nextStep: 'scene_2_4',
        healOnClose: true
      };
    }
    return null;
  }

  // Act 1 — Strict 1 modal per room clear, full 5-slot progression in both Ramp and Full Kit
  if (idx === 0) {
    return makeForkModal(runState, prog, 1);
  }
  if (idx === 1) {
    const roomName = (runState.pickedForkRoom === 'cloakroom') ? 'CLOAKROOM' : 'ORCHESTRA PIT';
    return {
      kind: 'relic',
      title: `${roomName} CLEARED — PICK 1 REWARD`,
      choices: rollRelicChoices(runState.relics, false, { allowRecast: true, maxChoices: 2, prog }),
      nextStep: 'scene_1_3',
      healOnClose: false
    };
  }
  if (idx === 2) {
    return {
      kind: 'relic',
      title: 'DRESS REHEARSAL CLEARED — PICK 1 OF 2 (+1 HEART)',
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

  if (act === 3 && idx < BOSS_SCENE[3]) {
    const first = idx === 0;
    return {
      act: 3,
      sceneNum: idx + 1,
      title: first ? 'Scene 3-1 — First Draft' : 'Scene 3-2 — Rewrites',
      shortLabel: first ? '3-1 DRAFT' : '3-2 REWRITE',
      roomId: first ? 'trapRoom' : 'flyGallery',
      spawns: first
        ? [['choreographer', 246, 98], ['clerk', 232, 132], ['heckler', 252, 62]]
        : [['brute', 262, 80], ['choreographer', 246, 120], ['prompter', 238, 60]],
      wave2: first
        ? [['curtainPuller', 278, 102], ['brute', 260, 134], ['ticketTaker', 200, 70]]
        : [['piano', 250, 102], ['usher', 214, 140]]
    };
  }

  if (act === 3) {
    return {
      act: 3,
      sceneNum: 3,
      title: 'Scene 3-3 — The Playwright',
      shortLabel: '3-3 AUTHOR',
      roomId: 'writersStudy',
      isBossScene: true,
      bossId: 'playwright',
      spawns: [['boss_playwright', 160, 106]],
      wave2: []
    };
  }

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
        wave2: RUN_withCurseWave2([
          ['heckler', 252, 62],
          ['curtainPuller', 278, 140],
          ['ticketTaker', 220, 138]
        ], act, idx, runState)
      };
    }
    if (idx === 1) {
      const room = runState.pickedForkRoom || 'propFoundry';
      if (room === 'flyGallery') {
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
          wave2: RUN_withCurseWave2([
            ['prompter', 238, 60],
            ['curtainPuller', 278, 138],
            ['ticketTaker', 210, 64]
          ], act, idx, runState)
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
        wave2: RUN_withCurseWave2([
          ['curtainPuller', 278, 102],
          ['ticketTaker', 200, 142],
          ['heckler', 256, 62]
        ], act, idx, runState)
      };
    }
    if (idx === 2) {
      const unpicked = runState.unpickedForkRoom || (runState.pickedForkRoom === 'flyGallery' ? 'propFoundry' : 'flyGallery');
      return {
        act: 2,
        sceneNum: 3,
        title: 'Scene 2-3 — Tech Rehearsal',
        shortLabel: '2-3 TECH',
        roomId: unpicked,
        spawns: [
          ['choreographer', 246, 98],
          ['curtainPuller', 278, 72],
          ['clerk', 232, 128]
        ],
        wave2: RUN_withCurseWave2([
          [unpicked === 'flyGallery' ? 'prompter' : 'usher', 238, 60],
          ['curtainPuller', 278, 138],
          ['ticketTaker', 210, 64]
        ], act, idx, runState)
      };
    }
    if (idx === 3) {
      return {
        act: 2,
        sceneNum: 4,
        title: 'Scene 2-4 — Cue to Cue',
        shortLabel: '2-4 CUES',
        roomId: 'trapRoom',
        spawns: [['choreographer', 246, 98], ['clerk', 232, 134], ['ticketTaker', 188, 72]],
        wave2: RUN_withCurseWave2([['curtainPuller', 278, 102], ['heckler', 252, 62], ['prompter', 236, 142]], act, idx, runState)
      };
    }
    if (idx === 4) {
      return {
        act: 2,
        sceneNum: 5,
        title: 'Scene 2-5 — Preview Night',
        shortLabel: '2-5 PREVIEW',
        roomId: 'propFoundry',
        spawns: [['choreographer', 246, 98], ['usher', 238, 132], ['curtainPuller', 278, 72]],
        wave2: RUN_withCurseWave2([['trunk', 240, 102], ['ticketTaker', 200, 142]], act, idx, runState)
      };
    }
    return {
      act: 2,
      sceneNum: 6,
      title: 'Scene 2-6 — Madam Misscue',
      shortLabel: '2-6 MISSCUE',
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
    const room = runState.pickedForkRoom || 'orchestraPit';
    if (room === 'cloakroom') {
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
    const unpicked = runState.unpickedForkRoom || (runState.pickedForkRoom === 'cloakroom' ? 'orchestraPit' : 'cloakroom');
    if (unpicked === 'cloakroom') {
      return {
        act: 1,
        sceneNum: 3,
        title: 'Scene 1-3 — Dress Rehearsal',
        shortLabel: '1-3 DRESS',
        roomId: 'cloakroom',
        spawns: [
          ['usher', 238, 102],
          ['brute', 268, 66],
          ['ticketTaker', 190, 74]
        ],
        wave2: [
          ['heckler', 268, 142],
          ['ticketTaker', 192, 132],
          ['ticketTaker', 252, 102]
        ]
      };
    }
    return {
      act: 1,
      sceneNum: 3,
      title: 'Scene 1-3 — Dress Rehearsal',
      shortLabel: '1-3 DRESS',
      roomId: 'orchestraPit',
      spawns: [
        ['prompter', 224, 102],
        ['usher', 246, 102],
        ['heckler', 258, 60]
      ],
      wave2: [
        ['ticketTaker', 180, 142],
        ['heckler', 258, 146],
        ['ticketTaker', 238, 102]
      ]
    };
  }
  if (idx === 3) {
    return {
      act: 1,
      sceneNum: 4,
      title: 'Scene 1-4 — Second Call',
      shortLabel: '1-4 CALL',
      roomId: 'mainHall',
      spawns: [['usher', 238, 102], ['heckler', 262, 66], ['ticketTaker', 188, 72], ['ticketTaker', 194, 134]],
      wave2: [['brute', 262, 120], ['ticketTaker', 252, 62], ['heckler', 270, 146]]
    };
  }
  if (idx === 4) {
    return {
      act: 1,
      sceneNum: 5,
      title: 'Scene 1-5 — Half Hour',
      shortLabel: '1-5 HALF',
      roomId: 'orchestraPit',
      spawns: [['prompter', 224, 102], ['usher', 246, 102], ['heckler', 258, 60]],
      wave2: [['chandelier', 244, 102], ['ticketTaker', 180, 142]]
    };
  }
  return {
    act: 1,
    sceneNum: 6,
    title: 'Scene 1-6 — Lord Panning',
    shortLabel: '1-6 PANNING',
    roomId: 'mainHall',
    isBossScene: true,
    bossId: 'panning',
    spawns: [['boss_panning', 236, 102]],
    wave2: []
  };
}
