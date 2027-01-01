import { angleBetween, circleHitsArc, clampVal, distBetween } from '../engine/math.js';
import { pushPointOutOfBlocks } from '../engine/physics.js';
import { ARENA, setArena, clearPillars, restoreArena, mx, my } from './world.js';
import { updateEpic, EPIC_NAMES } from './epics.js';
import { advanceTutorial, makeTutorial, noteTutorial } from './tutorial.js';
import { findShotIntro, INTRO_SLOW_SECONDS } from './shotintro.js';
import { countRun, countWin, fileRun, loadSeenTips, saveSeenTips } from './record.js';
import { PERSONAS, PERSONA_ORDER } from './personas.js';
import { makeDie, makeEnemy, makeNeedle, makePlayer, makeSlug, setPath, setHook, setBoomerang, setAccel, makeToy, makeTrap, resetEntityIds, peekEntityId, restoreEntityIds } from './entities.js';
import { InteractionSystem } from './interactions.js';
import { BarkDirector } from './barks.js';
import {
  getBossLOSPoint,
  isBlockedByGuard,
  makeLordPanning,
  spawnBossUnderstudies,
  tearBossPage,
  triggerBossPhase2,
  updateLordPanning
} from './boss.js';
import { foeName } from './tips.js';
import { applyRelicChoice, getRelicLevel, learnSpell, rollRelicChoices, upgradeFirstLv1Relic } from './relics.js';
import { BOSS_SCENE, RUN_STAGES, getPostClearModal, getSceneConfig, makeFinaleModal, makeIntermissionModal, makeRunState } from './run.js';
import { TUNES, TUNE_PICKS } from './tunes.js';
import {
  applyBonusUnlock, unlockHijackPersona,
  COMBO_CODEX,
  isCounterUnlocked,
  isPersonaUnlocked,
  DRAFT_COMBOS,
  isSlotUnlocked,
  makeOpeningIntroModal,
  makeProgression,
  recordComboDiscovery,
  saveProgression
} from './progression.js';
import { makeMissCue, onMissCueCounter, triggerMissCuePhase2, tryMissCueCardDodge, updateMissCue } from './misscue.js';
import { cutRuleWall, ruleBlocksDamage, updateHouseRule } from './houserules.js';
import { furyBeat, updateFury } from './fury.js';
import { cardLanded, showdown, startDeck, updateDeck } from './deck.js';
import { castUlt, ultDamage } from './combos.js';
import { noteCast, updateStrings } from './strings.js';
import {
  CLOTHESLINE_WIRE, HEM_CAP, HEM_DMG, canGoAllIn, hemBullets, markLaunched, markYanked, onSlam, returnToSender,
  retumble, scoop, sewLaunched, shareSewn, tumbleDice, updateSpellCombos
} from './spellcombos.js';
import { PATTERN_DASH, snapPattern, startPattern, updatePattern } from './pattern.js';
import {
  makePlaywright, playwrightGuardHit, playwrightLapHit, playwrightRead, startPlaywrightLap, triggerPlaywrightPhase2, updatePlaywright
} from './playwright.js';

export const COUNTER_ACTIVE = 0.22;
export const COUNTER_WHIFF = 0.36;
export const COUNTER_COOLDOWN = 0.48;
export const VIOLET_COUNTER_COOLDOWN = 3.0; // turning a violet orb costs you the parry for a while

const ENCORE_REWARDS = {
  slice: 4,
  boost: 6,
  carve: 6,
  impale: 8,
  boom: 8,
  shatter: 8,
  bowl: 8,
  bank: 10,
  cash_out: 10,
  jackpot: 12,
  counter: 12,
  ricochet: 12,
  confetti: 12,
  shrapnel_bomb: 12,
  loaded_blast: 10,
  house_wins: 14,
  clothesline: 8,
  snake_eyes: 8,
  return_sender: 12,
  tumbler: 12,
  all_in: 10,
  sewn_shut: 16,
  hemline: 18,
  cats_cradle: 20,
  break: 25
};

function simWrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function simSteerToward(cur, target, maxDelta) {
  const diff = simWrapAngle(target - cur);
  if (Math.abs(diff) <= maxDelta) return target;
  return cur + Math.sign(diff) * maxDelta;
}

function simPointToSegDist(px, py, x0, y0, x1, y1) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return Math.hypot(px - x0, py - y0);
  const t = Math.max(0, Math.min(1, ((px - x0) * dx + (py - y0) * dy) / lenSq));
  return Math.hypot(px - (x0 + dx * t), py - (y0 + dy * t));
}

const DEATH_SECONDS = 2.3;
// A boss comes apart, then takes a curtain call before anything else happens
export const BOSS_THROES = 1.8;
export const BOSS_CURTAIN = 3.0;
export const BOMB_BLAST = 40;
export const DASH_COOLDOWN = 1.1;
// Reflected shots hit for less the more they have done lately. The meter is the damage they dealt.
export const REFLECT_CAP = 32;
const REFLECT_DECAY = 12; // meter per second
export const REFLECT_FLOOR = 0.25; // damage left when the meter is full
const DASH_STRETCH = 1.4;
const DASH_MIN = 0.07; // the shortest hop, in seconds of dashing
export const DASH_REACH = 2.1; // an aimed dash covers, without skid, what the old dash did with it
export const RIG_CLIP = 8;
export const RIG_RELOAD = 1.2;
export const RIG_ACTIVE_WIN = [0.42, 0.68];
export const RIG_WALL_ACTIVE_WIN = [0.30, 0.78];
// VON overheat: about 2s of held punching from cold fills it. Cooling starts after a short rest.
// VON's fists hit harder as they warm, topping out early. Frenzy counts as hot.
export const VON_RAMP = [0.65, 1.4];
const VON_RAMP_HEAT = 0.25; // the share of the overheat bar that reaches full damage
const HEAT_JAB = 0.045;
const HEAT_HAYMAKER = 0.07;
const HEAT_REST = 0.25;
const HEAT_COOL = 0.75; // per second
export const HEAT_READY = 0.25; // once overheated, locked until it cools to this
// Frenzy: earned by swapping in and hitting a foe a partner just worked over.
// VON punches faster without heating, RIG's clip never empties, SNIP charges twice as fast.
const SHEARS = { range: 170, spread: 18, minRange: 30, outSpeed: 260, backSpeed: 300, hang: 1.8, feed: 0.4, maxHang: 4.5, radius: 8, damage: 12, spinDamage: 4, lance: 4 };
const ECHO_CUT = { delay: 0.18, damage: 0.5 }; // SNIP's full charge cuts twice
const FRENZY_AGAIN = 30; // seconds before anyone can earn it again
const SNIP_FRENZY_CHARGE = 2;
const RIG_FRENZY_FIRE = 0.4; // shot cooldown in Frenzy: hold to spray at 2.5x the fire rate
export const FRENZY_SECONDS = 8;
const PARTNER_WINDOW = 2;
// SNIP draw cut: how long after a dash a held swing can still be released along its path.
const DRAW_CUT_GRACE = 0.25;
// Boss DISARM: a warning, then no attacks while violet rings with one gap roll out. Survive it, the boss is winded.
const DISARM_FIRST = 10;
const DISARM_EVERY = 16;
// Bosses also meddle with who is on stage
const CURSE_FIRST = 6;
const CURSE_EVERY = 14;
export const CURSE_WARN = 1.0;
const TYPECAST_SECONDS = 4; // forced into one persona
const NO_SWAP_SECONDS = 5; // stuck as whoever you are
const DISARM_WARN = 1.1;
const DISARM_WINDED = 2.5;
export const DISARM_SECONDS = 4.5; // phase 2 runs longer
// RIG up close: a shot that lands with the foe this near hits harder and comes back to the clip.
export const POINT_BLANK = 36; // gap between RIG and the foe's edge
const POINT_BLANK_MULT = 1.25;
// What each combo hands back. All of it is something spamming runs out of; none of it is health.
const COMBO_REFUND = {
  boom: 'ammo', jackpot: 'ammo', boost: 'ammo', cash_out: 'ammo',
  impale: 'heat', mantle: 'heat',
  carve: 'dash', counter: 'dash',
  bank: 'cds', slice: 'cds', cut_fuse: 'cds',
  snake_eyes: 'ammo', tumbler: 'ammo', hemline: 'ammo', return_sender: 'heat', all_in: 'heat',
  clothesline: 'dash', sewn_shut: 'dash', cats_cradle: 'cds'
};
const BIG_COMBOS = ['ricochet', 'confetti', 'shrapnel_bomb', 'loaded_blast', 'house_wins', 'carve', 'impale', 'jackpot', 'cash_out', 'shatter',
  'clothesline', 'snake_eyes', 'return_sender', 'tumbler', 'all_in', 'sewn_shut', 'hemline', 'cats_cradle'];
const SMALL_COMBOS = ['slice', 'boost', 'bank'];
const CHEERED = ['ricochet', 'confetti', 'shrapnel_bomb', 'loaded_blast', 'house_wins', 'cash_out', 'shatter', 'sewn_shut', 'hemline', 'cats_cradle'];
const STAGE_LEFT_RADIUS = 56;
const REFUND_EVERY = 1.5; // per combo, so one busy swing pays once
const TAG_SETUP_AGE = 1.0; // the partner must have hit this recently when you swap
const TAG_WINDOW = 1.5;
const TAG_MULT = 1.5;
// Tonight's script: one combo request per room. Done once, it pays Encore and trims cooldowns.
const SCRIPT_KINDS = ['boost', 'boom', 'jackpot', 'impale', 'bank', 'carve', 'cash_out', 'slice', 'cut_fuse', 'mantle'];
const SCRIPT_TWICE = ['boost', 'impale', 'slice'];
const SCRIPT_ENCORE = 40;
// Yank: the web shoots out, then reels. Light foes come to SNIP; SNIP goes to heavy ones.
export const WEB_SHOOT = 0.07;
const WEB_REEL = 0.16;
// A parked Loaded Die turns slowly enough to read. Press Q again to stop it where you want.
const DIE_FACE_SECONDS = 0.22;
const DIE_PARK_SECONDS = 4;
const DIE_SET_SECONDS = 3; // the life a set die carries; parked dice don't count it down
const FIGHT_GRACE = 1; // a pause shorter than this still counts toward DPS time
const MAX_MINES = 8; // past this the oldest is quietly swept up (setting it off would chain the rest)
// VON's extending gauntlet
const FIST_OUT_SPEED = 430;
const FIST_BACK_SPEED = 520;
const FIST_HANG = 0.09;
const BOSS_HEAL = 2;
const TIP_SECONDS = 7;
export const ULT_COOLDOWN = 20; // seconds after an ultimate ends before R works again
export const RIG_RANGE = 80; // furthest a Hanging Slug flies before it parks
export const RIG_EDGE_BAND = 7; // how far off that rim a foe's centre may be and still take an EDGE CRIT
const RIG_EDGE_MULT = 1.5;

const LAST_CHAMBER = 3; // how many rounds at the bottom of the clip the Last Chamber loads
const QUICK_CHANGE_REACH = 18; // how far past your body a swap grabs a bullet
// boss modes: relic picks made, cast size, R unlocked, and act 1's extra heart
const ARRIVAL_KITS = {
  boss: { picks: 4, cast: 2 },
  misscue: { picks: 9, cast: 3, finisher: true, extraHeart: true },
  playwright: { picks: 11, cast: 3, finisher: true, extraHeart: true }
};
const EPIC_AFTER = 2; // foes downed before a big one walks in

// What a shot is called in the run stats
const FIRST_WIND = 1.1;
const SHOT_TYPES = { curve: 'CURVING SHOTS', ghost: 'GHOST SHOTS', homing: 'HOMING SHOTS', bomb: 'BOMB BLASTS', boomerang: 'BOOMERANGS', accel: 'SPEEDING SHOTS', portal: 'PORTAL SHOTS', wave: 'WEAVING SHOTS', comma: 'STOP-AND-DART SHOTS', split: 'SPLITTING SHOTS' };
const shotType = (shot) => SHOT_TYPES[shot.motion] || (shot.heavy ? 'VIOLET SHOTS' : 'RED SHOTS');

export class GameSimulation {
  constructor(physics, juice, sfx, input) {
    this.physics = physics;
    this.j = juice;
    this.sfx = sfx;
    this.input = input;
    this.fx = new InteractionSystem(juice, sfx);
    this.fx.can = (key) => this.hasComboUnlocked(key);
    this.barks = new BarkDirector();
    this.mode = 'run'; // 'run' | 'misscue' | 'boss' | 'sandbox' | 'combat'
    this.time = 0;
    this.lastSimMs = 0;
    this.fullKitPref = false;
    this._met = new Set();
    this._seenTips = loadSeenTips();
    this.onModalChange = null;
    this.onDiscovery = null;
    this.reset('run');
  }

  getActivePersona() {
    return PERSONAS[PERSONA_ORDER[this.player.personaIndex]];
  }

  getBoss() {
    for (let i = 0; i < this.enemies.length; i++) {
      if (this.enemies[i].isBoss) return this.enemies[i];
    }
    return null;
  }

  hasCurtainBullets() {
    const lb = this.getBoss();
    if (lb && lb.danmakuActive) return true;
    for (let i = 0; i < this.slugs.length; i++) {
      const s = this.slugs[i];
      if (s.team === 'e' && (s.isCurtain || s.isSoloist)) return true;
    }
    return false;
  }

  getRoomLabel() {
    if (this.mode === 'misscue') return 'PROMPT CRNR';
    if (this.mode === 'run') return getSceneConfig(this.run).shortLabel;
    if (this.mode === 'boss') return 'CRITIC HALL';
    if (this.mode === 'playwright') return 'THE STUDY';
    if (this.mode === 'sandbox') return 'SANDBOX';
    if (this.mode === 'rehearse') return 'PRACTICE';
    return `WAVE ${this.wave}`;
  }

  setFullKit(flag) {
    this.fullKitPref = !!flag;
    this.reset();
  }

  hasComboUnlocked(comboKey) {
    if (!this.prog || this.prog.fullKit) return true;
    const entry = COMBO_CODEX[comboKey];
    if (DRAFT_COMBOS[comboKey]) return getRelicLevel(this.run.relics, `combo:${comboKey}`) > 0;
    if (!entry || !entry.relicIds || entry.relicIds.length === 0) return true;
    for (let i = 0; i < entry.relicIds.length; i++) {
      if (getRelicLevel(this.run.relics, entry.relicIds[i]) >= 1) return true;
    }
    return false;
  }

  // Rehearsal: report what the player just did, tagged with who did it.
  note(what) {
    if (!this.tutorial) return;
    const event = what.startsWith('combo:') ? what : `${what}:${this.getActivePersona().id}`;
    if (noteTutorial(this.tutorial, event) && this.tutorial.wait > 0) this.sfx.playTone?.(660, 990, 0.12, 'triangle', 0.08);
  }

  // Step into rehearsal without losing the game in progress: set it aside and put it back after.
  startPractice(lesson = null) {
    if (!this._saved) this._saved = { props: { ...this }, arena: ARENA, ids: peekEntityId() };
    this._filed = true; // the run is only paused: don't file it
    // the room's own scorekeeping is updated in place: rehearsal must not reach it
    this.roomStats = null; this.script = null; this.disarm = null; this.houseRule = null;
    this.clearTimer = null; this.fallenBoss = null; this.roomHadEpic = false;
    this.reset('tutorial');
    if (lesson) { this.tutorial = makeTutorial([lesson]); this._stageLesson(); }
  }

  endPractice() {
    const saved = this._saved;
    if (!saved) return false;
    for (const key of Object.keys(this)) if (!(key in saved.props)) delete this[key];
    Object.assign(this, saved.props);
    this._saved = null;
    restoreArena(saved.arena);
    restoreEntityIds(saved.ids);
    this.input.clearTransient();
    this.j.reset();
    this.onModalChange?.(this.run.pendingModal);
    return true;
  }

  // Each lesson starts clean, as its own persona.
  setLesson(index) {
    if (!this.tutorial) return;
    Object.assign(this.tutorial, makeTutorial(this.tutorial.lessons), { lesson: index });
    this._stageLesson();
  }

  skipStep() {
    if (this.tutorial && advanceTutorial(this.tutorial)) this._stageLesson();
  }

  _stageLesson() {
    const p = this.player;
    this.slugs = []; this.needles = []; this.traps = []; this.dice = []; this.chain = [];
    p.personaIndex = this.tutorial.lessons[this.tutorial.lesson].persona;
    p.ammo = RIG_CLIP; p.reload = 0; p.heat = 0; p.overheated = false; p.pendingSwing = 0; p.shiftCd = 0;
    for (const per of Object.values(p.cds)) { per.q = 0; per.w = 0; per.e = 0; }
  }

  _updateTutorial(dt) {
    const t = this.tutorial;
    const p = this.player;
    if (p.overheated) this.note('overheat');
    for (const e of this.enemies) if (e.isDummy && e.hp < e.maxHp * 0.5) e.hp = e.maxHp;
    for (const per of Object.values(p.cds)) per.q = Math.min(per.q, 1.2); // no long waits in rehearsal
    if (t.wait > 0 && (t.wait -= dt) <= 0 && advanceTutorial(t)) this._stageLesson();
  }

  // A burst of confetti and a title card for the big ones.
  celebrate(name, col, x = this.player.x, y = this.player.y) {
    if (this.cheer && this.cheer.name === name && this.cheer.t < 2) return; // repeats don't restart it
    this.cheer = { name, col, x, y, t: 0 };
    this.sfx.playTone?.(523, 1046, 0.16, 'square', 0.05);
    this.sfx.playTone?.(784, 1568, 0.28, 'triangle', 0.06);
  }

  _notifyDiscovery(rawKind) {
    if (this.tutorial) return; // the rehearsal teaches these itself
    const key = rawKind === 'shatter' ? 'mantle' : rawKind;
    if (DRAFT_COMBOS[key] && !this.hasComboUnlocked(key)) return; // e.g. a natural jackpot before the card
    if (COMBO_CODEX[key] && this.run && this.run.comboCounts) {
      this.run.comboCounts[key] = (this.run.comboCounts[key] || 0) + 1;
    }
    // never teach a combo that needs a persona you don't have yet
    const combo = COMBO_CODEX[key];
    if (combo && !combo.personas.every((id) => isPersonaUnlocked(this.prog, id))) return;
    const res = recordComboDiscovery(this.prog, key);
    if (!res || !res.shouldPopup) return;
    const entry = res.entry;
    if (this.sfx && this.sfx.discovery) this.sfx.discovery();
    this.j.addRing(this.player.x, this.player.y, 44, entry.accent || '#ffcb47', 0.34);
    this.j.bump(1.6, 0.028);
    if (this.onDiscovery) this.onDiscovery(entry);
  }

  dismissIntroModal() {
    const m = this.run.pendingModal;
    if (!m || m.kind !== 'intro') return;
    this._setPendingModal(null);
    this.stageTransition = {
      timer: 0.85,
      max: 0.85,
      actLabel: 'ACT 1 · OPENING NIGHT',
      title: 'THE LOBBY',
      sub: 'CURTAIN UP'
    };
    if (this.sfx && this.sfx.curtainRise) this.sfx.curtainRise();
    else if (this.sfx && this.sfx.wave) this.sfx.wave();
  }

  tuned(id) {
    return !!this.run.tunes?.includes(id);
  }

  rigClip() {
    return RIG_CLIP + (this.tuned('extra_chambers') ? 4 : 0);
  }

  // VON's heat is in the same units either way; a bigger furnace only moves the top
  heatMax() {
    return this.tuned('big_furnace') ? 1.35 : 1;
  }

  // the unlock lines hold the same lockout however big the furnace is
  heatReady() {
    return HEAT_READY + this.heatMax() - 1;
  }

  tuneOptions() {
    return TUNES.filter((t) => isPersonaUnlocked(this.prog, t.who) && !this.tuned(t.id));
  }

  // true when the pick screen took over; chooseTune carries on to `next`
  _offerTunes(next) {
    const act = next === 'act2_start' ? 2 : 3;
    if (this.run.tunedAct >= act || !this.tuneOptions().length) return false;
    this.run.tunedAct = act;
    this._setPendingModal({ kind: 'tune', options: this.tuneOptions(), left: TUNE_PICKS, next });
    return true;
  }

  dismissPrimer() {
    if (this.run.pendingModal?.kind === 'primer') this._setPendingModal(null);
  }

  chooseTune(i) {
    const m = this.run.pendingModal;
    const t = m?.kind === 'tune' && m.options[i];
    if (!t) return;
    this.run.tunes.push(t.id);
    const options = m.options.filter((o) => o !== t);
    if (m.left > 1 && options.length) { this._setPendingModal({ ...m, options, left: m.left - 1 }); return; }
    this._setPendingModal(null);
    this._advanceRunStep(m.next);
  }

  _advanceRunStep(next) {
    if (!next) return;
    if ((next === 'act2_start' || next === 'act3_start') && this._offerTunes(next)) return;
    if (next === 'doors') {
      this._openDoors();
      return;
    }
    const scene = /^scene_\d_(\d)$/.exec(next);
    if (next === 'boss' || scene) {
      this.run.sceneIndex = scene ? Number(scene[1]) - 1 : BOSS_SCENE[this.run.act || 1];
      if (next === 'boss' && this.run.act === 2 && this.prog && this.prog.slots.r && this.player.encore < 50) {
        this.player.encore = 50;
      }
      const cfg = getSceneConfig(this.run);
      this.enterRoom(cfg.roomId, cfg);
    } else if (next === 'act2_start') {
      this.run.act = 2;
      this.run.sceneIndex = 0;
      this.run.pickedForkRoom = null;
      this.run.unpickedForkRoom = null;
      this.run.pendingForkBonus = null;
      this.actCleared = false;
      this.bossVictory = false;
      // Act 2 opens on a fresh, bigger health bar
      this.player.maxHp += 1;
      this.player.hp = this.player.maxHp;
      const cfg = getSceneConfig(this.run);
      this.enterRoom(cfg.roomId, cfg);
      this.stageBanner.sub = 'FULLY HEALED: +1 MAX HEART';
    } else if (next === 'act3_start') {
      // the finale: two rooms, then the author
      this.run.act = 3;
      this.run.sceneIndex = 0;
      this.actCleared = false;
      this.player.hp = this.player.maxHp;
      const cfg = getSceneConfig(this.run);
      this.enterRoom(cfg.roomId, cfg);
      this.stageBanner.sub = 'FULLY HEALED';
    }
  }

  continueUnlockModal() {
    const m = this.run.pendingModal;
    if (!m || (m.kind !== 'unlock' && m.kind !== 'hijack')) return;
    if (m.healAmount) this.player.hp = Math.min(this.player.maxHp, this.player.hp + m.healAmount);
    else if (m.healOnClose) this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
    const next = m.nextStep;
    if (next === 'intermission') { this._setPendingModal(this.afterHijack); return; }
    this._setPendingModal(null);
    this._advanceRunStep(next);
  }

  _openDoors() {
    // nothing may stand between you and the hallway signs
    for (const b of clearPillars()) this.j.spark(b.x + b.w / 2, b.y + b.h / 2, '#c9b6c6', 10, 70, 0.4);
    const b = ARENA.bounds;
    this.exits = this.forkDoors.map((d, i) => ({
      x: b.x + b.w - 9, y: i === 0 ? 88 : 167, arm: 0.8, relic: d.relicChoice,
      roomId: d.roomId, otherRoomId: d.otherRoomId, title: d.title, tag: d.hazardTag, accent: d.accent
    }));
    this.stageBanner = { text: 'PICK A HALLWAY', sub: 'TAKE ITS REWARD, THEN FIGHT ITS ROOM', timer: 2.2, max: 2.2 };
    if (this.sfx && this.sfx.spawnPortal) this.sfx.spawnPortal();
  }

  takeExit(door) {
    const relic = door.relic;
    if (relic) {
      if (relic.id === '__encore_heal') {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
        this.player.encore = clampVal(this.player.encore + 50, 0, this.player.maxEncore);
      } else {
        this._takeCard(relic.id, { recast: !!relic.isRecast });
      }
      if (this.onRelicChange) this.onRelicChange();
    }
    this.run.pickedForkRoom = door.roomId;
    this.run.unpickedForkRoom = door.otherRoomId || null;
    this.run.sceneIndex = this.forkScene;
    const cfg = getSceneConfig(this.run);
    this.enterRoom(cfg.roomId, cfg);
    // say what the hallway just handed over
    // (floated over the player: the room's own banners would overwrite it)
    if (relic?.def) this.j.floatText(this.player.x, this.player.y - 30, `GOT ${relic.def.name.toUpperCase()}!`, relic.def.accent || '#ffcb47', 2.2, { kind: 'word' });
  }

  _takeCard(id, opts) {
    if (!learnSpell(this.prog, id)) applyRelicChoice(this.run.relics, id, opts);
  }

  _setPendingModal(modal) {
    // the finishers arrive with the first boss down
    if (modal && modal.kind === 'intermission' && this.prog && !this.prog.slots.r) {
      this.prog.slots.r = true;
      saveProgression(this.prog);
    }
    if (modal && modal.kind === 'fork') {
      this.forkDoors = modal.doors;
      this.forkScene = modal.nextSceneIndex ?? 1;
      const u = modal.bonusUnlock;
      if (!u) {
        this.run.pendingModal = null;
        this._openDoors();
        return;
      }
      modal = {
        kind: 'unlock', title: 'NEW ABILITY', sub: '', nextStep: 'doors', bonusUnlock: u,
        items: [{ name: u.name, diagram: u.diagram, accent: u.accent, desc: u.desc }]
      };
    }
    if (modal && modal.kind === 'intermission' && modal.hijack) {
      // introduce the newcomer on their own screen, then deal the cards
      this.afterHijack = { ...modal, hijack: null };
      modal = { ...unlockHijackPersona(this.prog), healAmount: 0, nextStep: 'intermission' };
    }
    this.run.pendingModal = modal;
    let playedUnlock = false;
    let playedHijack = false;
    if (modal && modal.bonusUnlock && modal.bonusUnlock.unlockType) {
      applyBonusUnlock(this.prog, modal.bonusUnlock.unlockType);
      if (this.sfx && this.sfx.unlock) { this.sfx.unlock(); playedUnlock = true; }
    }
    if (modal && modal.hijack && modal.hijack.personaId) {
      this.prog.personas[modal.hijack.personaId] = true;
      saveProgression(this.prog);
      if (this.sfx && this.sfx.hijack) { this.sfx.hijack(modal.hijack.personaId); playedHijack = true; }
    }
    if (modal && modal.kind === 'hijack' && !playedHijack && this.sfx && this.sfx.hijack) this.sfx.hijack(modal.personaId);
    else if (modal && modal.kind === 'unlock' && !playedUnlock && this.sfx && this.sfx.unlock) this.sfx.unlock();
    if (this.onModalChange) this.onModalChange(modal);
  }

  // First-time tooltips: queue each the moment it first matters, show one at a time.
  resumeShotIntro() {
    if (!this.shotIntro) return;
    this.shotIntro = null;
    this.shotSlow = INTRO_SLOW_SECONDS;
    this.input.clearTransient();
  }

  _updateTips(dt) {
    if (this.tip && (this.tip.t -= dt) <= 0) this.tip = null;
    if (this.mode !== 'run' || !this.started || this.dead || this.run.pendingModal) return;
    const p = this.player;
    const who = this.getActivePersona().id;
    const now = {
      charge: who === 'snip' && p.pendingSwing > 0,
      ammo: who === 'rig' && p.reload > 0,
      overheat: p.overheated,
      frenzy: p.frenzyTimer > 0,
      encore: isSlotUnlocked(this.prog, 'r') && p.encore >= p.maxEncore,
      disarm: !!p.disarmed,
      locked: !!p.swapLocked
    };
    for (const id in now) {
      if (!now[id] || this._seenTips.has(id)) continue;
      this._seenTips.add(id);
      saveSeenTips(this._seenTips);
      this.tipQueue.push(id);
    }
    if (!this.tip && this.tipQueue.length) this.tip = { id: this.tipQueue.shift(), t: TIP_SECONDS };
  }

  // This run's time per persona and how deep it is. Acts 1 and 2 are six scenes each; act 3 is three.
  runShare() {
    const stage = ((this.run.act || 1) - 1) * 6 + (this.run.sceneIndex || 0) + 1;
    return { times: this.charTime, stage: this.bossVictory ? RUN_STAGES : Math.min(RUN_STAGES, stage), filed: !!this._filed };
  }

  // Write this run's per-persona time and depth into the lifetime record, once.
  fileRunRecord() {
    if (!this.charTime || this._filed || !this.run || this.mode !== 'run') return;
    this._restoreDrill(); // quitting mid-practice files the run as it stood
    this._filed = true;
    const run = this.run;
    this.comparison = fileRun(this.charTime, {
      stage: this.runShare().stage, win: !!this.bossVictory, time: this.time,
      peakDps: Math.round(run.peakDps || 0), maxCombo: run.maxCombo || 0, damage: Math.round(run.dmgDealt || 0), kills: run.kills || 0
    });
  }

  reset(modeOverride = null) {
    // leaving rehearsal for another mode: bring the set-aside run back first so it is counted
    if (this._saved && modeOverride && modeOverride !== 'tutorial') this.endPractice();
    this.fileRunRecord(); // a restart still counts what was played
    this.tip = null;
    this.tipQueue = [];
    this.shotIntro = null;
    this.shotSlow = 0;
    this.curse = null;
    if (modeOverride) this.mode = modeOverride;
    if (modeOverride && modeOverride !== 'rehearse') this.rehearsal = null;
    // a new attempt starts its own clock, with nothing left over from the last room
    this.time = 0; this.script = null; this.roomStats = null; this.disarm = null; this.houseRule = null;
    this.cheer = null; this.cheerAt = null; this.refundAt = {}; this.roomHadEpic = false;
    this.tutorial = this.mode === 'tutorial' ? makeTutorial() : null;
    this.charTime = { snip: 0, rig: 0, von: 0 };
    this._filed = false;
    this.comparison = null;
    resetEntityIds();
    this.j.reset();
    this.barks.reset();
    this.input.clearTransient();
    this.run = makeRunState();
    const arrival = ARRIVAL_KITS[this.mode];
    this.prog = makeProgression(this.fullKitPref || (this.mode !== 'run' && !arrival));
    if (arrival && !this.prog.fullKit) this._giveArrivalKit(arrival);
    this.started = false;
    this.dead = false;
    this.dyingTimer = 0;
    this.dyingMax = DEATH_SECONDS;
    this.exits = [];
    this.dpsLog = [];
    this.roses = [];
    this.actCleared = false;
    this.bossVictory = false;
    this.bossFall = null;
    this.victoryTitle = '';
    this.bossClearTime = 0;
    this.bossPayoffKinds = new Set();
    this.wave = 1;
    this.waveTimer = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.clickMarker = null;
    this.slicePayoffCd = 0;
    this._inSceneSteal = false;
    this.splitSeen = new Set();
    setArena(this.mode === 'misscue' ? 'promptCorner' : (this.mode === 'playwright' ? 'writersStudy' : 'mainHall'));
    this.player = makePlayer(mx(this.mode === 'misscue' ? 103 : (this.mode === 'boss' ? 91 : 96)), my(125));
    if (!isPersonaUnlocked(this.prog, PERSONA_ORDER[this.player.personaIndex])) {
      const startId = (this.prog.startingPersonas && this.prog.startingPersonas[0]) || 'rig';
      const idx = Math.max(0, PERSONA_ORDER.indexOf(startId));
      this.player.personaIndex = idx;
      this.player.prevPersonaId = PERSONA_ORDER[idx];
    }
    if (arrival?.extraHeart && !this.prog.fullKit) { this.player.maxHp += 1; this.player.hp = this.player.maxHp; }
    this.player.encore = this.mode === 'sandbox' ? 100 : 0;
    this.enemies = [];
    this.slugs = [];
    this.exits = [];
    this.dpsLog = [];
    this.roses = [];
    this.needles = [];
    this.traps = [];
    this.dice = [];
    this.hemlines = [];
    this.tethers = [];
    this.chain = [];
    this.web = null;
    this.craters = [];
    this.claps = [];
    this.fissures = [];
    this.roulettes = [];
    this.toys = [];
    this.wave2Spawns = [];
    this.wave2Triggered = false;
    this.pendingSpawns = [];
    this.lateEpics = [];
    this.drop = null; this.drill = null;
    this.pullerWallCd = 0;
    this.stageBanner = null;
    this.stageTransition = null;
    this.setupModeEntities();
    const intro = this.mode === 'run' ? makeOpeningIntroModal(this.prog) : null;
    if (intro && intro.cast.some((id) => !this._met.has(id))) {
      intro.cast.forEach((id) => this._met.add(id));
      this._setPendingModal(intro);
    } else {
      this._setPendingModal(null);
    }
  }

  // A boss picked from the mode button starts with about what a run would bring to it
  _giveArrivalKit({ picks, cast, finisher }) {
    const prog = this.prog;
    prog.counter = true;
    prog.slots.r = !!finisher;
    if (cast === 3 && prog.hijackPersona) prog.personas[prog.hijackPersona] = true;
    for (let i = 0; i < picks; i++) {
      const cards = rollRelicChoices(this.run.relics, true, { maxChoices: 2, prog }).filter((c) => !c.isFallback);
      if (cards.length) this._takeCard(cards[Math.floor(Math.random() * cards.length)].id);
    }
  }

  _spawnRoomEnemy(kind, sx, sy) {
    if (kind === 'boss' || kind === 'boss_panning') {
      this.enemies.push(makeLordPanning());
      if (isPersonaUnlocked(this.prog, 'snip')) this._spawnPin(mx(164), my(148), -0.35, 12, false);
      this.traps.push(makeTrap({ x: mx(210), y: my(125), armTimer: 0, life: 18 }));
      return;
    }
    if (kind === 'boss_playwright') {
      this.enemies.push(makePlaywright());
      return;
    }
    if (kind === 'boss_misscue') {
      this.enemies.push(makeMissCue());
      if (isPersonaUnlocked(this.prog, 'snip')) this._spawnPin(mx(164), my(101), -0.35, 18, false);
      this.traps.push(makeTrap({ x: mx(230), y: my(141), armTimer: 0, life: 24 }));
      return;
    }
    const pt = pushPointOutOfBlocks(sx, sy, 10, ARENA.bounds, ARENA.pillars);
    const e = makeEnemy(kind, pt.x, pt.y);
    // the opening room: each shooter's first volley is slow to come, then normal speed
    const opening = this.mode === 'run' && (this.run.act || 1) === 1 && !this.run.sceneIndex;
    if (opening && (kind === 'heckler' || kind === 'turret')) e.slowFirst = true;
    if (kind === 'prompter' && ARENA.perches && ARENA.perches.length > 0) {
      const idx = Math.floor(Math.random() * ARENA.perches.length);
      e.perchIdx = idx;
      e.x = ARENA.perches[idx][0];
      e.y = ARENA.perches[idx][1];
    }
    this.enemies.push(e);
  }

  enterRoom(roomId, sceneCfg) {
    setArena(roomId);
    this.run.roomId = roomId;
    this.j.reset();
    this.input.clearTransient();
    this.enemies = [];
    this.slugs = [];
    this.exits = [];
    this.drop = null; this.drill = null;
    this.dpsLog = [];
    this.roses = [];
    this.needles = [];
    this.traps = [];
    this.dice = [];
    this.hemlines = [];
    this.tethers = [];
    this.chain = [];
    this.web = null;
    this.craters = [];
    this.claps = [];
    this.fissures = [];
    this.roulettes = [];
    this.toys = (ARENA.toys || []).map((t) => makeToy(t.kind, t.x, t.y));
    this.wave2Spawns = sceneCfg.wave2 ? sceneCfg.wave2.slice() : [];
    this.clearTimer = null;
    this.fallenBoss = null; this.bossFall = null; this.cheer = null; this.roomHadEpic = false;
    this.stageTotal = sceneCfg.isBossScene ? 0 : sceneCfg.spawns.length + (sceneCfg.wave2 || []).length;
    this.wave2Triggered = false;
    this.pendingSpawns = [];
    this.stageBanner = null;
    this.pullerWallCd = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.slicePayoffCd = 0;
    this.splitSeen.clear();

    const p = this.player;
    p.x = sceneCfg.isBossScene ? mx(sceneCfg.bossId === 'misscue' ? 103 : 91) : mx(70);
    p.y = my(125);
    p.vx = 0; p.vy = 0; p.moveVx = 0; p.moveVy = 0;
    p.dashTimer = 0; p.dashGrace = 0; p.chainDashCount = 0;
    p.ammo = this.rigClip(); p.reload = 0; p.reloadJam = false; p.wallReloadBonus = false; p.hotRounds = 0;
    p.heat = 0; p.overheated = false; p.heatHold = 0; p.whiteHotCoolTimer = 0; p.violetParryLock = false; p.secondWindReady = false; p.decreeLeap = null; p.strings = {}; p.stringFinish = null; p.frenzyArmed = {}; p.frenzyReadyAt = {}; p.frenzyWho = null; p.frenzyTimer = 0; p.frenzy = 0;
    p.disarmed = false; this.disarm = null; this.houseRule = null; p.deck = 0; p.pattern = 0; p.reflected = 0; p.ultHold = 0; p.ultLit = 0; p.ultMult = 1; this.threadPoints = [];
    p.tagT = 0; this.roses = []; this.refundAt = {};
    this.curse = null; p.swapLocked = false;
    this.roomStats = { kinds: new Set(), hits: 0 };
    this.roomBestRank = 0;
    this.script = this.mode === 'run' && !sceneCfg.isBossScene ? this._writeScript() : null;
    p.wallKickBoostTimer = 0; p.wallKickStacks = 0;
    p.iframes = Math.max(0.6, this.started ? 1.15 : 0.6); p.barrageTicks = 0;
    p.stakeState = null; p.stitchAnchor = null; p.boomerang = null; p.carryObj = null; p.oneHandTimer = 0;
    p.refundCd = { snip: 0, rig: 0, von: 0 };
    for (const pid of PERSONA_ORDER) {
      p.cds[pid].q = 0; p.cds[pid].w = 0; p.cds[pid].e = 0;
    }

    // big foes hold back until you have downed a couple of the others
    this.lateEpics = [...sceneCfg.spawns, ...this.wave2Spawns].filter(([kind]) => EPIC_NAMES[kind]);
    this.wave2Spawns = this.wave2Spawns.filter(([kind]) => !EPIC_NAMES[kind]);
    const delayWave1 = this.started && !sceneCfg.isBossScene;
    for (const [kind, sx, sy] of sceneCfg.spawns.filter(([k]) => !EPIC_NAMES[k])) {
      if (delayWave1) {
        this.pendingSpawns.push({ kind, x: sx, y: sy, timer: 1.25, max: 1.25 });
      } else {
        this._spawnRoomEnemy(kind, sx, sy);
      }
    }
    this.stageBanner = { text: sceneCfg.shortLabel, timer: 1.6, max: 1.6 };
    // a breather before the main event
    if (this.mode === 'run' && sceneCfg.isBossScene && p.hp < p.maxHp) {
      const healed = Math.min(BOSS_HEAL, p.maxHp - p.hp);
      p.hp += healed;
      this.stageBanner.sub = `CATCH YOUR BREATH: +${healed} ${healed === 1 ? 'HEART' : 'HEARTS'}`;
    }
    if (this.started) {
      const cleanTitle = String(sceneCfg.title || sceneCfg.shortLabel || '')
        .replace(/^Scene\s+[^—]+—\s*/i, '')
        .toUpperCase();
      this.stageTransition = {
        timer: 1.25,
        max: 1.25,
        actLabel: `ACT ${sceneCfg.act || 1} · SCENE ${sceneCfg.sceneNum || 1}`,
        title: cleanTitle,
        sub: sceneCfg.isBossScene ? 'MAIN EVENT' : 'CURTAIN UP'
      };
      if (this.sfx && this.sfx.curtainRise) this.sfx.curtainRise();
      else this.sfx.wave();
      if (delayWave1 && this.sfx && this.sfx.spawnPortal) this.sfx.spawnPortal();
    }
  }

  chooseRelic(relicId, opts = {}) {
    const m = this.run.pendingModal;
    if (!m || (m.kind !== 'relic' && m.kind !== 'footwork' && m.kind !== 'bridge')) return;
    if (relicId === '__encore_heal') {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 2);
      this.player.encore = clampVal(this.player.encore + 50, 0, this.player.maxEncore);
    } else {
      this._takeCard(relicId, opts);
    }
    if (m.healAmount) this.player.hp = Math.min(this.player.maxHp, this.player.hp + m.healAmount);
    else if (m.healOnClose) this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
    const next = m.nextStep;
    this._setPendingModal(null);
    const combo = relicId.startsWith('combo:') ? relicId.slice(6) : null;
    if (combo && this.mode === 'run') this._setPendingModal({ kind: 'practice', combo, next });
    else this._advanceRunStep(next);
  }

  dismissPractice() {
    const m = this.run.pendingModal;
    if (m?.kind !== 'practice') return;
    this._setPendingModal(null);
    this._advanceRunStep(m.next);
  }

  // Try a new combo on dummies in the room you just cleared. Nothing done here counts:
  // the run's numbers and your own state are set aside and put back.
  beginDrill(lesson) {
    const m = this.run.pendingModal;
    if (m?.kind !== 'practice') return;
    this._setPendingModal(null);
    this.drill = {
      next: m.next, run: this.run, player: this.player, charTime: this.charTime, time: this.time,
      roomStats: this.roomStats, script: this.script, payoffKinds: this.bossPayoffKinds, combo: this.combo, comboTimer: this.comboTimer
    };
    this.run = {
      ...this.run, comboCounts: Object.create(null), damageBy: Object.create(null), hitTypes: Object.create(null), hitIcons: Object.create(null),
      byPersona: structuredClone(this.run.byPersona)
    };
    this.player = structuredClone(this.player);
    this.charTime = { ...this.charTime };
    this.roomStats = null; this.script = null; this.bossPayoffKinds = new Set();
    // SEWN SHUT wants two that one slam can catch
    const spots = lesson.id === 'practice:sewn_shut' ? [[mx(248), my(126)], [mx(282), my(142)]] : [[mx(220), my(164)], [mx(302), my(112)]];
    for (const [x, y] of spots) {
      const pt = pushPointOutOfBlocks(x, y, 10, ARENA.bounds, ARENA.pillars);
      const shoots = lesson.id === 'practice:hemline' && x > mx(250);
      this.enemies.push(makeEnemy(shoots ? 'turretDummy' : 'dummy', pt.x, pt.y));
    }
    this.tutorial = makeTutorial([lesson]);
    this._stageLesson();
  }

  _restoreDrill() {
    const d = this.drill;
    if (!d) return null;
    this.drill = null; this.tutorial = null;
    this.run = d.run; this.player = d.player; this.charTime = d.charTime; this.time = d.time;
    this.roomStats = d.roomStats; this.script = d.script; this.bossPayoffKinds = d.payoffKinds;
    this.combo = d.combo; this.comboTimer = d.comboTimer;
    this.enemies = []; this.slugs = []; this.needles = []; this.traps = []; this.dice = []; this.chain = []; this.dpsLog = [];
    return d;
  }

  endDrill() {
    const d = this._restoreDrill();
    if (d) this._advanceRunStep(d.next);
  }

  // A cleared room leaves its reward on the floor
  _dropReward(modal) {
    const b = ARENA.bounds;
    let x = b.x + b.w / 2;
    if (Math.abs(this.player.x - x) < 40 && Math.abs(this.player.y - my(125)) < 40) x += 56; // not underfoot
    const pt = pushPointOutOfBlocks(x, my(125), 10, b, ARENA.pillars);
    this.drop = { x: pt.x, y: pt.y, arm: 0.6, modal };
    this.sfx.spawnPortal?.();
  }

  chooseIntermission(dealIdx) {
    const m = this.run.pendingModal;
    if (!m || m.kind !== 'intermission' || !Array.isArray(m.deals) || m.deals.length === 0) return;
    const deal = m.deals[dealIdx] || m.deals[0];
    if (deal.bridgeChoice && deal.bridgeChoice.id !== '__encore_heal') {
      applyRelicChoice(this.run.relics, deal.bridgeChoice.id);
    }
    if (deal.healAmount) {
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + deal.healAmount);
    }
    if (deal.newRelic) {
      applyRelicChoice(this.run.relics, deal.newRelic.id);
    }
    if (deal.upgradeEquipped) {
      upgradeFirstLv1Relic(this.run.relics, this.prog);
    }
    if (deal.curse) {
      this.run.criticCurse = true;
    }
    this.run.intermissionPicked = deal.id;
    this._setPendingModal(null);
    this._advanceRunStep(m.nextStep || 'act2_start');
  }

  setupModeEntities() {
    this.enemies.length = 0;
    if (this.mode === 'misscue') {
      setArena('promptCorner');
      this.enemies.push(makeMissCue());
      if (isPersonaUnlocked(this.prog, 'snip')) this._spawnPin(mx(164), my(101), -0.35, 18, false);
      this.traps.push(makeTrap({ x: mx(230), y: my(141), armTimer: 0, life: 24 }));
    } else if (this.mode === 'run') {
      const cfg = getSceneConfig(this.run);
      this.enterRoom(cfg.roomId, cfg);
    } else if (this.mode === 'playwright') {
      setArena('writersStudy');
      this.enemies.push(makePlaywright());
    } else if (this.mode === 'boss') {
      setArena('mainHall');
      this.enemies.push(makeLordPanning());
      if (isPersonaUnlocked(this.prog, 'snip')) this._spawnPin(mx(164), my(148), -0.35, 12, false);
      this.traps.push(makeTrap({ x: mx(210), y: my(125), armTimer: 0, life: 18 }));
    } else if (this.mode === 'rehearse') {
      if (this.rehearsal) this._setupRehearsal();
    } else if (this.mode === 'tutorial') {
      setArena('mainHall');
      this.enemies.push(makeEnemy('dummy', mx(223), my(159)));
      this.enemies.push(makeEnemy('dummy', mx(244), my(144)));
      this._stageLesson();
      this.started = true;
    } else if (this.mode === 'sandbox') {
      setArena('mainHall');
      this.enemies.push(makeEnemy('dummy', mx(230), my(125)));
      this.enemies.push(makeEnemy('dummy', mx(330), my(167)));
      this.enemies.push(makeEnemy('turretDummy', mx(260), my(68)));
      this.traps.push(makeTrap({ x: mx(197), y: my(148), armTimer: 0, life: 99 }));
      this._spawnPin(157, 101, -0.35, 99, false);
      const sl = makeSlug({
        x: mx(152), y: my(125), vx: 6, vy: 0, team: 'p', dmg: 6,
        col: '#5ee0a8', hanging: true, life: 6
      });
      sl.hangPhase = 'hover';
      sl.hangTimer = 4.0;
      this.slugs.push(sl);
    } else {
      setArena('mainHall');
      this.spawnWave(1);
    }
  }

  // SNIP's thrown shears ride the Pin rules (punch them, shoot them, wear them), but they fly:
  // out to the cursor, a spin there, then home.
  _throwShears(aim, count, dmg, lanceBonus) {
    const p = this.player;
    const inp = this.input;
    const want = !inp.mouseMoved || inp.touchActive ? SHEARS.range : distBetween(p.x, p.y, inp.mouseX, inp.mouseY);
    const reach = clampVal(want, SHEARS.minRange, SHEARS.range);
    const b = ARENA.bounds;
    for (let i = 0; i < count; i++) {
      const side = (i - (count - 1) / 2) * SHEARS.spread;
      const tx = p.x + Math.cos(aim) * reach - Math.sin(aim) * side;
      const ty = p.y + Math.sin(aim) * reach + Math.cos(aim) * side;
      const a = angleBetween(p.x, p.y, tx, ty);
      const n = makeNeedle({ x: p.x + Math.cos(a) * 8, y: p.y + Math.sin(a) * 8, angle: a, spin: 18, life: 6, dmg: SHEARS.lance });
      Object.assign(n, {
        shears: true, phase: 'out', hang: SHEARS.hang, hit: dmg, r: SHEARS.radius, zipUsed: true, lanceBonusDmg: lanceBonus,
        tx: clampVal(tx, b.x + 8, b.x + b.w - 8),
        ty: clampVal(ty, b.y + 8, b.y + b.h - 8)
      });
      this.needles.push(n);
    }
  }

  // Each RIG round through the Shears keeps them spinning longer, up to SHEARS.maxHang in all.
  _feedShears(n, s) {
    if (!n.shears || !s.rigRound || s.fedShears || n.phase === 'back') return;
    s.fedShears = true;
    const add = Math.min(SHEARS.feed, SHEARS.maxHang - SHEARS.hang - (n.fed || 0));
    if (add <= 0) return;
    n.fed = (n.fed || 0) + add;
    n.hang += add;
    n.life += add;
    n.maxLife += add;
    this.j.addRing(n.x, n.y, 13, '#5ee0a8', 0.18);
    this.j.floatText(n.x, n.y - 12, SHEARS.hang + n.fed >= SHEARS.maxHang ? 'MAX SPIN' : '+SPIN', '#5ee0a8', 0.4, { kind: 'word' });
  }

  // false once they are back in her hand
  _flyShears(n, dt) {
    const p = this.player;
    if (n.phase === 'hang') {
      if ((n.hang -= dt) <= 0) { n.phase = 'back'; n.hitCooldown.clear(); }
      return true;
    }
    const tx = n.phase === 'out' ? n.tx : p.x, ty = n.phase === 'out' ? n.ty : p.y;
    const d = distBetween(n.x, n.y, tx, ty);
    const step = (n.phase === 'out' ? SHEARS.outSpeed : SHEARS.backSpeed) * dt;
    if (n.phase === 'back' && d <= step + 8) return false;
    if (d <= step) { n.x = tx; n.y = ty; n.phase = 'hang'; n.hitCooldown.clear(); return true; }
    n.dx = (tx - n.x) / d; n.dy = (ty - n.y) / d;
    n.x += n.dx * step; n.y += n.dy * step;
    return true;
  }

  _spawnPin(x, y, angle, life = 4.5, fromLooseThread = false, dmgOverride = null) {
    const ltLv = getRelicLevel(this.run.relics, 'loose_thread');
    if (fromLooseThread) {
      let count = 0;
      for (let i = 0; i < this.needles.length; i++) if (this.needles[i].fromLooseThread) count++;
      if (count >= 2) return null;
    }
    const pt = pushPointOutOfBlocks(x, y, 8, ARENA.bounds, ARENA.pillars);
    const n = makeNeedle({
      x: pt.x, y: pt.y, angle, mode: 'pin',
      life: fromLooseThread && ltLv >= 2 ? life + 2.5 : life,
      dmg: dmgOverride ?? (fromLooseThread && ltLv >= 2 ? 7 : 4),
      fromLooseThread
    });
    this.needles.push(n);
    return n;
  }

  spawnWave(num) {
    this.wave = num;
    this.enemies.length = 0;
    const plan = [];
    if (num === 1) {
      plan.push(['ticketTaker', mx(284), my(80)], ['ticketTaker', mx(297), my(172)], ['heckler', mx(345), my(125)]);
    } else if (num === 2) {
      plan.push(['usher', mx(299), my(125)], ['heckler', mx(342), my(80)], ['ticketTaker', mx(317), my(183)], ['brute', mx(337), my(141)]);
    } else {
      const imps = Math.min(4, 2 + Math.floor(num / 2));
      for (let i = 0; i < imps; i++) {
        plan.push(['ticketTaker', 170 + Math.random() * 115, 48 + Math.random() * 115]);
      }
      for (let i = 0; i < Math.min(3, 1 + Math.floor(num / 2)); i++) {
        plan.push(['heckler', 225 + Math.random() * 140, 54 + Math.random() * 151]);
      }
      if (num >= 2) plan.push(['usher', mx(322), my(127)]);
    }

    for (const [kind, sx, sy] of plan) {
      const pt = pushPointOutOfBlocks(sx, sy, 10, ARENA.bounds, ARENA.pillars);
      const x = distBetween(pt.x, pt.y, this.player.x, this.player.y) < 55 ? ARENA.bounds.x + ARENA.bounds.w - 28 : pt.x;
      this.enemies.push(makeEnemy(kind, x, pt.y));
    }

    if (num > 1) {
      this.sfx.wave();
      this.j.floatText(mx(200), 64, `WAVE ${num}`, '#ffcb47', 1.0, { kind: 'word' });
      this.player.hp = Math.min(this.player.maxHp, this.player.hp + 1);
    }
  }

  toggleMode() {
    const order = ['run', 'misscue', 'boss', 'playwright', 'sandbox', 'combat'];
    const idx = order.indexOf(this.mode);
    this.reset(order[(idx + 1) % order.length]);
  }

  countMantleNeedles() {
    if (this.getActivePersona().id !== 'von') return 0;
    let n = 0;
    for (let i = 0; i < this.needles.length; i++) if (this.needles[i].mode === 'mantle') n++;
    return n;
  }

  countPrismNeedles() {
    if (this.getActivePersona().id !== 'rig') return 0;
    let n = 0;
    for (let i = 0; i < this.needles.length; i++) if (this.needles[i].mode === 'prism') n++;
    return n;
  }

  tryUseSpellCooldown(personaId, slotKey) {
    const p = this.player;
    if (p.cds[personaId][slotKey] > 0) { this.sfx.whiff(); return false; }
    p.cds[personaId][slotKey] = PERSONAS[personaId].spells[slotKey].cd;
    p.atkCd = Math.max(p.atkCd, 0.28);
    noteCast(this, `${personaId}.${slotKey}`);
    return true;
  }

  tryUseEncore() {
    const p = this.player;
    if (p.ultHold > 0) {
      this.j.floatText(p.x, p.y - 19, `R IN ${Math.ceil(p.ultHold)}s`, '#e8432e', 0.6, { kind: 'word' });
      this.sfx.whiff();
      return false;
    }
    if (p.encore < p.maxEncore) {
      this.j.floatText(p.x, p.y - 19, 'NEED ENCORE', '#e8432e', 0.45, { kind: 'word' });
      this.sfx.whiff();
      return false;
    }
    p.encore = 0;
    return true;
  }

  // Hit-only Encore + capped setup cooldown refund (1/persona/0.25s; comped & Scene Steal excluded)
  registerPayoff(kind, setupPersona = null, opts = {}) {
    if (this.enemies.length === 0) return;
    this.note(`combo:${kind}`);
    const p = this.player;
    const base = ENCORE_REWARDS[kind] || 0;
    const repeat = kind !== 'break' && p.recentPayoffs.includes(kind);
    const gain = repeat ? Math.round(base * 0.5) : base;
    if (gain > 0 && isSlotUnlocked(this.prog, 'r')) p.encore = clampVal(p.encore + gain, 0, p.maxEncore);
    if (kind !== 'break') {
      p.recentPayoffs.push(kind);
      if (p.recentPayoffs.length > 2) p.recentPayoffs.shift();
    }
    if (!this._inSceneSteal) p.payoffSinceShift = true;
    this.bossPayoffKinds.add(kind);
    this.run.totalPayoffs++;
    this._notifyDiscovery(kind);
    const known = !DRAFT_COMBOS[kind] || this.hasComboUnlocked(kind);
    if (known && CHEERED.includes(kind)) {
      const at = this.cheerAt && this.cheerAt.at === this.time ? this.cheerAt : (this.lastHit || p);
      const entry = COMBO_CODEX[kind === 'shatter' ? 'mantle' : kind];
      this.celebrate(`${entry.name}!`, entry.accent, at.x, at.y);
    }
    if (kind !== 'break' && known && this.onCombo) this.onCombo(kind);
    if (!opts.comped && !this._inSceneSteal) {
      this._comboRefund(kind);
      this._comboRelics(kind);
      if (this.roomStats && kind !== 'break') {
        this.roomStats.kinds.add(kind);
        this._followScript(kind);
      }
      if (kind !== 'break' && kind !== 'counter' && p.violetParryLock && p.ctrCd > 0 && getRelicLevel(this.run.relics, 'violet_encore') >= 2) {
        p.ctrCd = Math.max(0, p.ctrCd - 1.0);
        if (p.ctrCd <= 0) p.violetParryLock = false;
        this.j.floatText(p.x, p.y + 26, 'PARRY -1s', '#c77dff', 0.65, { kind: 'word' });
      }
    }
    if (kind !== 'break' && !opts.comped && !this._inSceneSteal) this._phraseLink(kind);

    if (setupPersona && !opts.comped && !this._inSceneSteal && p.cds[setupPersona]) {
      if (!p.refundCd) p.refundCd = { snip: 0, rig: 0, von: 0 };
      if ((p.refundCd[setupPersona] || 0) <= 0) {
        p.refundCd[setupPersona] = 0.25;
        const sc = p.cds[setupPersona];
        sc.q = Math.max(0, sc.q - 1.0);
        sc.w = Math.max(0, sc.w - 1.0);
        sc.e = Math.max(0, sc.e - 1.0);
      }
    }
  }

  _writeScript() {
    const open = SCRIPT_KINDS.filter((k) => COMBO_CODEX[k] && this.hasComboUnlocked(k)
      && [...COMBO_CODEX[k].formula.matchAll(/\[(\d):/g)].every((m) => isPersonaUnlocked(this.prog, PERSONA_ORDER[m[1] - 1])));
    if (!open.length) return null;
    const kind = open[Math.floor(Math.random() * open.length)];
    return { kind, need: SCRIPT_TWICE.includes(kind) ? 2 : 1, have: 0 };
  }

  _followScript(kind) {
    const s = this.script;
    if (!s || s.have >= s.need || (kind === 'shatter' ? 'mantle' : kind) !== s.kind) return;
    if (++s.have < s.need) return;
    const p = this.player;
    if (isSlotUnlocked(this.prog, 'r')) p.encore = clampVal(p.encore + SCRIPT_ENCORE, 0, p.maxEncore);
    this._shaveCooldowns(3);
    this.j.floatText(p.x, p.y - 44, 'SCRIPT NAILED!', '#ffcb47', 1.2, { kind: 'word' });
    this.sfx.jackpot();
  }

  gradeRoom() {
    const st = this.roomStats;
    if (!st) return 'C';
    const s = this.script;
    const score = st.kinds.size + (this.roomBestRank >= 3 ? 1 : 0) + (s && s.have >= s.need ? 1 : 0) - st.hits;
    return score >= 4 ? 'S' : score >= 3 ? 'A' : score >= 1 ? 'B' : 'C';
  }

  // Effects that relics hang on one particular combo, at whoever was hit last.
  _comboRelics(kind) {
    this._secondWind(kind);
    const hit = this.lastHit;
    if (!hit) return;
    const relics = this.run.relics;
    const fan = getRelicLevel(relics, 'knife_fan');
    if (kind === 'carve' && fan) {
      const n = fan >= 2 ? 5 : 3;
      const aim = angleBetween(this.player.x, this.player.y, hit.x, hit.y);
      for (let i = 0; i < n; i++) {
        const a = aim + (i - (n - 1) / 2) * 0.55;
        const pt = pushPointOutOfBlocks(hit.x + Math.cos(a) * 30, hit.y + Math.sin(a) * 30, 6, ARENA.bounds, ARENA.pillars);
        this._spawnPin(pt.x, pt.y, a, 3.5, false);
      }
    }
  }

  // Second Wind relic: a big combo boosts the next spell, whoever casts it.
  _secondWind(kind) {
    const lv = getRelicLevel(this.run.relics, 'second_wind');
    const p = this.player;
    if (!lv || p.secondWindReady) return;
    if (!BIG_COMBOS.includes(kind) && !(lv >= 2 && SMALL_COMBOS.includes(kind))) return;
    p.secondWindReady = true;
    this.j.addRing(p.x, p.y, 20, '#7df9ff', 0.25);
    this.sfx.playTone(587, 880, 0.08, 'triangle', 0.06);
  }

  _comboRefund(kind) {
    const what = COMBO_REFUND[kind];
    if (!what) return;
    const at = this.refundAt || (this.refundAt = {});
    if (this.time - (at[kind] ?? -9) < REFUND_EVERY) return;
    const p = this.player;
    let text = null;
    if (what === 'ammo' && (p.ammo < this.rigClip() || p.reload > 0)) { p.ammo = this.rigClip(); p.reload = 0; p.reloadJam = false; p.wallReloadBonus = false; text = 'RELOADED'; }
    else if (what === 'heat' && (p.heat > 0.05 || p.overheated)) { p.heat = 0; p.overheated = false; text = 'COOLED'; }
    else if (what === 'dash' && p.dashCharges < 1) { p.dashCharges = 1; p.dashRecharge = 0; text = 'DASH BACK'; }
    else if (what === 'cds') text = this._shaveCooldowns(1) ? 'COOLDOWNS -1s' : null;
    if (!text) return;
    at[kind] = this.time;
    this.j.floatText(p.x, p.y + 16, text, '#7df9ff', 0.8, { kind: 'word' });
    this.sfx.playTone(880, 1320, 0.07, 'triangle', 0.06);
  }

  _shaveCooldowns(sec) {
    let any = false;
    for (const cds of Object.values(this.player.cds)) {
      for (const k of ['q', 'w', 'e']) if (cds[k] > 0) { cds[k] = Math.max(0, cds[k] - sec); any = true; }
    }
    return any;
  }

  consumeUnhingedBonus() {
    return 0;
  }

  consumeWallKickMomentum() {
    const p = this.player;
    if (p.wallKickBoostTimer > 0 && p.wallKickStacks > 0) {
      const stacks = p.wallKickStacks;
      const mult = stacks >= 2 ? 1.6 : 1.3;
      p.wallKickBoostTimer = 0;
      p.wallKickStacks = 0;
      if (this.sfx && this.sfx.momentumBoost) this.sfx.momentumBoost();
      this.j.addRing(p.x, p.y, 26, stacks >= 2 ? '#ffcb47' : '#5ee0a8', 0.24);
      this.j.spark(p.x, p.y, stacks >= 2 ? '#ffcb47' : '#5ee0a8', 10, 78, 0.26);
      this.j.floatText(p.x, p.y - 24, `MOMENTUM X${mult.toFixed(1)}!`, stacks >= 2 ? '#ffcb47' : '#5ee0a8', 0.65, { kind: 'word' });
      return { mult, stacks, active: true };
    }
    return { mult: 1.0, stacks: 0, active: false };
  }

  _applyForce(ox, oy, angle, radius, spread, dmgMult = 1) {
    const res = this.fx.applyForceArc(ox, oy, angle, radius, spread, this.slugs, this.traps, this.needles, dmgMult);
    if (res.boostedStaked && this.player.stakeState) {
      const aipLv = getRelicLevel(this.run.relics, 'all_in_punch');
      if (aipLv >= 1) this._payOutStake(angle, aipLv >= 2, true);
    }
    return res;
  }

  // What a reflected hit is worth now, and count it against the meter.
  _reflectDamage(dmg) {
    const p = this.player;
    const full = Math.min(1, (p.reflected || 0) / REFLECT_CAP);
    p.reflected = Math.min(REFLECT_CAP, (p.reflected || 0) + dmg);
    return Math.max(1, Math.round(dmg * (1 - (1 - REFLECT_FLOOR) * full)));
  }

  // [flame, hot core] for VON's current heat: amber cold, orange warm, blue at full ramp
  vonFlame() {
    const k = this.vonWarmth();
    return k >= 0.99 ? ['#3b8cff', '#aee6ff'] : k >= 0.5 ? ['#ff6a2a', '#ffcb47'] : ['#dfa43a', '#ffe3a0'];
  }

  vonWarmth() {
    return this.inFrenzy('von') ? 1 : clampVal(this.player.heat / VON_RAMP_HEAT, 0, 1);
  }

  vonRamp() {
    const k = this.vonWarmth();
    return VON_RAMP[0] + (VON_RAMP[1] - VON_RAMP[0]) * k;
  }

  // White enemy shots are paper: a left click tears them, and nothing else does. Returns how many went.
  _breakSoft(hit) {
    let n = 0;
    for (let i = this.slugs.length - 1; i >= 0; i--) {
      const q = this.slugs[i];
      if (!q.soft || q.team !== 'e' || !hit(q)) continue;
      this.slugs.splice(i, 1);
      this.j.spark(q.x, q.y, '#fff6e5', 4, 40, 0.18);
      n++;
    }
    if (n) this.sfx.slice();
    return n;
  }

  _payOutStake(aimOverride = null, launchAlongAim = false, fromPunch = false) {
    const p = this.player;
    if (!p.stakeState) return;
    const stakedIds = new Set(p.stakeState.ids || []);
    const liveSlugs = this.slugs.filter((s) => stakedIds.has(s.id));
    if (liveSlugs.length === 0) {
      p.stakeState = null;
      return;
    }
    const hoverNow = this.slugs.filter((s) => s.team === 'p' && s.hanging && s.hangPhase === 'hover').length;
    const toSpawn = Math.min(liveSlugs.length, Math.max(0, (p.stakeState.cap || 6) - hoverNow));
    const baseAim = aimOverride != null ? aimOverride : p.aim;
    const countTotal = liveSlugs.length + toSpawn;
    let slotIdx = 0;
    const launchVel = (idx) => {
      const off = countTotal > 1 ? (idx - (countTotal - 1) * 0.5) * 0.08 : 0;
      const a = baseAim + off;
      return { a, vx: Math.cos(a) * 340, vy: Math.sin(a) * 340 };
    };
    let k = 0;
    for (const s of liveSlugs) {
      s.staked = false;
      if (!s.boosted) {
        s.dmg = s.hem ? HEM_DMG : launchAlongAim ? 14 : 12;
        s.life = Math.max(s.life, 3.4);
        if (launchAlongAim) {
          const lv = launchVel(slotIdx++);
          s.hanging = false;
          s.hangPhase = 'accel';
          s.seek = false;
          s.pierce = Math.max(s.pierce || 1, 2);
          s.col = '#ffcb47';
          s.vx = lv.vx;
          s.vy = lv.vy;
          s.baseAngle = lv.a;
        } else {
          s.seek = true;
          s.hangTimer = fromPunch ? 0.12 : 0.6;
        }
      }
      if (k < toSpawn) {
        const ringA = (k / Math.max(1, toSpawn)) * Math.PI * 2;
        const pt = pushPointOutOfBlocks(s.x + Math.cos(ringA) * 14, s.y + Math.sin(ringA) * 14, 6, ARENA.bounds, ARENA.pillars);
        if (launchAlongAim) {
          const lv = launchVel(slotIdx++);
          const bonus = makeSlug({
            x: pt.x, y: pt.y, vx: lv.vx, vy: lv.vy,
            team: 'p', dmg: s.hem ? HEM_DMG : 14, col: '#ffcb47', hanging: false, life: 3.4, pierce: 2
          });
          bonus.hangPhase = 'accel';
          this.slugs.push(bonus);
        } else {
          const bonus = makeSlug({
            x: pt.x, y: pt.y, vx: Math.cos(ringA) * 8, vy: Math.sin(ringA) * 8,
            team: 'p', dmg: s.hem ? HEM_DMG : 12, col: '#5ee0a8', hanging: true, life: 3.4
          });
          bonus.hangPhase = 'hover';
          bonus.hangTimer = fromPunch ? 0.16 : 0.75;
          bonus.seek = true;
          this.slugs.push(bonus);
        }
        k++;
      }
    }
    p.stakeState = null;
    this.j.spark(p.x, p.y, '#ffcb47', 12, 70, 0.3);
    this.j.floatText(p.x, p.y - 24, fromPunch ? 'ALL-IN PAYOUT!' : 'DOUBLED!', '#ffcb47', 0.8, { kind: 'word' });
    this.sfx.jackpot();
  }

  consumeSecondWind() {
    const p = this.player;
    if (!p.secondWindReady) return false;
    p.secondWindReady = false;
    this.j.addRing(p.x, p.y, 24, '#7df9ff', 0.28);
    this.j.spark(p.x, p.y, '#7df9ff', 8, 62, 0.24);
    this.j.floatText(p.x, p.y - 26, 'SECOND WIND!', '#7df9ff', 0.7, { kind: 'word' });
    this.sfx.playTone(660, 1180, 0.1, 'triangle', 0.08);
    return true;
  }

  _triggerRoyalFinale(p) {
    this.j.addRing(p.x, p.y, 76, '#ffcb47', 0.42);
    this.j.addRing(p.x, p.y, 46, '#e8432e', 0.3);
    this.j.bump(5.0, 0.032);
    this.sfx.slam();
    this.j.floatText(p.x, p.y - 24, 'ROYAL FINALE!', '#ffcb47', 0.82, { kind: 'word' });
    for (const e of this.enemies.slice()) {
      const d = distBetween(p.x, p.y, e.x, e.y);
      if (d > 76 + e.r) continue;
      const oa = angleBetween(p.x, p.y, e.x, e.y);
      this.damageEnemy(e, 32, Math.cos(oa) * 220, Math.sin(oa) * 220, {
        ult: true, col: '#ffcb47', crit: true, thrown: true, stun: 0.6, dmgClass: 'payoff', payoff: 'barrage', poise: 30, tearPage: true, srcX: p.x, srcY: p.y
      });
    }
    for (const tr of this.traps) if (tr.detonateTimer < 0) this.fx.queueTrapDetonation(tr, true, 0.06);
    this._checkForceCrackDice(p.x, p.y, p.aim, 76, Math.PI);
  }

  _finishDecreeLeap(dl) {
    const p = this.player;
    if (dl.scorched && !p.overheated) {
      p.heat = Math.max(0, p.heat - 0.5);
      this.j.floatText(p.x, p.y - 28, 'SCORCHED DECREE!', '#ff8a3d', 0.78, { kind: 'word' });
    }
    const rad = Math.round(PERSONAS.von.spells.w.radius * (dl.wkActive ? 1.25 : 1));
    this.craters.push({ x: p.x, y: p.y, life: 0.45, max: 0.45 });
    this.j.addRing(p.x, p.y, rad, dl.scorched ? '#ff8a3d' : (dl.wkActive ? '#ffcb47' : '#dfa43a'), 0.28);
    this.j.bump(3.8, 0.032);
    this.sfx.slam();

    const radialHitIds = new Set();
    for (const e of this.enemies) {
      if (distBetween(p.x, p.y, e.x, e.y) <= rad + e.r) {
        radialHitIds.add(e.id);
        const oa = angleBetween(p.x, p.y, e.x, e.y);
        const shatterBonus = this.fx.tryBladeShatter(e, this.needles, this.run.relics, p);
        if (shatterBonus > 0) this.registerPayoff('shatter', 'snip');
        this.damageEnemy(e, dl.dmg + shatterBonus, Math.cos(oa) * 210 * dl.mult, Math.sin(oa) * 210 * dl.mult, {
          col: '#ffcb47', crit: true, thrown: true, stun: 0.35, direct: true,
          dmgClass: shatterBonus > 0 ? 'payoff' : 'spell',
          payoff: shatterBonus > 0 ? 'shatter' : null,
          poise: shatterBonus >= 14 ? 20 : 0, tearPage: shatterBonus >= 14,
          srcX: p.x, srcY: p.y
        });
      }
    }

    const tfLv = getRelicLevel(this.run.relics, 'table_flip');
    for (const tr of this.traps) {
      if (tr.detonateTimer < 0 && distBetween(p.x, p.y, tr.x, tr.y) <= rad + 8) {
        if (tfLv >= 1) {
          const oa = angleBetween(p.x, p.y, tr.x, tr.y);
          tr.vx = Math.cos(oa) * 200;
          tr.vy = Math.sin(oa) * 200;
          tr.flungTimer = 0.35;
          tr.overcharged = true;
          tr.dragEnemyId = null;
        } else {
          this.fx.queueTrapDetonation(tr, true, 0);
        }
      }
    }
    // combos first: they take the die or the wire before the plain slam does
    const sx1 = p.x + Math.cos(dl.aim) * (PERSONAS.von.spells.w.crackLen || 88);
    const sy1 = p.y + Math.sin(dl.aim) * (PERSONAS.von.spells.w.crackLen || 88);
    onSlam(this, dl, rad, sx1, sy1);
    this._checkForceCrackDice(p.x, p.y, dl.aim, rad + 12, Math.PI);
    this._triggerForceToys(p.x, p.y, dl.aim, rad + 12, Math.PI);

    // Directional seismic crack along leap aim
    const len = (PERSONAS.von.spells.w.crackLen || 88) + (dl.hcLv >= 1 ? 28 : 0) + (dl.scorched ? 16 : 0);
    const halfW = dl.scorched ? 16 : 13;
    const x1 = clampVal(p.x + Math.cos(dl.aim) * len, ARENA.bounds.x + 6, ARENA.bounds.x + ARENA.bounds.w - 6);
    const y1 = clampVal(p.y + Math.sin(dl.aim) * len, ARENA.bounds.y + 6, ARENA.bounds.y + ARENA.bounds.h - 6);
    this.fissures.push({ x0: p.x, y0: p.y, x1, y1, scorched: !!dl.scorched, life: 0.36, max: 0.36 });
    const crackBonus = (dl.scorched ? 4 : 0) + (dl.hcLv >= 2 ? 3 : 0);
    const crackPoise = 12 + (dl.hcLv >= 2 ? 6 : 0);
    const crackCol = dl.scorched ? '#ff8a3d' : '#ffcb47';
    markLaunched(this, this.enemies.filter((e) => radialHitIds.has(e.id) || simPointToSegDist(e.x, e.y, p.x, p.y, x1, y1) <= e.r + halfW));
    for (const e of this.enemies) {
      if (simPointToSegDist(e.x, e.y, p.x, p.y, x1, y1) > e.r + halfW) continue;
      let passPoise = crackPoise;
      if (!e.isBoss && e.maxPoise > 0 && e.stunTimer <= 0) {
        this.applyPoise(e, crackPoise, null);
        passPoise = 0;
      }
      if (radialHitIds.has(e.id)) {
        this.damageEnemy(e, Math.max(4, crackBonus), 0, 0, {
          col: crackCol, crit: true, direct: true, tearPage: true, poise: passPoise, dmgClass: 'payoff', srcX: p.x, srcY: p.y
        });
      } else {
        this.damageEnemy(e, dl.dmg + crackBonus, Math.cos(dl.aim) * 190 * dl.mult, Math.sin(dl.aim) * 190 * dl.mult, {
          col: crackCol, crit: true, thrown: true, stun: 0.45, direct: true, tearPage: true, poise: passPoise, dmgClass: 'spell', srcX: p.x, srcY: p.y
        });
      }
    }

    let crackBoostedStaked = false;
    for (const s of this.slugs) {
      if (s.team === 'e' || s.isShrapnel || s.boosted || s.isSoloist || s.heavy) continue;
      if (simPointToSegDist(s.x, s.y, p.x, p.y, x1, y1) <= s.r + halfW) {
        if (s.staked) crackBoostedStaked = true;
        this.fx.hyperBoostSlug(s, dl.aim, dl.mult, true);
      }
    }
    if (crackBoostedStaked && p.stakeState) {
      const aipLv = getRelicLevel(this.run.relics, 'all_in_punch');
      if (aipLv >= 1) this._payOutStake(dl.aim, aipLv >= 2, true);
    }
    for (const n of this.needles) {
      if (n.mode !== 'pin' && n.mode !== 'prism') continue;
      if (simPointToSegDist(n.x, n.y, p.x, p.y, x1, y1) <= n.r + halfW) {
        this.fx.launchNeedleLance(n, dl.aim, dl.mult, true);
      }
    }
    for (const tr of this.traps) {
      if (tr.detonateTimer >= 0 || tr.flungTimer > 0) continue;
      if (simPointToSegDist(tr.x, tr.y, p.x, p.y, x1, y1) <= tr.r + halfW) {
        this.fx.queueTrapDetonation(tr, true, 0.04);
      }
    }
    const hrLv = getRelicLevel(this.run.relics, 'high_roller');
    for (let i = this.dice.length - 1; i >= 0; i--) {
      const die = this.dice[i];
      if (die.cracked || !die.set) continue;
      if (simPointToSegDist(die.x, die.y, p.x, p.y, x1, y1) > die.r + halfW) continue;
      if (hrLv >= 1 && !die.highRoller) {
        die.highRoller = true;
        die.vx = Math.cos(dl.aim) * 280;
        die.vy = Math.sin(dl.aim) * 280;
        die.lastAngle = dl.aim;
        die.life = Math.max(die.life, 1.6);
        die.bounces = 0;
        this.j.floatText(die.x, die.y - 16, 'HIGH ROLLER!', '#ffcb47', 0.56, { kind: 'word' });
      } else {
        const isJackpot = this.fx.crackLoadedDie(
          die, true, this.enemies, this.slugs, this.traps,
          (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
          (kind, setup, opts) => this.registerPayoff(kind, setup, opts),
          this.splitSeen, this.run.relics
        );
        if (isJackpot) this.barks.trigger(this.getActivePersona().id, 'event', 'jackpot', this.sfx, { intense: true });
        this.dice.splice(i, 1);
      }
    }
  }

  _performSceneSteal(personaId, aim, sprites = null) {
    const p = this.player;
    const stealPer = PERSONAS[personaId];
    if (!stealPer) return;
    this._inSceneSteal = true;
    if (sprites && sprites.getPlayerFrame) {
      this.j.addAfterimage(p.x, p.y, sprites.getPlayerFrame(personaId, 'attack', 0), Math.cos(aim) < 0, 0.34);
    }
    this.j.bump(3.6, 0.055);
    this.j.addRing(p.x, p.y, 44, stealPer.accent, 0.34);
    this.j.floatText(p.x, p.y - 26, `${stealPer.name} STEALS!`, stealPer.accent, 0.72, { kind: 'word' });
    this.barks.trigger(personaId, 'sceneSteal', null, this.sfx, { force: true, glitch: true, intense: true });

    if (personaId === 'snip') {
      const rad = 34;
      const spread = stealPer.primary.halfSpreads[0];
      this.j.addSlash(p.x, p.y, aim, rad, spread, '#ff3d9a', 0.18, false, 'snipLight', false);
      this.sfx.slash();
      for (const e of this.enemies) {
        if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, rad, spread)) {
          this.damageEnemy(e, (stealPer.id === 'snip' ? 5 : 8), Math.cos(aim) * 55, Math.sin(aim) * 55, {
            col: '#ff3d9a', bleed: 1, dmgClass: 'basic', srcX: p.x, srcY: p.y
          });
        }
      }
      for (const off of [-0.35, 0.35]) {
        const pa = aim + off;
        const n = this._spawnPin(p.x + Math.cos(pa) * 36, p.y + Math.sin(pa) * 36, pa, 4.5, false);
        if (n) n.comped = true;
      }
      if (this.hasComboUnlocked('cut_fuse')) {
        this.fx.cutFuseTraps(p.x, p.y, aim, rad, spread, this.traps, this.run.relics, () => this._notifyDiscovery('cut_fuse'));
      }
      this._triggerBladeToys(p.x, p.y, aim, rad, spread);
      const res = this.fx.applyBladeArc(p.x, p.y, aim, rad, spread, this.slugs, this.run.relics);
      if (res.removeIds.size > 0) {
        this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
        for (const ns of res.newSlugs) { ns.comped = true; this.slugs.push(ns); }
      }
    } else if (personaId === 'rig') {
      this.j.addSlash(p.x, p.y, aim, stealPer.primary.cardRange, 0.72, '#dfa43a', 0.14, false, 'rigCard', false);
      for (const e of this.enemies) {
        if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, 64, 0.9)) {
          e.cardMarkedTimer = 4.0;
        }
        if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, stealPer.primary.cardRange, 0.72)) {
          this.damageEnemy(e, stealPer.primary.cardDmg, Math.cos(aim) * 45, Math.sin(aim) * 45, {
            col: '#dfa43a', dmgClass: 'basic', srcX: p.x, srcY: p.y
          });
        }
      }
      for (const off of [-0.28, 0, 0.28]) {
        const sa = aim + off;
        this.slugs.push(makeSlug({
          x: p.x + Math.cos(sa) * 9, y: p.y + Math.sin(sa) * 9,
          vx: Math.cos(sa) * 190, vy: Math.sin(sa) * 190,
          team: 'p', dmg: stealPer.primary.slugDmg, col: '#5ee0a8', hanging: true, life: 3.0, comped: true
        }));
      }
      this.sfx.shot();
    } else {
      const rad = 36;
      const spread = stealPer.primary.halfSpreads[0];
      this.j.addSlash(p.x, p.y, aim, rad, spread, '#dfa43a', 0.19, false, 'vonFist', false);
      this.j.addRing(p.x, p.y, rad, '#ffcb47', 0.26);
      this.sfx.punch();
      for (const e of this.enemies) {
        if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, rad + 2, spread)) {
          this.damageEnemy(e, (stealPer.id === 'snip' ? 5 : 8), Math.cos(aim) * 120, Math.sin(aim) * 120, {
            col: '#dfa43a', dmgClass: 'basic', srcX: p.x, srcY: p.y
          });
        }
      }
      const prevLanceIds = new Set(this.needles.filter((n) => n.mode === 'lance').map((n) => n.id));
      const prevBoostIds = new Set(this.slugs.filter((s) => s.boosted).map((s) => s.id));
      this._applyForce(p.x, p.y, aim, rad + 4, spread, 1.0);
      for (const n of this.needles) if (n.mode === 'lance' && !prevLanceIds.has(n.id)) n.comped = true;
      for (const s of this.slugs) if (s.boosted && !prevBoostIds.has(s.id)) s.comped = true;
      this._checkForceCrackDice(p.x, p.y, aim, rad + 4, spread);
      this._triggerForceToys(p.x, p.y, aim, rad + 4, spread);
    }
    this._inSceneSteal = false;
  }

  applyPoise(e, amount, payoffKind = null) {
    if (!e || e.guarding || e.lap || e.maxPoise <= 0 || e.stunTimer > 0 ||(e.isBoss && e.invulnTimer > 0) || amount <= 0) return false;
    let finalPoise = amount;
    if (e.hasDerivative && e.phase === 2 && payoffKind && payoffKind !== 'lunge_crash' && payoffKind === e.lastPayoffKind) {
      finalPoise = Math.round(amount * 0.5);
      this.j.floatText(e.x, e.y - 26, 'DERIVATIVE!', '#d49b35', 0.62, { kind: 'word' });
    }
    if (e.hasDerivative && payoffKind && payoffKind !== 'lunge_crash') e.lastPayoffKind = payoffKind;

    e.poise = Math.max(0, e.poise - finalPoise);
    e.poiseRegenDelay = 4.0;
    if (e.poise <= 0) {
      const dur = e.isBoss ? 3.2 : 2.6;
      e.stunTimer = dur;
      e.exposedTimer = dur;
      e.state = e.isBoss ? 'broken' : 'idle';
      e.stateTimer = 0;
      e.paperUp = false;
      e.shieldUp = false;
      e.telegraph = null;
      e.vx = 0; e.vy = 0;
      this.j.addRing(e.x, e.y, e.isBoss ? 44 : 28, '#ffcb47', 0.32);
      this.j.spark(e.x, e.y, '#ffcb47', e.isBoss ? 16 : 10, 85, 0.32);
      this.j.floatText(e.x, e.y - 22, 'BREAK!', '#ffcb47', 0.9, { kind: 'word' });
      this.j.bump(e.isBoss ? 4.2 : 3.0, 0.03);
      this.sfx.bossBreak();
      this.registerPayoff('break', null);
      if (e.isBoss) {
        this.barks.trigger(this.getActivePersona().id, 'event', 'bossBreak', this.sfx, { force: true, intense: true });
      }
      return true;
    }
    return false;
  }

  damageEnemy(e, dmg, kx = 0, ky = 0, opts = {}) {
    if (e.lap) { playwrightLapHit(this, e, dmg, opts); return; }
    if (e.hp <= 0 && !e.isDummy) return;
    if (e.isBoss && e.invulnTimer > 0) return;
    if (e.guarding) { playwrightGuardHit(e, this, opts); return; }
    if (e.antiMelee && this.getActivePersona().id !== 'rig') {
      if (!(e.wallAt > this.time - 0.4)) {
        e.wallAt = this.time;
        this.j.floatText(e.x, e.y - 18, 'ONLY RIG!', '#5ee0a8', 0.6, { kind: 'word' });
        this.sfx.whiff();
      }
      return;
    }
    if (this.getActivePersona().id !== 'von') e.partnerHitAt = this.time;
    if (!opts.silent) {
      const who = this.getActivePersona().id;
      const pl = this.player;
      // their own attack (swing, punch or chip), not something left lying around
      const own = opts.melee || (opts.own && who === 'rig');
      const setUp = (e.hitBy && e.hitBy !== who && this.time - e.hitAt < PARTNER_WINDOW) || e.pinTimer > 0 || e.bleedStacks > 0 || e.cardMarkedTimer > 0;
      if (own && setUp && pl.frenzyArmed[who] && this.time >= (pl.frenzyReadyAt[who] || 0)) this._startFrenzy(who);
      if (pl.tagT > 0 && dmg > 0) {
        pl.tagT = 0;
        dmg = Math.round(dmg * TAG_MULT);
        this.j.floatText(e.x, e.y - 28, 'TAG IN!', '#7df9ff', 0.8, { kind: 'word' });
        this.j.addRing(e.x, e.y, 22, '#7df9ff', 0.25);
        this.j.bump(2.6, 0.03);
      }
      e.hitBy = who; e.hitAt = this.time;
      this.lastHit = { x: e.x, y: e.y, id: e.id };
    }

    // PUNISH: SNIP / VON swings on a foe recovering from a missed attack hit hard and ignore its guard
    if (opts.melee && e.recoverTimer > 0) {
      dmg = Math.round(dmg * 1.75);
      opts = { ...opts, dmgClass: 'payoff', ignorePaper: true, crit: true, col: '#ffcb47' };
      if (!e.punished) {
        e.punished = true;
        this.j.floatText(e.x, e.y - 20, 'PUNISH!', '#ffcb47', 0.7, { kind: 'word' });
        this.applyPoise(e, 15, 'punish');
        this.run.punishes = (this.run.punishes || 0) + 1;
        this.registerPayoff('punish');
      }
    }

    const dmgClass = opts.dmgClass || 'basic';
    if (dmgClass !== 'basic') dmg = Math.round(dmg * (1 + 0.1 * this.phraseRank()));
    let finalDmg = dmg;
    let torePage = false;
    let skipPoise = false;

    if (e.isChoreographer && (opts.payoff === 'boost' || opts.payoff === 'impale') && (e.sidestepCd || 0) <= 0 && e.stunTimer <= 0) {
      e.sidestepCd = 5.0;
      e.flatFootedTimer = 1.4;
      const hitAng = opts.srcX != null ? angleBetween(opts.srcX, opts.srcY, e.x, e.y) : 0;
      const perp = hitAng + (Math.random() < 0.5 ? Math.PI / 2 : -Math.PI / 2);
      const pt = pushPointOutOfBlocks(e.x + Math.cos(perp) * 34, e.y + Math.sin(perp) * 34, e.r, ARENA.bounds, ARENA.pillars);
      e.x = pt.x; e.y = pt.y;
      this.j.spark(e.x, e.y, '#dfa43a', 6, 48, 0.22);
      this.j.floatText(e.x, e.y - 18, 'SIDESTEP!', '#dfa43a', 0.6, { kind: 'word' });
      this.sfx.dash(1);
      return;
    }

    if (ruleBlocksDamage(this, e, opts)) return;

    let mcArmored = false;
    if (e.isBoss && e.bossId === 'misscue' && !this.houseRule) {
      const mcState = tryMissCueCardDodge(e, opts.payoff || null, this, opts);
      if (mcState === 'dodged') return;
      if (mcState === 'half_bank') {
        finalDmg = Math.max(1, Math.round(dmg * 0.5));
        skipPoise = true;
      } else if (mcState === 'spell_armor') {
        finalDmg = Math.max(1, Math.round(dmg * 0.35));
        skipPoise = true;
        mcArmored = true;
      } else if (mcState === 'card_armored') {
        finalDmg = Math.max(1, Math.round(dmg * 0.6));
        mcArmored = true;
      }
    }

    if (e.isBoss || e.isElite) {
      let srcX = null;
      let srcY = null;
      if (opts.srcX != null && opts.srcY != null) { srcX = opts.srcX; srcY = opts.srcY; }
      else if (Math.hypot(kx, ky) > 1) { srcX = e.x - kx; srcY = e.y - ky; }

      if (srcX != null && !opts.ignorePaper && (e.bossId === 'panning' || e.hasShield)) {
        const guard = isBlockedByGuard(e, srcX, srcY);
        if (guard.blocked) {
          if (opts.tearPage) {
            if (e.isBoss) {
              torePage = tearBossPage(e, guard.plateIdx, this.j, this.sfx);
            } else {
              e.shieldUp = false;
              e.exposedTimer = Math.max(e.exposedTimer, 3.0);
              torePage = true;
              this.j.spark(e.x, e.y, '#f2e5c6', 8, 65, 0.25);
              this.j.floatText(e.x, e.y - 18, 'GUARD BROKEN!', '#ffcb47', 0.65, { kind: 'word' });
              this.sfx.pageTear();
            }
          } else if (opts.payoff === 'boost') {
            e.hp = Math.max(e.isBoss && !e.phase2Triggered ? (e.phase2Hp ?? 210) : 0, e.hp - 4);
            e.flash = 0.09;
            this.j.spark(e.x, e.y, '#f2e5c6', 4, 42, 0.18);
            this.j.floatText(e.x, e.y - 14, '4', '#f2e5c6', 0.55, { kind: 'num', targetId: e.id, amount: 4 });
            this.sfx.whiff();
            return;
          } else {
            this.j.spark(e.x, e.y, '#f2e5c6', 4, 42, 0.18);
            this.j.floatText(e.x, e.y - 14, 'BLOCKED', '#f2e5c6', 0.45, { kind: 'word' });
            this.sfx.whiff();
            return;
          }
        }
      }

      if (opts.tearPage && !torePage && e.isBoss && e.bossId === 'panning' && e.stunTimer <= 0 && e.exposedTimer <= 0) {
        tearBossPage(e, -1, this.j, this.sfx);
      }

      if (!mcArmored) {
        let volleyMult = 1.0;
        if (dmgClass === 'payoff') {
          if (e.volleyTimer > 0) e.volleyHits++;
          else { e.volleyTimer = 0.25; e.volleyHits = 0; }
          volleyMult = e.volleyHits === 0 ? 1.0 : (e.volleyHits === 1 ? 0.6 : 0.4);
        }

        if (e.stunTimer > 0) {
          finalDmg = Math.max(1, Math.round(dmg * volleyMult));
        } else if (dmgClass === 'basic') {
          finalDmg = opts.melee && !e.isBoss ? Math.max(1, Math.round(dmg * 0.5)) : (opts.basicDmg || 1);
        } else if (dmgClass === 'spell') {
          finalDmg = Math.max(1, Math.round(dmg * 0.5));
        } else {
          finalDmg = Math.max(1, Math.round(dmg * volleyMult));
        }
      }
    }

    if (!(e.ghostHp > e.hp) || this.comboTimer <= 0) e.ghostHp = e.hp;
    if (opts.ult) finalDmg = ultDamage(this, e, finalDmg);
    // the Playwright gets used to whoever keeps hitting them (only if there is someone to swap to)
    if (e.bossId === 'playwright' && finalDmg > 0 && PERSONA_ORDER.filter((id) => isPersonaUnlocked(this.prog, id)).length > 1) {
      finalDmg = playwrightRead(e, this, finalDmg, this.getActivePersona().id);
    }
    const landed = e.isDummy ? finalDmg : Math.max(0, Math.min(finalDmg, e.hp));
    if (landed > 0) this.dpsLog.push({ t: this.time, d: landed });
    if (this.comboTimer <= 0) { e.comboDmg = 0; e.comboHits = 0; }
    if (landed > 0) { e.comboDmg = (e.comboDmg || 0) + landed; e.comboHits = (e.comboHits || 0) + 1; e.comboAt = this.time; }
    e.hp = e.isDummy ? Math.max(100, e.hp - finalDmg) : e.hp - finalDmg;
    if (!e.isDummy && finalDmg > 0) {
      this.creditDamage(finalDmg);
    }
    if (!opts.sewn) shareSewn(this, e, landed);
    const kbMult = e.kbMult ?? 1;
    e.vx += kx * kbMult;
    e.vy += ky * kbMult;
    e.flash = 0.11;

    if (!e.isBoss) {
      if (opts.stun) {
        e.stunTimer = Math.max(e.stunTimer, opts.stun);
        // Fix #4: Stunning an enemy CANCELS any active windup instead of pausing it!
        if (e.state !== 'idle') {
          e.state = 'idle';
          e.stateTimer = 0;
          e.telegraph = null;
          e.cd = Math.max(e.cd, 0.7);
        }
      }
      if (opts.thrown) {
        e.isThrown = true;
        e.thrownTimer = 0.65;
        e.hitByBowling.clear();
      }
    }

    if (opts.bleed) {
      e.bleedStacks = Math.min(5, e.bleedStacks + opts.bleed);
      e.bleedTimer = e.isBoss ? 6.0 : 3.2;
    }

    this.combo++;
    this.comboTimer = 2.8;
    if (this.combo > (this.run.maxCombo || 0)) this.run.maxCombo = this.combo;

    const col = opts.col || (opts.crit ? '#ffcb47' : '#f2e5c6');
    this.j.spark(e.x, e.y, col, opts.crit ? 8 : 4, opts.crit ? 70 : 45, opts.crit ? 0.28 : 0.2);
    if (!opts.suppressNum) {
      this.j.floatText(
        e.x + (Math.random() - 0.5) * 6,
        e.y - 11,
        opts.crit ? `${finalDmg}!` : `${finalDmg}`,
        col,
        0.68,
        { kind: 'num', targetId: e.id, amount: finalDmg, crit: !!opts.crit }
      );
    }

    if (opts.crit) { this.j.bump(2.2, opts.hitstop ? 0.022 : 0); this.sfx.boost(); }
    else if (!opts.silent) { this.j.bump(1.0, 0); this.sfx.hit(); }

    if (e.maxPoise > 0 && opts.poise > 0 && !skipPoise) this.applyPoise(e, opts.poise, opts.payoff || null);

    if (e.isBoss) {
      const p2Hp = e.phase2Hp ?? 210;
      if (e.bossId === 'panning' && !e.understudiesSpawned && e.hp <= Math.round(e.maxHp * 0.75) && e.hp > p2Hp) {
        e.understudiesSpawned = true;
        spawnBossUnderstudies(this, 2);
      }
      if (!e.phase2Triggered && e.hp <= p2Hp) {
        if (e.bossId === 'misscue') triggerMissCuePhase2(e, this);
        else if (e.bossId === 'playwright') triggerPlaywrightPhase2(e, this);
        else triggerBossPhase2(e, this);
        return;
      }
      if (e.hp <= 0) {
        e.hp = 0;
        if (e.bossId === 'playwright') { startPlaywrightLap(e, this); return; } // the victory lap comes first
        if (e.isBoss) this.enemies = this.enemies.filter((o) => o.kind !== 'cueDouble'); // fakes go with her
        this.run.kills = (this.run.kills || 0) + 1;
        this.run.roomsCleared = (this.run.roomsCleared || 0) + 1;
        if (this.enemies.some((o) => o !== e && !o.isBoss && !o.isDummy) || this.pendingSpawns.length) {
          // understudies still standing: the curtain waits for them
          this.fallenBoss = e;
          this.enemies.splice(this.enemies.indexOf(e), 1);
          this._startBossFall(e, false);
          this.stageBanner = { text: 'FINISH THE UNDERSTUDIES', timer: 1.8, max: 1.8 };
        } else {
          this.enemies.splice(this.enemies.indexOf(e), 1);
          this._startBossFall(e, true);
        }
      }
    } else if (e.hp <= 0 && !e.isDummy) {
      this.run.kills = (this.run.kills || 0) + 1;
      // the tally would vanish with them, so leave it behind
      if (e.comboHits > 1) this.j.floatText(e.x, e.y - e.r - 14, `${Math.round(e.comboDmg)} DMG`, '#ffcb47', 0.8, { kind: 'word' });
      this.j.spark(e.x, e.y, '#ff3d9a', 12, 74, 0.34);
      this.j.bump(2.4, 0.02);
    }
  }

  // finish: nothing else is left, so the fall runs on into the curtain call and then the win
  _startBossFall(boss, finish, t = 0) {
    boss.fallTime ??= this.time;
    this.bossFall = { boss, finish, t, burst: 0, clap: 0, bowed: false };
    if (finish) this.slugs = this.slugs.filter((s) => s.team !== 'e');
    if (t < BOSS_THROES) {
      this.j.hitstop = Math.max(this.j.hitstop, 0.22);
      this.j.bump(6, 0);
      this.sfx.slam();
    }
  }

  _updateBossFall(dt) {
    const f = this.bossFall;
    const b = f.boss;
    f.t += dt;
    if (f.t < BOSS_THROES) {
      // bursts come faster as it goes
      if ((f.burst -= dt) <= 0) {
        f.burst = 0.22 - 0.16 * (f.t / BOSS_THROES);
        const x = b.x + (Math.random() - 0.5) * 30;
        const y = b.y + (Math.random() - 0.5) * 30;
        this.j.spark(x, y, ['#ffcb47', '#ff3d9a', '#fff0d2'][Math.floor(Math.random() * 3)], 8, 90, 0.35);
        this.j.addRing(x, y, 12, '#ffcb47', 0.18);
        this.j.bump(1.6, 0);
        this.sfx.ricochet(1);
      }
      return;
    }
    if (!f.bowed) {
      f.bowed = true;
      f.t = BOSS_THROES;
      for (const [r, col] of [[40, '#fff0d2'], [72, '#ffcb47'], [110, '#ff3d9a']]) this.j.addRing(b.x, b.y, r, col, 0.6);
      this.j.spark(b.x, b.y, '#ffcb47', 40, 150, 0.8);
      this.j.spark(b.x, b.y, '#ff3d9a', 28, 120, 0.7);
      this.j.bump(7, 0.05);
      this.sfx.slam();
      this.sfx.jackpot();
      if (f.finish) this.stageBanner = { text: 'BRAVO!', sub: `${b.name || 'THE HEADLINER'} HAS LEFT THE STAGE`, timer: BOSS_CURTAIN, max: BOSS_CURTAIN, col: '#ffcb47' };
    }
    if (!f.finish) { this.bossFall = null; return; }
    if (f.t < BOSS_THROES + BOSS_CURTAIN - 0.6 && (f.clap -= dt) <= 0) {
      f.clap = 0.09;
      this.sfx.applause?.();
    }
    if (f.t >= BOSS_THROES + BOSS_CURTAIN) {
      this.bossFall = null;
      this._finishBoss(b);
    }
  }

  _finishBoss(e) {
    if (this.mode === 'run' && this.run.act === 1 && e.bossId === 'panning') {
      this.run.act1Time = e.fallTime ?? this.time;
      this.actCleared = true;
      this.slugs = this.slugs.filter((s) => s.team !== 'e');
      this.j.spark(e.x, e.y, '#ffcb47', 24, 110, 0.55);
      this.j.addRing(e.x, e.y, 72, '#ff3d9a', 0.45);
      this.j.bump(5.0, 0.032);
      this.sfx.jackpot();
      this.j.floatText(e.x, e.y - 20, 'ACT 1 CLEARED!', '#ffcb47', 1.2, { kind: 'word' });
      this._setPendingModal(makeIntermissionModal(this.run, this.prog));
    } else if (this.mode === 'run' && this.run.act === 2) {
      // a short intermission, then the author
      this.run.act2Time = Math.max(0, (e.fallTime ?? this.time) - (this.run.act1Time || 0));
      this.actCleared = true;
      this.slugs = this.slugs.filter((s) => s.team !== 'e');
      this.j.addRing(e.x, e.y, 72, '#ff3d9a', 0.45);
      this.sfx.jackpot();
      this.j.floatText(e.x, e.y - 20, 'ACT 2 CLEARED!', '#ffcb47', 1.2, { kind: 'word' });
      this._setPendingModal(makeFinaleModal());
    } else {
      if (this.mode === 'run') countWin();
      this.actCleared = true;
      this.bossVictory = true;
      this.victoryTitle = e.victoryTitle || 'BOSS DEFEATED!';
      this.bossClearTime = e.fallTime ?? this.time;
      this.fileRunRecord();
      this.j.spark(e.x, e.y, '#ffcb47', 24, 110, 0.55);
      this.j.addRing(e.x, e.y, 72, '#ff3d9a', 0.45);
      this.j.bump(5.0, 0.032);
      this.sfx.jackpot();
      this.j.floatText(e.x, e.y - 20, this.victoryTitle, '#ffcb47', 1.4, { kind: 'word' });
    }
  }

  tryTriggerCounter(sourceX, sourceY, attackerEnemy = null, projectile = null) {
    const p = this.player;
    if (p.ctrActive <= 0) return false;
    // of their shots, a parry answers only violet and the gold orb. Trying it on red or orange costs you
    // the parry for a while, and the shot hits as normal
    if (projectile && !(projectile.heavy || projectile.isSoloist)) {
      if (!projectile.soft) this._refuseParry();
      return false;
    }
    if (attackerEnemy && attackerEnemy.kind === 'brute') {
      p.ctrActive = 0;
      this.j.floatText(p.x, p.y - 26, "CAN'T PARRY!", '#c77dff', 0.7, { kind: 'word' });
      return false;
    }

    const per = this.getActivePersona();
    p.ctrActive = 0; p.ctrWhiff = 0; p.ctrCd = 0.1; p.ctrSuccessFlash = 0.35;
    p.ctrMissedCue = false;
    p.parryGuard = 0.35; // covers blows, violet and gold: never a free pass through red or orange
    // Reward: +1 Dash charge & -1.5s off ALL personas' spell cooldowns!
    p.dashCharges = 1;
    for (let i = 0; i < PERSONA_ORDER.length; i++) {
      const sc = p.cds[PERSONA_ORDER[i]];
      if (!sc) continue;
      sc.q = Math.max(0, sc.q - 1.5);
      sc.w = Math.max(0, sc.w - 1.5);
      sc.e = Math.max(0, sc.e - 1.5);
    }
    this.combo++; this.comboTimer = 3.0;
    this.run.counters = (this.run.counters || 0) + 1;
    this.registerPayoff('counter', null);

    // 360° 52px Counter-Nova: reflect EVERY enemy bullet nearby for 14 damage!
    const reflectedIds = new Set();
    let reflectedCount = 0;
    let turnedViolet = false;
    const reflectSlug = (s, aimX, aimY) => {
      if (!s || !(s.heavy || s.isSoloist) || reflectedIds.has(s.id)) return; // never red, orange or white
      reflectedIds.add(s.id);
      const ang = (aimX != null && aimY != null)
        ? angleBetween(p.x, p.y, aimX, aimY)
        : angleBetween(p.x, p.y, s.x, s.y);
      const speed = Math.max(240, Math.hypot(s.vx, s.vy) * 2.1);
      s.team = 'p';
      s.vx = Math.cos(ang) * speed;
      s.vy = Math.sin(ang) * speed;
      s.dmg = 14; s.col = '#5ee0a8'; s.life = 2.0;
      s.hanging = false; s.hangPhase = 'none'; s.countered = true; s.isCurtain = false;
      if (s.heavy && !s.sender) turnedViolet = true; // her own shots don't lock the parry
      s.heavy = false; // it is yours now, and looks it
      s.hitIds.clear();
      reflectedCount++;
    };
    if (projectile) reflectSlug(projectile, sourceX, sourceY);
    for (let i = 0; i < this.slugs.length; i++) {
      const s = this.slugs[i];
      if (s.team !== 'e' || reflectedIds.has(s.id)) continue;
      if (distBetween(p.x, p.y, s.x, s.y) <= 52) {
        reflectSlug(s, sourceX, sourceY);
      }
    }

    if (turnedViolet) {
      p.ctrCd = VIOLET_COUNTER_COOLDOWN;
      p.violetParryLock = true;
      if (getRelicLevel(this.run.relics, 'violet_encore') >= 1) {
        if (isSlotUnlocked(this.prog, 'r')) p.encore = clampVal(p.encore + 25, 0, p.maxEncore);
        for (const e of this.enemies) {
          if (distBetween(p.x, p.y, e.x, e.y) > 72 + e.r) continue;
          if (e.hasShield) {
            e.shieldUp = false;
            e.exposedTimer = Math.max(e.exposedTimer, 2.5);
          }
          if (e.isBoss) tearBossPage(e, -1, this.j, this.sfx);
          if (e.maxPoise > 0) this.applyPoise(e, 18, 'counter');
          else e.stunTimer = Math.max(e.stunTimer, 0.8);
        }
        this.j.addRing(p.x, p.y, 72, '#c77dff', 0.36);
        this.j.floatText(p.x, p.y - 30, 'VIOLET ENCORE!', '#c77dff', 0.85, { kind: 'word' });
      }
    }

    this.j.addRing(p.x, p.y, 52, '#5ee0a8', 0.28);
    if (turnedViolet) this.j.addRing(p.x, p.y, 40, '#c77dff', 0.34);
    this.j.addRing(p.x, p.y, 28, '#ffcb47', 0.26);
    this.j.addBurst('counterFlash', p.x, p.y, 0.28, 1);
    this.j.spark(p.x, p.y, '#ffcb47', 14, 102, 0.32);
    this.j.spark(p.x, p.y, '#5ee0a8', 10, 88, 0.28);
    this.j.floatText(p.x, p.y - 20, reflectedCount >= 2 ? 'PARRY NOVA!' : 'PARRY!', '#ffcb47', 0.88, { kind: 'word' });
    this.j.bump(3.8, 0.036);
    this.sfx.counter();
    this.barks.trigger(per.id, 'event', 'counter', this.sfx, { intense: true });
    const liveBoss = (attackerEnemy && attackerEnemy.isBoss) ? attackerEnemy : this.getBoss();
    if (liveBoss && liveBoss.bossId === 'misscue' && projectile && projectile.isSoloist) {
      onMissCueCounter(liveBoss, this, projectile);
      return true;
    }
    if (attackerEnemy) {
      if (attackerEnemy.bossId === 'misscue') {
        onMissCueCounter(attackerEnemy, this, projectile);
      } else if (attackerEnemy.isBoss) {
        tearBossPage(attackerEnemy, -1, this.j, this.sfx);
        attackerEnemy.exposedTimer = Math.max(attackerEnemy.exposedTimer, 1.0);
        this.applyPoise(attackerEnemy, 20, 'counter');
      } else {
        const ka = angleBetween(p.x, p.y, attackerEnemy.x, attackerEnemy.y);
        attackerEnemy.stunTimer = 0.95;
        attackerEnemy.state = 'idle';
        attackerEnemy.stateTimer = 0;
        attackerEnemy.telegraph = null;
        attackerEnemy.cd = 1.3;
        attackerEnemy.vx += Math.cos(ka) * 165 * (attackerEnemy.kbMult ?? 1);
        attackerEnemy.vy += Math.sin(ka) * 165 * (attackerEnemy.kbMult ?? 1);
        if (attackerEnemy.hasShield) attackerEnemy.shieldUp = false;
        if (attackerEnemy.maxPoise > 0) this.applyPoise(attackerEnemy, 20, 'counter');
        attackerEnemy.isThrown = true;
        attackerEnemy.thrownTimer = 0.45;
      }
    }
    return true;
  }

  // parrying something red or orange: the parry is gone for a while
  _refuseParry() {
    const p = this.player;
    if (p.ctrActive <= 0) return;
    p.ctrActive = 0; p.ctrCd = VIOLET_COUNTER_COOLDOWN;
    this.j.floatText(p.x, p.y - 26, "CAN'T PARRY THAT!", '#ff3b3b', 0.8, { kind: 'word' });
    this.sfx.whiff();
  }

  // Run totals, plus the share of whoever is on stage (a mine going off after a swap counts for them).
  creditDamage(amount) {
    if (this.drill) return;
    this.run.dmgDealt = (this.run.dmgDealt || 0) + amount;
    this.run.byPersona[this.getActivePersona().id].dealt += amount;
  }

  // `kind` marks a hit that is not a blow and not a bullet: a 'beam' is red (dodge it, nothing else),
  // a 'blast' is orange going off (a dash clears it, a parry does not)
  hurtPlayer(dmg, sx, sy, attackerEnemy = null, projectile = null, via = null, kind = via ? 'blast' : null) {
    const p = this.player;
    if (this.dead || this.dyingTimer > 0 || this.bossVictory || this.bossFall?.finish || this.getBoss()?.lap) return false;
    if (kind) this._refuseParry();
    else if (this.tryTriggerCounter(sx, sy, attackerEnemy, projectile)) return false;

    if (!kind && !projectile && attackerEnemy && this.getActivePersona().id === 'von') { // worn pins stop blows, never shots
      const lcLv = getRelicLevel(this.run.relics, 'lined_coat');
      for (let i = 0; i < this.needles.length; i++) {
        const n = this.needles[i];
        if (n.mode === 'mantle' && n.shieldCharges > 0) {
          n.shieldCharges--;
          if (lcLv >= 2) {
            const ang = angleBetween(p.x, p.y, sx, sy);
            n.x = p.x + Math.cos(ang) * 12; n.y = p.y + Math.sin(ang) * 12;
            n.comped = true;
            this.fx.launchNeedleLance(n, ang, 1, true);
          } else if (lcLv >= 1) {
            const ang = angleBetween(p.x, p.y, sx, sy);
            const dropDist = 18;
            const pt = pushPointOutOfBlocks(p.x + Math.cos(ang) * dropDist, p.y + Math.sin(ang) * dropDist, 8, ARENA.bounds, ARENA.pillars);
            n.mode = 'pin';
            n.x = pt.x; n.y = pt.y;
            n.angle = ang;
            n.life = 3.0;
            n.maxLife = 3.0;
            n.comped = true;
            n.zipUsed = false;
          } else {
            n.life = 0;
          }
          this.j.spark(p.x, p.y, '#ff3d9a', 8, 65, 0.25);
          this.j.floatText(p.x, p.y - 16, lcLv >= 2 ? 'RETURNED!' : (lcLv >= 1 ? 'PIN DROPPED!' : 'SHREDDED!'), '#ff3d9a', 0.55, { kind: 'word' });
          this.sfx.slice();
          return true;
        }
      }
    }

    if (p.iframes > 0) return false;
    // the only shots a dash goes over are white and orange. Red, violet and the gold orb catch you mid-dash
    if (p.dashGuard > 0 && kind !== 'beam' && !(projectile && !projectile.soft && !projectile.bomb)) return false;
    if (p.parryGuard > 0 && !kind && (!projectile || projectile.heavy || projectile.isSoloist)) return false;
    p.pendingSwing = 0; p.frenzy = 0;
    if (p.stakeState) {
      const stakedIds = new Set(p.stakeState.ids || []);
      this.slugs = this.slugs.filter((s) => !stakedIds.has(s.id));
      p.stakeState = null;
      this.j.floatText(p.x, p.y - 26, 'BUSTED!', '#e8432e', 0.72, { kind: 'word' });
      this.sfx.whiff();
    }
    if (this.mode === 'rehearse' && this.rehearsal) this.rehearsal.hits++;
    if (this.mode !== 'sandbox' && this.mode !== 'rehearse') {
      const sourceKey = attackerEnemy ? (attackerEnemy.bossId || attackerEnemy.kind) : (projectile ? 'shot' : 'hazard');
      if (this.roomStats) this.roomStats.hits++;
      const lost = Math.min(dmg, p.hp);
      this.run.damageBy[sourceKey] = (this.run.damageBy[sourceKey] || 0) + lost;
      this.run.byPersona[this.getActivePersona().id].lost += lost;
      const foeKey = attackerEnemy && (attackerEnemy.bossId || attackerEnemy.kind);
      const type = via || (projectile ? shotType(projectile) : (foeKey ? (foeName(foeKey) || String(foeKey).toUpperCase()) : 'HAZARDS'));
      this.run.hitTypes[type] = (this.run.hitTypes[type] || 0) + lost;
      // a likeness for the run stats
      const { motion, heavy, ghost, bomb, soft, isCurtain, isSoloist } = projectile || {};
      const likeness = via ? { shot: { bomb: true } } : projectile ? { shot: { motion, heavy, ghost, bomb, soft, isCurtain, isSoloist } } : attackerEnemy ? { foe: { ...attackerEnemy } } : null;
      this.run.hitIcons[type] ||= likeness;
      p.hp = Math.max(0, p.hp - dmg);
      if (p.hp <= 0) {
        this.run.killerKey = sourceKey;
        const boss = this.getBoss();
        const by = attackerEnemy ? sourceKey : (projectile ? projectile.by : boss?.bossId);
        const att = projectile ? projectile.att
          : via ? (boss?.bossId === 'playwright' ? 'fire' : 'trick:bomb')
            : attackerEnemy?.isBoss ? this.bossMove(attackerEnemy) : '';
        // the colour of what did it, so the advice cannot be about something else
        const tone = projectile ? (heavy || isSoloist ? 'violet' : bomb ? 'orange' : soft ? 'white' : 'red')
          : kind === 'beam' ? 'red' : kind === 'blast' ? 'orange' : null;
        this.run.deathBlow = { by, att, type, tone, icon: likeness, phase: boss?.phase || 1, persona: p.personaIndex, maxHp: p.maxHp };
        this.dyingTimer = DEATH_SECONDS;
        this.dyingMax = DEATH_SECONDS;
        this.slugs = this.slugs.filter((s) => s.team !== 'e');
        this.run.killedBy = (attackerEnemy && attackerEnemy.name) || foeName(sourceKey) || String(sourceKey).toUpperCase();
        this.j.addRing(p.x, p.y, 68, '#e8432e', 0.56);
        this.j.spark(p.x, p.y, '#e8432e', 14, 96, 0.5);
        this.j.spark(p.x, p.y, '#ffcb47', 10, 84, 0.44);
        this.j.bump(4.2, 0.065);
        if (this.sfx && this.sfx.death) this.sfx.death();
        else this.sfx.hurt();
        return true;
      }
    }
    p.iframes = 0.72; p.flash = 0.18; p.hurtPortraitTimer = 0.45; this.combo = 0;
    for (const e of this.enemies) { e.comboDmg = 0; e.comboHits = 0; }
    p.hitFx = 0.45; p.hitDmg = dmg;
    p.phraseTimer = 0; // getting hit drops the phrase
    this.j.addRing(p.x, p.y, 30, '#ffffff', 0.22);
    this.j.addRing(p.x, p.y, 46, '#e8432e', 0.36);
    const ka = angleBetween(sx, sy, p.x, p.y);
    p.vx += Math.cos(ka) * 90; p.vy += Math.sin(ka) * 90;
    this.j.spark(p.x, p.y, '#e8432e', 9, 64, 0.28);
    this.j.floatText(p.x, p.y - 16, this.mode === 'sandbox' || this.mode === 'rehearse' ? 'HIT' : `-${dmg}`, '#e8432e', 0.65, { kind: this.mode === 'sandbox' || this.mode === 'rehearse' ? 'word' : 'num' });
    this.j.bump(5.5, 0);
    this.j.hitstop = Math.max(this.j.hitstop, 0.09); // longer than combat hitstop so a hit on you reads
    this.sfx.hurt();
    this.barks.trigger(this.getActivePersona().id, 'event', 'hurt', this.sfx);
    return true;
  }

  shiftPersona(targetIndex, sprites = null, stepDir = 0) {
    const p = this.player;
    const len = PERSONA_ORDER.length;
    let next = ((targetIndex % len) + len) % len;
    if (stepDir !== 0) {
      let hops = 0;
      while (!isPersonaUnlocked(this.prog, PERSONA_ORDER[next]) && hops < len) {
        next = ((next + stepDir) % len + len) % len;
        hops++;
      }
    } else if (!isPersonaUnlocked(this.prog, PERSONA_ORDER[next])) {
      this.j.floatText(p.x, p.y - 19, 'LOCKED', '#9c8899', 0.48, { kind: 'word' });
      this.sfx.whiff();
      return;
    }
    if (next === p.personaIndex || p.shiftCd > 0) return;
    if (p.swapLocked) {
      this.sfx.whiff();
      return;
    }

    const oldPer = this.getActivePersona();
    if (sprites && sprites.getPlayerFrame) {
      this.j.addAfterimage(p.x, p.y, sprites.getPlayerFrame(oldPer.id, p.animState, p.animTime), p.flip, 0.28);
    }

    const triggerSceneSteal = !!p.sceneStealReady;
    if (triggerSceneSteal) {
      p.sceneStealReady = false;
      p.fractureHeat = 0;
      p.fractureTimer = 0;
    } else if (p.payoffSinceShift) {
      p.fractureHeat = p.fractureTimer > 0 ? Math.min(5, p.fractureHeat + 1) : 1;
      p.fractureTimer = 4.8;
      const allUnlocked = PERSONA_ORDER.every((id) => isPersonaUnlocked(this.prog, id));
      if (allUnlocked && p.fractureHeat >= 5) p.sceneStealReady = true;
    }
    p.payoffSinceShift = false;
    p.quickChangeUsed = false;

    p.tagT = this.enemies.some((e) => e.hitBy === oldPer.id && this.time - e.hitAt < TAG_SETUP_AGE) ? TAG_WINDOW : 0;
    p.prevPersonaId = oldPer.id;
    p.frenzyTimer = 0; p.frenzy = 0; // frenzy belongs to whoever earned it
    p.decreeLeap = null;
    if (oldPer.id === 'von' && p.barrageTicks > 0) {
      p.barrageTicks = 0;
      this._triggerRoyalFinale(p);
    }
    p.personaIndex = next;
    p.shiftCd = 0.16; p.shiftFlash = 0.24;
    p.shiftTransTimer = 0.34; p.shiftTransMax = 0.34;
    p.atkCd = 0; p.comboStep = 0; p.comboStepTimer = 0; p.pendingSwing = 0;
    p.ctrWhiff = Math.min(p.ctrWhiff, 0.05);

    const mv = this.input.getMoveVector();
    const sx = mv.len > 0.1 ? mv.x : Math.cos(p.aim);
    const sy = mv.len > 0.1 ? mv.y : Math.sin(p.aim);
    const sl = Math.hypot(sx, sy) || 1;
    p.shiftDirX = sx / sl; p.shiftDirY = sy / sl;
    p.iframes = Math.max(p.iframes, 0.14);

    const per = this.getActivePersona();
    p.atkPortraitTimer = 0.36;
    const allowMantle = this.hasComboUnlocked('mantle');
    const allowPrism = this.hasComboUnlocked('bank');
    const wrappedNeedles = this.fx.handleNeedlesOnShift(this.needles, p, per.id, this.run.relics, allowMantle, allowPrism);
    if (per.id === 'von' && wrappedNeedles > 0) this._notifyDiscovery('mantle');
    this.j.addRing(p.x, p.y, 20, per.accent, 0.24);
    this.j.addBurst('shiftBurst', p.x, p.y, 0.3, 1.0);
    this.j.spark(p.x, p.y, per.accent, 8, 62, 0.26);
    this.j.bump(triggerSceneSteal || p.fractureHeat >= 2 ? 2.8 : 1.8, triggerSceneSteal || p.fractureHeat >= 2 ? 0.028 : 0);
    this.sfx.shift();

    if (triggerSceneSteal) {
      const thirdId = PERSONA_ORDER.find((id) => id !== oldPer.id && id !== per.id);
      if (thirdId && isPersonaUnlocked(this.prog, thirdId)) this._performSceneSteal(thirdId, p.aim, sprites);
    } else if (p.fractureHeat >= 2) {
      this.barks.trigger(per.id, 'fracture', null, this.sfx, { force: true, glitch: true, intense: true });
    } else if (this.mode !== 'boss' && this.mode !== 'misscue' && this.mode !== 'playwright' && !(this.mode === 'run' && getSceneConfig(this.run).isBossScene)) {
      if (Math.random() < 0.52) this.barks.trigger(per.id, 'interrupt', `${oldPer.id}_${per.id}`, this.sfx, { force: true });
      else this.barks.trigger(per.id, 'shiftIn', null, this.sfx, { force: true });
    }
  }

  doDash(moveVec) {
    const p = this.player;
    if (p.dashTimer > 0) return;
    const drawing = p.pattern > 0 && this.getActivePersona().id === 'snip';
    if (p.dashCharges <= 0 && !drawing) return;

    const per = this.getActivePersona();
    if (!drawing) p.dashCharges--;
    p.dashRecharge = 0;
    p.chainDashCount = p.dashGrace > 0 ? Math.min(2, p.chainDashCount + 1) : 0;

    p.dashTimer = per.dash.duration * (drawing ? PATTERN_DASH : 1); p.dashGrace = 0;
    // SNIP keeps a held swing through the dash; releasing it cuts everything along the way.
    if (per.id === 'snip' && p.pendingSwing > 0) {
      p.drawCut = per.dash.duration + DRAW_CUT_GRACE;
      p.dashFromX = p.x; p.dashFromY = p.y;
    } else p.pendingSwing = 0;
    p.dashGuard = per.dash.duration + 0.07;
    p.rushHitIds.clear();

    // The dash goes where you are steering (at the cursor or your aim if you are standing still).
    // Hold Space for the whole distance; let go early for a short hop.
    const inp = this.input;
    const steering = moveVec.len > 0.1;
    const atCursor = !steering && inp.mouseMoved && !inp.touchActive;
    const dx = steering ? moveVec.x : (atCursor ? inp.mouseX - p.x : Math.cos(p.aim));
    const dy = steering ? moveVec.y : (atCursor ? inp.mouseY - p.y : Math.sin(p.aim));
    const len = Math.hypot(dx, dy) || 1;
    p.dashDx = dx / len; p.dashDy = dy / len;
    // stretched a little so there is time to let go; a short hop is still just as safe
    p.dashTimer *= DASH_STRETCH;
    if (p.drawCut > 0) p.drawCut = p.dashTimer + DRAW_CUT_GRACE;
    p.dashHeld = !drawing;
    p.dashAge = 0;
    p.dashAimed = true; // no skid past the end
    p.dashSpd = per.dash.speed * (1 + p.chainDashCount * 0.1) * DASH_REACH / DASH_STRETCH;
    p.lastDashDirX = p.dashDx; p.lastDashDirY = p.dashDy;

    this.j.spark(p.x, p.y + 4, per.accent, 5, 44, 0.2);
    this.sfx.dash(p.chainDashCount);
  }

  doCounter() {
    const p = this.player;
    if (!isCounterUnlocked(this.prog)) {
      this.j.floatText(p.x, p.y - 19, 'LOCKED', '#9c8899', 0.42, { kind: 'word' });
      this.sfx.whiff();
      return;
    }
    if (p.ctrCd > 0 || p.ctrActive > 0) return;
    p.ctrActive = COUNTER_ACTIVE; p.ctrWhiff = COUNTER_WHIFF; p.ctrCd = COUNTER_COOLDOWN;
    p.ctrMissedCue = true;
    this.j.addRing(p.x, p.y, 20, '#72f2bc', COUNTER_ACTIVE);
    if (this.sfx && this.sfx.parryReady) this.sfx.parryReady();
    else this.sfx.whiff();
  }

  _triggerForceToys(ox, oy, angle, radius, spread) {
    for (const toy of this.toys) {
      if (toy.kind === 'flashPot' && toy.active) {
        if (circleHitsArc(toy.x, toy.y, toy.r + 4, ox, oy, angle, radius + 4, spread)) {
          this._detonateFlashPot(toy, false);
        }
      } else if (toy.kind === 'sandbag' && toy.state === 'hanging') {
        if (circleHitsArc(toy.x, toy.y, toy.r + 4, ox, oy, angle, radius + 4, spread)) {
          toy.state = 'swinging';
          toy.timer = 0.24;
          toy.swingVx = Math.cos(angle) * 200;
          toy.swingVy = Math.sin(angle) * 200;
          toy.hitIds.clear();
          this.j.floatText(toy.x, toy.y - 16, 'SWUNG!', '#dfa43a', 0.5, { kind: 'word' });
          this.sfx.punch();
        }
      }
    }
  }

  _triggerBladeToys(ox, oy, angle, radius, spread) {
    for (const toy of this.toys) {
      if (toy.kind === 'sandbag' && toy.state === 'hanging') {
        if (circleHitsArc(toy.x, toy.y, toy.r + 6, ox, oy, angle, radius + 6, spread)) {
          toy.state = 'falling';
          toy.timer = 0.35;
          this.j.floatText(toy.x, toy.y - 18, 'ROPE CUT!', '#ff3d9a', 0.56, { kind: 'word' });
          this.sfx.slice();
        }
      }
    }
  }

  _detonateFlashPot(toy, enemyLit) {
    if (!toy.active) return;
    toy.active = false;
    toy.fuseTimer = -1;
    toy.enemyLit = false;
    toy.resetTimer = 10.0;
    const rad = 36;
    this.j.addRing(toy.x, toy.y, rad, enemyLit ? '#e8432e' : '#ffcb47', 0.3);
    this.j.addBurst('mineExplosion', toy.x, toy.y, 0.36, 1);
    this.j.spark(toy.x, toy.y, enemyLit ? '#e8432e' : '#ffcb47', 14, 92, 0.32);
    this.j.floatText(toy.x, toy.y - 14, enemyLit ? 'POT BLAST!' : 'FLASH BOOM!', enemyLit ? '#e8432e' : '#ffcb47', 0.72, { kind: 'word' });
    this.j.bump(3.6, 0.03);
    this.sfx.mine();
    for (const e of this.enemies) {
      if (distBetween(toy.x, toy.y, e.x, e.y) <= rad + e.r) {
        const ka = angleBetween(toy.x, toy.y, e.x, e.y);
        this.damageEnemy(e, enemyLit ? 14 : 18, Math.cos(ka) * 165, Math.sin(ka) * 165, {
          col: '#ffcb47', crit: true, thrown: true, dmgClass: 'payoff', poise: enemyLit ? 0 : 20, tearPage: !enemyLit, srcX: toy.x, srcY: toy.y
        });
      }
    }
    if (enemyLit && distBetween(toy.x, toy.y, this.player.x, this.player.y) <= rad + this.player.r) {
      this.hurtPlayer(1, toy.x, toy.y, null, null, null, 'blast');
    }
  }

  _dropClerkItems(e) {
    if (!e.isClerk || !e.carriedItems || e.carriedItems.length === 0) return;
    for (const item of e.carriedItems) {
      const a = Math.random() * Math.PI * 2;
      const pt = pushPointOutOfBlocks(e.x + Math.cos(a) * 12, e.y + Math.sin(a) * 12, 8, ARENA.bounds, ARENA.pillars);
      if (item.kind === 'needle') {
        this.needles.push(makeNeedle({ x: pt.x, y: pt.y, angle: a, mode: item.mode || 'pin', life: 4.0 }));
      } else if (item.kind === 'slug') {
        const sl = makeSlug({ x: pt.x, y: pt.y, vx: 6, vy: 0, team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.4 });
        sl.hangPhase = 'hover'; sl.hangTimer = 1.8;
        this.slugs.push(sl);
      } else if (item.kind === 'die') {
        this.dice.push({ ...makeDie({ x: pt.x, y: pt.y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, life: 3.2 }), set: true });
      }
    }
    e.carriedItems.length = 0;
  }

  _checkForceCrackDice(ox, oy, angle, radius, spread) {
    const canForce = this.hasComboUnlocked('jackpot');
    const hrLv = getRelicLevel(this.run.relics, 'high_roller');
    for (let i = this.dice.length - 1; i >= 0; i--) {
      const die = this.dice[i];
      if (die.cracked || !die.set || !(canForce || die.loaded)) continue;
      if (circleHitsArc(die.x, die.y, die.r + 5, ox, oy, angle, radius + 6, spread)) {
        if (hrLv >= 1 && !die.highRoller) {
          die.highRoller = true;
          die.vx = Math.cos(angle) * 280;
          die.vy = Math.sin(angle) * 280;
          die.lastAngle = angle;
          die.life = Math.max(die.life, 1.6);
          die.bounces = 0;
          this.j.spark(die.x, die.y, '#ffcb47', 6, 62, 0.2);
          this.j.floatText(die.x, die.y - 16, 'HIGH ROLLER!', '#ffcb47', 0.56, { kind: 'word' });
          this.sfx.boost();
          continue;
        }
        const isJackpot = this.fx.crackLoadedDie(
          die, true, this.enemies, this.slugs, this.traps,
          (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
          (kind, setup, opts) => this.registerPayoff(kind, setup, opts),
          this.splitSeen, this.run.relics
        );
        if (isJackpot) this.barks.trigger(this.getActivePersona().id, 'event', 'jackpot', this.sfx, { intense: true });
        this.dice.splice(i, 1);
      }
    }
  }

  rigActiveReloadWindow() {
    const win = this.player.wallReloadBonus ? RIG_WALL_ACTIVE_WIN : RIG_ACTIVE_WIN;
    return this.tuned('sweet_spot') ? [win[0] - 0.07, win[1] + 0.07] : win;
  }

  startReload() {
    const p = this.player;
    if (p.reload > 0) return this.tryActiveReload('key');
    if (p.ammo >= this.rigClip()) return;
    p.reload = RIG_RELOAD;
    p.reloadJam = false;
    p.wallReloadBonus = p.wallKickBoostTimer > 0;

    this.sfx.playTone(220, 140, 0.09, 'square', 0.07);
  }

  tryActiveReload(source = 'key') {
    const p = this.player;
    if (!(p.reload > 0)) return { hit: false };
    const prog = clampVal(1 - p.reload / RIG_RELOAD, 0, 1);
    if (source === 'wall') {
      const inSweet = prog >= RIG_WALL_ACTIVE_WIN[0] && prog <= RIG_WALL_ACTIVE_WIN[1];
      p.reload = 0;
      p.ammo = this.rigClip();
      p.reloadJam = false;
      p.wallReloadBonus = false;
      if (inSweet) {
        p.hotRounds = Math.max(p.hotRounds || 0, 3);
        if (isSlotUnlocked(this.prog, 'r')) p.encore = clampVal(p.encore + 10, 0, p.maxEncore);
        this.j.addRing(p.x, p.y, 24, '#ffcb47', 0.25);
        this.j.spark(p.x, p.y, '#ffcb47', 8, 65, 0.22);
        this.j.floatText(p.x, p.y - 26, 'WALL-KICK RELOAD!', '#ffcb47', 0.72, { kind: 'word' });
        this.sfx.playTone(740, 1480, 0.12, 'triangle', 0.1);
      } else {
        p.hotRounds = Math.max(p.hotRounds || 0, 1);
        this.j.addRing(p.x, p.y, 18, '#5ee0a8', 0.2);
        this.j.floatText(p.x, p.y - 26, 'WALL RELOAD!', '#5ee0a8', 0.62, { kind: 'word' });
        this.sfx.playTone(580, 1040, 0.09, 'triangle', 0.08);
      }
      return { hit: true, perfect: inSweet };
    }
    if (p.reloadJam || prog < 0.12) return { hit: false, ignored: true };
    const [lo, hi] = this.rigActiveReloadWindow();
    if (prog >= lo && prog <= hi) {
      const wasWall = !!p.wallReloadBonus;
      p.reload = 0;
      p.ammo = this.rigClip();
      p.reloadJam = false;
      p.wallReloadBonus = false;
      p.hotRounds = Math.max(p.hotRounds || 0, wasWall ? 3 : 2);
      if (wasWall && isSlotUnlocked(this.prog, 'r')) p.encore = clampVal(p.encore + 10, 0, p.maxEncore);
      this.j.addRing(p.x, p.y, 22, '#ffcb47', 0.24);
      this.j.spark(p.x, p.y, '#ffcb47', 7, 58, 0.2);
      this.j.floatText(p.x, p.y - 26, wasWall ? 'WALL-KICK RELOAD!' : 'ACTIVE RELOAD!', '#ffcb47', 0.7, { kind: 'word' });
      this.sfx.card();
      this.sfx.playTone(620, 1240, 0.1, 'triangle', 0.09);
      return { hit: true, perfect: true };
    }
    p.reloadJam = true;
    p.reload = Math.min(RIG_RELOAD, p.reload + 0.25);
    this.j.floatText(p.x, p.y - 26, 'JAMMED!', '#e8432e', 0.65, { kind: 'word' });
    this.sfx.whiff();
    this.sfx.playTone(150, 90, 0.12, 'sawtooth', 0.07);
    return { hit: false, jammed: true };
  }

  // Bosses (and Act 2 hecklers) mix trick shots into their pattern, one kind at a time.
  // TYPECAST forces a persona on you; NO UNDERSTUDIES locks you into the one you have.
  _castCurse(dt, sprites) {
    const p = this.player;
    const c = this.curse;
    if (this.mode === 'rehearse') return;
    if (!c) {
      p.swapLocked = false;
      if (this.stageTransition || !this.started || this.disarm || this.houseRule) return;
      const boss = this.enemies.find((e) => e.isBoss && e.hp > 0);
      // Miss Cue and the Playwright play their own set pieces; nothing gets layered on top
      if (!boss || boss.bossId !== 'panning' && boss.bossId !== undefined || boss.hidden || boss.invulnTimer > 0 || boss.stunTimer > 0 || boss.exposedTimer > 0) return;
      boss.curseCd = (boss.curseCd ?? CURSE_FIRST) - dt;
      if (boss.curseCd > 0) return;
      // Panning only locks; Miss Cue casts you, and in her second half does either
      const turn = boss.curseTurn = (boss.curseTurn ?? -1) + 1;
      const others = PERSONA_ORDER.filter((id, i) => i !== p.personaIndex && isPersonaUnlocked(this.prog, id));
      const force = boss.bossId === 'misscue' && others.length > 0 && !(boss.phase === 2 && turn % 2);
      const who = force ? others[Math.floor(Math.random() * others.length)] : null;
      this.curse = { boss, kind: force ? 'typecast' : 'lock', who, t: 0, dur: force ? TYPECAST_SECONDS : NO_SWAP_SECONDS, on: false };
      this.j.addRing(boss.x, boss.y, 46, '#ff6cb4', CURSE_WARN);
      this.sfx.curtainRise();
      return;
    }
    if (!this.enemies.includes(c.boss) || c.boss.hp <= 0 || c.boss.stunTimer > 0) return this._liftCurse(); // break them to get free
    c.t += dt;
    if (!c.on && c.t >= CURSE_WARN) {
      c.on = true;
      if (c.kind === 'typecast') {
        p.shiftCd = 0;
        this.shiftPersona(PERSONA_ORDER.indexOf(c.who), sprites);
      }
      p.swapLocked = true;
      this.j.addRing(p.x, p.y, 22, '#ff6cb4', 0.35);
    }
    if (c.t >= CURSE_WARN + c.dur) this._liftCurse();
  }

  _liftCurse() {
    if (this.curse) this.curse.boss.curseCd = CURSE_EVERY;
    this.curse = null;
    this.player.swapLocked = false;
  }

  _disarm(dt) {
    const p = this.player;
    const d = this.disarm;
    if (!d) {
      p.disarmed = false;
      if (this.stageTransition || !this.started || this.curse || this.houseRule) return; // one meddling at a time
      const boss = this.enemies.find((e) => e.isBoss && e.hp > 0);
      if (!boss || boss.bossId === 'playwright' || boss.bossId === 'misscue' || boss.invulnTimer > 0 ||boss.stunTimer > 0 || boss.exposedTimer > 0 || /^(phase2_intro|spiral|lunge|strike|lines|curtain|half)/.test(boss.state)) return;
      boss.disarmCd = (boss.disarmCd ?? DISARM_FIRST) - dt;
      if (boss.disarmCd > 0) return;
      const dur = DISARM_SECONDS + (boss.phase === 2 ? 1.5 : 0);
      this.disarm = { boss, t: 0, dur, wave: 0, nextWave: DISARM_WARN, gap: angleBetween(boss.x, boss.y, p.x, p.y) };
      boss.telegraph = null; boss.danmakuActive = false; boss.vx = 0; boss.vy = 0;
      this.stageBanner = { text: 'PROPS DOWN!', sub: 'NO ATTACKS - FIND THE GAP', timer: 1.6, max: 1.6, col: '#c77dff', pri: 3 };
      this.j.addRing(boss.x, boss.y, 46, '#c77dff', DISARM_WARN);
      this.sfx.curtainRise();
      return;
    }
    const boss = d.boss;
    // gone, or broken by something already on the floor: it ends early
    if (!this.enemies.includes(boss) || boss.hp <= 0 || boss.stunTimer > 0) {
      this.disarm = null; p.disarmed = false; boss.disarmCd = DISARM_EVERY;
      return;
    }
    d.t += dt;
    p.disarmed = d.t >= DISARM_WARN;
    if (!p.disarmed) return;
    if (d.t >= DISARM_WARN + d.dur) {
      this.disarm = null; p.disarmed = false; boss.disarmCd = DISARM_EVERY;
      boss.stunTimer = DISARM_WINDED; boss.exposedTimer = DISARM_WINDED;
      this.j.floatText(boss.x, boss.y - 26, 'WINDED! HIT IT!', '#ffcb47', 1.1, { kind: 'word' });
      this.sfx.playNoise(0.3, 900, 0.2);
      return;
    }
    if (d.t >= d.nextWave) {
      d.nextWave += 0.8;
      const COUNT = 30;
      const HALF_GAP = Math.PI / 6;
      // the gap walks, so you have to move with it
      d.gap += (d.wave % 4 < 2 ? 1 : -1) * 0.55;
      for (let i = 0; i < COUNT; i++) {
        const a = (i / COUNT) * Math.PI * 2;
        if (Math.abs(simWrapAngle(a - d.gap)) < HALF_GAP) continue;
        this.slugs.push(makeSlug({
          x: boss.x + Math.cos(a) * 18, y: boss.y + Math.sin(a) * 18, vx: Math.cos(a) * 55, vy: Math.sin(a) * 55,
          r: 3, team: 'e', dmg: 1, col: '#a855f7', life: 5, heavy: true
        }));
      }
      d.wave++;
      this._tagShots(boss.bossId, 'disarm');
      this.j.addRing(boss.x, boss.y, 22, '#c77dff', 0.25);
      this.sfx.shot();
    }
  }

  _trickShots(dt) {
    if (this.stageTransition || this.disarm || this.houseRule) return;
    for (const e of this.enemies) {
      if (e.bossId === 'playwright' || e.bossId === 'misscue') continue;
      const boss = e.isBoss;
      if (!boss &&!(e.kind === 'heckler' && this.run.act === 2)) continue;
      if (e.stunTimer > 0 || e.exposedTimer > 0 || e.state === 'phase2_intro' || e.state === 'curtain' || e.state === 'curtain_wind' || e.state === 'half_wind' || e.state === 'half_fire') continue;
      e.trickTimer = (e.trickTimer ?? (boss ? 3 : 4)) - dt;
      if (e.trickTimer > 0) continue;
      e.trickTimer = boss ? (e.phase === 2 ? 2.6 : 3.6) : 5;
      const kinds = boss ? ['curve', 'ghost', 'homing', 'bomb', 'boomerang', 'accel', 'portal'] : ['curve', 'homing', 'accel'];
      e.trickIdx = ((e.trickIdx ?? -1) + 1) % kinds.length;
      const drill = this.rehearsal?.att;
      if (drill !== undefined && !drill.startsWith('trick:')) continue;
      const kind = drill ? drill.slice(6) : kinds[e.trickIdx];
      this.fireTrickShot(e, kind);
      this._tagShots(e.bossId || e.kind, `trick:${kind}`);
      // Name each new kind the first time it shows up
      const seen = kind + 'Seen';
      if ((kind === 'ghost' || kind === 'bomb') && !this.run[seen]) {
        this.run[seen] = true;
        this.stageBanner = kind === 'ghost'
          ? { text: 'GHOST SHOT!', sub: 'PILLARS WILL NOT SAVE YOU', timer: 2.2, max: 2.2, col: '#bdf4ff', pri: 2 }
          : { text: 'ORANGE BOMB!', sub: 'REFLECT IT UP CLOSE AND IT BLOWS UP ON YOU', timer: 2.2, max: 2.2, col: '#ff9d2e', pri: 2 };
      }
    }
  }

  fireTrickShot(e, kind) {
    const p = this.player;
    const aim = angleBetween(e.x, e.y, p.x, p.y);
    const shot = (angle, speed, extra) => {
      const s = makeSlug({
        x: e.x + Math.cos(angle) * 14, y: e.y + Math.sin(angle) * 14,
        vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
        team: 'e', dmg: 1, col: '#e8432e', life: extra.life || 4, heavy: !!extra.heavy
      });
      Object.assign(s, { motion: kind, age: 0, dir: angle, speed, turn: extra.turn || 0, warp: 0, bend: extra.bend || 0, back: extra.back || 0, bounced: false,
        home: { r: s.r, col: s.col, dmg: s.dmg, pierce: s.pierce, life: s.life } });
      // a mob's trick shot is white like the rest of its throws
      if (!e.isBoss && !s.heavy) { s.soft = true; s.col = s.home.col = '#fff6e5'; }
      this.slugs.push(s);
    };
    if (kind === 'curve') { // a pair that bows out and closes in from both sides
      // arcs that cross exactly where you are standing
      const reach = Math.max(40, distBetween(e.x, e.y, p.x, p.y) - 14);
      const turn = (2 * 88 * Math.sin(0.8)) / reach;
      for (const side of [-1, 1]) shot(aim + side * 0.8, 88, { turn: -side * turn, bend: 1.6 / turn });
    } else if (kind === 'boomerang') {
      // overshoots you by a little, then comes home
      const back = (2 * (distBetween(e.x, e.y, p.x, p.y) + 22)) / 150;
      shot(aim, 150, { life: back * 2 + 0.4, heavy: true, back });
    } else if (kind === 'accel') {
      for (const off of [-0.24, 0, 0.24]) shot(aim + off, 22, { life: 3.6 });
    } else if (kind === 'homing') {
      // slow seekers: outturn them, or parry them
      for (const side of [-1, 1]) shot(aim + side * 1.1, 62, { life: 4.2 });
    } else if (kind === 'portal') {
      shot(aim, 70, { life: 5 });
    } else if (kind === 'ghost') { // sails straight through cover
      for (const off of [-0.22, 0, 0.22]) shot(aim + off, 95, { life: 4 });
      for (const s of this.slugs.slice(-3)) s.ghost = true;
    } else if (kind === 'bomb') { // slow and fat: dodge it, or turn it from range
      for (const off of [-0.35, 0.35]) shot(aim + off, 62, { life: 4.6 });
      for (const s of this.slugs.slice(-2)) { s.bomb = true; s.r = 5; s.home.r = 5; }
    }
    this.sfx.shot();
  }

  // Reflecting a bomb sets it off where it is: it hurts whoever is close, you included.
  _popBomb(s) {
    const p = this.player;
    this.slugs = this.slugs.filter((o) => o !== s);
    // one bomb out of a whole pattern is smaller, hurts only you, and does not stack
    const small = !!s.isCurtain || !!s.fromPattern;
    const blast = small ? BOMB_BLAST - 6 : BOMB_BLAST;
    this.j.addRing(s.x, s.y, blast, '#ff9d2e', 0.32);
    this.j.spark(s.x, s.y, '#ff9d2e', 18, 110, 0.35);
    this.j.floatText(s.x, s.y - 14, 'BOOM!', '#ff9d2e', 0.6, { kind: 'word' });
    this.j.bump(4, 0.04);
    this.sfx.slam();
    for (const e of small ? [] : this.enemies) {
      if (distBetween(s.x, s.y, e.x, e.y) > BOMB_BLAST + e.r) continue;
      const a = angleBetween(s.x, s.y, e.x, e.y);
      this.damageEnemy(e, 10, Math.cos(a) * 90, Math.sin(a) * 90, { col: '#ff9d2e', dmgClass: 'payoff', srcX: s.x, srcY: s.y });
    }
    if (distBetween(s.x, s.y, p.x, p.y) <= blast + p.r) {
      if (!small) p.iframes = 0;
      p.ctrActive = 0; // the parry that set it off does not shield you
      this.hurtPlayer(1, s.x, s.y, null, null, 'BOMB BLASTS');
    }
  }

  // Mobs change how their shots travel from volley to volley. The first is always straight.
  _pathMobShot(s, e, k, reach) {
    const v = e.volleys || 0;
    const turn = v % 4;
    if (turn === 0) return;
    if (e.kind === 'turret') { // straight, boomerang, speeding up, braided
      if (turn === 1) setBoomerang(s, reach);
      else if (turn === 2) setAccel(s);
      else setPath(s, 'wave', { amp: k === 0 ? 0 : 85 * Math.sign(k), freq: 5.5 });
      return;
    }
    // Heckler: straight, curving, speeding up, boomerang
    if (turn === 2) { setAccel(s); return; }
    if (turn === 3) { setBoomerang(s, reach); return; }
    if (this.run.act === 2 && v % 8 === 5) { // two fat shots that each burst into three
      if (Math.abs(k) < 1) { this.slugs.splice(this.slugs.indexOf(s), 1); return; }
      setPath(s, 'split', { fuse: clampVal((reach * 0.55) / 86, 0.35, 1.2), r: 5 });
      return;
    }
    // the whole fan hooks in from one side, then the other
    const side = v % 8 === 1 ? 1 : -1;
    const a = Math.atan2(s.vy, s.vx) + side * 0.6;
    const speed = Math.hypot(s.vx, s.vy);
    s.vx = Math.cos(a) * speed; s.vy = Math.sin(a) * speed;
    setHook(s, side * 0.6, reach);
  }

  _burstShot(s) {
    s.motion = null;
    s.r = s.heavy ? 4.5 : 3.5;
    for (const side of [-1, 1]) {
      const a = s.dir + side * 0.5;
      const c = makeSlug({ x: s.x, y: s.y, vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed, team: 'e', dmg: s.dmg, col: s.col, heavy: s.heavy, life: 2.4 });
      c.soft = s.soft;
      this.slugs.push(c);
    }
    this.j.addRing(s.x, s.y, 10, s.col, 0.2);
  }

  _bounceHoming(s) {
    const p = this.player;
    Object.assign(s, s.home, {
      team: 'e', bounced: true, countered: false, boosted: false, explosive: false, fromEnemyBoost: false,
      age: 0, speed: 85, dir: angleBetween(p.x, p.y, s.x, s.y) + (s.id % 2 ? 0.9 : -0.9)
    });
    s.vx = Math.cos(s.dir) * s.speed;
    s.vy = Math.sin(s.dir) * s.speed;
    s.hitIds.clear();
    this.j.addRing(s.x, s.y, 14, '#e8432e', 0.3);
    this.j.floatText(s.x, s.y - 14, "IT'S COMING BACK!", '#ff8a5c', 0.7, { kind: 'word' });
  }

  _steerShot(s, dt) {
    const p = this.player;
    s.age += dt;
    let speed = s.speed;
    if (s.motion === 'curve') {
      if (s.age < s.bend) s.dir += s.turn * dt;
    } else if (s.motion === 'homing') {
      // Once deflected it loops back: it overshoots for a moment, then turns much harder.
      if (s.age < 2.6 && !(s.bounced && s.age < 0.25)) s.dir = simSteerToward(s.dir, angleBetween(s.x, s.y, p.x, p.y), (s.bounced ? 3.6 : 1.7) * dt);
    } else if (s.motion === 'boomerang') {
      speed = s.speed * Math.max(-1.15, 1 - s.age / s.back); // slows, stops, comes back
    } else if (s.motion === 'wave') {
      const side = s.amp * Math.cos(s.age * s.freq);
      s.vx = Math.cos(s.dir) * speed - Math.sin(s.dir) * side;
      s.vy = Math.sin(s.dir) * speed + Math.cos(s.dir) * side;
      return;
    } else if (s.motion === 'comma') {
      // brakes to a stop, hangs there, then darts at where you are
      speed = s.speed * Math.max(0, 1 - s.age / s.brake);
      if (s.age >= s.wait) {
        s.dir = angleBetween(s.x, s.y, p.x, p.y);
        s.speed = speed = s.dart;
        s.motion = null;
      }
    } else if (s.motion === 'split') {
      if (s.age >= s.fuse) this._burstShot(s);
    } else if (s.motion === 'accel') {
      s.speed = speed = Math.min(230, s.speed + 120 * dt);
    } else if (s.motion === 'portal') {
      if (!s.warped && s.age >= 0.45) {
        // step through: reopen behind the player and wait there a beat
        s.warped = true;
        s.warp = 0.8;
        this.j.addRing(s.x, s.y, 12, '#e8432e', 0.3);
        const behind = p.aim + Math.PI;
        const pt = pushPointOutOfBlocks(p.x + Math.cos(behind) * 48, p.y + Math.sin(behind) * 48, 6, ARENA.bounds, ARENA.pillars);
        s.x = pt.x; s.y = pt.y;
        this.sfx.ricochet(1);
      }
      if (s.warp > 0) {
        s.warp -= dt;
        s.vx = 0; s.vy = 0;
        if (s.warp > 0) return;
        s.dir = angleBetween(s.x, s.y, p.x, p.y);
        s.speed = speed = 105;
      }
    }
    s.vx = Math.cos(s.dir) * speed;
    s.vy = Math.sin(s.dir) * speed;
  }

  rigReach(p) {
    const inp = this.input;
    if (!inp.mouseMoved || inp.touchActive) return RIG_RANGE;
    return clampVal(distBetween(p.x, p.y, inp.mouseX, inp.mouseY), 14, RIG_RANGE);
  }

  // 0 = a tap, 1 = fully charged.
  chargeLevel() {
    const p = this.player;
    const prim = this.getActivePersona().primary;
    if (!(p.pendingSwing > 0) || !prim.chargeTime) return 0;
    return clampVal((p.chargeT - prim.windup) / prim.chargeTime, 0, 1);
  }

  // The back-stroke of a fully charged SNIP cut: swung from wherever she is now, the same way
  _echoCut() {
    const p = this.player;
    const c = p.echoCut;
    p.echoCut = null;
    if (this.getActivePersona().id !== 'snip' || p.disarmed) return;
    p.atkAnimTimer = 0.18;
    this.j.addSlash(p.x, p.y, c.aim + 0.35, c.rad + 4, c.spread, '#ffffff', 0.22, false, 'snipFinisher', true);
    // the two cuts cross: a big white-and-pink X where the second one lands
    const mx = p.x + Math.cos(c.aim) * c.rad * 0.75, my = p.y + Math.sin(c.aim) * c.rad * 0.75;
    for (const [turn, col] of [[0.8, '#ffffff'], [-0.8, '#ff3d9a']]) {
      const dx = Math.cos(c.aim + turn) * c.rad * 0.8, dy = Math.sin(c.aim + turn) * c.rad * 0.8;
      this.j.addBeam(mx - dx, my - dy, mx + dx, my + dy, col, 0.3);
    }
    this.j.bump(3, 0.03);
    this.sfx.slash();
    for (const e of [...this.enemies]) {
      const drifted = c.hit.has(e.id) && distBetween(p.x, p.y, e.x, e.y) <= c.rad + e.r + 28;
      if (!drifted && !circleHitsArc(e.x, e.y, e.r, p.x, p.y, c.aim, c.rad + 4, c.spread)) continue;
      this.damageEnemy(e, c.dmg, Math.cos(c.aim) * c.kb, Math.sin(c.aim) * c.kb, {
        melee: true, col: '#ff3d9a', crit: true, hitstop: true, poise: 8, dmgClass: 'basic', srcX: p.x, srcY: p.y
      });
    }
  }

  doPrimary(aim, released = false, charge = 0) {
    const p = this.player;
    if (p.disarmed) return;
    if (!released && (p.atkCd > 0 || p.ctrWhiff > 0.08 || p.pendingSwing > 0)) return;
    const per = this.getActivePersona();
    if (per.id === 'rig' && p.reload > 0) return;
    if (per.id !== 'snip') this.note('atk');
    else if (released) { this.note('atk'); if (charge >= 1) this.note('charged'); }
    if (per.id === 'von' && p.overheated) return;
    // Heavy weapons commit first and hit later; dashing, swapping or being hit cancels.
    if (!released && per.primary.windup) {
      p.pendingSwing = 1; // charging until released (see step)
      p.chargeT = 0;
      p.aim = aim; p.flip = Math.cos(aim) < 0;
      return;
    }
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.22; p.atkPortraitTimer = 0.34;
    const mantleCount = this.countMantleNeedles();
    const mantleBonus = mantleCount > 0 ? 1 : 0;
    const dashBonus = (p.dashGrace > 0 || (p.dashTimer > 0 && per.id !== 'rig')) ? 2 : 0;
    const wk = this.consumeWallKickMomentum();

    if (per.id === 'snip') {
      const step = p.comboStepTimer > 0 ? (p.comboStep + 1) % 3 : 0;
      p.comboStep = step; p.comboStepTimer = per.primary.stepWindow;
      p.atkCd = step === 2 ? per.primary.finisherCooldown : per.primary.cooldown;
      const full = charge >= 1;
      const rad = per.primary.radii[step] + Math.round(10 * charge) + (wk.active ? 5 : 0) + (this.tuned('long_blades') ? 10 : 0);
      const spread = per.primary.halfSpreads[step];
      const dmg = Math.round((per.primary.damages[step] + dashBonus) * wk.mult * (1 + 1.4 * charge));
      const kb = per.primary.knockback[step] * wk.mult * (1 + 1.2 * charge);
      if (full) {
        p.atkCd = per.primary.finisherCooldown;
        this.j.bump(5.5, 0.09);
        this.j.addRing(p.x, p.y, rad + 8, '#ffffff', 0.22);
        this.j.floatText(p.x, p.y - 24, 'SHEAR!', '#ffffff', 0.55, { kind: 'word' });
        this.sfx.slice();
      }

      p.vx += Math.cos(aim) * (step === 2 ? 96 : 58);
      p.vy += Math.sin(aim) * (step === 2 ? 96 : 58);
      this.j.addSlash(p.x, p.y, aim, rad, spread, step === 2 ? '#ffcb47' : '#ff3d9a', 0.18, false, step === 2 ? 'snipFinisher' : 'snipLight', step === 1);
      this.sfx.slash();

      const push = full ? 0 : 1; // the second cut does the shoving
      const cutDone = new Set();
      if (released && p.drawCut > 0) {
        p.drawCut = 0;
        const cutDmg = dmg + 8;
        const fcLv = getRelicLevel(this.run.relics, 'final_cut');
        const cutAng = Math.atan2(p.y - p.dashFromY, p.x - p.dashFromX);
        this.j.addBeam(p.dashFromX, p.dashFromY, p.x, p.y, '#ffffff', 0.22);
        this.j.addBeam(p.dashFromX, p.dashFromY, p.x, p.y, '#ff3d9a', 0.4);
        this.j.floatText(p.x, p.y - 24, 'DRAW CUT!', '#ff3d9a', 0.8, { kind: 'word' });
        this.j.bump(3.6, 0.04);
        this.sfx.slice();
        for (const e of [...this.enemies]) {
          if (simPointToSegDist(e.x, e.y, p.dashFromX, p.dashFromY, p.x, p.y) > e.r + 14) continue;
          cutDone.add(e.id);
          this.damageEnemy(e, cutDmg, p.dashDx * kb * 0.5 * push, p.dashDy * kb * 0.5 * push, {
            melee: true, col: '#ff3d9a', crit: true, hitstop: true, bleed: 2, poise: 16, tearPage: full,
            dmgClass: 'payoff', payoff: 'carve', srcX: p.dashFromX, srcY: p.dashFromY
          });
        }
        if (full && fcLv >= 1) {
          const pinA = this._spawnPin(p.dashFromX, p.dashFromY, cutAng, 4.5, false);
          if (pinA) pinA.comped = true;
          const pinB = this._spawnPin(p.x, p.y, cutAng, 4.5, false);
          if (pinB) pinB.comped = true;
          p.dashCharges = 1;
          p.dashRecharge = 0;
          this.j.floatText(p.x, p.y - 34, 'FINAL CUT!', '#ffcb47', 0.78, { kind: 'word' });
          if (fcLv >= 2) {
            const drawCutSlugs = [];
            for (let si = this.slugs.length - 1; si >= 0; si--) {
              const sl = this.slugs[si];
              if (sl.team !== 'e' || !sl.heavy || sl.isShrapnel || sl.isSoloist) continue; // a full-charge cut turns violet only
              if (simPointToSegDist(sl.x, sl.y, p.dashFromX, p.dashFromY, p.x, p.y) > sl.r + 14) continue;
              if (sl.motion === 'homing' && !sl.bounced) {
                sl.team = 'p';
                this.sfx.slice();
              } else if (this.fx.sliceSingleSlug(sl, cutAng, drawCutSlugs, this.run.relics, true)) {
                this.slugs.splice(si, 1);
              }
            }
            for (const ns of drawCutSlugs) this.slugs.push(ns);
          }
        }
      }

      // whoever the first cut lands on gets the second too
      if (full) p.echoCut = { t: ECHO_CUT.delay, aim, rad, spread, dmg: Math.round(dmg * ECHO_CUT.damage), kb, hit: new Set(cutDone) };

      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (cutDone.has(e.id) || !circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, rad, spread)) continue;
        p.echoCut?.hit.add(e.id);
        const canCarve = this.hasComboUnlocked('carve') && (e.isThrown || e.pinTimer > 0 || e.stunTimer > 0.15 || e.bleedStacks >= 2) && e.carveCd <= 0;
        if (canCarve) {
          e.carveCd = 1.0;
          this.damageEnemy(e, Math.round(24 * (1 + charge)) + dashBonus, Math.cos(aim) * kb * push, Math.sin(aim) * kb * push, {
            melee: true,
            col: '#ff3d9a', crit: true, hitstop: true, bleed: 2, poise: 12,
            dmgClass: 'payoff', payoff: 'carve', suppressNum: true, srcX: p.x, srcY: p.y
          });
          this.registerPayoff('carve', 'von');
          this.j.floatText(e.x, e.y - 19, `CARVE! ${Math.round(24 * (1 + charge))}!`, '#ffcb47', 0.72, { kind: 'word' });
          this.sfx.slice();
          this._spawnPin(e.x + Math.cos(aim) * 18, e.y + Math.sin(aim) * 18, aim, 4.5, false);
        } else {
          this.damageEnemy(e, dmg, Math.cos(aim) * kb * push, Math.sin(aim) * kb * push, {
            melee: true,
            col: step === 2 ? '#ffcb47' : '#ff3d9a',
            bleed: mantleBonus || (step === 2 ? 1 : 0), dmgClass: 'basic', srcX: p.x, srcY: p.y,
            crit: step === 2 || full, hitstop: true, poise: full ? 24 : (step === 2 ? 14 : 4), tearPage: step === 2 || full
          });
        }
      }
      if (this.hasComboUnlocked('cut_fuse')) {
        this.fx.cutFuseTraps(p.x, p.y, aim, rad, spread, this.traps, this.run.relics, () => this._notifyDiscovery('cut_fuse'));
      }
      this._triggerBladeToys(p.x, p.y, aim, rad, spread);
      if (getRelicLevel(this.run.relics, 'long_fuse') >= 2) {
        for (const tr of this.traps) {
          if (tr.detonateTimer < 0 && tr.threadTimer > 0) {
            const mx = (tr.x + tr.threadX) * 0.5;
            const my = (tr.y + tr.threadY) * 0.5;
            if (simPointToSegDist(p.x + Math.cos(aim) * rad * 0.65, p.y + Math.sin(aim) * rad * 0.65, tr.threadX, tr.threadY, tr.x, tr.y) <= rad * 0.7 ||
                circleHitsArc(mx, my, 8, p.x, p.y, aim, rad + 8, spread)) {
              this.fx.queueTrapDetonation(tr, true, 0);
              tr.threadTimer = 0;
              this.j.floatText(tr.x, tr.y - 16, 'THREAD CUT!', '#ff3d9a', 0.62, { kind: 'word' });
            }
          }
        }
      }
      this.fx.splitLoadedDice(p.x, p.y, aim, rad, spread, this.dice, this.run.relics);
      this._setDiceInArc(p.x, p.y, aim, rad, spread);
      const res = this.fx.applyBladeArc(p.x, p.y, aim, rad, spread, this.slugs, this.run.relics, { enemyShots: full, violet: full, paper: true });
      if (res.removeIds.size > 0) {
        this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
        for (const ns of res.newSlugs) this.slugs.push(ns);
      }
    } else if (per.id === 'rig') {
      p.atkCd = per.primary.cooldown * (this.inFrenzy('rig') ? RIG_FRENZY_FIRE : 1) * (this.tuned('quick_trigger') ? 0.8 : 1);
      const isHot = (p.hotRounds || 0) > 0;
      if (isHot) p.hotRounds--;
      const hotMult = isHot ? 1.3 : 1;
      const isLast = getRelicLevel(this.run.relics, 'sixth_chamber') >= 1 && !this.inFrenzy('rig') && p.ammo <= LAST_CHAMBER;
      if (p.dashTimer <= 0) { p.vx -= Math.cos(aim) * 18; p.vy -= Math.sin(aim) * 18; }
      p.cardFlip = !p.cardFlip;
      this.j.addSlash(p.x, p.y, aim, per.primary.cardRange, 0.72, '#dfa43a', 0.14, false, 'rigCard', p.cardFlip);
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, per.primary.cardRange, 0.72)) {
          this.damageEnemy(e, per.primary.cardDmg + (p.dashTimer > 0 ? 1 : 0), Math.cos(aim) * 45, Math.sin(aim) * 45, {
            own: true, col: '#dfa43a', bleed: mantleBonus, dmgClass: 'basic', srcX: p.x, srcY: p.y
          });
        }
      }
      let slugSpeed = wk.active ? 300 : 240;
      let slugHang = 0;
      // Fly to the cursor, capped at RIG_RANGE (no cursor on touch: full range).
      const reach = this.rigReach(p);
      slugHang = Math.max(0.02, (reach - 9) / slugSpeed);
      const rSlug = makeSlug({
        x: p.x + Math.cos(aim) * 9, y: p.y + Math.sin(aim) * 9,
        vx: Math.cos(aim) * slugSpeed, vy: Math.sin(aim) * slugSpeed,
        team: 'p', dmg: Math.round((per.primary.slugDmg + (p.dashTimer > 0 ? 2 : 0)) * wk.mult * hotMult),
        col: (isHot || wk.active || isLast) ? '#ffcb47' : '#5ee0a8',
        hanging: true, life: 3.0,
        pierce: isLast ? 3 : 1, r: isLast ? 4.2 : 3.5, lastRound: isLast
      });
      rSlug.paper = true;
      rSlug.hangTimer = slugHang;
      rSlug.aimed = true;
      rSlug.chip = true;
      rSlug.rigRound = true;
      rSlug.tears = isHot; // hot rounds from a clean reload punch through guards
      if (isLast) {
        this.j.spark(rSlug.x, rSlug.y, '#ffcb47', 6, 48, 0.22);
        this.sfx.boost();
      }
      this.slugs.push(rSlug);
      this.sfx.shot();
      if (!this.inFrenzy('rig') && --p.ammo <= 0) this.startReload();
    } else {
      const step = p.comboStepTimer > 0 ? (p.comboStep + 1) % 3 : 0;
      const haymaker = step === 2;
      const whLv = getRelicLevel(this.run.relics, 'white_hot');
      const whiteHot = whLv >= 1 && haymaker && p.heat >= 0.5 && !p.overheated;
      p.comboStep = step; p.comboStepTimer = per.primary.stepWindow;
      p.atkCd = (haymaker ? per.primary.finisherCooldown : per.primary.cooldown) * (1 - 0.06 * (p.frenzy || 0));
      p.punchAnim = 0.18; p.punchSide = step === 0 ? 0 : 1;
      if (!this.inFrenzy('von') && !(p.whiteHotCoolTimer > 0) && !(p.barrageTicks > 0)) {
        p.heat = Math.min(this.heatMax(), p.heat + (haymaker ? HEAT_HAYMAKER : HEAT_JAB)); // frenzy runs cold
      }
      p.heatHold = HEAT_REST;
      if (p.heat >= this.heatMax() && !(whLv >= 2 && whiteHot)) {
        p.overheated = true;
        this.j.floatText(p.x, p.y - 24, 'OVERHEAT!', '#e8432e', 0.9, { kind: 'word' });
        this.sfx.playNoise(0.35, 3200, 0.14);
      }
      let landed = false;
      const rad = per.primary.radii[step] + (mantleCount > 0 ? 4 : 0) + (wk.active ? 5 : 0) + (this.tuned('long_arms') ? 8 : 0);
      const spread = per.primary.halfSpreads[step];
      this._breakSoft((q) => circleHitsArc(q.x, q.y, q.r + 3, p.x, p.y, aim, rad + 8, spread + 0.15));
      for (const q of this.slugs) { // a punch sets orange off
        if (q.bomb && q.team === 'e' && circleHitsArc(q.x, q.y, q.r + 3, p.x, p.y, aim, rad + 8, spread + 0.15)) q.team = 'p';
      }
      const ramp = this.vonRamp();
      const dmg = Math.round((per.primary.damages[step] + dashBonus) * wk.mult * ramp * (haymaker && this.tuned('heavy_third') ? 1.35 : 1));
      const kb = per.primary.knockback[step] * wk.mult * (whiteHot ? 2.0 : 1);

      p.vx += Math.cos(aim) * 20; p.vy += Math.sin(aim) * 20;
      const [flame, flameCore] = this.vonFlame();
      this.j.addSlash(p.x, p.y, aim, rad, spread, whiteHot ? '#fff0d2' : (mantleCount > 0 ? '#ff3d9a' : flame), 0.19, false, mantleCount > 0 ? 'vonMantleFist' : 'vonFist', step === 1);
      if (p.heat >= 0.66 || this.inFrenzy('von')) {
        this.j.spark(p.x + Math.cos(aim) * rad * 0.8, p.y + Math.sin(aim) * rad * 0.8, flame, haymaker ? 14 : 7, haymaker ? 110 : 75, 0.3);
        this.j.spark(p.x + Math.cos(aim) * rad * 0.8, p.y + Math.sin(aim) * rad * 0.8, flameCore, 4, 60, 0.22);
        if (haymaker) this.j.addRing(p.x + Math.cos(aim) * rad * 0.8, p.y + Math.sin(aim) * rad * 0.8, 18, flame, 0.22);
      }
      this.sfx.punch();

      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!circleHitsArc(e.x, e.y, e.r, p.x, p.y, aim, rad + 2, spread)) continue;
        landed = true;
        let total = dmg;
        let didShatter = false;
        let shatterBonus = 0;
        // The haymaker is VON's opener: it leaves ordinary foes dazed (once per 1.8s each).
        const daze = haymaker && !e.isElite && !e.isBoss && this.time - (e.dazedAt ?? -9) > 1.8;
        if (daze) {
          e.dazedAt = this.time;
          this.j.floatText(e.x, e.y - 18, 'DAZED!', '#ffcb47', 0.6, { kind: 'word' });
        }
        if (haymaker) {
          shatterBonus = this.fx.tryBladeShatter(e, this.needles, this.run.relics, p);
          if (shatterBonus > 0) {
            total += shatterBonus; didShatter = true;
            this.registerPayoff('shatter', 'snip');
            this.barks.trigger('von', 'event', 'shatter', this.sfx);
          }
        }
        this.damageEnemy(e, total, Math.cos(aim) * kb, Math.sin(aim) * kb, {
          melee: true,
          col: whiteHot ? '#fff0d2' : (didShatter ? '#ff3d9a' : flame),
          crit: haymaker || didShatter || whiteHot, hitstop: didShatter || whiteHot, thrown: haymaker, stun: daze ? 0.75 : 0,
          bleed: mantleCount > 0 ? 2 : 0,
          dmgClass: didShatter ? 'payoff' : (haymaker ? 'spell' : 'basic'), // the haymaker counts on bosses
          basicDmg: ramp >= 1.15 ? 2 : 1, // a hot jab is the one basic hit that does 2 to a boss
          payoff: didShatter ? 'shatter' : null,
          poise: didShatter && shatterBonus >= 14 ? 20 : (whiteHot ? 12 : (haymaker ? 4 : 0)),
          tearPage: (didShatter && shatterBonus >= 14) || whiteHot,
          srcX: p.x, srcY: p.y
        });
      }
      if (whiteHot && landed) {
        this.j.addRing(p.x, p.y, rad + 8, '#fff0d2', 0.24);
        this.j.floatText(p.x, p.y - 26, 'WHITE HOT!', '#fff0d2', 0.72, { kind: 'word' });
        if (whLv >= 2) {
          p.whiteHotCoolTimer = 1.0;
          p.heat = Math.min(this.heatMax() - 0.05, p.heat);
          p.overheated = false;
        }
      } else if (whLv >= 2 && whiteHot && p.heat >= this.heatMax() && !p.overheated) {
        p.overheated = true;
        this.j.floatText(p.x, p.y - 24, 'OVERHEAT!', '#e8432e', 0.9, { kind: 'word' });
        this.sfx.playNoise(0.35, 3200, 0.14);
      }
      this._applyForce(p.x, p.y, aim, rad + 4, spread, (haymaker ? 1.15 : 1) * wk.mult);
      this._triggerForceToys(p.x, p.y, aim, rad + 4, spread);
      this._checkForceCrackDice(p.x, p.y, aim, rad + 4, spread);
      this._setDiceInArc(p.x, p.y, aim, rad + 4, spread);
    }
  }

  doSpellQ(aim) {
    const p = this.player;
    const per = this.getActivePersona();
    if (!this.tryUseSpellCooldown(per.id, 'q')) return;
    const sw = this.consumeSecondWind();
    const bonus = this.consumeUnhingedBonus();
    const wk = this.consumeWallKickMomentum();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.24; p.atkPortraitTimer = 0.36;

    if (per.id === 'snip') {
      const epLv = getRelicLevel(this.run.relics, 'extra_pins');
      const count = 3 + (epLv >= 1 ? 2 : 0) + (sw ? 1 : 0) + (wk.active ? 1 : 0);
      this._throwShears(aim, count, Math.round((SHEARS.damage + bonus + (epLv >= 2 ? 4 : 0)) * wk.mult), epLv >= 2 ? 2 : 0);
      this.sfx.slice();
    } else if (per.id === 'rig') {
      const sdLv = getRelicLevel(this.run.relics, 'stacked_deck');
      const trapArm = sdLv >= 1 ? 0.05 : 0.25;
      const trapLife = 9.5 + (sdLv >= 2 ? 3.0 : 0);
      // Core RIG Finisher: CASH OUT against nearest bleeding/marked enemy within 82px (+-1.15 rad)
      let cashTarget = null;
      let cashBestD = 82.001;
      for (let i = 0; i < this.enemies.length; i++) {
        const e = this.enemies[i];
        if (!(e.bleedStacks >= 1 || e.cardMarkedTimer > 0)) continue;
        const d = distBetween(p.x, p.y, e.x, e.y);
        if (d > 82 || d >= cashBestD) continue;
        const diff = Math.abs(simWrapAngle(angleBetween(p.x, p.y, e.x, e.y) - aim));
        if (diff <= 1.15) {
          cashBestD = d;
          cashTarget = e;
        }
      }
      if (cashTarget && this.hasComboUnlocked('cash_out')) {
        const ex = cashTarget.x;
        const ey = cashTarget.y;
        const stacks = Math.max(1, cashTarget.bleedStacks || 0);
        cashTarget.bleedStacks = 0;
        cashTarget.bleedTimer = 0;
        const cashDmg = Math.min(36, Math.round((12 + stacks * 4) * wk.mult * (sw ? 1.35 : 1)));
        const splashRad = sw ? 48 : 38;
        this.j.addBeam(p.x, p.y, ex, ey, '#ffcb47', 0.26);
        this.j.addRing(ex, ey, splashRad, '#ffcb47', 0.32);
        this.j.addBurst('mineExplosion', ex, ey, 0.34, 1.0);
        this.j.floatText(ex, ey - 20, `CASH OUT! ${cashDmg}!`, '#ffcb47', 0.85, { kind: 'word' });
        this.sfx.jackpot();
        const hitOpts = { col: '#ffcb47', crit: true, dmgClass: 'payoff', payoff: 'cash_out', poise: 18, tearPage: true, srcX: p.x, srcY: p.y };
        this.damageEnemy(cashTarget, cashDmg, 0, 0, hitOpts);
        const splashDmg = Math.round(cashDmg * 0.6);
        for (const other of this.enemies) {
          if (other !== cashTarget && distBetween(ex, ey, other.x, other.y) <= splashRad) {
            this.damageEnemy(other, splashDmg, 0, 0, hitOpts);
          }
        }
        for (const tr of this.traps) {
          if (tr.detonateTimer < 0 && distBetween(ex, ey, tr.x, tr.y) <= 48) {
            this.fx.queueTrapDetonation(tr, true, 0);
          }
        }
        for (let k = 0; k < 2; k++) {
          const sa = aim + (k === 0 ? -0.9 : 0.9);
          const sp = pushPointOutOfBlocks(ex + Math.cos(sa) * 18, ey + Math.sin(sa) * 18, 6, ARENA.bounds, ARENA.pillars);
          const sl = makeSlug({
            x: sp.x, y: sp.y, vx: Math.cos(sa) * 10, vy: Math.sin(sa) * 10,
            team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.4, comped: true
          });
          sl.hangPhase = 'hover';
          sl.hangTimer = 1.9;
          this.slugs.push(sl);
        }
        const mp = pushPointOutOfBlocks(ex - Math.cos(aim) * 20, ey - Math.sin(aim) * 20, 8, ARENA.bounds, ARENA.pillars);
        const bonusTrap = makeTrap({ x: mp.x, y: mp.y, comped: true, armTimer: trapArm, life: trapLife });
        bonusTrap.overcharged = !!sw;
        this.traps.push(bonusTrap);
        this.registerPayoff('cash_out', 'snip');
        return;
      }
      // Deploy to the cursor, same range as House Chips and dice: the pair lands side by side and stays.
      const reach = this.rigReach(p);
      const speed = wk.active ? 300 : 240;
      for (const side of [-1, 1]) {
        const tx = p.x + Math.cos(aim) * reach - Math.sin(aim) * side * 10;
        const ty = p.y + Math.sin(aim) * reach + Math.cos(aim) * side * 10;
        const a = angleBetween(p.x, p.y, tx, ty);
        const sx = p.x + Math.cos(a) * 9; const sy = p.y + Math.sin(a) * 9;
        const trap = makeTrap({ x: sx, y: sy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, armTimer: trapArm, life: trapLife });
        trap.overcharged = wk.active || sw;
        trap.flight = Math.max(0, distBetween(sx, sy, tx, ty) / speed);
        this.traps.push(trap);
        this.j.spark(sx, sy, wk.active || sw ? '#ffcb47' : '#5ee0a8', 4, 34, 0.2);
      }
      this.sfx.card();
    } else {
      const hcLv = getRelicLevel(this.run.relics, 'heavy_crown');
      const mult = wk.mult * (sw ? 1.35 : 1);
      const cx = clampVal(p.x + Math.cos(aim) * 36, ARENA.bounds.x + 12, ARENA.bounds.x + ARENA.bounds.w - 12);
      const cy = clampVal(p.y + Math.sin(aim) * 36, ARENA.bounds.y + 12, ARENA.bounds.y + ARENA.bounds.h - 12);
      const rad = Math.round(per.spells.q.radius * (wk.active ? 1.25 : 1)) + (hcLv >= 1 ? 14 : 0) + (sw ? 16 : 0);
      this.claps.push({
        x: cx, y: cy, aim, rad, timer: 0.14, max: 0.14, snapped: false, fade: 0.16,
        dmg: Math.round((per.spells.q.dmg + bonus) * mult), mult, hcLv, srcX: p.x, srcY: p.y
      });
      this.sfx.playTone(220, 420, 0.1, 'triangle', 0.06);
    }
  }

  // Stop a rolling die on the face showing
  _setDie(die) {
    die.set = true;
    die.locked = true;
    die.life = DIE_SET_SECONDS;
    if (getRelicLevel(this.run.relics, 'loaded_odds') >= 1 && die.face >= 4 && !die.oddsRefunded) {
      die.oddsRefunded = true;
      this.player.cds.rig.w = Math.max(0, this.player.cds.rig.w - 2.5);
      this.j.floatText(die.x, die.y - 26, 'ODDS -2.5s!', '#5ee0a8', 0.65, { kind: 'word' });
    }
    this.j.addRing(die.x, die.y, 16, '#ffcb47', 0.25);
    this.j.floatText(die.x, die.y - 16, 'SET!', '#ffcb47', 0.6, { kind: 'word' });
  }

  // SNIP and VON have no Q for it: hitting a rolling die stops it
  _setDiceInArc(x, y, angle, radius, spread) {
    cutRuleWall(this, x, y, angle, radius, spread); // the same swing cuts newsprint
    for (const die of this.dice) {
      if (!die.parked || die.set || die.cracked || !circleHitsArc(die.x, die.y, die.r + 5, x, y, angle, radius + 6, spread)) continue;
      this._setDie(die);
      this.sfx.card();
    }
  }

  // Q with a die already sitting out: stop the roll on the face showing.
  stopDice() {
    const parked = this.dice.filter((d) => d.parked && !d.cracked && !d.drag);
    if (!parked.length) return false;
    const loLv = getRelicLevel(this.run.relics, 'loaded_odds');
    for (const die of parked) {
      if (die.set) {
        if (loLv >= 2 && !die.oddsFired) {
          die.oddsFired = true;
          let targetAim = this.player.aim;
          if (this.enemies.length > 0) {
            const near = this.enemies.reduce((best, e) => (distBetween(die.x, die.y, e.x, e.y) < distBetween(die.x, die.y, best.x, best.y) ? e : best));
            targetAim = angleBetween(die.x, die.y, near.x, near.y);
          }
          for (const off of [-0.08, 0.08]) {
            const a = targetAim + off;
            const chip = makeSlug({
              x: die.x + Math.cos(a) * 6, y: die.y + Math.sin(a) * 6,
              vx: Math.cos(a) * 260, vy: Math.sin(a) * 260,
              team: 'p', dmg: 13, col: '#5ee0a8', hanging: false, life: 1.4, comped: true
            });
            chip.aimed = true;
            this.slugs.push(chip);
          }
          this.sfx.shot();
        }
        die.life = 0;
        continue; // cracks this step, on the face it was set to
      }
      this._setDie(die);
    }
    this.sfx.card();
    return true;
  }

  doSpellW(aim) {
    const p = this.player;
    if (!isSlotUnlocked(this.prog, 'w', this.getActivePersona().id)) {
      this.j.floatText(p.x, p.y - 19, 'LOCKED', '#9c8899', 0.42, { kind: 'word' });
      this.sfx.whiff();
      return;
    }
    const per = this.getActivePersona();
    if (per.id === 'rig' && this.stopDice()) return;
    if (!this.tryUseSpellCooldown(per.id, 'w')) return;
    const sw = this.consumeSecondWind();
    const bonus = this.consumeUnhingedBonus();
    const wk = this.consumeWallKickMomentum();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.24; p.atkPortraitTimer = 0.36;

    if (per.id === 'snip') {
      const range = per.spells.w.range * (wk.active ? 1.35 : 1) * (sw ? 1.35 : 1);
      let target = null;
      let bestScore = Infinity;
      for (const e of this.enemies) {
        const d = distBetween(p.x, p.y, e.x, e.y);
        if (d <= range && d > 14 && circleHitsArc(e.x, e.y, e.r + 8, p.x, p.y, aim, range, 0.72)) {
          if (d < bestScore) { bestScore = d; target = e; }
        }
      }
      // Fixed: never yank enemies outside Garrote range! Leaves taut slice wire!
      const hx = target ? target.x : clampVal(p.x + Math.cos(aim) * 114, ARENA.bounds.x + 12, ARENA.bounds.x + ARENA.bounds.w - 12);
      const hy = target ? target.y : clampVal(p.y + Math.sin(aim) * 114, ARENA.bounds.y + 12, ARENA.bounds.y + ARENA.bounds.h - 12);
      const wire = this.hasComboUnlocked('clothesline') ? CLOTHESLINE_WIRE : 1.0;
      this.tethers.push({ x0: p.x, y0: p.y, x1: hx, y1: hy, angle: angleBetween(p.x, p.y, hx, hy), life: wire, max: wire, activeWire: true, sliceIds: new Set() });
      if (getRelicLevel(this.run.relics, 'return_stitch') >= 2) {
        const reelPt = pushPointOutOfBlocks(p.x + Math.cos(aim) * 30, p.y + Math.sin(aim) * 30, 8, ARENA.bounds, ARENA.pillars);
        for (const n of this.needles) {
          if (n.mode === 'pin' && (distBetween(n.x, n.y, hx, hy) <= 60 || simPointToSegDist(n.x, n.y, p.x, p.y, hx, hy) <= 22)) {
            n.x = reelPt.x + (Math.random() - 0.5) * 10;
            n.y = reelPt.y + (Math.random() - 0.5) * 10;
            n.life = Math.max(n.life, 2.5);
          }
        }
      }
      if (target) {
        if (target.bossId === 'panning' || target.hasShield) {
          target.exposedTimer = Math.max(target.exposedTimer, 1.2);
          this.j.floatText(target.x, target.y - 22, 'GUARD SNATCHED!', '#ff3d9a', 0.72, { kind: 'word' });
        }
        const heavy = !!(target.isBoss || target.isElite || target.kind === 'brute');
        this.damageEnemy(target, Math.round((per.spells.w.dmg + bonus + (sw ? 4 : 0)) * wk.mult), 0, 0, {
          col: '#ff3d9a', bleed: 2, stun: WEB_SHOOT + WEB_REEL + 0.45, dmgClass: 'spell', direct: true,
          spendsCueCard: target.bossId === 'misscue',
          ignorePaper: target.bossId === 'panning' || target.hasShield,
          srcX: p.x, srcY: p.y
        });
        // stop a sword's length apart, whoever does the travelling
        const mover = heavy ? p : target;
        if (!heavy) markYanked(this, target);
        const anchor = heavy ? target : p;
        const a = angleBetween(anchor.x, anchor.y, mover.x, mover.y);
        const gap = p.r + target.r + 5;
        const to = pushPointOutOfBlocks(anchor.x + Math.cos(a) * gap, anchor.y + Math.sin(a) * gap, mover.r, ARENA.bounds, ARENA.pillars);
        target.vx = 0; target.vy = 0;
        // a charge held through the pull lands full as the foe arrives
        const charged = p.pendingSwing > 0 && this.input.isPrimaryHeld();
        this.web = { t: 0, e: target, heavy, charged, sx: mover.x, sy: mover.y, tx: to.x, ty: to.y };
        if (heavy) p.iframes = Math.max(p.iframes, WEB_SHOOT + WEB_REEL + 0.15);
      } else {
        this.web = { t: 0, e: null, hx, hy };
      }
      for (const tr of this.traps) {
        if (distBetween(tr.x, tr.y, hx, hy) <= 50) {
          const pa = angleBetween(tr.x, tr.y, p.x, p.y);
          tr.vx += Math.cos(pa) * 140; tr.vy += Math.sin(pa) * 140;
        }
      }
      for (const s of this.slugs) {
        if (s.team === 'p' && !s.isShrapnel && distBetween(s.x, s.y, hx, hy) <= 46) {
          const pa = angleBetween(s.x, s.y, p.x, p.y);
          s.vx = Math.cos(pa) * 120; s.vy = Math.sin(pa) * 120;
        }
      }
      this.sfx.garrote();
      this.barks.trigger('snip', 'event', 'garrote', this.sfx);
    } else if (per.id === 'rig') {
      // Deploys like a House Chip: flies to the cursor (same range), then sits there before it rolls.
      const sp = wk.active ? 300 : 240;
      const die = makeDie({
        x: p.x + Math.cos(aim) * 10, y: p.y + Math.sin(aim) * 10,
        vx: Math.cos(aim) * sp, vy: Math.sin(aim) * sp, life: 3.4
      });
      die.flight = Math.max(0.02, (this.rigReach(p) - 10) / sp);
      if (wk.active || sw) { die.face = 6; die.locked = true; }
      this.dice.push(die);
      this.sfx.dice(0);
    } else {
      const hcLv = getRelicLevel(this.run.relics, 'heavy_crown');
      const mult = wk.mult * (sw ? 1.35 : 1);
      const scorched = (!p.overheated && p.heat >= 0.5) || sw;
      const maxLeap = per.spells.w.leapDist || 52;
      const leapDist = (this.input.mouseMoved && !this.input.touchActive)
        ? clampVal(distBetween(p.x, p.y, this.input.mouseX, this.input.mouseY), 18, maxLeap)
        : 46;
      const pt = pushPointOutOfBlocks(p.x + Math.cos(aim) * leapDist, p.y + Math.sin(aim) * leapDist, p.r, ARENA.bounds, ARENA.pillars);
      p.decreeLeap = {
        sx: p.x, sy: p.y, tx: pt.x, ty: pt.y, aim, t: 0, dur: 0.16,
        dmg: Math.round((per.spells.w.dmg + bonus) * mult), mult, wkActive: wk.active, scorched, hcLv
      };
      p.vx = 0; p.vy = 0; p.dashTimer = 0;
      this.sfx.playTone(180, 320, 0.12, 'sawtooth', 0.06);
    }
  }

  doSpellE(aim) {
    const p = this.player;
    if (!isSlotUnlocked(this.prog, 'e', this.getActivePersona().id)) {
      this.j.floatText(p.x, p.y - 19, 'LOCKED', '#9c8899', 0.42, { kind: 'word' });
      this.sfx.whiff();
      return;
    }
    const per = this.getActivePersona();
    // Cross-Stitch recast: snap back along thread within 1.0s (free, bypasses CD!)
    if (per.id === 'snip' && p.stitchAnchor && p.stitchAnchor.timer > 0) {
      const sx = p.x, sy = p.y;
      const pt = pushPointOutOfBlocks(p.stitchAnchor.x, p.stitchAnchor.y, p.r, ARENA.bounds, ARENA.pillars);
      p.x = pt.x; p.y = pt.y;
      p.stitchAnchor = null;
      retumble(this);
      p.iframes = Math.max(p.iframes, 0.18);
      const backA = angleBetween(sx, sy, pt.x, pt.y);
      this.j.addSlash((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, backA, 32, 1.5, '#ff3d9a', 0.2, true);
      for (const e of this.enemies) {
        if (simPointToSegDist(e.x, e.y, sx, sy, pt.x, pt.y) <= e.r + 14) {
          this.damageEnemy(e, 6, Math.cos(backA) * 70, Math.sin(backA) * 70, {
            col: '#ff3d9a', bleed: 1, dmgClass: 'spell', direct: true, srcX: sx, srcY: sy
          });
        }
      }
      this.j.floatText(p.x, p.y - 18, 'SNAP BACK!', '#ff3d9a', 0.56, { kind: 'word' });
      this.sfx.slice();
      return;
    }

    if (!this.tryUseSpellCooldown(per.id, 'e')) return;
    const sw = this.consumeSecondWind();
    const bonus = this.consumeUnhingedBonus();
    const wk = this.consumeWallKickMomentum();
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.26; p.atkPortraitTimer = 0.4;

    if (per.id === 'snip') {
      const sx = p.x, sy = p.y;
      const dDist = per.spells.e.dashDist * (wk.active ? 1.3 : 1) * (sw ? 1.3 : 1);
      const pt = pushPointOutOfBlocks(p.x + Math.cos(aim) * dDist, p.y + Math.sin(aim) * dDist, p.r, ARENA.bounds, ARENA.pillars);
      p.x = pt.x; p.y = pt.y;
      p.stitchAnchor = { x: sx, y: sy, ex: pt.x, ey: pt.y, timer: 1.0, maxTimer: 1.0 };
      p.iframes = Math.max(p.iframes, 0.25);
      this.j.addSlash((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, aim, 32, 1.5, wk.active || sw ? '#ffcb47' : '#ff3d9a', 0.24, true);
      this.sfx.slice();
      for (const e of this.enemies) {
        if (distBetween((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, e.x, e.y) <= 36 + e.r) {
          this.damageEnemy(e, Math.round((per.spells.e.dmg + bonus) * wk.mult), Math.cos(aim) * 90 * wk.mult, Math.sin(aim) * 90 * wk.mult, {
            col: '#ff3d9a', crit: true, bleed: 2, dmgClass: 'spell', direct: true, srcX: sx, srcY: sy
          });
        }
      }
      if (this.hasComboUnlocked('cut_fuse')) {
        this.fx.cutFuseTraps((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, aim, 38, Math.PI, this.traps, this.run.relics, () => this._notifyDiscovery('cut_fuse'));
      }
      this._triggerBladeToys((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, aim, 38, Math.PI);
      this.fx.splitLoadedDice((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, aim, 38, Math.PI, this.dice, this.run.relics);
      this._setDiceInArc((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, aim, 38, Math.PI);
      tumbleDice(this, sx, sy, pt.x, pt.y);
      sewLaunched(this, sx, sy, pt.x, pt.y);
      const res = this.fx.applyBladeArc((sx + pt.x) * 0.5, (sy + pt.y) * 0.5, aim, 38, Math.PI, this.slugs, this.run.relics);
      if (res.removeIds.size > 0) {
        this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
        for (const ns of res.newSlugs) this.slugs.push(ns);
      }
    } else if (per.id === 'rig') {
      // Double or Nothing: stake up to 3 hovering slugs for 1.5s; dodge = double (max 6), hit = lose!
      const candidates = [];
      for (let i = 0; i < this.slugs.length && candidates.length < (per.spells.e.maxStake || 3); i++) {
        const s = this.slugs[i];
        if (s.team === 'p' && s.hanging && s.hangPhase === 'hover' && !s.staked && !s.boosted) {
          candidates.push(s);
        }
      }
      const hem = hemBullets(this);
      candidates.push(...hem);
      // Nothing hanging? The house deals two chips to bet.
      const minChips = sw ? 3 : 2;
      for (let i = candidates.length; i < minChips; i++) {
        const a = aim + (i - (minChips - 1) * 0.5) * 0.6;
        const pt = pushPointOutOfBlocks(p.x + Math.cos(a) * 22, p.y + Math.sin(a) * 22, 6, ARENA.bounds, ARENA.pillars);
        const s = makeSlug({ x: pt.x, y: pt.y, vx: Math.cos(aim) * 8, vy: Math.sin(aim) * 8, team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.4 });
        s.hangPhase = 'hover';
        this.slugs.push(s);
        candidates.push(s);
      }
      const dur = Math.max(0.45, ((per.spells.e.dur || 1.5) - (wk.active ? 0.35 : 0)) * (sw ? 0.5 : 1));
      const ids = [];
      for (const s of candidates) {
        s.staked = true;
        s.hangTimer = Math.max(s.hangTimer, dur + 1.0);
        s.life = Math.max(s.life, dur + 1.5);
        ids.push(s.id);
      }
      p.stakeState = { timer: dur, maxTimer: dur, ids, count: ids.length, cap: hem.length ? HEM_CAP : 0 };
      this.j.floatText(p.x, p.y - 20, `STAKED X${ids.length}!`, '#ffcb47', 0.65, { kind: 'word' });
      this.sfx.dice(0);
    } else {
      if (returnToSender(this, aim)) return;
      const allIn = canGoAllIn(this, aim, per.spells.e.boomRange);
      let target = null;
      let bestD = allIn ? 0 : per.spells.e.grabRange;
      for (const e of this.enemies) {
        if (e.isBoss) continue;
        const d = distBetween(p.x, p.y, e.x, e.y);
        if (d < bestD) { bestD = d; target = { kind: 'enemy', ref: e }; }
      }
      if (!target) {
        for (const tr of this.traps) {
          const d = distBetween(p.x, p.y, tr.x, tr.y);
          if (d < bestD) { bestD = d; target = { kind: 'trap', ref: tr }; }
        }
      }
      const swMult = sw ? 1.35 : 1;
      if (target) {
        const sp = per.spells.e.throwSpeed * wk.mult * swMult;
        if (target.kind === 'enemy') {
          this.damageEnemy(target.ref, Math.round((10 + bonus) * wk.mult * swMult), Math.cos(aim) * sp, Math.sin(aim) * sp, {
            col: '#ffcb47', crit: true, thrown: true, stun: 0.65, dmgClass: 'spell', direct: true, srcX: p.x, srcY: p.y
          });
        } else {
          target.ref.vx = Math.cos(aim) * sp; target.ref.vy = Math.sin(aim) * sp; target.ref.overcharged = true;
        }
        this.j.floatText(p.x, p.y - 19, 'YEET!', '#ffcb47', 0.62, { kind: 'word' });
        this.sfx.boost();
      } else {
        // Dismissed: boomerang gauntlet flies 90px out & back, boosting & impaling!
        const sp = FIST_OUT_SPEED * wk.mult;
        this.j.bump(2.4, 0);
        this.sfx.fistLaunch();
        p.boomerang = {
          x: p.x, y: p.y,
          vx: Math.cos(aim) * sp, vy: Math.sin(aim) * sp,
          angle: aim, phase: 'out', dist: 0, maxDist: (per.spells.e.boomRange || 90) * wk.mult * swMult,
          hitIds: new Set(), life: 1.2, hang: 0, dmgMult: swMult, allIn, scooped: 0
        };
        p.oneHandTimer = 0.6;
        this.j.floatText(p.x, p.y - 19, 'DISMISSED!', '#dfa43a', 0.56, { kind: 'word' });
        this.sfx.punch();
      }
    }
  }

  doSpellR(aim) {
    const p = this.player;
    // pressed again while it runs: finish it now
    if (p.pattern > 0 && this.getActivePersona().id === 'snip') return snapPattern(this);
    if (p.deck > 0 && this.getActivePersona().id === 'rig') return showdown(this);
    if (!isSlotUnlocked(this.prog, 'r')) {
      this.j.floatText(p.x, p.y - 19, 'LOCKED', '#9c8899', 0.42, { kind: 'word' });
      this.sfx.whiff();
      return;
    }
    const per = this.getActivePersona();
    if (!this.tryUseEncore()) return;
    castUlt(this);
    const wk = this.consumeWallKickMomentum();
    const bonus = this.consumeUnhingedBonus() + (wk.active ? Math.round(6 * (wk.mult - 1) * 3) : 0);
    if (wk.active) this.j.addRing(p.x, p.y, 44, '#ffcb47', 0.34);
    p.aim = aim; p.flip = Math.cos(aim) < 0;
    p.atkAnimTimer = 0.34; p.atkPortraitTimer = 0.55;
    this.sfx.overdrive();
    this.barks.trigger(per.id, 'event', 'overdrive', this.sfx, { force: true, intense: true });

    if (per.id === 'snip') {
      startPattern(this, bonus);
      this.j.floatText(p.x, p.y - 24, 'RUN A LOOP AROUND THEM!', '#ff3d9a', 1.2, { kind: 'word' });
    } else if (per.id === 'rig') {
      startDeck(this, bonus);
      for (const tr of this.traps) if (tr.detonateTimer < 0) this.fx.queueTrapDetonation(tr, true, 0.08);
      this.j.floatText(p.x, p.y - 22, 'FULL DECK!', '#5ee0a8', 0.76, { kind: 'word' });
    } else {
      p.barrageTicks = per.spells.r.ticks;
      p.barrageMaxTicks = per.spells.r.ticks;
      p.barrageTimer = 0.02;
      p.barrageAim = aim;
      p.heat = 0;
      p.overheated = false;
      this.j.floatText(p.x, p.y - 22, 'SOVEREIGN BARRAGE!', '#ffcb47', 0.76, { kind: 'word' });
    }
  }

  _steerChaser(e, px, py, speed, dt) {
    const los = getBossLOSPoint(e.x, e.y, px, py, ARENA.pillars);
    let ang = angleBetween(e.x, e.y, px, py);
    if (los.blocked) {
      // Corner steering: try ±55° and ±90° detours around the blocking pillar
      const dirs = [0.95, -0.95, 1.55, -1.55];
      for (let i = 0; i < dirs.length; i++) {
        const testA = ang + dirs[i];
        const tx = e.x + Math.cos(testA) * 28;
        const ty = e.y + Math.sin(testA) * 28;
        if (!getBossLOSPoint(e.x, e.y, tx, ty, ARENA.pillars).blocked) {
          ang = testA;
          break;
        }
      }
    }
    e.x += Math.cos(ang) * speed * dt;
    e.y += Math.sin(ang) * speed * dt;
    if (!(e.lockTurnTimer > 0)) e.facing = simSteerToward(e.facing, ang, e.turnRate * dt);
  }

  _fighting() {
    const p = this.player;
    return p.fightT > 0 && !p.disarmed && this.enemies.length > 0;
  }

  // One damage-per-second sample for each second of fighting, for the graph on the end screen
  _sampleDps(dt) {
    if (this.drill || this.tutorial || !this.started || !this._fighting()) return;
    const dps = this.getDps(); // also keeps the run's peak
    this.dpsClock = (this.dpsClock || 0) + dt;
    if (this.dpsClock < 1) return;
    this.dpsClock -= 1;
    (this.run.dpsSeries || (this.run.dpsSeries = [])).push(Math.round(dps));
  }

  // One banner at a time: a lower-priority message never talks over a higher one.
  // 3 danger, 2 how to beat the thing in front of you, 1 everything else.
  get stageBanner() { return this._banner; }

  set stageBanner(b) {
    if (b && this._banner && (b.pri || 1) < (this._banner.pri || 1)) return;
    this._banner = b;
  }

  // something is demanding your eyes, so chatter waits
  isBusy() {
    return !!this.stageBanner || this.enemies.some((e) => e.telegraph) || this.slugs.filter((s) => s.team === 'e').length >= 6;
  }

  // no fight on, so it is safe to stop the game for a popup
  isCalm() {
    return !this.dead && this.dyingTimer <= 0 && !this.pendingSpawns.length && !this.wave2Spawns.length && this.enemies.every((e) => e.isDummy);
  }

  bossMove(boss) {
    if (this.houseRule) return this.houseRule.kind;
    if (this.disarm) return 'disarm';
    const s = String(boss.state || '');
    if (boss.bossId === 'playwright') {
      if (boss.guarding) return 'guard';
      return ['rest', 'stunned', 'act_break', 'intro'].includes(s) ? boss.lastPattern || '' : s;
    }
    const m = s.match(/^(strike|lines|curtain|half|review|monologue|swat|lunge)/);
    return m ? m[1] : '';
  }

  // remember who threw each shot and with what, for the death screen
  _tagShots(by, att) {
    for (const s of this.slugs) {
      if (s.team === 'e' && s.by === undefined) { s.by = by; s.att = att; }
    }
  }

  // Drill the attack that killed you, on its own, with the cast and relics you had.
  startAttackPractice(blow) {
    this.rehearsal = { ...blow, prog: this.prog, relics: this.run.relics, hits: 0 };
    this.reset('rehearse');
  }

  _setupRehearsal() {
    const r = this.rehearsal;
    this.prog = r.prog;
    this.run.relics = r.relics;
    const boss = { misscue: makeMissCue, panning: makeLordPanning, playwright: makePlaywright }[r.by];
    setArena(r.by === 'misscue' ? 'promptCorner' : (r.by === 'playwright' ? 'writersStudy' : 'mainHall'));
    const p = this.player;
    p.x = mx(96); p.y = my(137);
    p.personaIndex = r.persona;
    p.maxHp = r.maxHp; p.hp = r.maxHp;
    this.enemies.length = 0;
    this.started = true;
    r.wait = 0;
    if (!boss) { this._spawnRoomEnemy(r.by, mx(300), my(137)); return; }
    const b = boss();
    this.enemies.push(b);
    if (r.phase === 2) ({ misscue: triggerMissCuePhase2, panning: triggerBossPhase2, playwright: triggerPlaywrightPhase2 })[r.by](b, this);
    this.enemies = [b]; // the act break brings friends; a drill does not
    b.only = r.att;
    b.ruleActTwo = true;
    const ruled = r.att === 'presses' || r.att === 'return';
    b.ruleCd = ruled ? 1.5 : 9999;
    b.disarmCd = r.att === 'disarm' ? 1.5 : 9999;
    r.hpFloor = b.hp;
  }

  // the boss never tires and a beaten foe comes back
  _updateRehearsal(dt) {
    const r = this.rehearsal;
    const boss = this.getBoss();
    if (boss) {
      boss.hp = Math.max(boss.hp, r.hpFloor);
      if (r.att === 'presses' || r.att === 'return') boss.ruleCd = Math.min(boss.ruleCd, 3);
      if (r.att === 'disarm') boss.disarmCd = Math.min(boss.disarmCd, 3);
    } else if (!this.enemies.length && (r.wait += dt) > 1.2) {
      r.wait = 0;
      this._spawnRoomEnemy(r.by, mx(300), my(137));
    }
  }

  step(dt, sprites) {
    const t0 = performance.now();
    if (this.run.pendingModal || this.shotIntro) { this.lastSimMs = performance.now() - t0; return; }
    this.time += dt;
    this._sampleDps(dt);
    this.input.tick(dt);
    this.barks.update(dt, this.isBusy());
    this.slicePayoffCd = Math.max(0, this.slicePayoffCd - dt);
    this.pullerWallCd = Math.max(0, (this.pullerWallCd || 0) - dt);
    if (this.run.relics) this.run.relics.bridgeCd = Math.max(0, (this.run.relics.bridgeCd || 0) - dt);
    if (this.stageBanner) {
      this.stageBanner.timer -= dt;
      if (this.stageBanner.timer <= 0) this.stageBanner = null;
    }
    if (this.stageTransition) {
      this.stageTransition.timer -= dt;
      if (this.stageTransition.timer <= 0) this.stageTransition = null;
    }

    if (this.started && !this.dead && !this.bossVictory && this.dyingTimer <= 0 && !this.run.pendingModal) {
      this.charTime[this.getActivePersona().id] += dt;
      // DPS only counts time you're attacking: not disarmed, not holding fire, with something to hit
      const p = this.player;
      const attacking = this.input.isPrimaryHeld() || p.pendingSwing > 0 || p.atkAnimTimer > 0 || p.atkCd > 0 || p.barrageTicks > 0;
      p.fightT = attacking ? FIGHT_GRACE : Math.max(0, (p.fightT || 0) - dt);
      if (this._fighting()) {
        const own = this.run.byPersona[this.getActivePersona().id];
        own.active = (own.active || 0) + dt;
      }
    }

    if (this.dyingTimer > 0) {
      this.dyingTimer = Math.max(0, this.dyingTimer - dt);
      if (this.dyingTimer > this.dyingMax * 0.48 && Math.random() < 0.45) {
        const col = Math.random() < 0.5 ? '#e8432e' : '#ffcb47';
        this.j.spark(this.player.x + (Math.random() - 0.5) * 14, this.player.y + (Math.random() - 0.5) * 14, col, 2, 68, 0.36);
      }
      if (this.dyingTimer <= 0) {
        this.dead = true;
        this.fileRunRecord();
        this.j.shake = 0;
      }
      this.lastSimMs = performance.now() - t0;
      return;
    }

    if (!this.started && this.input.anyActivity && !this.dead && !this.bossVictory) {
      this.started = true;
      if (this.mode === 'run') countRun();
    }
    if (this.cheer && (this.cheer.t += dt) > 3) this.cheer = null;
    if (this.tutorial) this._updateTutorial(dt);
    this._updateTips(dt);
    this.shotIntro = findShotIntro(this);
    if (this.shotIntro) {
      // the card says it better than the banner would
      if (this.shotIntro.tone === 'violet') this.run.heavySeen = true;
      this.lastSimMs = performance.now() - t0;
      return;
    }
    // First violet orb of the run: say what it means
    if (!this.run.heavySeen && this.slugs.some((s) => s.heavy && s.team === 'e')) {
      this.run.heavySeen = true;
      const ways = [isCounterUnlocked(this.prog) && 'PARRY IT', 'DODGE IT', isPersonaUnlocked(this.prog, 'snip') && 'SNIP A CHARGED CUT'].filter(Boolean);
      this.stageBanner = { text: 'VIOLET ORB!', sub: ways.length > 1 ? `${ways.slice(0, -1).join(', ')} OR ${ways.at(-1)}` : ways[0], timer: 2.2, max: 2.2, pri: 2 };
    }
    if (this.dead || this.bossVictory) { this.lastSimMs = performance.now() - t0; return; }

    const p = this.player;
    const activePer = this.getActivePersona();
    this.physics.beginStep();
    if (this.bossFall) this._updateBossFall(dt);

    if (!p.refundCd) p.refundCd = { snip: 0, rig: 0, von: 0 };
    for (let i = 0; i < PERSONA_ORDER.length; i++) {
      const pid = PERSONA_ORDER[i];
      const rate = 1 + 0.12 * this.phraseRank(); // the same on stage or off
      const sc = p.cds[pid];
      sc.q = Math.max(0, sc.q - dt * rate);
      sc.w = Math.max(0, sc.w - dt * rate);
      sc.e = Math.max(0, sc.e - dt * rate);
      p.refundCd[pid] = Math.max(0, (p.refundCd[pid] || 0) - dt);
    }
    p.oneHandTimer = Math.max(0, (p.oneHandTimer || 0) - dt);
    p.wallKickBoostTimer = Math.max(0, (p.wallKickBoostTimer || 0) - dt);
    if (p.wallKickBoostTimer <= 0) p.wallKickStacks = 0;
    else if (Math.hypot(p.moveVx + p.vx, p.moveVy + p.vy) > 35 && Math.random() < 0.38) {
      this.j.spark(p.x, p.y + 4, p.wallKickStacks >= 2 ? '#ffcb47' : '#5ee0a8', 1, 22, 0.22);
    }
    if (p.stitchAnchor) {
      p.stitchAnchor.timer -= dt;
      if (p.stitchAnchor.timer <= 0) p.stitchAnchor = null;
    }
    if (p.stakeState) {
      p.stakeState.timer -= dt;
      const stakedIds = new Set(p.stakeState.ids || []);
      let liveCount = 0;
      for (const s of this.slugs) {
        if (stakedIds.has(s.id)) {
          s.hangTimer = Math.max(s.hangTimer, 0.5);
          s.life = Math.max(s.life, 0.8);
          liveCount++;
        }
      }
      if (liveCount === 0) {
        p.stakeState = null;
      } else if (p.stakeState.timer <= 0) {
        this._payOutStake(null, false, false);
      }
    }
    if (p.boomerang) {
      const bm = p.boomerang;
      bm.life -= dt;
      if (bm.phase === 'out') {
        bm.x += bm.vx * dt;
        bm.y += bm.vy * dt;
        bm.dist += Math.hypot(bm.vx, bm.vy) * dt;
        const clampedX = clampVal(bm.x, ARENA.bounds.x + 6, ARENA.bounds.x + ARENA.bounds.w - 6);
        const clampedY = clampVal(bm.y, ARENA.bounds.y + 6, ARENA.bounds.y + ARENA.bounds.h - 6);
        let hitB = clampedX !== bm.x || clampedY !== bm.y;
        for (const box of ARENA.pillars) {
          if (bm.x > box.x - 4 && bm.x < box.x + box.w + 4 && bm.y > box.y - 4 && bm.y < box.y + box.h + 4) { hitB = true; break; }
        }
        if (bm.dist >= bm.maxDist || hitB) {
          bm.phase = 'hang';
          bm.hang = FIST_HANG;
          this.j.addRing(bm.x, bm.y, 20, '#ffcb47', 0.22);
          this.j.spark(bm.x, bm.y, '#ffcb47', 8, 80, 0.24);
          this.j.bump(hitB ? 3.6 : 2.0, hitB ? 0.03 : 0);
          this.sfx.fistHit();
        }
      } else if (bm.phase === 'hang') {
        if ((bm.hang -= dt) <= 0) { bm.phase = 'back'; bm.hitIds.clear(); }
      } else {
        const retA = angleBetween(bm.x, bm.y, p.x, p.y);
        bm.angle = retA;
        bm.x += Math.cos(retA) * FIST_BACK_SPEED * dt;
        bm.y += Math.sin(retA) * FIST_BACK_SPEED * dt;
        if (distBetween(bm.x, bm.y, p.x, p.y) <= 14) {
          // the clank of it seating back on the arm
          this.j.bump(2.6, 0.02);
          this.j.spark(p.x, p.y, '#f2e5c6', 6, 60, 0.18);
          this.sfx.fistCatch();
          p.boomerang = null;
          p.oneHandTimer = 0;
        }
      }
      if (p.boomerang) {
        if (bm.allIn) scoop(this, bm);
        this._applyForce(bm.x, bm.y, bm.angle, 18, Math.PI, bm.dmgMult || 1.0);
        this._triggerForceToys(bm.x, bm.y, bm.angle, 20, Math.PI);
        this._checkForceCrackDice(bm.x, bm.y, bm.angle, 20, Math.PI);
        for (const e of this.enemies) {
          if (!bm.hitIds.has(e.id) && distBetween(bm.x, bm.y, e.x, e.y) <= 10 + e.r) {
            bm.hitIds.add(e.id);
            // out: blows them away; back: drags them in for the follow-up
            const force = bm.phase === 'back' ? 190 : 240;
            this.damageEnemy(e, Math.round(7 * (bm.dmgMult || 1)), Math.cos(bm.angle) * force, Math.sin(bm.angle) * force, {
              col: '#ffcb47', crit: true, dmgClass: 'spell', direct: true, srcX: p.x, srcY: p.y
            });
            this.j.addRing(e.x, e.y, 18, '#ffcb47', 0.2);
            this.j.spark(e.x, e.y, '#f2e5c6', 10, 100, 0.26);
            this.j.bump(3.6, 0.032);
            this.sfx.fistHit();
          }
        }
        if (bm.life <= 0) { p.boomerang = null; p.oneHandTimer = 0; }
      }
    }
    if (this.mode === 'sandbox' && this.started) {
      p.encore = clampVal(p.encore + 18 * dt, 0, p.maxEncore);
    }

    p.phraseTimer = Math.max(0, (p.phraseTimer || 0) - dt);
    p.tagT = Math.max(0, p.tagT - dt);
    for (const rose of this.roses) {
      rose.life -= dt;
      if (rose.y < rose.floor) rose.y = Math.min(rose.floor, rose.y + rose.vy * dt);
    }
    if (this.roses.length) this.roses = this.roses.filter((r) => r.life > 0);
    p.atkCd = Math.max(0, p.atkCd - dt * (1 + 0.1 * this.phraseRank()));
    p.comboStepTimer = Math.max(0, p.comboStepTimer - dt);
    p.frenzyTimer = Math.max(0, (p.frenzyTimer || 0) - dt);
    if (p.reload > 0 && (p.reload -= dt * (1 + 0.1 * this.phraseRank())) <= 0) {
      p.reload = 0;
      p.reloadJam = false;
      p.wallReloadBonus = false;
      p.ammo = this.rigClip();
      this.sfx.playTone(520, 780, 0.08, 'triangle', 0.08);
    }
    if (p.frenzyTimer <= 0) p.frenzy = 0;
    for (const id of PERSONA_ORDER) if (id !== this.getActivePersona().id) p.frenzyArmed[id] = true;
    // Cools on every persona, so handing off is a good way to wait it out.
    if (p.heatHold > 0) p.heatHold -= dt;
    else p.heat = Math.max(0, p.heat - HEAT_COOL * dt);
    if (p.overheated && p.heat <= this.heatReady()) {
      p.overheated = false;
      this.sfx.playTone(420, 640, 0.08, 'triangle', 0.08);
    }
    p.punchAnim = Math.max(0, p.punchAnim - dt);
    p.iframes = Math.max(0, p.iframes - dt);
    p.dashGuard = Math.max(0, (p.dashGuard || 0) - dt);
    p.parryGuard = Math.max(0, (p.parryGuard || 0) - dt);
    p.flash = Math.max(0, p.flash - dt);
    const prevCtrActive = p.ctrActive;
    p.whiteHotCoolTimer = Math.max(0, (p.whiteHotCoolTimer || 0) - dt);
    p.reflected = Math.max(0, (p.reflected || 0) - REFLECT_DECAY * dt);
    p.ctrActive = Math.max(0, p.ctrActive - dt);
    if (prevCtrActive > 0 && p.ctrActive <= 0 && p.ctrMissedCue) {
      p.ctrMissedCue = false;
      this.sfx.whiff();
    }
    p.ctrWhiff = Math.max(0, p.ctrWhiff - dt);
    p.ctrCd = Math.max(0, p.ctrCd - dt);
    if (p.ctrCd <= 0) p.violetParryLock = false;
    p.ctrSuccessFlash = Math.max(0, p.ctrSuccessFlash - dt);
    p.shiftCd = Math.max(0, p.shiftCd - dt);
    p.shiftFlash = Math.max(0, p.shiftFlash - dt);
    p.shiftTransTimer = Math.max(0, p.shiftTransTimer - dt);
    p.wallKickCd = Math.max(0, p.wallKickCd - dt);
    p.atkAnimTimer = Math.max(0, p.atkAnimTimer - dt);
    p.atkPortraitTimer = Math.max(0, p.atkPortraitTimer - dt);
    p.hurtPortraitTimer = Math.max(0, p.hurtPortraitTimer - dt);
    p.hitFx = Math.max(0, (p.hitFx || 0) - dt);
    if (p.fractureTimer > 0) {
      p.fractureTimer -= dt;
      if (p.fractureTimer <= 0) p.fractureHeat = Math.max(0, p.fractureHeat - 1);
    }
    if (p.dashGrace > 0) {
      p.dashGrace = Math.max(0, p.dashGrace - dt);
      if (p.dashGrace <= 0) p.chainDashCount = 0;
    }
    if (this.comboTimer <= 0) {
      for (const e of this.enemies) {
        if (e.ghostHp > e.hp) e.ghostHp = Math.max(e.hp, e.ghostHp - e.maxHp * 0.9 * dt);
      }
    }
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (p.dashCharges < 1) {
      p.dashRecharge += dt;
      if (p.dashRecharge >= DASH_COOLDOWN) { p.dashRecharge = 0; p.dashCharges = 1; }
    }

    if (p.barrageTicks > 0) {
      p.heat = 0;
      p.overheated = false;
      p.atkCd = Math.max(p.atkCd, 0.12);
      p.barrageTimer -= dt;
      if (p.barrageTimer <= 0) {
        p.barrageTicks--; p.barrageTimer = 0.14;
        furyBeat(this, this.input.getAimAngle(p.x, p.y, this.enemies, p.barrageAim));
        p.punchAnim = 0.14; p.punchSide = p.barrageTicks % 2;
        const a = this.input.getAimAngle(p.x, p.y, this.enemies, p.barrageAim);
        this.sfx.punch();
        for (const e of this.enemies) {
          if (circleHitsArc(e.x, e.y, e.r, p.x, p.y, a, 38, 1.4)) {
            const sb = this.fx.tryBladeShatter(e, this.needles, this.run.relics, p);
            if (sb > 0) this.registerPayoff('shatter', 'snip');
            this.damageEnemy(e, (PERSONAS.von.spells.r.dmg || 6) + sb, Math.cos(a) * 150, Math.sin(a) * 150, {
              ult: true, col: sb > 0 ? '#ff3d9a' : '#ffcb47', crit: true, thrown: p.barrageTicks === 0,
              dmgClass: 'payoff', payoff: sb > 0 ? 'shatter' : 'barrage',
              poise: sb >= 14 ? 20 : 6, tearPage: sb >= 14, srcX: p.x, srcY: p.y
            });
          }
        }
        this._applyForce(p.x, p.y, a, 40, 1.38, 1.2);
        this._checkForceCrackDice(p.x, p.y, a, 40, 1.38);
        this._triggerForceToys(p.x, p.y, a, 40, 1.38);
        if (p.barrageTicks === 0) {
          this._triggerRoyalFinale(p);
        }
      }
    }

    updateFury(this, dt);

    const moveVec = this.input.getMoveVector();
    const aim = this.input.getAimAngle(p.x, p.y, this.enemies, p.aim);
    if (this.started) {
      p.aim = aim;
      if (this.input.consumeBuffered('shift')) this.shiftPersona(p.personaIndex + 1, sprites, 1);
      if (this.input.consumeBuffered('shiftPrev')) this.shiftPersona(p.personaIndex - 1, sprites, -1);
      if (this.input.consumeBuffered('shift0')) this.shiftPersona(0, sprites);
      if (this.input.consumeBuffered('shift1')) this.shiftPersona(1, sprites);
      if (this.input.consumeBuffered('shift2')) this.shiftPersona(2, sprites);
      // Queued presses fire on the first frame they can; presses that can't make it in time fail at once
      const queued = (name, wait) => this.input.peekBuffered(name) && wait <= 0 || wait > (this.input.buffers[name] || 0) && this.input.peekBuffered(name) ? this.input.consumeBuffered(name) : false;
      const cd = () => p.cds[this.getActivePersona().id];
      if (queued('ctr', Math.max(p.ctrCd, p.ctrActive))) this.doCounter();
      // disarmed: presses are dropped, not saved up. Moving, dashing, parrying and swapping still work.
      if (p.disarmed) {
        p.pendingSwing = 0;
       
        for (const a of ['atk', 'sp1', 'sp2', 'sp3', 'sp4', 'reload']) this.input.consumeBuffered(a);
      }
      const canDash = p.dashTimer <= 0 && (p.dashCharges > 0 || p.pattern > 0);
      if (canDash && this.input.consumeBuffered('dash')) { this.doDash(moveVec); this.note('dash'); }
      if (queued('sp1', cd().q)) { this.doSpellQ(aim); this.note('rmb'); }
      const dieOut = this.getActivePersona().id === 'rig' && this.dice.some((d) => d.parked);
      if (queued('sp2', dieOut ? 0 : cd().w)) this.doSpellW(aim);
      const snapBack = this.getActivePersona().id === 'snip' && p.stitchAnchor && p.stitchAnchor.timer > 0;
      if (queued('sp3', snapBack ? 0 : cd().e)) this.doSpellE(aim);
      if (this.input.consumeBuffered('sp4')) this.doSpellR(aim);
      if (this.input.consumeBuffered('reload') && this.getActivePersona().id === 'rig') { this.startReload(); this.note('reload'); }
      if (p.drawCut > 0) p.drawCut = p.pendingSwing > 0 ? p.drawCut - dt : 0;
      if (p.echoCut && (p.echoCut.t -= dt) <= 0) this._echoCut();
      updateStrings(this, dt);
      if (p.pendingSwing > 0) {
        const prim = this.getActivePersona().primary;
        const before = this.chargeLevel();
        p.chargeT += dt * (1 + 0.1 * this.phraseRank()) * (this.inFrenzy('snip') ? SNIP_FRENZY_CHARGE : 1) * (this.tuned('quick_hands') ? 1.3 : 1);
        p.comboStepTimer = p.comboStepTimer > 0 ? Math.max(p.comboStepTimer, 0.3) : 0; // charging keeps the chain
        if (before < 1 && this.chargeLevel() >= 1) {
          this.sfx.playTone(660, 990, 0.1, 'triangle', 0.1);
          this.j.addRing(p.x, p.y, 20, '#ffffff', 0.18);
        }
        // letting go mid-Yank waits for the foe to get there
        if (p.chargeT >= prim.windup && !this.input.isPrimaryHeld() && !this.web?.charged) {
          const charge = this.chargeLevel();
          p.pendingSwing = 0;
          this.doPrimary(aim, true, charge);
        }
      }
      const canSwing = p.atkCd <= 0 && p.ctrWhiff <= 0.08 && !(p.pendingSwing > 0);
      if (canSwing && (this.input.consumeBuffered('atk') || this.input.isPrimaryHeld())) this.doPrimary(aim);
    }

    const curPer = this.getActivePersona();
    if (p.decreeLeap) {
      const dl = p.decreeLeap;
      dl.t += dt;
      const k = clampVal(dl.t / dl.dur, 0, 1);
      p.x = dl.sx + (dl.tx - dl.sx) * k;
      p.y = dl.sy + (dl.ty - dl.sy) * k;
      p.vx = 0; p.vy = 0; p.moveVx = 0; p.moveVy = 0;
      if (dl.t >= dl.dur) {
        p.decreeLeap = null;
        this._finishDecreeLeap(dl);
      }
    } else if (p.dashTimer > 0) {
      p.dashAge = (p.dashAge || 0) + dt;
      // letting go of Space ends the hop (touch and tests have no key, so they go the full way)
      if (p.dashHeld && p.dashAge >= DASH_MIN && !this.input.touchActive && this.input.keys && !this.input.keys.Space) p.dashTimer = Math.min(p.dashTimer, dt);
      const step = p.dashAimed ? Math.min(dt, p.dashTimer) : dt; // an aimed dash lands exactly
      p.dashTimer -= dt;
      const dSpd = p.dashSpd || curPer.dash.speed * (1 + p.chainDashCount * 0.1);
      p.x += p.dashDx * dSpd * step; p.y += p.dashDy * dSpd * step;
      if (sprites && sprites.getPlayerFrame && Math.random() < 0.72) {
        this.j.addAfterimage(p.x, p.y, sprites.getPlayerFrame(curPer.id, 'dash', p.animTime), p.flip, 0.17);
      }
      if (curPer.id === 'snip') {
        for (const e of this.enemies) {
          if (!p.rushHitIds.has(e.id) && distBetween(p.x, p.y, e.x, e.y) <= p.r + e.r + 4) {
            p.rushHitIds.add(e.id);
            this.damageEnemy(e, curPer.dash.passDmg, p.dashDx * 40, p.dashDy * 40, { col: '#ff3d9a', bleed: 1, dmgClass: 'basic', srcX: p.x, srcY: p.y });
          }
        }
        for (const n of this.needles) {
          if (n.mode === 'pin' && !n.zipUsed && distBetween(p.x, p.y, n.x, n.y) <= 16) this.fx.triggerNeedleZip(n, p);
        }
      } else if (curPer.id === 'rig') {
        if (!p.carryObj) {
          for (const tr of this.traps) {
            if (tr.detonateTimer < 0 && distBetween(p.x, p.y, tr.x, tr.y) <= p.r + tr.r + 6) {
              p.carryObj = { kind: 'trap', id: tr.id };
              break;
            }
          }
          if (!p.carryObj) {
            for (const s of this.slugs) {
              if (s.team === 'p' && s.hanging && s.hangPhase === 'hover' && !s.staked && distBetween(p.x, p.y, s.x, s.y) <= p.r + s.r + 6) {
                p.carryObj = { kind: 'slug', id: s.id };
                break;
              }
            }
          }
        }
        if (p.carryObj) {
          const cx = clampVal(p.x + p.dashDx * 14, ARENA.bounds.x + 8, ARENA.bounds.x + ARENA.bounds.w - 8);
          const cy = clampVal(p.y + p.dashDy * 14, ARENA.bounds.y + 8, ARENA.bounds.y + ARENA.bounds.h - 8);
          if (p.carryObj.kind === 'trap') {
            const tr = this.traps.find((t) => t.id === p.carryObj.id);
            if (tr && tr.detonateTimer < 0) { tr.x = cx; tr.y = cy; tr.vx = 0; tr.vy = 0; }
            else p.carryObj = null;
          } else {
            const sl = this.slugs.find((s) => s.id === p.carryObj.id);
            if (sl) { sl.x = cx; sl.y = cy; sl.vx = 0; sl.vy = 0; sl.hangTimer = Math.max(sl.hangTimer, 0.6); }
            else p.carryObj = null;
          }
        }
        for (const tr of this.traps) {
          if (!p.rushHitIds.has(tr.id) && distBetween(p.x, p.y, tr.x, tr.y) <= p.r + tr.r + 3) {
            p.rushHitIds.add(tr.id);
            p.vx += p.dashDx * 55; p.vy += p.dashDy * 55;
            this.j.floatText(p.x, p.y - 16, 'MINE-HOP!', '#5ee0a8', 0.48, { kind: 'word' });
            this.sfx.wallKick();
          }
        }
      } else if (curPer.id === 'von') {
        const dAng = Math.atan2(p.dashDy, p.dashDx);
        this._applyForce(p.x, p.y, dAng, 22, 1.05, 1.0);
        this._checkForceCrackDice(p.x, p.y, dAng, 24, 1.05);
        for (const e of this.enemies) {
          if (!p.rushHitIds.has(e.id) && distBetween(p.x, p.y, e.x, e.y) <= p.r + e.r + 5) {
            p.rushHitIds.add(e.id);
            this.damageEnemy(e, curPer.dash.ramDmg, p.dashDx * 175, p.dashDy * 175, {
              col: '#dfa43a', thrown: true, stun: 0.25, dmgClass: 'basic', srcX: p.x, srcY: p.y
            });
          }
        }
      }
      if (p.dashTimer <= 0) {
        if (!p.dashAimed) { p.vx += p.dashDx * dSpd * 0.65; p.vy += p.dashDy * dSpd * 0.65; } // no skid past the mark
        else { p.moveVx = 0; p.moveVy = 0; }
        p.dashGrace = 0.14;
        if (p.carryObj) {
          if (p.carryObj.kind === 'trap') {
            const tr = this.traps.find((t) => t.id === p.carryObj.id);
            if (tr) { tr.vx = p.dashDx * 65; tr.vy = p.dashDy * 65; }
          } else {
            const sl = this.slugs.find((s) => s.id === p.carryObj.id);
            if (sl) { sl.vx = p.dashDx * 30; sl.vy = p.dashDy * 30; }
          }
          p.carryObj = null;
        }
      }
    } else {
      const slow = p.ctrWhiff > 0.08 ? 0.55 : (p.pendingSwing > 0 && !this.tuned('light_feet') ? 0.65 : 1);
      const speedMult = (curPer.id === 'von' && p.barrageTicks > 0) ? 1.25 : 1;
      const t = Math.min(1, (moveVec.len > 0.1 ? 18 : 14) * dt);
      p.moveVx += (moveVec.x * curPer.moveSpeed * slow * speedMult - p.moveVx) * t;
      p.moveVy += (moveVec.y * curPer.moveSpeed * slow * speedMult - p.moveVy) * t;
      p.x += p.moveVx * dt; p.y += p.moveVy * dt;
      if (Math.abs(moveVec.x) > 0.1) p.flip = moveVec.x < 0;
    }

    // Footwork: Quick Change (a swap, and at Lv.2 a dash, leaves a floating chip)
    const qcLv = getRelicLevel(this.run.relics, 'quick_change');
    if (qcLv >= 1) {
      const inShift = p.shiftTransTimer > 0.14 && !p.quickChangeUsed;
      const inDash = qcLv >= 2 && p.dashTimer > 0 && !p.quickChangeDashed;
      if (p.dashTimer <= 0) p.quickChangeDashed = false;
      if ((inShift || inDash) && this.slugs.filter((s) => s.stolen).length < (qcLv >= 2 ? 2 : 1)) {
        if (inShift) p.quickChangeUsed = true; else p.quickChangeDashed = true;
        const chip = makeSlug({ x: p.x, y: p.y, vx: 0, vy: 0, team: 'p', dmg: 6, col: '#5ee0a8', hanging: true, life: 3.2, comped: true });
        Object.assign(chip, { hangPhase: 'hover', hangTimer: 2.0, stolen: true });
        this.slugs.push(chip);
        this.j.spark(chip.x, chip.y, '#5ee0a8', 6, 48, 0.22);
        this.sfx.card();
      }
    }
    if (this.run.relics.refundAmmo) {
      this.run.relics.refundAmmo = false;
      p.ammo = this.rigClip(); p.reload = 0; p.reloadJam = false;
      this.j.floatText(p.x, p.y - 28, 'REFUND!', '#ffcb47', 0.62, { kind: 'word' });
    }

    let nextAnim = 'idle';
    if (p.shiftTransTimer > 0.08) nextAnim = 'shift';
    else if (p.ctrActive > 0 || p.ctrWhiff > 0.1) nextAnim = 'counter';
    else if (p.dashTimer > 0) nextAnim = 'dash';
    else if (p.atkAnimTimer > 0) nextAnim = 'attack';
    else if (moveVec.len > 0.1 || Math.hypot(p.moveVx, p.moveVy) > 12) nextAnim = 'run';
    if (nextAnim !== p.animState) { p.animState = nextAnim; p.animTime = 0; } else p.animTime += dt;

    const canWallKick = (p.dashTimer > 0 || p.dashGrace > 0) && p.wallKickCd <= 0;
    this.physics.integrateBody(p, dt, p.dashGrace > 0 ? 0.08 : 0.01);
    this.physics.resolveBounds(p, ARENA.bounds, false, canWallKick);
    for (const box of ARENA.pillars) this.physics.resolveCircleAABB(p, box, false, canWallKick);

    if (this.physics.playerWallHits.length > 0 && p.wallKickCd <= 0) {
      const hit = this.physics.playerWallHits[0];
      const dot = p.dashDx * hit.nx + p.dashDy * hit.ny;
      const steerX = moveVec.len > 0.1 ? moveVec.x : Math.cos(p.aim);
      const steerY = moveVec.len > 0.1 ? moveVec.y : Math.sin(p.aim);
      let rx = (p.dashDx - 2 * dot * hit.nx) * 0.65 + steerX * 0.35;
      let ry = (p.dashDy - 2 * dot * hit.ny) * 0.65 + steerY * 0.35;
      const rl = Math.hypot(rx, ry) || 1;
      p.dashDx = rx / rl; p.dashDy = ry / rl;
      p.dashTimer = 0.13; p.dashGrace = 0.14; p.wallKickCd = 0.24;
      p.vx = p.dashDx * 140; p.vy = p.dashDy * 140;
      if (p.dashCharges === 0) p.dashCharges = 1;
      else p.dashRecharge = Math.min(DASH_COOLDOWN - 0.01, p.dashRecharge + 0.75);
      this.run.wallKicks = (this.run.wallKicks || 0) + 1;
      p.wallKickStacks = Math.min(2, (p.wallKickStacks || 0) + 1);
      p.wallKickBoostTimer = 1.8;
      const wkMult = p.wallKickStacks >= 2 ? 1.6 : 1.3;
      const wkCol = p.wallKickStacks >= 2 ? '#ffcb47' : '#5ee0a8';
      this.j.addRing(hit.x, hit.y, 14, '#f2e5c6', 0.18);
      this.j.addRing(p.x, p.y, 22, wkCol, 0.24);
      this.j.spark(hit.x, hit.y, wkCol, 10, 82, 0.26);
      this.j.floatText(p.x, p.y - 18, `WALL-KICK X${wkMult.toFixed(1)}!`, wkCol, 0.68, { kind: 'word' });
      this.sfx.wallKick();
      if (curPer.id === 'rig' && p.reload > 0) this.tryActiveReload('wall');
      const slLv = getRelicLevel(this.run.relics, 'stage_left');
      if (slLv >= 1) {
        const ang = Math.atan2(p.dashDy, p.dashDx);
        this._applyForce(p.x, p.y, ang, STAGE_LEFT_RADIUS, Math.PI);
        this._triggerForceToys(p.x, p.y, ang, STAGE_LEFT_RADIUS, Math.PI);
        this._checkForceCrackDice(p.x, p.y, ang, STAGE_LEFT_RADIUS, Math.PI);
        if (slLv >= 2) {
          for (const e of this.enemies.slice()) {
            if (distBetween(p.x, p.y, e.x, e.y) > STAGE_LEFT_RADIUS + e.r) continue;
            const a = angleBetween(p.x, p.y, e.x, e.y);
            this.damageEnemy(e, 12, Math.cos(a) * 170, Math.sin(a) * 170, { col: '#f2e5c6', crit: true, thrown: true, dmgClass: 'spell', srcX: p.x, srcY: p.y });
          }
        }
        this.j.addRing(p.x, p.y, STAGE_LEFT_RADIUS, '#f2e5c6', 0.24);
        this.j.floatText(p.x, p.y - 26, 'STAGE LEFT!', '#5ee0a8', 0.5, { kind: 'word' });
      }
    }

    if (this.web) {
      const w = this.web;
      w.t += dt;
      const k = clampVal((w.t - WEB_SHOOT) / WEB_REEL, 0, 1);
      if (w.e && k > 0 && w.e.hp > 0) {
        const mover = w.heavy ? this.player : w.e;
        const ease = k * k;
        mover.x = w.sx + (w.tx - w.sx) * ease;
        mover.y = w.sy + (w.ty - w.sy) * ease;
        mover.vx = 0; mover.vy = 0;
        if (k >= 1) {
          this.j.addRing(w.e.x, w.e.y, 16, '#ff3d9a', 0.2);
          this.j.bump(2.6, 0.03);
          this.sfx.punch();
        }
      }
      const sp = this.player;
      if (w.charged && sp.pendingSwing > 0) {
        const prim = this.getActivePersona().primary;
        const full = prim.windup + prim.chargeTime;
        const was = this.chargeLevel();
        sp.chargeT = Math.max(sp.chargeT, full * clampVal(w.t / (WEB_SHOOT + WEB_REEL), 0, 1));
        if (w.t >= WEB_SHOOT + WEB_REEL) sp.chargeT = Math.max(sp.chargeT, full);
        if (was < 1 && this.chargeLevel() >= 1) {
          this.sfx.playTone(660, 990, 0.1, 'triangle', 0.1);
          this.j.addRing(sp.x, sp.y, 20, '#ffffff', 0.18);
        }
      }
      if (w.t >= WEB_SHOOT + WEB_REEL) this.web = null;
    }

    // Update Loaded Dice (collides with pillars; High Roller cracks on first body or bounce!)
    for (let i = this.dice.length - 1; i >= 0; i--) {
      const die = this.dice[i];
      die.age += dt;
      if (die.drag) { die.spinTimer -= dt; if (die.spinTimer <= 0) { die.spinTimer = 0.08; die.face = (die.face % 6) + 1; } continue; } // see spellcombos.js
      if (die.life > 0) die.spinTimer -= dt;
      if (!die.parked || die.highRoller) die.life -= dt; // a parked die never expires
      if (die.spinTimer <= 0) {
        die.spinTimer = die.parked ? DIE_FACE_SECONDS : 0.08;
        if (!die.locked) die.face = (die.face % 6) + 1;
        if (die.parked && !die.locked) this.sfx.playTone(300 + die.face * 70, 300 + die.face * 70, 0.04, 'square', 0.025);
      }
      if (Math.hypot(die.vx, die.vy) > 4) die.lastAngle = Math.atan2(die.vy, die.vx);
      die.x += die.vx * dt; die.y += die.vy * dt;
      const flying = die.flight > 0 && !die.highRoller;
      if (flying) {
        die.flight -= dt;
        if (die.flight <= 0) { die.vx = 0; die.vy = 0; die.parked = true; die.life = DIE_PARK_SECONDS; die.spinTimer = DIE_FACE_SECONDS; }
      } else if (!die.highRoller) {
        die.vx *= Math.pow(0.28, dt); die.vy *= Math.pow(0.28, dt);
      }
      let bounced = false;
      if (die.x - die.r < ARENA.bounds.x || die.x + die.r > ARENA.bounds.x + ARENA.bounds.w) {
        die.x = clampVal(die.x, ARENA.bounds.x + die.r, ARENA.bounds.x + ARENA.bounds.w - die.r);
        die.vx *= -0.78; bounced = true;
      }
      if (die.y - die.r < ARENA.bounds.y || die.y + die.r > ARENA.bounds.y + ARENA.bounds.h) {
        die.y = clampVal(die.y, ARENA.bounds.y + die.r, ARENA.bounds.y + ARENA.bounds.h - die.r);
        die.vy *= -0.78; bounced = true;
      }
      for (const box of ARENA.pillars) {
        if (this.physics.resolveCircleAABB(die, box, false)) bounced = true;
      }
      let hitBody = false;
      if (die.highRoller || flying) {
        for (const e of this.enemies) {
          if (distBetween(die.x, die.y, e.x, e.y) <= die.r + e.r + 2) {
            hitBody = true;
            // a die thrown into someone hits like a chip
            if (!die.highRoller && die.set) this.damageEnemy(e, this.getActivePersona().primary.slugDmg || 13, die.vx * 0.15, die.vy * 0.15, { col: '#5ee0a8' });
            break;
          }
        }
      }
      if (bounced) { die.bounces++; this.sfx.dice(die.bounces); }
      if (!die.set) {
        if (die.life <= 0) { this.j.spark(die.x, die.y, '#8a7a8a', 6, 40, 0.25); this.dice.splice(i, 1); } // never set: it just fizzles
        continue;
      }
      if ((die.highRoller && (hitBody || bounced)) || die.life <= 0 || (!die.parked && (die.bounces >= die.maxBounces || Math.hypot(die.vx, die.vy) < 18))) {
        const jp = this.fx.crackLoadedDie(
          die, !!die.highRoller, this.enemies, this.slugs, this.traps,
          (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
          (kind, setup, opts) => this.registerPayoff(kind, setup, opts),
          this.splitSeen, this.run.relics
        );
        if (jp) this.barks.trigger('rig', 'event', 'jackpot', this.sfx);
        this.dice.splice(i, 1);
      }
    }

    updateSpellCombos(this, dt);

    for (let i = this.hemlines.length - 1; i >= 0; i--) {
      const h = this.hemlines[i];
      h.timer -= dt;
      if (!h.snapped && h.timer <= h.max * 0.42) {
        h.snapped = true;
        this.j.addBurst('shatterBurst', h.x, h.y, 0.34, 1.25);
        this.j.bump(3.6, 0.03);
        this.sfx.slice(); this.sfx.shatter();
        for (const e of this.enemies) {
          if (distBetween(h.x, h.y, e.x, e.y) <= 46 + e.r) {
            this.damageEnemy(e, 14 + h.bonus, 0, 0, {
              col: '#ff3d9a', crit: true, bleed: 3, dmgClass: 'payoff', payoff: 'overdrive', poise: 15, ignorePaper: true, direct: true
            });
          }
        }
        const res = this.fx.applyBladeArc(h.x, h.y, aim, 52, Math.PI, this.slugs, this.run.relics);
        if (res.removeIds.size > 0) {
          this.slugs = this.slugs.filter((s) => !res.removeIds.has(s.id));
          for (const ns of res.newSlugs) this.slugs.push(ns);
        }
        for (let k = 0; k < 3; k++) {
          const a = (k / 3) * Math.PI * 2;
          this._spawnPin(h.x + Math.cos(a) * 20, h.y + Math.sin(a) * 16, a, 4.5, false);
        }
      }
      if (h.timer <= 0) this.hemlines.splice(i, 1);
    }

    const spawnedFromWire = [];
    for (let i = this.tethers.length - 1; i >= 0; i--) {
      const t = this.tethers[i];
      t.life -= dt;
      if (t.activeWire) {
        for (let k = this.slugs.length - 1; k >= 0; k--) {
          const s = this.slugs[k];
          if (s.team !== 'p' || s.isShrapnel || t.sliceIds.has(s.id)) continue;
          if (simPointToSegDist(s.x, s.y, t.x0, t.y0, t.x1, t.y1) <= 7 + s.r) {
            t.sliceIds.add(s.id);
            if (this.fx.sliceSingleSlug(s, t.angle, spawnedFromWire, this.run.relics)) {
              this.slugs.splice(k, 1);
            }
          }
        }
      }
      if (t.life <= 0) this.tethers.splice(i, 1);
    }
    for (const ns of spawnedFromWire) this.slugs.push(ns);
    for (let i = this.claps.length - 1; i >= 0; i--) {
      const c = this.claps[i];
      c.timer -= dt;
      if (!c.snapped && c.timer <= 0) {
        c.snapped = true;
        c.timer = c.fade;
        this.j.addRing(c.x, c.y, c.rad, '#dfa43a', 0.26);
        this.j.addRing(c.x, c.y, Math.round(c.rad * 0.55), '#f2e5c6', 0.18);
        this.j.bump(4.4, 0.045);
        this.sfx.clap();
        const caught = [];
        for (const e of this.enemies) {
          if (distBetween(c.x, c.y, e.x, e.y) <= c.rad + e.r) caught.push(e);
        }
        const isClash = caught.length >= 2;
        if (isClash) {
          this.j.floatText(c.x, c.y - 24, 'CLASH!', '#ffcb47', 0.78, { kind: 'word' });
          this.j.bump(5.0, 0.05);
          if (!p.overheated) p.heat = Math.max(0, p.heat - 0.25);
        }
        const clashDmgBonus = isClash ? 6 + (c.hcLv >= 2 ? 3 : 0) : 0;
        const clashPoiseBonus = isClash ? 12 + (c.hcLv >= 2 ? 6 : 0) : 0;
        for (const e of caught) {
          const pa = angleBetween(e.x, e.y, c.x, c.y);
          if (!e.isBoss) {
            const dToC = distBetween(e.x, e.y, c.x, c.y);
            const pt = pushPointOutOfBlocks(e.x + (c.x - e.x) * 0.6, e.y + (c.y - e.y) * 0.6, e.r, ARENA.bounds, ARENA.pillars);
            if (dToC > 4) { e.x = pt.x; e.y = pt.y; }
          }
          const shatterBonus = this.fx.tryBladeShatter(e, this.needles, this.run.relics, p);
          if (shatterBonus > 0) this.registerPayoff('shatter', 'snip');
          const totalPoise = (shatterBonus >= 14 ? 20 : 0) + clashPoiseBonus;
          let passPoise = totalPoise;
          if (!e.isBoss && e.maxPoise > 0 && totalPoise > 0 && e.stunTimer <= 0) {
            this.applyPoise(e, totalPoise, shatterBonus > 0 ? 'shatter' : null);
            passPoise = 0;
          }
          this.damageEnemy(e, c.dmg + clashDmgBonus + shatterBonus, Math.cos(pa) * (e.isBoss ? 140 * c.mult : 60), Math.sin(pa) * (e.isBoss ? 140 * c.mult : 60), {
            col: isClash ? '#ffcb47' : (shatterBonus > 0 ? '#ff3d9a' : '#dfa43a'),
            crit: isClash || shatterBonus > 0,
            stun: e.isElite ? 0.5 : 0.95, direct: true,
            dmgClass: shatterBonus > 0 ? 'payoff' : 'spell',
            payoff: shatterBonus > 0 ? 'shatter' : null,
            poise: passPoise,
            tearPage: shatterBonus >= 14,
            srcX: c.srcX, srcY: c.srcY
          });
        }
        for (const tr of this.traps) {
          if (distBetween(c.x, c.y, tr.x, tr.y) <= c.rad + 14) {
            const pt = pushPointOutOfBlocks(tr.x + (c.x - tr.x) * 0.65, tr.y + (c.y - tr.y) * 0.65, tr.r, ARENA.bounds, ARENA.pillars);
            tr.x = pt.x; tr.y = pt.y;
          }
        }
        for (const s of this.slugs) {
          if (s.team === 'p' && s.born !== 'e' && !s.isShrapnel && !s.boosted && distBetween(c.x, c.y, s.x, s.y) <= c.rad + 14) {
            const pt = pushPointOutOfBlocks(s.x + (c.x - s.x) * 0.65, s.y + (c.y - s.y) * 0.65, 6, ARENA.bounds, ARENA.pillars);
            s.x = pt.x; s.y = pt.y; s.vx = 0; s.vy = 0;
            s.hangPhase = 'hover'; s.hangTimer = Math.max(s.hangTimer, 1.2);
          }
        }
        for (const n of this.needles) {
          if ((n.mode === 'pin' || n.mode === 'prism') && distBetween(c.x, c.y, n.x, n.y) <= c.rad + 14) {
            const pt = pushPointOutOfBlocks(n.x + (c.x - n.x) * 0.6, n.y + (c.y - n.y) * 0.6, 8, ARENA.bounds, ARENA.pillars);
            n.x = pt.x; n.y = pt.y;
          }
        }
        for (const die of this.dice) {
          if (!die.cracked && die.parked && distBetween(c.x, c.y, die.x, die.y) <= c.rad + 14) {
            const pt = pushPointOutOfBlocks(die.x + (c.x - die.x) * 0.6, die.y + (c.y - die.y) * 0.6, die.r, ARENA.bounds, ARENA.pillars);
            die.x = pt.x; die.y = pt.y;
          }
        }
      } else if (c.snapped && c.timer <= 0) {
        this.claps.splice(i, 1);
      }
    }
    for (let i = this.fissures.length - 1; i >= 0; i--) {
      this.fissures[i].life -= dt;
      if (this.fissures[i].life <= 0) this.fissures.splice(i, 1);
    }
    for (let i = this.craters.length - 1; i >= 0; i--) { this.craters[i].life -= dt; if (this.craters[i].life <= 0) this.craters.splice(i, 1); }
    for (let i = this.roulettes.length - 1; i >= 0; i--) { this.roulettes[i].timer -= dt; if (this.roulettes[i].timer <= 0) this.roulettes.splice(i, 1); }

    const spawnedFromNeedles = [];
    for (let i = this.needles.length - 1; i >= 0; i--) {
      const n = this.needles[i];
      n.life -= dt;
      if (n.life <= 0) { this.needles.splice(i, 1); continue; }
      if (n.mode === 'lance') {
        const res = this.physics.stepProjectile(n, dt, ARENA.bounds, ARENA.pillars, (proj) => {
          for (const tr of this.traps) {
            if (tr.detonateTimer < 0 && distBetween(proj.x, proj.y, tr.x, tr.y) <= proj.r + tr.r + 3) {
              this.fx.queueTrapDetonation(tr, true, 0);
            }
          }
          for (const toy of this.toys) {
            if (toy.kind === 'flashPot' && toy.active && distBetween(proj.x, proj.y, toy.x, toy.y) <= proj.r + toy.r + 3) {
              this._detonateFlashPot(toy, false);
            }
          }
          if (getRelicLevel(this.run.relics, 'plus_one') >= 1) {
            for (const sl of this.slugs) {
              if (sl.team === 'p' && !sl.boosted && !sl.isShrapnel && !sl.lodged && !sl.heavy && distBetween(proj.x, proj.y, sl.x, sl.y) <= proj.r + sl.r + 6) {
                this.fx.hyperBoostSlug(sl, Math.atan2(proj.vy, proj.vx), 1, true);
                this.j.floatText(sl.x, sl.y - 12, 'PLUS ONE!', '#ffcb47', 0.56, { kind: 'word' });
              }
            }
          }
          for (const e of this.enemies) {
            if (proj.hitIds.has(e.id)) continue;
            if (distBetween(proj.x, proj.y, e.x, e.y) <= proj.r + e.r + 2) {
              proj.hitIds.add(e.id);
              const sp = Math.hypot(proj.vx, proj.vy) || 1;
              if (!proj.payoffCredited) { proj.payoffCredited = true; this.registerPayoff('impale', 'snip', { comped: !!proj.comped }); }
              if ((e.isBoss && e.state === 'monologue') || (e.kind === 'prompter' && e.state === 'beam_wind')) {
                e.state = e.isBoss ? 'exposed' : 'idle';
                e.stateTimer = e.isBoss ? 1.5 : 0;
                e.exposedTimer = Math.max(e.exposedTimer, 1.5);
                e.telegraph = null;
                this.j.floatText(e.x, e.y - 24, 'SILENCED!', '#ff3d9a', 0.8, { kind: 'word' });
                this.applyPoise(e, e.isBoss ? 15 : 20, 'impale');
              }
              if (!e.isBoss) e.impaledByLance = true;
              this.damageEnemy(e, proj.dmg, (proj.vx / sp) * 245, (proj.vy / sp) * 245, {
                col: '#ff3d9a', crit: true, thrown: true, bleed: 2,
                dmgClass: 'payoff', payoff: 'impale', poise: 15, ignorePaper: true
              });
              proj.pierce--;
              if (proj.pierce <= 0) return { stop: true, hitEntity: true };
            }
          }
          return null;
        });
        if (res.hitWall) {
          this.j.spark(n.x, n.y, '#ff3d9a', 9, 70, 0.25);
          this.sfx.pin();
          if (getRelicLevel(this.run.relics, 'return_stitch') >= 1 && !n.returnStitchUsed && !n.comped && !n.fromLooseThread) {
            const pt = pushPointOutOfBlocks(n.x, n.y, 7, ARENA.bounds, ARENA.pillars);
            n.mode = 'pin';
            n.x = pt.x; n.y = pt.y;
            n.vx = 0; n.vy = 0;
            n.life = 2.5; n.maxLife = 2.5;
            n.returnStitchUsed = true;
            n.comped = true;
            n.zipUsed = false;
            this.j.floatText(pt.x, pt.y - 12, 'STITCHED!', '#ff3d9a', 0.48, { kind: 'word' });
            continue;
          }
          this.needles.splice(i, 1); continue;
        }
        if (res.hitEntity) { this.needles.splice(i, 1); continue; }
        continue;
      }

      n.angle += n.spin * dt;
      if (n.mode === 'mantle') n.shears = false; // worn: they orbit with the rest
      else if (n.shears && !this._flyShears(n, dt)) { this.needles.splice(i, 1); continue; }
      if (n.mode === 'mantle') {
        if (curPer.id !== 'von') n.mode = curPer.id === 'rig' && this.hasComboUnlocked('bank') ? 'prism' : 'pin';
        else {
          n.orbitAngle += 4.2 * dt;
          n.x = p.x + Math.cos(n.orbitAngle) * n.orbitRadius;
          n.y = p.y + Math.sin(n.orbitAngle) * (n.orbitRadius * 0.66);
        }
      }
      for (const [eid, cd] of n.hitCooldown.entries()) {
        if (cd - dt <= 0) n.hitCooldown.delete(eid); else n.hitCooldown.set(eid, cd - dt);
      }
      for (const e of this.enemies) {
        if (n.hitCooldown.has(e.id)) continue;
        if (distBetween(n.x, n.y, e.x, e.y) <= n.r + e.r) {
          if (n.shears) { // one cut each way, small ones while they spin; front guards count, so the way home flanks
            const spinning = n.phase === 'hang';
            n.hitCooldown.set(e.id, spinning ? 0.3 : 9);
            this.damageEnemy(e, spinning ? SHEARS.spinDamage : n.hit, spinning ? 0 : (n.dx || 0) * 40, spinning ? 0 : (n.dy || 0) * 40, {
              col: '#ff3d9a', bleed: spinning ? 0 : 1, dmgClass: 'spell', srcX: n.x - (n.dx || 0) * 10, srcY: n.y - (n.dy || 0) * 10
            });
            continue;
          }
          n.hitCooldown.set(e.id, 0.45);
          this.damageEnemy(e, (e.isBoss || e.isElite) ? 1 : (n.mode === 'mantle' ? 3 : 4), 0, 0, {
            col: n.mode === 'prism' ? '#5ee0a8' : '#ff3d9a', bleed: 1, silent: true, dmgClass: 'basic', ignorePaper: true
          });
        }
      }
      if (n.mode === 'prism') {
        for (let k = this.slugs.length - 1; k >= 0; k--) {
          const s = this.slugs[k];
          if (!s || s.team !== 'p' || s.born === 'e' || s.isShrapnel || s.boosted || s.noBank) continue;
          if (distBetween(n.x, n.y, s.x, s.y) <= n.r + s.r) {
            this._feedShears(n, s);
            this.fx.triggerBankShot(
              s, n, this.needles, this.enemies, this.traps,
              (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
              (kind, setup, opts) => this.registerPayoff(kind, setup, opts),
              this.run.relics
            );
            this.barks.trigger('rig', 'event', 'bankShot', this.sfx);
            const rmIdx = this.slugs.indexOf(s);
            if (rmIdx >= 0) this.slugs.splice(rmIdx, 1);
            if (n.life <= 0) break;
          }
        }
      } else if (n.mode === 'pin') {
        for (let k = this.slugs.length - 1; k >= 0; k--) {
          const s = this.slugs[k];
          if (!s || s.isShrapnel || s.isSoloist || (s.team === 'p' && s.born === 'e')) continue;
          if (distBetween(n.x, n.y, s.x, s.y) <= n.r + s.r) {
            if (s.team === 'e') continue; // pins don't turn enemy shots; they only split our own
            this._feedShears(n, s);
            if (this.fx.sliceSingleSlug(s, aim, spawnedFromNeedles, this.run.relics)) {
              const rmIdx = this.slugs.indexOf(s);
              if (rmIdx >= 0) this.slugs.splice(rmIdx, 1);
            }
          }
        }
      }
    }
    for (const ns of spawnedFromNeedles) this.slugs.push(ns);

    // Update TRAP Chip-Mines (Table Flip fling + Long Fuse thread drag!)
    const tfLv = getRelicLevel(this.run.relics, 'table_flip');
    const mines = this.traps.filter((m) => m.detonateTimer < 0);
    for (const old of mines.slice(0, Math.max(0, mines.length - MAX_MINES))) {
      this.j.spark(old.x, old.y, '#8a7a8a', 5, 36, 0.22);
      this.traps.splice(this.traps.indexOf(old), 1);
    }
    for (let i = this.traps.length - 1; i >= 0; i--) {
      const tr = this.traps[i];
      tr.age += dt; tr.life -= dt; tr.armTimer = Math.max(0, tr.armTimer - dt);
      if (tr.threadTimer > 0) {
        tr.threadTimer -= dt;
        if (!tr.threadPulled) tr.threadPulled = new Set();
        for (const e of this.enemies) {
          if (tr.threadPulled.has(e.id)) continue;
          if (simPointToSegDist(e.x, e.y, tr.threadX, tr.threadY, tr.x, tr.y) <= e.r + 6) {
            tr.threadPulled.add(e.id);
            const pa = angleBetween(e.x, e.y, tr.x, tr.y);
            const pull = Math.min(40, distBetween(e.x, e.y, tr.x, tr.y));
            const pt = pushPointOutOfBlocks(e.x + Math.cos(pa) * pull, e.y + Math.sin(pa) * pull, e.r, ARENA.bounds, ARENA.pillars);
            e.x = pt.x; e.y = pt.y;
            this.j.spark(e.x, e.y, '#ff3d9a', 5, 48, 0.2);
            this.j.floatText(e.x, e.y - 16, 'SNARED!', '#ff3d9a', 0.48, { kind: 'word' });
          }
        }
      }
      const preTx = tr.x; const preTy = tr.y;
      const gliding = tr.flungTimer > 0 || tr.flight > 0;
      this.physics.integrateBody(tr, dt, gliding ? 1 : 0.02);
      if (tr.flight > 0) { tr.flight -= dt; if (tr.flight <= 0) { tr.vx = 0; tr.vy = 0; } }
      this.physics.resolveBounds(tr, ARENA.bounds, false);
      for (const box of ARENA.pillars) this.physics.resolveCircleAABB(tr, box, false);
      if (tr.flungTimer > 0) {
        tr.flungTimer -= dt;
        const hitWall = Math.hypot(tr.x - preTx, tr.y - preTy) < Math.hypot(tr.vx, tr.vy) * dt * 0.4;
        if (tr.dragEnemyId != null) {
          const de = this.enemies.find((x) => x.id === tr.dragEnemyId);
          if (de && !de.isBoss) { de.x = tr.x; de.y = tr.y; }
          else tr.dragEnemyId = null;
        }
        let hitEnemy = false;
        for (const e of this.enemies) {
          if (e.id === tr.dragEnemyId) continue;
          if (distBetween(tr.x, tr.y, e.x, e.y) <= tr.r + e.r + 2) {
            if (tfLv >= 2 && !e.isBoss && tr.dragEnemyId == null) {
              tr.dragEnemyId = e.id;
            } else {
              hitEnemy = true;
              break;
            }
          }
        }
        if (hitEnemy || hitWall || tr.flungTimer <= 0) {
          tr.flungTimer = 0;
          tr.dragEnemyId = null;
          if (tr.detonateTimer < 0) this.fx.queueTrapDetonation(tr, true, 0);
        }
      }
      if (tr.life <= 0 && tr.detonateTimer < 0) { this.j.spark(tr.x, tr.y, '#8a7a8a', 5, 36, 0.22); this.traps.splice(i, 1); continue; }
      if (tr.detonateTimer >= 0) {
        tr.detonateTimer -= dt;
        if (tr.detonateTimer <= 0) {
          this.fx.detonateTrap(
            tr, this.enemies, this.traps,
            (e, d, kx, ky, o) => this.damageEnemy(e, d, kx, ky, o),
            (kind, setup, opts) => this.registerPayoff(kind, setup, opts),
            this.run.relics, this.slugs
          );
          this.traps.splice(i, 1);
          continue;
        }
      } else if (tr.armTimer <= 0 && !tr.house) {
        for (const e of this.enemies) {
          if (e.isDummy && Math.hypot(e.vx, e.vy) < 40) continue;
          if (distBetween(tr.x, tr.y, e.x, e.y) <= tr.r + e.r) {
            this.fx.queueTrapDetonation(tr, Math.hypot(e.vx, e.vy) >= 95 || tr.overcharged, 0);
            break;
          }
        }
      }
    }

    this._disarm(dt);
    this._castCurse(dt, sprites);
    updateHouseRule(this, dt);
    if (this.houseRule) this._tagShots(this.houseRule.boss.bossId, this.houseRule.kind);
    if (this.mode === 'rehearse' && this.rehearsal) this._updateRehearsal(dt);
    // RIG's left-click rounds tear the white shots they meet, in flight or hanging
    this._breakSoft((q) => this.slugs.some((s) => s.paper && s.team === 'p' && distBetween(q.x, q.y, s.x, s.y) <= q.r + s.r + 4));
    updateDeck(this, dt);
    updatePattern(this, dt);
    // An ultimate can't charge the next one, and R then cools down.
    const pl = this.player;
    if (pl.deck > 0 || pl.pattern > 0 || pl.barrageTicks > 0) { pl.ultHold = ULT_COOLDOWN; pl.encore = 0; }
    else if (pl.ultHold > 0) pl.ultHold -= dt;
    if (pl.ultLit > 0) pl.ultLit -= dt;
    this._trickShots(dt);

    // Update SLUG projectiles (with Double Booking bounce & hit-only payoff crediting!)
    const dbLv = getRelicLevel(this.run.relics, 'double_booking');
    const slugSnap = this.slugs.slice();
    for (let i = slugSnap.length - 1; i >= 0; i--) {
      const s = slugSnap[i];
      if (!s || this.slugs.indexOf(s) === -1) continue;
      s.life -= dt;
      if (s.bomb && s.team !== 'e') { this._popBomb(s); continue; }
      if (s.motion) {
        // A homing shot shrugs off the first deflect (stealing it still works).
        if (s.team !== 'e' && s.motion === 'homing' && !s.bounced && !s.hanging) this._bounceHoming(s);
        if (s.team !== 'e') { s.motion = null; s.warp = 0; } // a reflected shot flies straight
        else this._steerShot(s, dt);
      }
      if (s.isShrapnel && s.seekBleed && s.team === 'p' && this.enemies.length > 0) {
        let bestTarget = null;
        let bestScore = Infinity;
        for (const e of this.enemies) {
          if (s.hitIds && s.hitIds.has(e.id)) continue;
          const d = distBetween(s.x, s.y, e.x, e.y);
          if (d > 120) continue;
          const score = d - (e.bleedStacks > 0 ? 45 : 0);
          if (score < bestScore) { bestScore = score; bestTarget = e; }
        }
        if (bestTarget) {
          const curSpd = Math.hypot(s.vx, s.vy) || 220;
          const curAng = Math.atan2(s.vy, s.vx);
          const nextAng = simSteerToward(curAng, angleBetween(s.x, s.y, bestTarget.x, bestTarget.y), 5.2 * dt);
          s.vx = Math.cos(nextAng) * curSpd;
          s.vy = Math.sin(nextAng) * curSpd;
        }
      }
      if (s.hanging && s.hangPhase !== 'none') {
        s.hangTimer -= dt;
        if (s.hangPhase === 'zip' && s.hangTimer <= 0) {
          s.hangPhase = 'hover'; s.hangTimer = 1.65;
          const drift = s.aimed ? 0 : 16; // an aimed slug parks exactly where it was sent
          s.vx = Math.cos(s.baseAngle) * drift; s.vy = Math.sin(s.baseAngle) * drift;
        } else if (s.hangPhase === 'hover' && s.hangTimer <= 0 && s.aimed && !s.seek && !s.staked && !s.boosted) {
          s.life = 0;
        } else if (s.hangPhase === 'hover' && s.hangTimer <= 0) {
          s.hangPhase = 'accel';
          if (s.seek && this.enemies.length) {
            const near = this.enemies.reduce((best, e) => (distBetween(s.x, s.y, e.x, e.y) < distBetween(s.x, s.y, best.x, best.y) ? e : best));
            s.baseAngle = angleBetween(s.x, s.y, near.x, near.y);
          }
          s.vx = Math.cos(s.baseAngle) * 240; s.vy = Math.sin(s.baseAngle) * 240;
        }
      }
      const stepRes = this.physics.stepProjectile(s, dt, ARENA.bounds, ((s.ghost || s.overPillars) && s.team === 'e') || (s.team === 'p' && (s.sender || s.returnId != null)) ? [] : ARENA.pillars, (proj) => {
        if (proj.boosted) {
          for (const tr of this.traps) {
            if (tr.detonateTimer < 0 && distBetween(proj.x, proj.y, tr.x, tr.y) <= proj.r + tr.r + 3) {
              this.fx.queueTrapDetonation(tr, true, 0);
            }
          }
          for (const toy of this.toys) {
            if (toy.kind === 'flashPot' && toy.active && distBetween(proj.x, proj.y, toy.x, toy.y) <= proj.r + toy.r + 3) {
              this._detonateFlashPot(toy, false);
            }
          }
        }
        if (proj.team === 'e' && !proj.isSoloist) {
          for (const toy of this.toys) {
            if (toy.kind === 'flashPot' && toy.active && toy.fuseTimer < 0 && distBetween(proj.x, proj.y, toy.x, toy.y) <= proj.r + toy.r + 2) {
              toy.fuseTimer = 1.0; toy.enemyLit = true;
              this.j.floatText(toy.x, toy.y - 16, 'FUSE LIT!', '#e8432e', 0.56, { kind: 'word' });
              return { stop: true, hitEntity: true };
            }
          }
        }
        if (proj.team === 'p') {
          for (const e of this.enemies) {
            if (proj.hitIds.has(e.id)) continue;
            if (distBetween(proj.x, proj.y, e.x, e.y) <= proj.r + e.r) {
              proj.hitIds.add(e.id);
              const speed = Math.hypot(proj.vx, proj.vy) || 1;
              const kb = proj.boosted ? 185 : 35;
              // Spacing: a shot on a foe standing right on the rim of RIG's range crits.
              const edge = (proj.aimed || proj.card) && Math.abs(distBetween(this.player.x, this.player.y, e.x, e.y) - RIG_RANGE) <= RIG_EDGE_BAND + e.r;
              const close = proj.chip && !proj.boosted && proj.hangPhase !== 'hover'
                && distBetween(this.player.x, this.player.y, e.x, e.y) - e.r <= POINT_BLANK;
              const hitDmg = Math.round((edge ? proj.dmg * RIG_EDGE_MULT : proj.dmg) * (close ? POINT_BLANK_MULT : 1));
              if (close) {
                proj.chip = false; // one refund per round
                if (!(this.player.reload > 0)) this.player.ammo = Math.min(this.rigClip(), this.player.ammo + 1);
                this.j.floatText(e.x, e.y - 28, 'POINT BLANK!', '#5ee0a8', 0.6, { kind: 'word' });
                this.j.bump(1.6, 0.02);
              }
              if (edge) {
                this.j.floatText(e.x, e.y - 20, 'EDGE CRIT!', '#ffcb47', 0.6, { kind: 'word' });
                this.sfx.slice();
                if (proj.lastRound && !proj.reloadedClip && getRelicLevel(this.run.relics, 'sixth_chamber') >= 2) {
                  proj.reloadedClip = true;
                  p.ammo = this.rigClip();
                  p.reload = 0;
                  p.reloadJam = false;
                  p.wallReloadBonus = false;
                  this.j.floatText(p.x, p.y - 28, 'LAST RELOAD!', '#ffcb47', 0.68, { kind: 'word' });
                  this.sfx.playTone(660, 1046, 0.09, 'triangle', 0.09);
                }
              }
              const isPayoff = proj.boosted || proj.isShrapnel || proj.countered;
              if (proj.boosted && proj.born !== 'e' && !proj.payoffCredited) { proj.payoffCredited = true; this.registerPayoff('boost', 'rig', { comped: !!proj.comped }); }
              if (proj.isShrapnel && proj.born !== 'e' && this.slicePayoffCd <= 0) { this.slicePayoffCd = 0.2; this.registerPayoff('slice', 'rig', { comped: !!proj.comped }); }
              let givePoise = proj.boosted ? (!proj.poiseCredited ? 10 : 0) : (proj.isShrapnel ? 4 : 0);
              if (proj.lastRound && !proj.poiseCredited) { givePoise = Math.max(givePoise, 12); proj.poiseCredited = true; }
              else if (proj.boosted && givePoise > 0) proj.poiseCredited = true;
              this.damageEnemy(e, proj.born === 'e' ? this._reflectDamage(hitDmg) : hitDmg, (proj.vx / speed) * kb, (proj.vy / speed) * kb, {
                own: !!proj.aimed && !proj.boosted && !proj.preGuard,
                ult: !!proj.ult, col: proj.col, crit: proj.boosted || edge || proj.lastRound, thrown: proj.boosted, bleed: proj.bleedOnHit,
                dmgClass: isPayoff ? 'payoff' : (proj.seek || edge || proj.lastRound ? 'spell' : 'basic'),
                payoff: proj.boosted ? 'boost' : (proj.isShrapnel ? 'slice' : (proj.countered ? 'counter' : null)),
                poise: givePoise,
                tearPage: !!(proj.lastRound || proj.tears),
                ignorePaper: edge, // a perfectly spaced shot goes through guards
                srcX: proj.x - proj.vx * 0.05, srcY: proj.y - proj.vy * 0.05,
                returnId: proj.sender ? proj.id : proj.returnId
              });
              if (proj.card) cardLanded(this);
              proj.pierce--;
              if (proj.pierce <= 0) return { stop: true, hitEntity: true };
            }
          }
        } else {
          const hitR = this.hasCurtainBullets() ? 3.5 : p.r;
          if (!(proj.warp > 0) && distBetween(proj.x, proj.y, p.x, p.y) <= proj.r + hitR) {
            if (this.hurtPlayer(proj.dmg, proj.x, proj.y, null, proj)) return { stop: true, hitEntity: true };
          }
        }
        return null;
      });
      if (stepRes.hitWall) {
        if (s.boosted && !s.comped && !s.fromEnemyBoost && !s.bouncedOnce && dbLv >= 1) {
          const nx = stepRes.nx ?? 0;
          const ny = stepRes.ny ?? 0;
          const dot = s.vx * nx + s.vy * ny;
          s.vx -= 2 * dot * nx; s.vy -= 2 * dot * ny;
          s.bouncedOnce = true; s.hitIds.clear(); s.baseAngle = Math.atan2(s.vy, s.vx);
          if (dbLv >= 2) {
            s.pierce += 1;
            for (const tr of this.traps) {
              if (tr.detonateTimer < 0 && distBetween(s.x, s.y, tr.x, tr.y) <= 24) this.fx.queueTrapDetonation(tr, true, 0);
            }
          }
          this.j.spark(s.x, s.y, '#ffcb47', 6, 62, 0.2);
          this.sfx.ricochet(1);
          continue;
        }
        if (s.explosive) {
          this.j.addRing(s.x, s.y, 24, '#ffcb47', 0.22);
          this.j.spark(s.x, s.y, '#dfa43a', 10, 75, 0.26);
          this.j.bump(2.6, 0.025);
          this.sfx.mine();
          for (const e of this.enemies) {
            if (distBetween(s.x, s.y, e.x, e.y) <= 26 + e.r) {
              const ka = angleBetween(s.x, s.y, e.x, e.y);
              this.damageEnemy(e, 6, Math.cos(ka) * 110, Math.sin(ka) * 110, {
                col: '#ffcb47', dmgClass: 'payoff', payoff: 'boost', srcX: s.x, srcY: s.y
              });
            }
          }
        } else this.j.spark(s.x, s.y, s.col, 3, 38, 0.14);
        const rmIdx = this.slugs.indexOf(s);
        if (rmIdx >= 0) this.slugs.splice(rmIdx, 1);
        continue;
      }
      if (stepRes.hitEntity || s.life <= 0) {
        const rmIdx = this.slugs.indexOf(s);
        if (rmIdx >= 0) this.slugs.splice(rmIdx, 1);
      }
    }

    // Update Stage Toys (Flash Pots & Sandbags — zero Encore)
    for (const toy of this.toys) {
      if (toy.kind === 'flashPot') {
        if (!toy.active) {
          toy.resetTimer -= dt;
          if (toy.resetTimer <= 0) toy.active = true;
        } else if (toy.fuseTimer > 0) {
          toy.fuseTimer -= dt;
          if (toy.fuseTimer <= 0) this._detonateFlashPot(toy, !!toy.enemyLit);
        }
      } else if (toy.kind === 'sandbag') {
        if (toy.state === 'reset') {
          toy.resetTimer -= dt;
          if (toy.resetTimer <= 0) { toy.state = 'hanging'; toy.x = toy.homeX; toy.y = toy.homeY; }
        } else if (toy.state === 'falling') {
          toy.timer -= dt;
          if (toy.timer <= 0) {
            toy.state = 'reset'; toy.resetTimer = 8.0;
            this.j.addRing(toy.x, toy.y, 30, '#dfa43a', 0.28);
            this.j.spark(toy.x, toy.y, '#dfa43a', 12, 75, 0.28);
            this.j.bump(3.2, 0.025);
            this.sfx.slam();
            for (const e of this.enemies) {
              if (distBetween(toy.x, toy.y, e.x, e.y) <= 30 + e.r) {
                const ka = angleBetween(toy.x, toy.y, e.x, e.y);
                this.damageEnemy(e, 14, Math.cos(ka) * 140, Math.sin(ka) * 140, { col: '#dfa43a', crit: true, dmgClass: 'payoff', poise: 20, srcX: toy.x, srcY: toy.y });
              }
            }
            if (distBetween(toy.x, toy.y, p.x, p.y) <= 30 + p.r) this.hurtPlayer(1, toy.x, toy.y, null, null, null, 'blast');
          }
        } else if (toy.state === 'swinging') {
          toy.timer -= dt;
          toy.x = clampVal(toy.x + toy.swingVx * dt, ARENA.bounds.x + 8, ARENA.bounds.x + ARENA.bounds.w - 8);
          toy.y = clampVal(toy.y + toy.swingVy * dt, ARENA.bounds.y + 8, ARENA.bounds.y + ARENA.bounds.h - 8);
          for (const e of this.enemies) {
            if (!toy.hitIds.has(e.id) && distBetween(toy.x, toy.y, e.x, e.y) <= toy.r + e.r + 4) {
              toy.hitIds.add(e.id);
              const ka = Math.atan2(toy.swingVy, toy.swingVx);
              this.damageEnemy(e, 10, Math.cos(ka) * 170, Math.sin(ka) * 170, { col: '#dfa43a', thrown: true, dmgClass: 'payoff', srcX: toy.x, srcY: toy.y });
            }
          }
          if (toy.timer <= 0) { toy.state = 'reset'; toy.resetTimer = 8.0; }
        }
      }
    }

    // Update Wave 2 trapdoor spawn queue
    for (let i = this.pendingSpawns.length - 1; i >= 0; i--) {
      const sp = this.pendingSpawns[i];
      sp.timer -= dt;
      if (sp.timer <= 0) {
        this._spawnRoomEnemy(sp.kind, sp.x, sp.y);
        this.j.addRing(sp.x, sp.y, 24, '#ffcb47', 0.3);
        this.j.spark(sp.x, sp.y, '#ffcb47', 9, 64, 0.28);
        this.j.spark(sp.x, sp.y, '#ff3d9a', 5, 52, 0.24);
        this.sfx.splat();
        this.pendingSpawns.splice(i, 1);
      }
    }

    // Update Enemies, Elites & Boss
    const ltLv = getRelicLevel(this.run.relics, 'loose_thread');
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0 && !e.isDummy && !e.isBoss) { this._dropClerkItems(e); this.enemies.splice(i, 1); continue; }
      e.flash = Math.max(0, e.flash - dt);
      e.splatCd = Math.max(0, e.splatCd - dt);
      e.carveCd = Math.max(0, e.carveCd - dt);
      e.exposedTimer = Math.max(0, e.exposedTimer - dt);
      e.cardMarkedTimer = Math.max(0, (e.cardMarkedTimer || 0) - dt);
      e.lockTurnTimer = Math.max(0, (e.lockTurnTimer || 0) - dt);
      e.sidestepCd = Math.max(0, (e.sidestepCd || 0) - dt);
      e.flatFootedTimer = Math.max(0, (e.flatFootedTimer || 0) - dt);
      if (e.maxPoise > 0 && !e.isBoss) {
        if (e.poiseRegenDelay > 0) e.poiseRegenDelay -= dt;
        else if (e.stunTimer <= 0 && e.poise < e.maxPoise) e.poise = Math.min(e.maxPoise, e.poise + 4 * dt);
      }
      if (e.volleyTimer > 0) { e.volleyTimer -= dt; if (e.volleyTimer <= 0) e.volleyHits = 0; }
      if (e.pinTimer > 0 && !e.isBoss) { e.pinTimer = Math.max(0, e.pinTimer - dt); e.vx = 0; e.vy = 0; e.x = e.pinX; e.y = e.pinY; }
      if (e.isThrown && !e.isBoss) {
        e.thrownTimer -= dt;
        if (e.thrownTimer <= 0 || Math.hypot(e.vx, e.vy) < 85) { e.isThrown = false; e.impaledByLance = false; }
      }
      if (e.bleedStacks > 0) {
        e.bleedTimer -= dt;
        if (!e.isBoss || e.stunTimer > 0) {
          e.bleedTick -= dt;
          if (e.bleedTick <= 0) {
            e.bleedTick = 0.65;
            this.damageEnemy(e, Math.min(6, e.bleedStacks * 2), 0, 0, {
              col: '#ff3d9a', silent: true, dmgClass: e.isBoss ? 'payoff' : 'basic', ignorePaper: true
            });
          }
        }
        if (e.bleedTimer <= 0) { e.bleedStacks = 0; e.bleedTimer = 0; }
      }

      if (e.isBoss) {
        if (this.started && !(this.disarm && this.disarm.boss === e)) { // its own AI waits out a disarm
          if (e.bossId === 'misscue') updateMissCue(e, this, dt);
          else if (e.bossId === 'playwright') updatePlaywright(e, this, dt);
          else updateLordPanning(e, this, dt);
          this._tagShots(e.bossId, this.bossMove(e));
        }
        this.physics.integrateBody(e, dt, 0.015);
        const preX = e.x; const preY = e.y;
        this.physics.resolveBounds(e, ARENA.bounds, false);
        for (const box of ARENA.pillars) this.physics.resolveCircleAABB(e, box, false);
        if (e.bossId === 'panning' && e.state === 'lunge_go' && Math.hypot(e.x - preX, e.y - preY) > 0.5) {
          e.vx = 0; e.vy = 0; e.state = 'broken'; e.stunTimer = 1.4; e.exposedTimer = 1.4; e.telegraph = null;
          this.j.spark(e.x, e.y, '#dfa43a', 12, 75, 0.3);
          this.j.floatText(e.x, e.y - 20, 'CRASHED!', '#ffcb47', 0.78, { kind: 'word' });
          this.sfx.splat(); this.j.bump(3.4, 0.03);
          this.applyPoise(e, 30, 'lunge_crash');
          if (ltLv >= 1) this._spawnPin(e.x, e.y, e.facing + Math.PI, 4.5, true);
        }
      } else {
        // nothing holds an epic still
        if (e.isEpic) { e.stunTimer = 0; e.pinTimer = 0; e.recoverTimer = 0; e.isThrown = false; }
        if (e.pinTimer > 0) {
          // held stationary
        } else if (e.stunTimer > 0) {
          e.stunTimer -= dt;
          if (e.stunTimer <= 0 && e.maxPoise > 0) {
            e.poise = e.maxPoise;
            if (e.hasShield) e.shieldUp = true;
          }
        } else if (e.recoverTimer > 0) {
          e.recoverTimer -= dt;
        } else if (this.started) {
          this._updateEnemyAI(e, dt);
          this._tagShots(e.kind, '');
        }
        if (e.pinTimer <= 0) {
          this.physics.integrateBody(e, dt, 0.015);
          this.physics.resolveBounds(e, ARENA.bounds, true);
          for (const box of ARENA.pillars) this.physics.resolveCircleAABB(e, box, true);
        }
      }
    }

    this.physics.resolveCirclePairs(this.enemies);

    for (const ev of this.physics.wallSplats) {
      if (ev.body.isBoss) continue;
      ev.body.splatCd = 0.45;
      this.j.addSplatMark(ev.body.x, ev.body.y, ev.nx, ev.ny);
      this.j.addBurst('wallSplat', ev.body.x, ev.body.y, 0.24, 1);
      this.j.spark(ev.body.x, ev.body.y, ev.body.impaledByLance ? '#ff3d9a' : '#dfa43a', 10, 75, 0.28);
      if (ltLv >= 1) this._spawnPin(ev.body.x + ev.nx * 14, ev.body.y + ev.ny * 14, Math.atan2(ev.ny, ev.nx), 4.5, true);
      if (ev.body.impaledByLance) {
        ev.body.impaledByLance = false;
        ev.body.pinTimer = 1.35; ev.body.pinX = ev.body.x; ev.body.pinY = ev.body.y;
        ev.body.vx = 0; ev.body.vy = 0;
        this.j.floatText(ev.body.x, ev.body.y - 15, 'WALL-PIN!', '#ff3d9a', 0.8, { kind: 'word' });
        this.sfx.pin();
        if (this.run.relics && (this.run.relics.bridgeCd || 0) <= 0 && getRelicLevel(this.run.relics, 'trapdoor_clause') >= 1) {
          const mp = pushPointOutOfBlocks(ev.body.x + ev.nx * 22, ev.body.y + ev.ny * 22, 8, ARENA.bounds, ARENA.pillars);
          this.traps.push(makeTrap({ x: mp.x, y: mp.y, armTimer: 0.12, life: 8.5, comped: true, fromBridge: true }));
          this.run.relics.bridgeCd = 1.5;
          this.j.floatText(mp.x, mp.y - 12, 'TRAPDOOR!', '#ffcb47', 0.56, { kind: 'word' });
        }
        this.damageEnemy(ev.body, 6, 0, 0, { col: '#ff3d9a', crit: true, silent: true, dmgClass: 'payoff', ignorePaper: true });
      } else {
        this.j.floatText(ev.body.x, ev.body.y - 14, 'SPLAT!', '#ffcb47', 0.72, { kind: 'word' });
        this.sfx.splat();
        this.damageEnemy(ev.body, 6, ev.nx * 55, ev.ny * 55, { col: '#ffcb47', stun: 0.45, crit: true, silent: true, dmgClass: 'payoff', ignorePaper: true });
      }
      this.j.bump(3.0, 0.03);
    }

    for (const bh of this.physics.bowlingHits) {
      bh.victim.hitByBowling.add(bh.thrower.id);
      if (bh.victim.isBoss) {
        this.damageEnemy(bh.victim, 12, bh.nx * 60, bh.ny * 60, {
          col: '#ffcb47', crit: true, dmgClass: 'payoff', payoff: 'bowl', poise: 25, tearPage: true,
          srcX: bh.thrower.x, srcY: bh.thrower.y
        });
        this.registerPayoff('bowl', 'von');
      } else {
        this.damageEnemy(bh.victim, 7, bh.nx * 145, bh.ny * 145, {
          col: '#dfa43a', stun: 0.35, thrown: true, crit: true, dmgClass: 'payoff', poise: bh.victim.maxPoise > 0 ? 25 : 0
        });
      }
      this.j.floatText(bh.victim.x, bh.victim.y - 18, 'STRIKE!', '#ffcb47', 0.6, { kind: 'word' });
    }

    if (this.drop) {
      const d = this.drop;
      d.arm = Math.max(0, d.arm - dt);
      if (d.arm <= 0 && distBetween(this.player.x, this.player.y, d.x, d.y) <= 13) { this.drop = null; this.sfx.card(); this._setPendingModal(d.modal); }
    }

    // 2-Wave reinforcement trigger + Room-clear progression in Run & Combat modes
    for (const door of this.exits) {
      door.arm = Math.max(0, door.arm - dt);
      if (door.arm <= 0 && distBetween(this.player.x, this.player.y, door.x, door.y) <= 13) { this.takeExit(door); break; }
    }

    if (this.mode === 'run' && !this.run.pendingModal && !this.bossVictory && !this.bossFall?.finish && this.exits.length === 0 && !this.drop && !this.drill) {
      const late = this.lateEpics || [];
      const downed = this.stageTotal - this.foesLeft();
      const quiet = this.enemies.length === 0 && this.pendingSpawns.length === 0 && (this.wave2Triggered || !this.wave2Spawns.length);
      if (late.length && (downed >= EPIC_AFTER || quiet)) {
        for (const [kind, sx, sy] of late) {
          this.pendingSpawns.push({ kind, x: sx, y: sy, timer: 1.55, max: 1.55 });
          this.stageBanner = { text: EPIC_NAMES[kind], sub: 'CLEAR IT FOR A HEART', timer: 2, max: 2, col: '#ff6b6b' };
        }
        this.lateEpics = [];
        this.sfx.spawnPortal?.();
      } else if (!this.wave2Triggered && this.wave2Spawns.length > 0 && this.enemies.length <= 1) {
        this.wave2Triggered = true;
        for (const [kind, sx, sy] of this.wave2Spawns) {
          this.pendingSpawns.push({ kind, x: sx, y: sy, timer: 1.55, max: 1.55 });
        }
        this.stageBanner = { text: 'WAVE 2 INCOMING!', sub: 'WATCH THE SPOTLIGHTS', timer: 1.6, max: 1.6 };
        if (this.sfx && this.sfx.spawnPortal) this.sfx.spawnPortal();
        this.sfx.wave();
      } else if (this.enemies.length === 0 && this.pendingSpawns.length === 0 && (this.wave2Spawns.length === 0 || this.wave2Triggered)) {
        // a beat to see the last foe fall before any menu
        if (this.clearTimer == null) {
          this.clearTimer = 1.1;
          this.slugs = this.slugs.filter((s) => s.team !== 'e');
          if (!this.fallenBoss && getPostClearModal(this.run, this.prog)) {
            this.stageBanner = { text: 'ROOM CLEARED', sub: this.mode === 'run' ? `GRADE ${this.gradeRoom()}` : '', timer: 1.1, max: 1.1, col: this.gradeRoom() === 'S' ? '#ff3d9a' : undefined };
          }
        } else if (this.clearTimer !== -Infinity && (this.clearTimer -= dt) <= 0) {
          this.clearTimer = -Infinity; // once per room
          if (this.fallenBoss) {
            const boss = this.fallenBoss;
            this.fallenBoss = null;
            this._startBossFall(boss, true, BOSS_THROES); // it already came apart
          } else {
            this.run.roomsCleared = (this.run.roomsCleared || 0) + 1;
            // beating an epic foe earns a heart back
            if (this.roomHadEpic && p.hp < p.maxHp) {
              p.hp += 1;
              this.j.floatText(p.x, p.y - 34, '+1 HEART', '#ff6b6b', 1.4, { kind: 'word' });
            }
            this.roomHadEpic = false;
            const post = getPostClearModal(this.run, this.prog);
            // an S room earns a third card, or a full Encore bar where the reward is a hallway
            if (post && this.mode === 'run' && this.gradeRoom() === 'S') {
              if (post.kind === 'relic') {
                const extra = rollRelicChoices(this.run.relics, true, { allowRecast: true, maxChoices: 3, prog: this.prog })
                  .find((c) => c.id !== '__encore_heal' && !post.choices.some((o) => o.id === c.id));
                if (extra) { post.choices = [...post.choices, extra]; post.title = `S GRADE! ${post.title.replace('PICK 1 OF 2', 'PICK 1 OF 3')}`; }
              } else this.player.encore = this.player.maxEncore;
            }
            if (post?.kind === 'relic' && this.mode === 'run') this._dropReward(post);
            else if (post) this._setPendingModal(post);
          }
        }
      }
    } else if (this.mode === 'combat' && this.enemies.length === 0) {
      this.waveTimer += dt;
      if (this.waveTimer >= 0.85) { this.waveTimer = 0; this.spawnWave(this.wave + 1); }
    }

    this.lastSimMs = performance.now() - t0;
  }

  // Foes left in this room (both waves), for the stage progress bar.
  foesLeft() {
    const alive = this.enemies.filter((e) => !e.isDummy && !e.isBoss).length;
    return alive + this.pendingSpawns.length + (this.wave2Triggered ? 0 : (this.wave2Spawns || []).length) + (this.lateEpics || []).length;
  }

  // Damage per second over the last 3 seconds of play.
  getDps() {
    while (this.dpsLog.length && this.time - this.dpsLog[0].t > 3) this.dpsLog.shift();
    let sum = 0;
    for (const hit of this.dpsLog) sum += hit.d;
    const dps = sum / 3;
    this.run.peakDps = Math.max(this.run.peakDps || 0, dps);
    return dps;
  }

  phraseRank() {
    const p = this.player;
    return p.phraseTimer > 0 ? p.phraseRank || 0 : 0;
  }

  // A link needs a different combo (not either of the last two) landed by a different character.
  // That takes a switch on purpose; repeating or mashing one character builds nothing.
  _phraseLink(kind) {
    const p = this.player;
    const live = p.phraseTimer > 0;
    if (live && this.time - p.phraseAt < 0.2) return; // one swing, one link
    const who = this.getActivePersona().id;
    if (live && p.phraseChain.slice(-2).includes(kind)) {
      // the same trick again: the crowd cools off a step
      if (this.time - p.phraseAt > 0.6 && p.phraseRank > 0) {
        p.phraseRank--; p.phraseAt = this.time;
        this.j.floatText(p.x, p.y - 30, 'ENCORE? NO.', '#9c8899', 0.6, { kind: 'word' });
      }
      return;
    }
    if (live && who === p.phraseWho) return;
    const was = live ? p.phraseRank : 0;
    p.phraseWho = who;
    p.phraseChain = live ? [...p.phraseChain, kind].slice(-5) : [kind];
    p.phraseRank = live ? Math.min(4, (p.phraseRank || 0) + 1) : 0;
    p.phraseTimer = 2.5;
    p.phraseAt = this.time;
    if (p.phraseRank > 0) {
      this.run.bestPhrase = Math.max(this.run.bestPhrase || 0, p.phraseRank);
      // a rising note per link, and a short freeze so it lands
      const step = [1, 1.125, 1.25, 1.5, 2][p.phraseRank];
      this.sfx.playTone(523 * step, 523 * step * 1.02, 0.16, 'triangle', 0.11);
      this.sfx.playTone(1046 * step, 1046 * step, 0.1, 'square', 0.035, 50);
      this.j.bump(2 + p.phraseRank * 0.6, 0.03);
      this.roomBestRank = Math.max(this.roomBestRank || 0, p.phraseRank);
      if (p.phraseRank >= 3 && p.phraseRank > was) this._crowdCheer(p.phraseRank);
    }
  }

  _crowdCheer(rank) {
    const p = this.player;
    this.j.floatText(p.x, p.y - 42, rank >= 4 ? 'BRAVO!!' : 'BRAVO!', '#ff8ab8', 1.0, { kind: 'word' });
    this.sfx.playNoise(0.9, 1800, rank >= 4 ? 0.16 : 0.1);
    this.sfx.playNoise(0.6, 900, 0.08, 0.15);
    const n = rank >= 4 ? 12 : 6;
    for (let i = 0; i < n; i++) {
      this.roses.push({
        x: ARENA.bounds.x + 12 + Math.random() * (ARENA.bounds.w - 24), y: ARENA.bounds.y - 8 - Math.random() * 30,
        floor: ARENA.bounds.y + 16 + Math.random() * (ARENA.bounds.h - 24), vy: 55 + Math.random() * 35, life: 3.2
      });
    }
    if (this.roses.length > 40) this.roses.splice(0, this.roses.length - 40);
  }

  _startFrenzy(who) {
    const p = this.player;
    p.frenzyArmed[who] = false;
    for (const id of PERSONA_ORDER) p.frenzyReadyAt[id] = this.time + FRENZY_AGAIN;
    p.frenzyWho = who;
    p.frenzyTimer = FRENZY_SECONDS;
    if (who === 'von') { p.frenzy = 6; p.heat = 0; p.overheated = false; }
    if (who === 'rig') { p.ammo = this.rigClip(); p.reload = 0; p.reloadJam = false; p.wallReloadBonus = false; }
    this.j.floatText(p.x, p.y - 24, 'FRENZY!', '#ffcb47', 0.9, { kind: 'word' });
    this.j.addRing(p.x, p.y, 22, '#ffcb47', 0.3);
    this.sfx.overdrive();
  }

  inFrenzy(who = this.getActivePersona().id) {
    return this.player.frenzyTimer > 0 && this.player.frenzyWho === who;
  }

  _startRecovery(e, sec) {
    e.recoverTimer = sec;
    e.punished = false;
    e.vx = 0; e.vy = 0;
  }

  _updateEnemyAI(e, dt) {
    const p = this.player;
    const d = distBetween(e.x, e.y, p.x, p.y);
    const a = angleBetween(e.x, e.y, p.x, p.y);
    e.telegraph = null;

    if (e.isEpic) { updateEpic(this, e, dt); return; }
    if (e.kind === 'dummy' || e.kind === 'cueDouble') return;
    if (e.kind === 'turretDummy') {
      e.cd -= dt;
      if (e.cd <= 0.4 && e.state !== 'wind') { e.state = 'wind'; e.stateTimer = 0.4; }
      if (e.cd <= 0) {
        e.state = 'idle'; e.cd = 2.2;
        this.slugs.push(makeSlug({ x: e.x + Math.cos(a) * 9, y: e.y + Math.sin(a) * 9, vx: Math.cos(a) * 66, vy: Math.sin(a) * 66, team: 'e', dmg: 1, col: '#fff6e5', life: 4.0 }));
        this.slugs.at(-1).soft = true;
      }
      return;
    }

    // Spotlight Prompter: perches beside pillars; charges beam only with clear LOS, trapdoors after 1.5s blocked
    if (e.kind === 'prompter') {
      const los = getBossLOSPoint(e.x, e.y, p.x, p.y, ARENA.pillars);
      if (e.state === 'beam_wind') {
        e.stateTimer -= dt;
        e.facing = simSteerToward(e.facing, a, 3.2 * dt);
        e.telegraph = { kind: 'beam', x0: e.x, y0: e.y, x1: los.x, y1: los.y, blocked: los.blocked, progress: 1 - Math.max(0, e.stateTimer) / 2.2, flash: e.stateTimer <= 0.16 };
        if (los.blocked) {
          e.blockedTimer += dt;
          if (e.blockedTimer >= 1.5) {
            e.blockedTimer = 0; e.state = 'idle'; e.cd = 1.2; e.telegraph = null;
            if (ARENA.perches && ARENA.perches.length > 1) {
              const next = (e.perchIdx + 1 + Math.floor(Math.random() * (ARENA.perches.length - 1))) % ARENA.perches.length;
              this.j.spark(e.x, e.y, '#5ee0a8', 7, 45, 0.24);
              e.perchIdx = next;
              e.x = ARENA.perches[next][0]; e.y = ARENA.perches[next][1];
              this.j.spark(e.x, e.y, '#5ee0a8', 7, 45, 0.24);
            }
          }
        } else e.blockedTimer = 0;
        if (e.stateTimer <= 0) {
          this.j.addBeam(e.x, e.y, los.x, los.y, los.blocked ? '#5ee0a8' : '#e8432e', 0.24);
          if (!los.blocked) this.hurtPlayer(1, e.x, e.y, e, null, null, 'beam');
          e.state = 'idle'; e.cd = 2.0; e.telegraph = null;
        }
        return;
      }
      e.cd -= dt;
      e.facing = simSteerToward(e.facing, a, 2.5 * dt);
      if (e.cd <= 0) {
        if (!los.blocked) { e.state = 'beam_wind'; e.stateTimer = 2.2; e.blockedTimer = 0; }
        else {
          e.blockedTimer += dt;
          if (e.blockedTimer >= 1.5 && ARENA.perches && ARENA.perches.length > 1) {
            e.blockedTimer = 0;
            e.perchIdx = (e.perchIdx + 1) % ARENA.perches.length;
            this.j.spark(e.x, e.y, '#5ee0a8', 6, 42, 0.22);
            e.x = ARENA.perches[e.perchIdx][0]; e.y = ARENA.perches[e.perchIdx][1];
            this.j.spark(e.x, e.y, '#5ee0a8', 6, 42, 0.22);
          }
        }
      }
      return;
    }

    // Act 2: Lost-&-Found Clerk (steals idle setups >1.0s, flees east gate at 3 items, dies on armed mines!)
    if (e.isClerk) {
      if (e.fleeing || e.carriedItems.length >= 3) {
        e.fleeing = true;
        const gx = ARENA.bounds.x + ARENA.bounds.w - 6;
        const gy = my(125);
        this._steerChaser(e, gx, gy, 78, dt);
        if (distBetween(e.x, e.y, gx, gy) <= 10) {
          e.carriedItems.length = 0;
          e.hp = 0;
          this.j.floatText(e.x, e.y - 12, 'FILED!', '#e8432e', 0.6, { kind: 'word' });
        }
        return;
      }
      let best = null;
      let bestD = Infinity;
      for (const n of this.needles) {
        if (!n.shears && (n.mode === 'pin' || n.mode === 'prism') && (n.maxLife - n.life) > 1.0) {
          const nd = distBetween(e.x, e.y, n.x, n.y);
          if (nd < bestD) { bestD = nd; best = { kind: 'needle', ref: n, mode: n.mode }; }
        }
      }
      for (const s of this.slugs) {
        if (s.team === 'p' && s.hanging && s.hangPhase === 'hover' && !s.staked && (s.maxLife - s.life) > 1.0) {
          const sd = distBetween(e.x, e.y, s.x, s.y);
          if (sd < bestD) { bestD = sd; best = { kind: 'slug', ref: s }; }
        }
      }
      for (const die of this.dice) {
        if (!die.cracked && die.age > 6) {
          const dd = distBetween(e.x, e.y, die.x, die.y);
          if (dd < bestD) { bestD = dd; best = { kind: 'die', ref: die }; }
        }
      }
      if (best) {
        if (bestD > 12) {
          e.grabTimer = 0;
          this._steerChaser(e, best.ref.x, best.ref.y, e.speed, dt);
        } else {
          e.grabTimer += dt;
          if (e.grabTimer >= 0.35) {
            e.grabTimer = 0;
            if (best.kind === 'needle') {
              const idx = this.needles.indexOf(best.ref);
              if (idx >= 0) { this.needles.splice(idx, 1); e.carriedItems.push({ kind: 'needle', mode: best.mode }); }
            } else if (best.kind === 'slug') {
              const idx = this.slugs.indexOf(best.ref);
              if (idx >= 0) { this.slugs.splice(idx, 1); e.carriedItems.push({ kind: 'slug' }); }
            } else {
              const idx = this.dice.indexOf(best.ref);
              if (idx >= 0) { this.dice.splice(idx, 1); e.carriedItems.push({ kind: 'die' }); }
            }
            this.j.floatText(e.x, e.y - 14, 'YOINK!', '#dfa43a', 0.45, { kind: 'word' });
            this.sfx.card();
            if (e.carriedItems.length >= 3) e.fleeing = true;
          }
        }
      } else {
        this._steerChaser(e, p.x, p.y, e.speed * 0.45, dt);
      }
      return;
    }

    // Act 2: Curtain Puller (hugs east wall, fires 9-slot 112px/s wall with 1.4s shared lock!)
    if (e.isPuller) {
      const targetX = ARENA.bounds.x + ARENA.bounds.w - 18;
      if (Math.abs(e.x - targetX) > 6) e.x += Math.sign(targetX - e.x) * e.speed * 1.4 * dt;
      if (e.state === 'wall_wind') {
        e.stateTimer -= dt;
        e.telegraph = { kind: 'wall', axis: 'east', slots: 9, openSlots: e.openSlots, progress: 1 - Math.max(0, e.stateTimer) / 0.7, flash: e.stateTimer <= 0.14 };
        if (e.stateTimer <= 0) {
          const b = ARENA.bounds;
          const stepY = b.h / 10;
          for (let i = 0; i < 9; i++) {
            if (e.openSlots.has(i)) continue;
            this.slugs.push(makeSlug({
              x: b.x + b.w - 8, y: b.y + stepY * (i + 1),
              vx: -112, vy: 0, team: 'e', dmg: 1, col: '#fff6e5', life: 4.0, isCurtain: true, heavy: i % 3 === 0
            }));
            // mobs throw paper: white, not red, which is saved for elites and bosses
            if (i % 3 !== 0) this.slugs.at(-1).soft = true;
          }
          this.sfx.shot();
          this.pullerWallCd = 1.4;
          e.state = 'idle'; e.cd = 4.2; e.telegraph = null;
        }
        return;
      }
      e.cd -= dt;
      if (e.cd <= 0 && this.pullerWallCd <= 0) {
        e.state = 'wall_wind'; e.stateTimer = 0.7;
        const base = Math.floor(Math.random() * 7);
        e.openSlots = new Set([base, base + 1]);
        this.pullerWallCd = 1.4;
      }
      return;
    }

    // Act 2: Fight Choreographer (3-hit flurry strips Mantle needles; sidesteps first Boost/Impale!)
    if (e.isChoreographer) {
      if (e.state === 'flurry') {
        e.flurryTimer -= dt;
        e.telegraph = { kind: 'circle', x: e.x, y: e.y, r: 28, progress: 1 - Math.max(0, e.flurryTimer) / 0.22, flash: e.flurryTimer <= 0.08 };
        if (e.flurryTimer <= 0 && e.flurryLeft > 0) {
          e.flurryLeft--;
          e.flurryTimer = 0.22;
          this.j.addRing(e.x, e.y, 28, '#e8432e', 0.14);
          if (distBetween(e.x, e.y, p.x, p.y) <= 28 + p.r) this.hurtPlayer(1, e.x, e.y, e, null);
          if (e.flurryLeft <= 0) { e.state = 'idle'; e.cd = 1.8; e.telegraph = null; }
        }
        return;
      }
      e.cd -= dt;
      if (d > 32) this._steerChaser(e, p.x, p.y, e.speed, dt);
      if (d <= 34 && e.cd <= 0) {
        e.state = 'flurry'; e.flurryLeft = 3; e.flurryTimer = 0.28;
      }
      return;
    }

    const isChaser = e.kind === 'imp' || e.kind === 'understudy' || e.kind === 'ticketTaker';
    if (e.state === 'idle') {
      e.cd -= dt;
      if (e.kind === 'turret' || e.kind === 'heckler') {
        if (d < 74) {
          const b = ARENA.bounds;
          const bx = e.x - Math.cos(a) * 18;
          const by = e.y - Math.sin(a) * 18;
          const nearWall = bx < b.x + 12 || bx > b.x + b.w - 12 || by < b.y + 12 || by > b.y + b.h - 12;
          const blockedBack = getBossLOSPoint(e.x, e.y, bx, by, ARENA.pillars).blocked;
          if (nearWall || blockedBack) {
            const side = e.id % 2 === 0 ? 1 : -1;
            const sa = a + side * Math.PI * 0.5;
            e.x += Math.cos(sa) * e.speed * 0.85 * dt;
            e.y += Math.sin(sa) * e.speed * 0.85 * dt;
            e.facing = simSteerToward(e.facing, a, e.turnRate * dt);
          } else {
            this._steerChaser(e, p.x, p.y, e.speed * -0.6, dt);
          }
        } else if (d > 128) {
          this._steerChaser(e, p.x, p.y, e.speed * 0.8, dt);
        } else {
          e.facing = simSteerToward(e.facing, a, e.turnRate * dt);
        }
      } else if (d > (e.kind === 'brute' || e.kind === 'usher' ? 24 : 38)) {
        this._steerChaser(e, p.x, p.y, e.speed, dt);
      } else {
        e.facing = simSteerToward(e.facing, a, e.turnRate * dt);
      }
      if (e.cd <= 0) {
        e.state = 'wind'; e.tx = p.x; e.ty = p.y;
        e.stateTimer = e.kind === 'brute' ? 0.58 : (e.kind === 'usher' ? 0.55 : 0.45);
        if (e.slowFirst) e.stateTimer = FIRST_WIND;
        e.attackHit = false;
      }
    } else if (e.state === 'wind') {
      e.stateTimer -= dt;
      if (e.kind === 'heckler') {
        e.telegraph = { kind: 'fan', x: e.x, y: e.y, angle: a, spread: 0.46, range: 64, progress: 1 - Math.max(0, e.stateTimer) / (e.slowFirst ? FIRST_WIND : 0.45), flash: e.stateTimer <= 0.12, first: !!e.slowFirst };
      }
      if (e.stateTimer <= 0) {
        if (isChaser) {
          e.state = 'dash'; e.stateTimer = 0.24;
          const la = angleBetween(e.x, e.y, e.tx, e.ty);
          e.vx = Math.cos(la) * 168; e.vy = Math.sin(la) * 168;
        } else if (e.kind === 'turret' || e.kind === 'heckler') {
          const half = e.kind === 'heckler' ? 1.5 : 1;
          for (let k = -half; k <= half; k++) {
            const sa = a + k * 0.22;
            const shot = makeSlug({ x: e.x, y: e.y, vx: Math.cos(sa) * 86, vy: Math.sin(sa) * 86, team: 'e', dmg: 1, col: '#e8432e', life: 3.1 });
            // mobs throw white; only every other Heckler fan hides a single red (never beside its violet)
            const red = e.kind === 'heckler' && k === 0.5 && (e.volleys || 0) % 2 === 0;
            if (!red) Object.assign(shot, { soft: true, col: '#fff6e5' });
            this.slugs.push(shot);
            this._pathMobShot(shot, e, k, distBetween(e.x, e.y, p.x, p.y));
          }
          e.volleys = (e.volleys || 0) + 1;
          e.slowFirst = false;
          if (e.kind === 'heckler' && e.volleys % 2 === 0) {
            this.slugs.push(makeSlug({ x: e.x, y: e.y, vx: Math.cos(a) * 68, vy: Math.sin(a) * 68, team: 'e', dmg: 1, col: '#a855f7', life: 3.6, heavy: true }));
          }
          this.sfx.shot();
          e.state = 'idle'; e.cd = 1.9;
        } else if (e.kind === 'usher') {
          this.j.addRing(e.x, e.y, 26, '#e8432e', 0.2);
          const near = distBetween(e.x, e.y, p.x, p.y) <= 26 + p.r;
          if (near) this.hurtPlayer(1, e.x, e.y, e, null);
          e.state = 'idle'; e.cd = 1.6;
          if (!near) this._startRecovery(e, 0.8);
        } else {
          this.j.addRing(e.x, e.y, 35, '#e8432e', 0.24);
          this.j.bump(2.6, 0);
          const near = distBetween(e.x, e.y, p.x, p.y) <= 35 + p.r;
          if (near) this.hurtPlayer(2, e.x, e.y, e, null);
          e.state = 'idle'; e.cd = 1.9;
          if (!near) this._startRecovery(e, 1.1);
        }
      }
    } else if (e.state === 'dash') {
      e.stateTimer -= dt;
      if (!e.attackHit && distBetween(e.x, e.y, p.x, p.y) < e.r + p.r + 3) {
        e.attackHit = true; this.hurtPlayer(1, e.x, e.y, e, null);
      }
      if (e.stateTimer <= 0) {
        e.state = 'idle'; e.cd = 1.3;
        if (!e.attackHit) this._startRecovery(e, 0.6);
      }
    }
  }
}
