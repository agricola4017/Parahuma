import { ARENA } from '../game/world.js';
import { PAL } from './palette.js';
import { makeOutlinedSprite, makeWhiteFlashSprite, pxEllipse, pxLine, pxRect, pxTri } from './pixels.js';
import { createEnvironmentAssets } from './assets/environment.js';
import { createCharacterAssets } from './assets/characters.js';
import { createAbilityAssets } from './assets/abilities.js';
import { createFractureAssets } from './assets/fracture.js';

export function createSpriteBank() {
  const envCache = Object.create(null);
  function getEnv(arena) {
    const key = arena.id || 'default';
    if (!envCache[key]) envCache[key] = createEnvironmentAssets(arena);
    return envCache[key];
  }
  const env = getEnv(ARENA);
  const chars = createCharacterAssets();
  const abilities = createAbilityAssets();
  const fracture = createFractureAssets();

  // Intentionally keep enemies as simple low-quality placeholders while we design them
  const dummy = makeOutlinedSprite(18, 22, (s) => {
    pxRect(s, 7, 16, 4, 4, PAL.brassDark);
    pxRect(s, 4, 19, 10, 2, PAL.charcoalLight);
    pxRect(s, 3, 7, 12, 3, PAL.brassDark);
    pxEllipse(s, 9, 11, 5, 5, PAL.parchmentSh);
    pxEllipse(s, 9, 10, 4, 4, PAL.parchment);
    pxRect(s, 7, 9, 4, 4, PAL.carpetMain);
    pxRect(s, 8, 10, 2, 2, PAL.brassLight);
    pxEllipse(s, 9, 4, 3, 3, PAL.parchmentSh);
    pxRect(s, 8, 3, 1, 1, PAL.ink);
    pxRect(s, 10, 3, 1, 1, PAL.ink);
  }, PAL.ink);

  const turretDummy = makeOutlinedSprite(18, 20, (s) => {
    pxRect(s, 4, 14, 10, 4, PAL.charcoal);
    pxRect(s, 5, 6, 8, 9, PAL.brassDark);
    pxRect(s, 6, 7, 6, 6, PAL.brass);
    pxRect(s, 2, 8, 6, 3, PAL.charcoalLight);
    pxRect(s, 7, 3, 4, 4, PAL.brassDeep);
    pxRect(s, 8, 4, 2, 2, PAL.parchment);
  }, PAL.ink);

  const imp = makeOutlinedSprite(18, 20, (s) => {
    pxRect(s, 5, 15, 3, 3, PAL.charcoal);
    pxRect(s, 10, 15, 3, 3, PAL.charcoal);
    pxTri(s, 3, 8, 1, 4, 5, 12, PAL.charcoal);
    pxTri(s, 15, 8, 17, 4, 13, 12, PAL.charcoal);
    pxEllipse(s, 9, 11, 5, 5, PAL.charcoalLight);
    pxRect(s, 9, 10, 5, 5, PAL.charcoal);
    pxTri(s, 4, 6, 2, 1, 7, 5, PAL.brassDark);
    pxTri(s, 14, 6, 16, 1, 11, 5, PAL.brassDeep);
    // Parchment mask & dull brass buttons
    pxEllipse(s, 9, 8, 4, 3, PAL.parchmentSh);
    pxEllipse(s, 8, 8, 3, 2, PAL.parchment);
    pxRect(s, 6, 7, 2, 2, PAL.ink);
    pxRect(s, 10, 7, 2, 2, PAL.ink);
    pxRect(s, 7, 10, 4, 1, PAL.ink);
    pxRect(s, 8, 12, 2, 1, PAL.brassDark);
    pxRect(s, 8, 14, 2, 1, PAL.brassDeep);
  }, PAL.ink);

  const turret = makeOutlinedSprite(18, 18, (s) => {
    pxRect(s, 5, 12, 8, 4, PAL.charcoal);
    pxEllipse(s, 9, 8, 6, 5, PAL.charcoalLight);
    pxEllipse(s, 9, 7, 4, 3, PAL.parchmentSh);
    pxRect(s, 6, 7, 6, 3, PAL.ink);
    pxRect(s, 7, 8, 4, 1, PAL.parchment);
    pxRect(s, 7, 2, 4, 2, PAL.brassDark);
  }, PAL.ink);

  const brute = makeOutlinedSprite(24, 24, (s) => {
    pxRect(s, 6, 18, 4, 4, PAL.charcoal);
    pxRect(s, 14, 18, 4, 4, PAL.charcoal);
    pxRect(s, 4, 7, 16, 12, PAL.charcoal);
    pxRect(s, 5, 8, 14, 4, PAL.charcoalLight);
    pxRect(s, 7, 10, 10, 6, PAL.brassDeep);
    pxRect(s, 9, 11, 6, 4, PAL.brass);
    pxEllipse(s, 12, 6, 5, 4, PAL.brassDark);
    pxTri(s, 6, 5, 2, 1, 8, 4, PAL.parchment);
    pxTri(s, 18, 5, 22, 1, 16, 4, PAL.parchmentSh);
    pxRect(s, 9, 5, 2, 2, PAL.parchment);
    pxRect(s, 13, 5, 2, 2, PAL.parchment);
  }, PAL.ink);

  const heckler = makeOutlinedSprite(18, 20, (s) => {
    pxRect(s, 4, 13, 10, 5, PAL.charcoal);
    pxEllipse(s, 9, 9, 6, 5, PAL.charcoalLight);
    pxEllipse(s, 9, 10, 5, 4, PAL.brassDeep);
    pxRect(s, 6, 7, 6, 3, PAL.ink);
    pxRect(s, 7, 8, 2, 1, PAL.parchment);
    pxRect(s, 10, 8, 2, 1, PAL.parchment);
    pxRect(s, 5, 2, 8, 3, PAL.charcoalLight);
    pxRect(s, 7, 4, 4, 1, PAL.brass);
  }, PAL.ink);

  const usher = makeOutlinedSprite(20, 22, (s) => {
    pxRect(s, 5, 16, 4, 4, PAL.charcoal);
    pxRect(s, 11, 16, 4, 4, PAL.charcoal);
    pxRect(s, 4, 6, 12, 11, PAL.charcoalLight);
    pxRect(s, 4, 11, 12, 6, PAL.charcoal);
    pxRect(s, 6, 7, 8, 3, PAL.brassDark);
    pxRect(s, 9, 10, 2, 4, PAL.brassDark);
    pxEllipse(s, 10, 4, 4, 3, PAL.parchmentSh);
    pxEllipse(s, 9, 4, 3, 2, PAL.parchment);
    pxRect(s, 8, 3, 2, 1, PAL.ink);
    pxRect(s, 11, 3, 2, 1, PAL.ink);
  }, PAL.ink);

  const prompter = makeOutlinedSprite(18, 20, (s) => {
    pxRect(s, 5, 13, 8, 5, PAL.charcoal);
    pxEllipse(s, 9, 9, 5, 5, PAL.charcoalLight);
    pxEllipse(s, 9, 8, 4, 3, PAL.parchmentSh);
    pxRect(s, 6, 6, 6, 4, PAL.ink);
    pxRect(s, 7, 7, 4, 2, PAL.brassDark);
    pxRect(s, 7, 2, 4, 2, PAL.parchment);
  }, PAL.ink);

  const clerk = makeOutlinedSprite(18, 20, (s) => {
    pxRect(s, 6, 15, 2, 3, PAL.charcoal);
    pxRect(s, 10, 15, 2, 3, PAL.charcoal);
    pxRect(s, 5, 9, 8, 7, PAL.charcoal);
    pxRect(s, 6, 10, 6, 4, PAL.charcoalLight);
    pxRect(s, 8, 9, 2, 2, PAL.parchment);
    pxRect(s, 8, 12, 1, 2, PAL.brassDark);
    pxRect(s, 10, 11, 2, 2, PAL.brass);
    pxEllipse(s, 9, 6, 3, 3, PAL.parchmentSh);
    pxEllipse(s, 8, 6, 2, 2, PAL.parchment);
    pxRect(s, 7, 6, 1, 1, PAL.ink);
    pxRect(s, 10, 5, 3, 3, PAL.brassDark);
    pxRect(s, 11, 6, 1, 1, PAL.parchment);
    pxRect(s, 6, 1, 6, 2, PAL.brassDeep);
    pxRect(s, 5, 2, 8, 2, PAL.brassDark);
    pxRect(s, 4, 3, 10, 1, PAL.brass);
  }, PAL.ink);

  const curtainPuller = makeOutlinedSprite(18, 20, (s) => {
    pxRect(s, 6, 14, 2, 4, PAL.charcoal);
    pxRect(s, 10, 14, 2, 4, PAL.charcoal);
    pxRect(s, 5, 6, 8, 9, PAL.charcoal);
    pxRect(s, 6, 7, 6, 4, PAL.charcoalLight);
    pxRect(s, 5, 12, 8, 1, PAL.brassDeep);
    pxRect(s, 8, 12, 2, 1, PAL.brassDark);
    pxRect(s, 3, 9, 2, 2, PAL.charcoal);
    pxRect(s, 13, 7, 2, 3, PAL.charcoal);
    pxRect(s, 3, 11, 2, 2, PAL.parchment);
    pxRect(s, 3, 12, 2, 1, PAL.parchmentSh);
    pxRect(s, 13, 10, 2, 2, PAL.parchment);
    pxRect(s, 13, 11, 2, 1, PAL.parchmentSh);
    pxEllipse(s, 9, 4, 3, 2, PAL.parchmentSh);
    pxRect(s, 7, 4, 1, 1, PAL.ink);
    pxRect(s, 10, 4, 1, 1, PAL.ink);
    pxRect(s, 6, 1, 6, 2, PAL.charcoalLight);
    pxRect(s, 5, 2, 8, 1, PAL.charcoal);
    pxEllipse(s, 4, 7, 2, 2, PAL.brassDark);
    pxRect(s, 3, 6, 2, 1, PAL.brass);
    pxRect(s, 4, 8, 1, 2, PAL.brassDeep);
    pxRect(s, 6, 8, 2, 1, PAL.brassDark);
    pxRect(s, 8, 9, 2, 1, PAL.brassDark);
    pxRect(s, 10, 10, 1, 1, PAL.brassDeep);
  }, PAL.ink);

  const choreographer = makeOutlinedSprite(20, 22, (s) => {
    pxLine(s, 3, 14, 17, 2, PAL.brassDark, 1);
    pxRect(s, 17, 2, 1, 1, PAL.brass);
    pxRect(s, 4, 12, 3, 1, PAL.brass);
    pxLine(s, 3, 2, 17, 14, PAL.brassDeep, 1);
    pxRect(s, 17, 14, 1, 1, PAL.brassDark);
    pxRect(s, 14, 12, 2, 1, PAL.brass);
    pxRect(s, 7, 16, 2, 4, PAL.charcoal);
    pxRect(s, 11, 16, 2, 4, PAL.charcoal);
    pxRect(s, 6, 7, 8, 8, PAL.charcoal);
    pxRect(s, 5, 13, 3, 3, PAL.charcoal);
    pxRect(s, 12, 13, 3, 3, PAL.charcoal);
    pxRect(s, 6, 7, 3, 4, PAL.charcoalLight);
    pxRect(s, 11, 7, 3, 4, PAL.charcoalLight);
    pxRect(s, 9, 7, 2, 4, PAL.parchment);
    pxRect(s, 8, 8, 4, 1, PAL.parchmentSh);
    pxRect(s, 9, 8, 1, 1, PAL.brass);
    pxEllipse(s, 10, 4, 3, 3, PAL.charcoalLight);
    pxRect(s, 7, 3, 6, 3, PAL.parchment);
    pxRect(s, 7, 5, 6, 1, PAL.parchmentSh);
    pxRect(s, 8, 4, 1, 1, PAL.ink);
    pxRect(s, 11, 4, 1, 1, PAL.ink);
  }, PAL.ink);

  const enemies = {
    dummy, turretDummy, imp, understudy: imp, ticketTaker: imp, turret,
    heckler, usher, prompter, brute, clerk, curtainPuller, choreographer
  };
  const enemyFlash = {};
  for (const key of Object.keys(enemies)) enemyFlash[key] = makeWhiteFlashSprite(enemies[key]);

  // Back-compat static hero frame map (e.g. legacy references)
  const heroes = {
    snip: chars.personas.snip.anims.idle[0],
    rig: chars.personas.rig.anims.idle[0],
    von: chars.personas.von.anims.idle[0]
  };

  function getPlayerFrame(personaId, animState, animTime) {
    if (animState === 'shift') {
      const poses = fracture.shiftPoses[personaId] || fracture.shiftPoses.von;
      return poses[animTime < 0.14 ? 0 : 1];
    }
    const pData = chars.personas[personaId] || chars.personas.von;
    const frames = pData.anims[animState] || pData.anims.idle;
    if (animState === 'attack') {
      const idx = Math.min(frames.length - 1, Math.floor((animTime / 0.22) * frames.length));
      return frames[Math.max(0, idx)];
    }
    const fps = animState === 'dash' ? 14 : (animState === 'run' || animState === 'counter' ? 10 : 6);
    return frames[Math.floor(Math.max(0, animTime) * fps) % frames.length];
  }

  return { env, getEnv, chars, abilities, fracture, heroes, enemies, enemyFlash, getPlayerFrame };
}
