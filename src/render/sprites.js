import { PAL } from './palette.js';
import { makeOutlinedSprite, makeWhiteFlashSprite, pxEllipse, pxLine, pxRect, pxTri } from './pixels.js';

function drawPersonaBase(s, cfg) {
  // Boots
  pxRect(s, 8, 22, 4, 4, PAL.ink);
  pxRect(s, 14, 22, 4, 4, PAL.ink);
  pxRect(s, 9, 25, 3, 1, cfg.trim);
  pxRect(s, 15, 25, 3, 1, cfg.trim);

  // Coat tails flaring out
  pxTri(s, 6, 15, 2, 23, 11, 21, cfg.coatDark);
  pxTri(s, 19, 15, 24, 23, 15, 21, cfg.coatDark);

  // Coat body
  pxRect(s, 7, 12, 12, 10, cfg.coat);
  pxRect(s, 8, 13, 4, 8, cfg.coatHi);
  pxRect(s, 15, 13, 3, 8, cfg.coatDark);
  pxRect(s, 11, 13, 4, 8, cfg.trim);
  pxRect(s, 12, 14, 2, 6, cfg.coatDark);
  pxRect(s, 12, 15, 2, 1, cfg.trim);
  pxRect(s, 12, 18, 2, 1, cfg.trim);

  // High collar
  pxTri(s, 5, 10, 8, 15, 11, 12, cfg.coatHi);
  pxTri(s, 21, 10, 18, 15, 15, 12, cfg.coatDark);

  // Scarf / cravat
  pxRect(s, 9, 12, 8, 3, cfg.scarf);
  pxRect(s, 3, 13, 7, 3, cfg.scarf);
  pxRect(s, 1, 15, 4, 2, cfg.scarfDark);

  // Head
  pxEllipse(s, 13, 8, 5, 4, PAL.parchment);
  pxRect(s, 8, 9, 2, 3, PAL.parchmentSh);

  // Hair & dramatic bangs
  pxEllipse(s, 13, 5, 6, 3, cfg.hair);
  pxTri(s, 7, 5, 5, 9, 9, 7, cfg.hair);
  pxTri(s, 19, 5, 21, 9, 17, 7, cfg.hairSh);
  pxTri(s, 9, 4, 12, 1, 14, 4, cfg.hair);
  pxTri(s, 14, 4, 18, 1, 18, 5, cfg.hairSh);

  // Optional hat or horns
  if (cfg.style === 'von') {
    pxTri(s, 7, 5, 4, 0, 10, 4, PAL.brass);
    pxTri(s, 19, 5, 22, 0, 16, 4, PAL.brassDark);
    pxRect(s, 5, 1, 1, 2, '#ffffff');
  } else if (cfg.style === 'rig') {
    // Crooked casino brimmed hat
    pxRect(s, 6, 3, 14, 2, PAL.ink);
    pxRect(s, 8, 0, 10, 4, PAL.charcoal);
    pxRect(s, 8, 2, 10, 1, PAL.mint);
    pxRect(s, 14, 1, 2, 1, PAL.brass);
  } else {
    // SNIP jagged asymmetric shear-pins & side monocle ribbon
    pxLine(s, 7, 2, 14, 6, PAL.magenta, 1);
    pxRect(s, 6, 1, 2, 2, PAL.brassLight);
    pxTri(s, 17, 4, 21, 1, 19, 6, PAL.magenta);
  }

  // Expressive glowing eyes + smug grin
  pxRect(s, 10, 8, 3, 3, PAL.ink);
  pxRect(s, 14, 8, 3, 3, PAL.ink);
  pxRect(s, 11, 9, 2, 2, cfg.eye);
  pxRect(s, 15, 9, 2, 2, cfg.eye);
  pxRect(s, 11, 9, 1, 1, '#ffffff');
  pxRect(s, 15, 9, 1, 1, '#ffffff');
  pxLine(s, 11, 11, 15, 10, PAL.ink);
}

function buildPortraitCanvas(cfg) {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const s = c.getContext('2d');
  s.imageSmoothingEnabled = false;
  pxRect(s, 0, 0, 24, 24, PAL.hudBg);
  pxTri(s, 0, 0, 24, 0, 0, 19, cfg.coatDark);
  pxLine(s, 0, 19, 24, 0, cfg.accent, 1);
  pxRect(s, 2, 17, 20, 7, cfg.coat);
  pxTri(s, 2, 14, 7, 20, 9, 17, cfg.coatHi);
  pxTri(s, 22, 14, 17, 20, 15, 17, cfg.coatDark);
  pxRect(s, 7, 19, 10, 5, cfg.scarf);
  pxEllipse(s, 12, 11, 6, 6, PAL.parchment);
  pxRect(s, 6, 12, 2, 4, PAL.parchmentSh);
  pxEllipse(s, 12, 6, 7, 3, cfg.hair);
  pxTri(s, 5, 6, 4, 13, 7, 10, cfg.hair);
  pxTri(s, 19, 6, 20, 13, 17, 10, cfg.hairSh);
  if (cfg.style === 'von') {
    pxTri(s, 5, 6, 2, 1, 8, 5, PAL.brass);
    pxTri(s, 19, 6, 22, 1, 16, 5, PAL.brassDark);
  } else if (cfg.style === 'rig') {
    pxRect(s, 4, 4, 16, 2, PAL.ink);
    pxRect(s, 7, 0, 10, 4, PAL.charcoal);
    pxRect(s, 7, 3, 10, 1, PAL.mint);
  } else {
    pxLine(s, 5, 2, 15, 7, PAL.magenta, 1);
    pxRect(s, 4, 1, 2, 2, PAL.brassLight);
  }
  pxRect(s, 7, 10, 4, 3, PAL.ink);
  pxRect(s, 13, 10, 4, 3, PAL.ink);
  pxRect(s, 8, 11, 3, 2, cfg.eye);
  pxRect(s, 14, 11, 3, 2, cfg.eye);
  pxRect(s, 8, 11, 1, 1, '#ffffff');
  pxRect(s, 14, 11, 1, 1, '#ffffff');
  pxLine(s, 9, 15, 15, 14, PAL.ink);
  return c;
}

export function createSpriteBank() {
  const personaCfgs = {
    snip: {
      style: 'snip', accent: PAL.magenta,
      hair: PAL.parchment, hairSh: PAL.parchmentSh,
      coat: PAL.carpetMain, coatHi: PAL.magenta, coatDark: PAL.carpetOuter,
      trim: PAL.parchment, scarf: PAL.ink, scarfDark: PAL.plumDark, eye: PAL.magenta
    },
    rig: {
      style: 'rig', accent: PAL.mint,
      hair: PAL.charcoal, hairSh: PAL.ink,
      coat: '#1c3b38', coatHi: PAL.mintDark, coatDark: '#102221',
      trim: PAL.brass, scarf: PAL.vermilion, scarfDark: PAL.vermilionDark, eye: PAL.mint
    },
    von: {
      style: 'von', accent: PAL.brass,
      hair: PAL.parchment, hairSh: PAL.parchmentSh,
      coat: PAL.plum, coatHi: PAL.plumLight, coatDark: PAL.plumDark,
      trim: PAL.brass, scarf: PAL.magenta, scarfDark: PAL.magentaDark, eye: PAL.brassLight
    }
  };

  const heroes = {};
  const portraits = {};
  for (const key of Object.keys(personaCfgs)) {
    const cfg = personaCfgs[key];
    heroes[key] = makeOutlinedSprite(26, 28, (s) => drawPersonaBase(s, cfg), PAL.ink);
    portraits[key] = buildPortraitCanvas(cfg);
  }

  const gauntlet = makeOutlinedSprite(16, 13, (s) => {
    pxRect(s, 1, 3, 4, 7, PAL.brassDark);
    pxRect(s, 2, 2, 3, 9, PAL.brass);
    pxRect(s, 2, 5, 2, 3, PAL.vermilion);
    pxRect(s, 5, 2, 9, 9, PAL.charcoal);
    pxRect(s, 6, 2, 7, 3, PAL.charcoalLight);
    for (let i = 0; i < 3; i++) {
      pxRect(s, 12, 2 + i * 3, 3, 2, PAL.brass);
      pxRect(s, 13, 2 + i * 3, 1, 1, PAL.parchment);
    }
    pxRect(s, 7, 10, 5, 2, PAL.brassDark);
  }, PAL.ink);

  const needle = makeOutlinedSprite(13, 6, (s) => {
    pxTri(s, 2, 3, 11, 3, 5, 1, PAL.parchment);
    pxTri(s, 2, 3, 11, 3, 5, 5, PAL.magenta);
    pxRect(s, 1, 2, 2, 2, PAL.brass);
    pxRect(s, 9, 3, 2, 1, '#ffffff');
  }, PAL.ink);

  const trap = makeOutlinedSprite(14, 10, (s) => {
    pxEllipse(s, 7, 5, 5, 3, PAL.charcoal);
    pxEllipse(s, 7, 5, 3, 2, PAL.mintDark);
    pxRect(s, 6, 4, 2, 2, PAL.brassLight);
    pxRect(s, 2, 5, 1, 1, PAL.brass);
    pxRect(s, 11, 5, 1, 1, PAL.brass);
  }, PAL.ink);

  const dummy = makeOutlinedSprite(18, 22, (s) => {
    pxRect(s, 7, 16, 4, 4, PAL.brassDark);
    pxRect(s, 4, 19, 10, 2, PAL.charcoalLight);
    pxRect(s, 3, 7, 12, 3, PAL.brassDark);
    pxEllipse(s, 9, 11, 5, 5, PAL.parchmentSh);
    pxEllipse(s, 9, 10, 4, 4, PAL.parchment);
    // Painted target bullseye
    pxRect(s, 7, 9, 4, 4, PAL.carpetMain);
    pxRect(s, 8, 10, 2, 2, PAL.brassLight);
    // Stitched sack head
    pxEllipse(s, 9, 4, 3, 3, PAL.parchmentSh);
    pxRect(s, 8, 3, 1, 1, PAL.ink);
    pxRect(s, 10, 3, 1, 1, PAL.ink);
  }, PAL.ink);

  const turretDummy = makeOutlinedSprite(18, 20, (s) => {
    pxRect(s, 4, 14, 10, 4, PAL.charcoal);
    pxRect(s, 5, 6, 8, 9, PAL.brassDark);
    pxRect(s, 6, 7, 6, 6, PAL.brass);
    pxRect(s, 2, 8, 6, 3, PAL.charcoalLight);
    pxRect(s, 7, 3, 4, 4, PAL.vermilion);
    pxRect(s, 8, 4, 2, 2, PAL.brassLight);
  }, PAL.ink);

  const imp = makeOutlinedSprite(18, 20, (s) => {
    pxRect(s, 5, 15, 3, 3, PAL.vermilionDark);
    pxRect(s, 10, 15, 3, 3, PAL.vermilionDark);
    pxTri(s, 3, 8, 1, 4, 5, 12, PAL.plumDark);
    pxTri(s, 15, 8, 17, 4, 13, 12, PAL.plumDark);
    pxEllipse(s, 9, 11, 5, 5, PAL.vermilion);
    pxRect(s, 9, 10, 5, 5, PAL.vermilionDark);
    pxTri(s, 4, 6, 2, 1, 7, 5, PAL.brass);
    pxTri(s, 14, 6, 16, 1, 11, 5, PAL.brassDark);
    pxRect(s, 6, 8, 2, 3, '#ffffff');
    pxRect(s, 10, 8, 2, 3, '#ffffff');
    pxRect(s, 7, 9, 1, 1, PAL.ink);
    pxRect(s, 10, 9, 1, 1, PAL.ink);
    pxRect(s, 7, 12, 4, 2, PAL.ink);
  }, PAL.ink);

  const turret = makeOutlinedSprite(18, 18, (s) => {
    pxRect(s, 5, 12, 8, 4, PAL.charcoal);
    pxEllipse(s, 9, 8, 6, 5, PAL.plum);
    pxEllipse(s, 9, 7, 4, 3, PAL.plumLight);
    pxRect(s, 6, 7, 6, 3, PAL.ink);
    pxRect(s, 7, 8, 4, 1, PAL.magenta);
    pxRect(s, 7, 2, 4, 2, PAL.brass);
  }, PAL.ink);

  const brute = makeOutlinedSprite(24, 24, (s) => {
    pxRect(s, 6, 18, 4, 4, PAL.charcoal);
    pxRect(s, 14, 18, 4, 4, PAL.charcoal);
    pxRect(s, 4, 7, 16, 12, PAL.charcoal);
    pxRect(s, 5, 8, 14, 4, PAL.charcoalLight);
    pxRect(s, 7, 10, 10, 6, PAL.vermilionDark);
    pxRect(s, 9, 11, 6, 4, PAL.brass);
    // Horned iron helm
    pxEllipse(s, 12, 6, 5, 4, PAL.brassDark);
    pxTri(s, 6, 5, 2, 1, 8, 4, PAL.parchment);
    pxTri(s, 18, 5, 22, 1, 16, 4, PAL.parchmentSh);
    pxRect(s, 9, 5, 2, 2, PAL.vermilion);
    pxRect(s, 13, 5, 2, 2, PAL.vermilion);
  }, PAL.ink);

  const enemies = { dummy, turretDummy, imp, turret, brute };
  const enemyFlash = {};
  for (const key of Object.keys(enemies)) enemyFlash[key] = makeWhiteFlashSprite(enemies[key]);
  const heroFlash = {};
  for (const key of Object.keys(heroes)) heroFlash[key] = makeWhiteFlashSprite(heroes[key]);

  return { heroes, heroFlash, portraits, gauntlet, needle, trap, enemies, enemyFlash };
}
