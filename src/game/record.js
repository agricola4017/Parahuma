// Lifetime record kept in the browser: runs, wins, and how each persona has fared.
const KEY = 'paraphrenia_record';
const OLD_KEY = 'parahuma_record';

function getItem(key, oldKey) {
  return localStorage.getItem(key) ?? localStorage.getItem(oldKey);
}

// runs filed when acts had four scenes each, moved onto today's fifteen
const OLD_STAGES = { 4: 6, 5: 7, 6: 8, 7: 9, 8: 12, 9: 15 };

export function loadRecord() {
  try {
    const saved = JSON.parse(getItem(KEY, OLD_KEY));
    if (saved?.best && !saved.best.of15) saved.best = { ...saved.best, stage: OLD_STAGES[saved.best.stage] || saved.best.stage, of15: true };
    return { runs: saved?.runs || 0, wins: saved?.wins || 0, cast: saved?.cast || {}, best: saved?.best || null };
  } catch (_err) {
    return { runs: 0, wins: 0, cast: {}, best: null };
  }
}

function save(record) {
  try {
    localStorage.setItem(KEY, JSON.stringify(record));
  } catch (_err) {
    // storage can be blocked; the record just won't persist
  }
}

function bump(field) {
  const record = loadRecord();
  record[field]++;
  save(record);
}

const TIPS_KEY = 'paraphrenia_tips';
const OLD_TIPS_KEY = 'parahuma_tips';

export function loadSeenTips() {
  try {
    return new Set(JSON.parse(getItem(TIPS_KEY, OLD_TIPS_KEY)) || []);
  } catch (_err) {
    return new Set();
  }
}

export function saveSeenTips(seen) {
  try {
    localStorage.setItem(TIPS_KEY, JSON.stringify([...seen]));
  } catch (_err) {
    // storage can be blocked; tips will just repeat next visit
  }
}

const STORY_KEY = 'paraphrenia_story';
const OLD_STORY_KEY = 'parahuma_story';

export function storySeen() {
  try {
    return !!getItem(STORY_KEY, OLD_STORY_KEY);
  } catch (_err) {
    return false;
  }
}

export function markStorySeen() {
  try {
    localStorage.setItem(STORY_KEY, '1');
  } catch (_err) {
    // storage can be blocked; the story will just play again next visit
  }
}

export const countRun = () => bump('runs');
export const countWin = () => bump('wins');

// A persona shares in a run's result if it was on stage for at least this much of it.
const PLAYED_SHARE = 0.2;

// A clear beats any loss; then the further run; then the faster clear or the harder-hitting attempt.
function beats(a, b) {
  if (!b) return true;
  if (a.win !== b.win) return a.win;
  if (a.stage !== b.stage) return a.stage > b.stage;
  return a.win ? a.time < b.time : a.damage > b.damage;
}

// times: seconds on stage per persona this run; summary: how the run went (stage is 1-8).
// Returns the record it was measured against, or null if nothing was played.
export function fileRun(times, summary) {
  const { stage } = summary;
  const total = Object.values(times).reduce((a, b) => a + b, 0);
  if (total <= 0) return null;
  const record = loadRecord();
  for (const [id, seconds] of Object.entries(times)) {
    const c = record.cast[id] || (record.cast[id] = { time: 0, runs: 0, stages: 0 });
    c.time += seconds;
    if (seconds / total >= PLAYED_SHARE) { c.runs++; c.stages += stage; }
  }
  const previous = record.best;
  const isBest = beats(summary, previous);
  if (isBest) record.best = { ...summary, of15: true };
  save(record);
  return { run: summary, previous, isBest };
}

// One persona's all-time line with and without this run. `filed`: the record already holds it.
export function castChange(c, times, id, stage, filed) {
  const total = Object.values(times).reduce((a, b) => a + b, 0);
  const time = times[id] || 0;
  const runs = total > 0 && time / total >= PLAYED_SHARE ? 1 : 0;
  const move = (from, sign) => ({ time: from.time + sign * time, runs: from.runs + sign * runs, stages: from.stages + sign * runs * stage });
  const before = filed ? move(c, -1) : c;
  const after = filed ? c : move(c, 1);
  const avg = before.runs > 0 && after.runs ? after.stages / after.runs - before.stages / before.runs : null;
  return { after, time, runs, avg };
}

export function recordLine(record = loadRecord()) {
  return `RUN ${record.runs} · ${record.wins} ${record.wins === 1 ? 'WIN' : 'WINS'}`;
}
