export const PERSONA_ORDER = ['snip', 'rig', 'von'];

export const PERSONAS = {
  snip: {
    id: 'snip',
    name: 'SNIP',
    short: 'SN',
    role: 'COUTURIER',
    moveSpeed: 90,
    accent: '#ff3d9a',
    accentAlt: '#f2e5c6',
    secondary: '#d49b35',
    dash: { name: 'Silk Blink', speed: 265, duration: 0.14, passDmg: 3 },
    primary: {
      name: 'Shear Slash',
      cooldown: 0.2,
      finisherCooldown: 0.3,
      damages: [5, 5, 8],
      radii: [24, 24, 29],
      halfSpreads: [1.18, 1.18, 1.48],
      knockback: [48, 52, 118],
      stepWindow: 0.56
    },
    spell1: { name: 'Pin Cushion', cost: 25, count: 3 },
    spell2: { name: 'Cross-Stitch', cost: 50, dashDist: 56, dmg: 10 }
  },
  rig: {
    id: 'rig',
    name: 'RIG',
    short: 'RG',
    role: 'CROUPIER',
    moveSpeed: 84,
    accent: '#5ee0a8',
    accentAlt: '#dfa43a',
    secondary: '#ff3d9a',
    dash: { name: 'Card-Slide', speed: 218, duration: 0.19, shootWhileSliding: true },
    primary: {
      name: 'Hanging Slug',
      cooldown: 0.26,
      slugDmg: 6,
      cardDmg: 4,
      cardRange: 25
    },
    spell1: { name: 'House Chips', cost: 25, count: 2 },
    spell2: { name: 'Full House', cost: 50, count: 4 }
  },
  von: {
    id: 'von',
    name: 'VON',
    short: 'VN',
    role: 'ARISTOCRAT',
    moveSpeed: 76,
    accent: '#dfa43a',
    accentAlt: '#9d5cff',
    secondary: '#e8432e',
    dash: { name: 'Brimstone Rush', speed: 218, duration: 0.16, forceDash: true, ramDmg: 6 },
    primary: {
      name: 'Haunted Fist',
      cooldown: 0.3,
      finisherCooldown: 0.38,
      damages: [8, 11],
      radii: [26, 30],
      halfSpreads: [1.1, 1.28],
      knockback: [155, 225],
      stepWindow: 0.68
    },
    spell1: { name: 'Clap & Crush', cost: 25, radius: 52, dmg: 7 },
    spell2: { name: 'Bouncers Toss', cost: 50, grabRange: 48, throwSpeed: 280 }
  }
};
