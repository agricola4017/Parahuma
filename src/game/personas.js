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
    spells: {
      q: { name: 'Pin Cushion', short: 'PIN', cost: 25, count: 3 },
      w: { name: 'Silk Garrote', short: 'YANK', cost: 25, range: 112, dmg: 5 },
      e: { name: 'Cross-Stitch', short: 'STITCH', cost: 50, dashDist: 58, dmg: 10 },
      r: { name: 'Grand Hemline', short: 'HEM!', cost: 75, radius: 52, dmg: 14 }
    }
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
    spells: {
      q: { name: 'House Chips', short: 'MINE', cost: 25, count: 2 },
      w: { name: 'Loaded Dice', short: 'DICE', cost: 25, speed: 175 },
      e: { name: 'Full House', short: 'DECK', cost: 50, count: 4 },
      r: { name: 'All-In Roulette', short: 'SPIN!', cost: 75, slugCount: 6 }
    }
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
    spells: {
      q: { name: 'Clap & Crush', short: 'CLAP', cost: 25, radius: 52, dmg: 7 },
      w: { name: 'Royal Decree', short: 'SLAM', cost: 25, radius: 54, dmg: 9 },
      e: { name: 'Bouncers Toss', short: 'YEET', cost: 50, grabRange: 50, throwSpeed: 280 },
      r: { name: 'Sovereign Barrage', short: 'FURY!', cost: 75, ticks: 4, dmg: 7 }
    }
  }
};
