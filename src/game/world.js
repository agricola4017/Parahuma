// canvas below the floor, so the ability bar never covers the arena
export const HUD_BAND = 20;
export const WORLD_W = 500;
export const WORLD_H = 300;

// Layouts are written for the old 376x186 floor; these put a point in the same spot on this one.
export const mx = (x) => Math.round(12 + (x - 12) * (WORLD_W - 24) / 376);
export const my = (y) => Math.round(44 + (y - 44) * (WORLD_H - 54) / 186);

// the floor starts below the top HUD panels, so nothing can walk under them
const BASE_BOUNDS = { x: 12, y: 44, w: WORLD_W - 24, h: WORLD_H - 54 };
const BASE_CARPET = { y: my(105), h: 50 };
const BASE_PEDESTALS = [
  { x: 24, y: 40, w: 14, h: 14, kind: 'pedestal', sprite: 'pedestal', blocksLOS: false },
  { x: WORLD_W - 38, y: 40, w: 14, h: 14, kind: 'pedestal', sprite: 'pedestal', blocksLOS: false }
];
const BASE_BRAZIERS = [
  { x: 31, y: 43 },
  { x: WORLD_W - 31, y: 43 },
  { x: 24, y: WORLD_H - 40 },
  { x: WORLD_W - 24, y: WORLD_H - 40 }
];

function makePillar(x, y) {
  return { x, y, w: 16, h: 22, kind: 'pillar', sprite: 'pillar', blocksLOS: true };
}

export const ROOMS = {
  mainHall: {
    id: 'mainHall',
    name: 'MAIN HALL',
    theme: 'theatre',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [
      makePillar(157, 56),
      makePillar(246, 164),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [190, 67],
      [223, 172],
      [312, 77],
      [312, 180]
    ],
    toys: []
  },
  orchestraPit: {
    id: 'orchestraPit',
    name: 'ORCHESTRA PIT',
    theme: 'theatre',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [
      makePillar(144, 59),
      makePillar(256, 59),
      makePillar(144, 156),
      makePillar(256, 156),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [175, 72],
      [236, 72],
      [175, 169],
      [236, 169]
    ],
    toys: []
  },
  cloakroom: {
    id: 'cloakroom',
    name: 'CLOAKROOM',
    theme: 'theatre',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    // 4 spaced 16x22 blocks with >= 36px navigable gaps so chasers never jam
    pillars: [
      makePillar(119, 104),
      makePillar(190, 56),
      makePillar(190, 156),
      makePillar(281, 104),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [152, 117],
      [220, 69],
      [220, 169],
      [312, 117]
    ],
    toys: []
  },
  trapRoom: {
    id: 'trapRoom',
    name: 'TRAP ROOM',
    theme: 'backstage',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [
      makePillar(119, 156),
      makePillar(190, 54),
      makePillar(261, 156),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [152, 167],
      [223, 67],
      [294, 167],
      [314, 88]
    ],
    toys: []
  },
  propFoundry: {
    id: 'propFoundry',
    name: 'PROP FOUNDRY',
    theme: 'backstage',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [
      makePillar(129, 104),
      makePillar(251, 104),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [162, 114],
      [284, 114],
      [317, 69],
      [317, 177]
    ],
    toys: [
      { kind: 'flashPot', x: 200, y: 64 },
      { kind: 'flashPot', x: 200, y: 185 }
    ]
  },
  flyGallery: {
    id: 'flyGallery',
    name: 'FLY GALLERY',
    theme: 'backstage',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [
      makePillar(119, 56),
      makePillar(261, 56),
      makePillar(190, 164),
      ...BASE_PEDESTALS
    ],
    braziers: BASE_BRAZIERS,
    perches: [
      [157, 69],
      [299, 69],
      [228, 177],
      [312, 135]
    ],
    toys: [
      { kind: 'sandbag', x: 159, y: 135 },
      { kind: 'sandbag', x: 241, y: 135 },
      { kind: 'sandbag', x: 200, y: 72 }
    ]
  },
  promptCorner: {
    id: 'promptCorner',
    name: 'PROMPT CORNER',
    theme: 'backstage',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [...BASE_PEDESTALS],
    braziers: BASE_BRAZIERS,
    perches: [],
    toys: [],
    marks: [
      [103, 72],
      [297, 72],
      [297, 177],
      [103, 177]
    ]
  },
  // the Playwright's stage: nothing to hide behind, nothing in the way of a gap
  writersStudy: {
    id: 'writersStudy',
    name: 'THE STUDY',
    theme: 'theatre',
    bounds: BASE_BOUNDS,
    carpet: BASE_CARPET,
    pillars: [],
    braziers: BASE_BRAZIERS,
    perches: [],
    toys: []
  }
};

// spread each room's furniture over the floor (braziers and pedestals already follow the walls)
for (const room of Object.values(ROOMS)) {
  for (const b of room.pillars) if (b.kind === 'pillar') { b.x = mx(b.x + b.w / 2) - b.w / 2; b.y = my(b.y + b.h / 2) - b.h / 2; }
  room.perches = room.perches.map(([x, y]) => [mx(x), my(y)]);
  for (const t of room.toys) { t.x = mx(t.x); t.y = my(t.y); }
}

export let ARENA = ROOMS.mainHall;

export function setArena(roomId) {
  ARENA = ROOMS[roomId] || ROOMS.mainHall;
  return ARENA;
}

export function restoreArena(arena) {
  ARENA = arena;
}

// Drops the standing pillars from the current room (the shared ROOMS layout is left alone)
export function clearPillars() {
  const gone = ARENA.pillars.filter((b) => b.kind === 'pillar');
  ARENA = { ...ARENA, pillars: ARENA.pillars.filter((b) => b.kind !== 'pillar') };
  return gone;
}

// Cover the Playwright raises mid-fight. It blocks shots from both sides.
export function raiseBlocks(spots) {
  ARENA = { ...ARENA, pillars: [...ARENA.pillars.filter((b) => !b.raised), ...spots.map(([x, y]) => ({ ...makePillar(x - 8, y - 11), raised: true }))] };
}

export function dropBlocks() {
  if (ARENA.pillars.some((b) => b.raised)) ARENA = { ...ARENA, pillars: ARENA.pillars.filter((b) => !b.raised) };
}
