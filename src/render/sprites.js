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

  // Cool Backstage Tech Crew palette for Act 2 minions & variants
  const A2 = {
    slate: '#172033',
    steel: '#2a3d5e',
    hi: '#4a6794',
    paleSteel: '#9ab8d9',
    ice: '#e0f2ff',
    cyan: '#5fd6f2',
    cyanGlow: '#b8f4ff',
    hemp: '#8c7049',
    brass: '#c7a76c'
  };

  const clerk = makeOutlinedSprite(18, 20, (s) => {
    pxRect(s, 6, 15, 2, 3, A2.slate);
    pxRect(s, 10, 15, 2, 3, A2.slate);
    pxRect(s, 5, 9, 8, 7, A2.steel);
    pxRect(s, 6, 10, 6, 4, A2.slate);
    pxRect(s, 7, 9, 4, 2, A2.paleSteel);
    pxRect(s, 5, 11, 8, 1, A2.hi);
    // Chunky hemp loot satchel & brass clasp
    pxRect(s, 10, 10, 5, 5, A2.hemp);
    pxRect(s, 12, 11, 2, 2, A2.brass);
    // Pale mask & glowing cyan jeweler's loupe eye
    pxEllipse(s, 9, 6, 3, 3, A2.paleSteel);
    pxEllipse(s, 8, 6, 2, 2, A2.ice);
    pxRect(s, 7, 6, 1, 1, PAL.ink);
    pxRect(s, 10, 5, 3, 3, A2.steel);
    pxRect(s, 11, 6, 2, 1, A2.cyan);
    // Deep slate-indigo visor cap
    pxRect(s, 6, 1, 6, 2, A2.slate);
    pxRect(s, 5, 2, 8, 2, A2.steel);
    pxRect(s, 4, 3, 11, 1, A2.hi);
    pxRect(s, 8, 2, 2, 1, A2.cyan);
  }, PAL.ink);

  const curtainPuller = makeOutlinedSprite(18, 20, (s) => {
    pxRect(s, 6, 14, 2, 4, A2.slate);
    pxRect(s, 10, 14, 2, 4, A2.slate);
    // Heavy navy-slate rigging coveralls
    pxRect(s, 5, 6, 8, 9, A2.slate);
    pxRect(s, 6, 7, 6, 4, A2.steel);
    pxRect(s, 5, 12, 8, 1, A2.hi);
    pxRect(s, 8, 12, 2, 1, A2.brass);
    // Arms & pale heavy work gloves
    pxRect(s, 3, 9, 2, 2, A2.steel);
    pxRect(s, 13, 7, 2, 3, A2.steel);
    pxRect(s, 3, 11, 2, 2, A2.ice);
    pxRect(s, 13, 10, 2, 2, A2.ice);
    // Riveted stagehand cap with glowing cyan work-goggles
    pxEllipse(s, 9, 4, 3, 2, A2.paleSteel);
    pxRect(s, 6, 1, 6, 2, A2.steel);
    pxRect(s, 5, 2, 8, 1, A2.hi);
    pxRect(s, 6, 3, 3, 2, A2.cyan);
    pxRect(s, 10, 3, 3, 2, A2.cyan);
    pxRect(s, 7, 3, 1, 1, A2.cyanGlow);
    pxRect(s, 11, 3, 1, 1, A2.cyanGlow);
    // Diagonal hemp rope harness & iron pulley block
    pxEllipse(s, 4, 7, 2, 2, A2.hi);
    pxRect(s, 3, 6, 2, 1, A2.paleSteel);
    pxRect(s, 4, 8, 1, 2, A2.slate);
    pxRect(s, 6, 8, 2, 1, A2.hemp);
    pxRect(s, 8, 9, 2, 1, A2.hemp);
    pxRect(s, 10, 10, 2, 1, A2.hemp);
  }, PAL.ink);

  const choreographer = makeOutlinedSprite(20, 22, (s) => {
    // Twin gleaming silver-blue rapier foils
    pxLine(s, 3, 14, 17, 2, A2.paleSteel, 1);
    pxRect(s, 17, 2, 1, 1, A2.ice);
    pxRect(s, 4, 12, 3, 1, A2.cyan);
    pxLine(s, 3, 2, 17, 14, A2.hi, 1);
    pxRect(s, 17, 14, 1, 1, A2.ice);
    pxRect(s, 14, 12, 2, 1, A2.cyan);
    // Midnight-indigo fencing doublet & silver piping
    pxRect(s, 7, 16, 2, 4, A2.slate);
    pxRect(s, 11, 16, 2, 4, A2.slate);
    pxRect(s, 6, 7, 8, 8, A2.slate);
    pxRect(s, 5, 13, 3, 3, A2.steel);
    pxRect(s, 12, 13, 3, 3, A2.steel);
    pxRect(s, 6, 7, 3, 4, A2.steel);
    pxRect(s, 11, 7, 3, 4, A2.steel);
    pxRect(s, 9, 7, 2, 5, A2.paleSteel);
    pxRect(s, 8, 8, 4, 1, A2.hi);
    pxRect(s, 9, 9, 2, 1, A2.cyan);
    // Stark ice-white half-opera mask with glowing cyan eye-slit
    pxEllipse(s, 10, 4, 3, 3, A2.steel);
    pxRect(s, 7, 3, 6, 3, A2.ice);
    pxRect(s, 7, 5, 6, 1, A2.paleSteel);
    pxRect(s, 8, 4, 2, 1, A2.cyan);
    pxRect(s, 11, 4, 1, 1, PAL.ink);
  }, PAL.ink);

  // Act 2 Backstage Tech Crew variants for recurring Act 1 minions
  const imp2 = makeOutlinedSprite(18, 20, (s) => {
    // Iron wrench/pry-bar slung behind back
    pxLine(s, 3, 14, 14, 4, A2.paleSteel, 1);
    pxRect(s, 13, 3, 3, 2, A2.hi);
    pxRect(s, 5, 15, 3, 3, A2.slate);
    pxRect(s, 10, 15, 3, 3, A2.slate);
    // Slate-indigo coveralls
    pxEllipse(s, 9, 11, 5, 5, A2.steel);
    pxRect(s, 9, 10, 5, 5, A2.slate);
    pxRect(s, 7, 12, 4, 1, A2.hi);
    pxRect(s, 8, 13, 2, 2, A2.cyan);
    // Stitched pale sack-mask
    pxEllipse(s, 9, 8, 4, 3, A2.paleSteel);
    pxEllipse(s, 8, 8, 3, 2, A2.ice);
    pxRect(s, 6, 7, 2, 2, PAL.ink);
    pxRect(s, 10, 7, 2, 2, PAL.ink);
    pxRect(s, 7, 10, 4, 1, PAL.ink);
    // Steel riveted hard-cap with glowing cyan headlamp pip
    pxRect(s, 5, 3, 8, 3, A2.steel);
    pxRect(s, 4, 5, 10, 1, A2.hi);
    pxRect(s, 8, 4, 2, 2, A2.cyan);
    pxRect(s, 8, 4, 1, 1, A2.cyanGlow);
  }, PAL.ink);

  const heckler2 = makeOutlinedSprite(18, 20, (s) => {
    // Steel-blue tech coat
    pxRect(s, 4, 13, 10, 5, A2.slate);
    pxEllipse(s, 9, 9, 6, 5, A2.steel);
    pxEllipse(s, 9, 10, 5, 4, A2.slate);
    pxRect(s, 6, 12, 6, 1, A2.paleSteel);
    // Oversized glowing cyan reflector-goggles
    pxRect(s, 4, 7, 10, 4, PAL.ink);
    pxRect(s, 5, 8, 3, 2, A2.cyan);
    pxRect(s, 10, 8, 3, 2, A2.cyan);
    pxRect(s, 6, 8, 1, 1, A2.cyanGlow);
    pxRect(s, 11, 8, 1, 1, A2.cyanGlow);
    // Bulb-capped headset helmet
    pxRect(s, 5, 2, 8, 3, A2.hi);
    pxRect(s, 6, 4, 6, 1, A2.paleSteel);
    pxRect(s, 8, 1, 2, 1, A2.cyanGlow);
    pxRect(s, 13, 6, 2, 3, A2.paleSteel);
  }, PAL.ink);

  const usher2 = makeOutlinedSprite(20, 22, (s) => {
    pxRect(s, 5, 16, 4, 4, A2.slate);
    pxRect(s, 11, 16, 4, 4, A2.slate);
    // Heavy blue-steel shoulder plates & silver breastplate trim
    pxRect(s, 3, 6, 14, 11, A2.steel);
    pxRect(s, 4, 11, 12, 6, A2.slate);
    pxRect(s, 3, 6, 3, 4, A2.hi);
    pxRect(s, 14, 6, 3, 4, A2.hi);
    pxRect(s, 6, 7, 8, 3, A2.paleSteel);
    pxRect(s, 9, 10, 2, 4, A2.paleSteel);
    // Riveted visor helm with glowing cyan slit
    pxEllipse(s, 10, 4, 4, 3, A2.steel);
    pxRect(s, 6, 3, 8, 3, A2.hi);
    pxRect(s, 7, 4, 6, 1, A2.cyan);
    pxRect(s, 9, 4, 2, 1, A2.cyanGlow);
  }, PAL.ink);

  const prompter2 = makeOutlinedSprite(18, 20, (s) => {
    // Midnight-slate hood & cape
    pxRect(s, 5, 13, 8, 5, A2.slate);
    pxEllipse(s, 9, 9, 5, 5, A2.steel);
    pxRect(s, 5, 12, 8, 2, A2.slate);
    // Wide cold-cyan arc-lamp lens face
    pxRect(s, 5, 6, 8, 5, PAL.ink);
    pxRect(s, 6, 7, 6, 3, A2.cyan);
    pxRect(s, 7, 8, 4, 1, A2.ice);
    // Top cooling vents
    pxRect(s, 6, 2, 6, 3, A2.hi);
    pxRect(s, 7, 2, 1, 2, A2.slate);
    pxRect(s, 10, 2, 1, 2, A2.slate);
  }, PAL.ink);

  const brute2 = makeOutlinedSprite(24, 24, (s) => {
    pxRect(s, 6, 18, 4, 4, A2.slate);
    pxRect(s, 14, 18, 4, 4, A2.slate);
    // Bolted iron pauldrons & steel torso
    pxRect(s, 3, 7, 18, 12, A2.slate);
    pxRect(s, 3, 7, 18, 4, A2.steel);
    pxRect(s, 2, 7, 4, 5, A2.hi);
    pxRect(s, 18, 7, 4, 5, A2.hi);
    pxRect(s, 3, 8, 1, 1, A2.paleSteel);
    pxRect(s, 20, 8, 1, 1, A2.paleSteel);
    // Cyan furnace-grate chest cage
    pxRect(s, 7, 10, 10, 6, PAL.ink);
    pxRect(s, 8, 11, 8, 4, A2.cyan);
    pxRect(s, 10, 11, 1, 4, A2.slate);
    pxRect(s, 13, 11, 1, 4, A2.slate);
    pxRect(s, 8, 13, 8, 1, A2.steel);
    // Horned steel welder mask with glowing cyan eye slits
    pxEllipse(s, 12, 6, 5, 4, A2.steel);
    pxRect(s, 8, 4, 8, 4, A2.hi);
    pxTri(s, 6, 5, 2, 1, 8, 4, A2.paleSteel);
    pxTri(s, 18, 5, 22, 1, 16, 4, A2.paleSteel);
    pxRect(s, 9, 5, 2, 2, A2.cyanGlow);
    pxRect(s, 13, 5, 2, 2, A2.cyanGlow);
  }, PAL.ink);

  const turret2 = makeOutlinedSprite(18, 18, (s) => {
    pxRect(s, 5, 12, 8, 4, A2.slate);
    pxEllipse(s, 9, 8, 6, 5, A2.steel);
    pxEllipse(s, 9, 7, 4, 3, A2.hi);
    pxRect(s, 6, 7, 6, 3, PAL.ink);
    pxRect(s, 7, 8, 4, 1, A2.cyan);
    pxRect(s, 7, 2, 4, 2, A2.paleSteel);
  }, PAL.ink);

  const enemies = {
    dummy, turretDummy, imp, understudy: imp, ticketTaker: imp, turret,
    heckler, usher, prompter, brute, clerk, curtainPuller, choreographer
  };
  const enemiesAct2 = {
    dummy, turretDummy, imp: imp2, understudy: imp2, ticketTaker: imp2, turret: turret2,
    heckler: heckler2, usher: usher2, prompter: prompter2, brute: brute2,
    clerk, curtainPuller, choreographer
  };
  const enemyFlash = {};
  for (const key of Object.keys(enemies)) enemyFlash[key] = makeWhiteFlashSprite(enemies[key]);
  const enemyFlashAct2 = {};
  for (const key of Object.keys(enemiesAct2)) enemyFlashAct2[key] = makeWhiteFlashSprite(enemiesAct2[key]);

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

  return { env, getEnv, chars, abilities, fracture, heroes, enemies, enemyFlash, enemiesAct2, enemyFlashAct2, getPlayerFrame };
}
