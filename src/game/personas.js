export const PERSONA_ORDER = ['snip', 'rig', 'von'];

export const PERSONAS = {
  snip: {
    id: 'snip',
    name: 'SNIP',
    short: 'SN',
    role: 'WARDROBE',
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
      q: { name: 'Pin Cushion', short: 'PIN', cd: 4.0, count: 3 },
      w: { name: 'Silk Garrote', short: 'YANK', cd: 5.0, range: 112, dmg: 5 },
      e: { name: 'Cross-Stitch', short: 'STITCH', cd: 6.5, dashDist: 58, dmg: 10 },
      r: { name: 'Grand Hemline', short: 'HEM!', encoreCost: 100, radius: 52, dmg: 14 }
    }
  },
  rig: {
    id: 'rig',
    name: 'RIG',
    short: 'RG',
    role: 'BOX OFFICE',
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
      q: { name: 'House Chips', short: 'MINE', cd: 4.0, count: 2 },
      w: { name: 'Loaded Dice', short: 'DICE', cd: 5.0, speed: 175 },
      e: { name: 'Double or Nothing', short: 'STAKE', cd: 6.5, maxStake: 3, dur: 1.5 },
      r: { name: 'All-In Roulette', short: 'SPIN!', encoreCost: 100, slugCount: 6 }
    }
  },
  von: {
    id: 'von',
    name: 'VON',
    short: 'VN',
    role: 'ROYAL BOX',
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
      q: { name: 'Clap & Crush', short: 'CLAP', cd: 3.5, radius: 52, dmg: 7 },
      w: { name: 'Royal Decree', short: 'SLAM', cd: 5.0, radius: 54, dmg: 9 },
      e: { name: 'Dismissed', short: 'DISMISS', cd: 6.0, grabRange: 50, throwSpeed: 280, boomRange: 90 },
      r: { name: 'Sovereign Barrage', short: 'FURY!', encoreCost: 100, ticks: 4, dmg: 7 }
    }
  }
};
