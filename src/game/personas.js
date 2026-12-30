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
    dash: { name: 'Silk Blink', speed: 200, duration: 0.14, passDmg: 3 },
    primary: {
      name: 'Shear Slash',
      style: 'Heavy: tap for a quick cut, hold to charge a huge one that tears guards. Dash to cancel.',
      windup: 0.12,
      chargeTime: 0.55,
      cooldown: 0.42,
      finisherCooldown: 0.65,
      damages: [12, 12, 20],
      radii: [29, 29, 36],
      halfSpreads: [1.22, 1.22, 1.55],
      knockback: [80, 85, 190],
      stepWindow: 0.95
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
    dash: { name: 'Card-Slide', speed: 165, duration: 0.19, shootWhileSliding: true },
    primary: {
      name: 'Hanging Slug',
      style: '8 rounds: tap for a short Hanging Slug, or hold to take aim (let go while the marker is in the gold stretch for a piercing ACE shot that reflects red shots). Active reload with X or a Wall-Kick.',
      cooldown: 0.5,
      slugDmg: 13,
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
    dash: { name: 'Brimstone Rush', speed: 165, duration: 0.16, forceDash: true, ramDmg: 6 },
    primary: {
      name: 'Haunted Fist',
      style: 'Spam and set up: jab, jab, HAYMAKER. The haymaker launches and dazes, ready for a partner.',
      cooldown: 0.11,
      finisherCooldown: 0.22,
      damages: [3, 3, 7],
      radii: [25, 25, 31],
      halfSpreads: [1.1, 1.1, 1.3],
      knockback: [22, 26, 200],
      stepWindow: 0.55
    },
    spells: {
      q: { name: 'Clap & Crush', short: 'CLAP', cd: 3.5, radius: 52, dmg: 7 },
      w: { name: 'Royal Decree', short: 'SLAM', cd: 5.0, radius: 54, dmg: 9, leapDist: 52, crackLen: 88 },
      e: { name: 'Dismissed', short: 'DISMISS', cd: 6.0, grabRange: 50, throwSpeed: 280, boomRange: 90 },
      r: { name: 'Sovereign Barrage', short: 'FURY!', encoreCost: 100, ticks: 14, dmg: 6 }
    }
  }
};
