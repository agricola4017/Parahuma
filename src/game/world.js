export const WORLD_W = 320;
export const WORLD_H = 192;

export const ARENA = {
  bounds: { x: 12, y: 30, w: WORLD_W - 24, h: WORLD_H - 40 },
  // 2 staggered mid-flank tarnished-brass pillars (keeps center velvet lane clear!) + 2 upper-corner pedestals
  pillars: [
    { x: 126, y: 50, w: 16, h: 22, kind: 'pillar' },
    { x: 196, y: 132, w: 16, h: 22, kind: 'pillar' },
    { x: 24, y: 40, w: 14, h: 14, kind: 'pedestal' },
    { x: WORLD_W - 38, y: 40, w: 14, h: 14, kind: 'pedestal' }
  ],
  carpet: { y: 82, h: 40 },
  braziers: [
    { x: 31, y: 43 },
    { x: WORLD_W - 31, y: 43 },
    { x: 24, y: 152 },
    { x: WORLD_W - 24, y: 152 }
  ]
};
