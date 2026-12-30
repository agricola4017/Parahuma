export const WORLD_W = 320;
export const WORLD_H = 192;

const BASE_BOUNDS = { x: 12, y: 30, w: WORLD_W - 24, h: WORLD_H - 40 };
const BASE_CARPET = { y: 82, h: 40 };
const BASE_PEDESTALS = [
  { x: 24, y: 40, w: 14, h: 14, kind: 'pedestal', sprite: 'pedestal', blocksLOS: false },
  { x: WORLD_W - 38, y: 40, w: 14, h: 14, kind: 'pedestal', sprite: 'pedestal', blocksLOS: false }
];
const BASE_BRAZIERS = [
  { x: 31, y: 43 },
  { x: WORLD_W - 31, y: 43 },
  { x: 24, y: 152 },
  { x: WORLD_W - 24, y: 152 }
];

const WLD_BACKSTAGE_RECOLOR = {
  '#6b183c': '#422e26',
  '#561331': '#34231d',
  '#8a224d': '#594035',
  '#3f1025': '#261915',
  '#2b0a19': '#1a110e'
};

function makePillar(x, y) {
  return { x, y, w: 16, h: 22, kind: 'pillar', sprite: 'pillar', blocksLOS: true };
}

export const ROOMS = {
  mainHall: {
    id: 'mainHall',
    name: 'MAIN HALL',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [
      makePillar(126, 50),
      makePillar(196, 132),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [152, 58],
      [178, 138],
      [248, 66],
      [248, 144]
    ],
    toys: []
  },
  orchestraPit: {
    id: 'orchestraPit',
    name: 'ORCHESTRA PIT',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [
      makePillar(116, 52),
      makePillar(204, 52),
      makePillar(116, 126),
      makePillar(204, 126),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [140, 62],
      [188, 62],
      [140, 136],
      [188, 136]
    ],
    toys: []
  },
  cloakroom: {
    id: 'cloakroom',
    name: 'CLOAKROOM',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    // 4 spaced 16x22 blocks with >= 36px navigable gaps so chasers never jam
    pillars: [
      makePillar(96, 86),
      makePillar(152, 50),
      makePillar(152, 126),
      makePillar(224, 86),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [122, 96],
      [176, 60],
      [176, 136],
      [248, 96]
    ],
    toys: []
  },
  trapRoom: {
    id: 'trapRoom',
    name: 'TRAP ROOM',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [
      makePillar(96, 126),
      makePillar(152, 48),
      makePillar(208, 126),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [122, 134],
      [178, 58],
      [234, 134],
      [250, 74]
    ],
    toys: [],
    recolor: WLD_BACKSTAGE_RECOLOR
  },
  propFoundry: {
    id: 'propFoundry',
    name: 'PROP FOUNDRY',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [
      makePillar(104, 86),
      makePillar(200, 86),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [130, 94],
      [226, 94],
      [252, 60],
      [252, 142]
    ],
    toys: [
      { kind: 'flashPot', x: 160, y: 56 },
      { kind: 'flashPot', x: 160, y: 148 }
    ],
    recolor: WLD_BACKSTAGE_RECOLOR
  },
  flyGallery: {
    id: 'flyGallery',
    name: 'FLY GALLERY',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [
      makePillar(96, 50),
      makePillar(208, 50),
      makePillar(152, 132),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [126, 60],
      [238, 60],
      [182, 142],
      [248, 110]
    ],
    toys: [
      { kind: 'sandbag', x: 128, y: 110 },
      { kind: 'sandbag', x: 192, y: 110 },
      { kind: 'sandbag', x: 160, y: 62 }
    ],
    recolor: WLD_BACKSTAGE_RECOLOR
  },
  promptCorner: {
    id: 'promptCorner',
    name: 'PROMPT CORNER',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [...BASE_PEDESTALS],
    braziers: BASE_BRAZIERS,
    perches: [],
    toys: [],
    marks: [
      [84, 62],
      [236, 62],
      [236, 142],
      [84, 142]
    ],
    recolor: WLD_BACKSTAGE_RECOLOR
  }
};

export let ARENA = ROOMS.mainHall;

export function setArena(roomId) {
  ARENA = ROOMS[roomId] || ROOMS.mainHall;
  return ARENA;
}

// Drops the standing pillars from the current room (the shared ROOMS layout is left alone)
export function clearPillars() {
  const gone = ARENA.pillars.filter((b) => b.kind === 'pillar');
  ARENA = { ...ARENA, pillars: ARENA.pillars.filter((b) => b.kind !== 'pillar') };
  return gone;
}
