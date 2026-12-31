// Rehearsal: a short hands-on tutorial. Each step ticks off when you actually do the thing.
// `want` is an event the simulation reports (see GameSimulation.note).
import { COMBO_CODEX } from './progression.js';
import { STRINGS } from './strings.js';

export const LESSONS = [
  {
    id: 'snip', title: 'SNIP', persona: 0,
    steps: [
      { want: 'atk:snip', times: 3, text: 'Snip is your blade. Slash a dummy with [K:LMB] three times.' },
      { want: 'charged:snip', text: 'Hold [K:LMB] until it flashes, then let go. A full charge cuts twice, breaks guards and turns violet shots back.' },
      { want: 'rmb:snip', text: 'Throw your Shears with [K:RMB]. They come back, and partners can use them.' },
      { want: 'dash:snip', text: 'Dash with [K:Space]. Snip cuts whatever they dash through.' }
    ]
  },
  {
    id: 'rig', title: 'RIG', persona: 1,
    steps: [
      { want: 'atk:rig', times: 3, text: 'Rig is your gun. Fire with [K:LMB]: rounds stop at your cursor and hang there.' },
      { want: 'reload:rig', text: 'A clip is 8 rounds. Press [K:X] to reload, and again in the gold band for Hot Rounds.' },
      { want: 'rmb:rig', text: 'Drop mines with [K:RMB].' }
    ]
  },
  {
    id: 'von', title: 'VON', persona: 2,
    steps: [
      { want: 'atk:von', times: 3, text: 'Von is your fists. Punch with [K:LMB] three times: the third is a haymaker.' },
      { want: 'rmb:von', text: 'Clap with [K:RMB] to hit everything in front of you.' },
      { want: 'overheat:von', text: 'Punching builds heat. Keep punching until Von overheats, then you know where the line is.' }
    ]
  },
  {
    id: 'combos', title: 'COMBOS', persona: 1,
    steps: [
      { want: 'combo:slice', text: 'SLICE: as [2:RIG] leave a round hanging, swap with [K:1], and slash it into a dummy.' },
      { want: 'combo:impale', text: 'IMPALE: as [1:SNIP] throw Shears with [K:RMB], swap with [K:3], and punch them at a dummy.' },
      { want: 'combo:boost', text: 'BOOST: as [2:RIG] fire a round, swap with [K:3], and punch it into a dummy.' }
    ]
  }
];

const DONE_PAUSE = 0.9; // the tick stays up this long before the next step
const KEY = 'paraphrenia_rehearsed';

export function rehearsed() {
  try {
    return !!localStorage.getItem(KEY);
  } catch (_err) {
    return false;
  }
}

export function markRehearsed() {
  try {
    localStorage.setItem(KEY, '1');
  } catch (_err) {
    // storage can be blocked; we will simply offer it again
  }
}

// Who opens each combo you can draft: [persona index, ...]
const OPENER = { carve: 2, bank: 0, cash_out: 0, boom: 1, ricochet: 0, confetti: 1, shrapnel_bomb: 1, jackpot: 1, loaded_blast: 0, house_wins: 0,
  clothesline: 0, snake_eyes: 1, return_sender: 0, tumbler: 1, all_in: 1, sewn_shut: 2, hemline: 0, cats_cradle: 1 };

// A one-step lesson for a combo you just picked up
export function comboLesson(key, name, how) {
  return { id: `practice:${key}`, title: name, persona: OPENER[key] ?? 1, practice: true, steps: [{ want: `combo:${key}`, times: 2, text: STRINGS[key] ? `${COMBO_CODEX[key].formula}, within 2.5s of each other. [K:F] swaps.` : `${how} [K:F] swaps.` }] };
}

export function makeTutorial(lessons = LESSONS) {
  return { lessons, lesson: 0, step: 0, count: 0, wait: 0, finished: false };
}

export function currentStep(t) {
  return t && !t.finished ? t.lessons[t.lesson].steps[t.step] : null;
}

export function noteTutorial(t, event) {
  const step = currentStep(t);
  if (!step || t.wait > 0 || step.want !== event) return false;
  if (++t.count >= (step.times || 1)) t.wait = DONE_PAUSE;
  return true;
}

// Moves on one step. Returns true when that also starts a new lesson.
export function advanceTutorial(t) {
  if (!t || t.finished) return false;
  t.count = 0;
  t.wait = 0;
  if (++t.step < t.lessons[t.lesson].steps.length) return false;
  t.step = 0;
  if (++t.lesson < t.lessons.length) return true;
  t.lesson = t.lessons.length - 1;
  t.finished = true;
  return false;
}
