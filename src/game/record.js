// Lifetime record kept in the browser: runs, wins, and how each persona has fared.
const KEY = 'parahuma_record';

export function loadRecord() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return { runs: saved?.runs || 0, wins: saved?.wins || 0, cast: saved?.cast || {} };
  } catch (_err) {
    return { runs: 0, wins: 0, cast: {} };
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

const TIPS_KEY = 'parahuma_tips';

export function loadSeenTips() {
  try {
    return new Set(JSON.parse(localStorage.getItem(TIPS_KEY)) || []);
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

export const countRun = () => bump('runs');
export const countWin = () => bump('wins');

// A persona shares in a run's result if it was on stage for at least this much of it.
const PLAYED_SHARE = 0.2;

// times: seconds on stage per persona this run; stage: 1-8, how far the run got.
export function fileRun(times, stage) {
  const total = Object.values(times).reduce((a, b) => a + b, 0);
  if (total <= 0) return;
  const record = loadRecord();
  for (const [id, seconds] of Object.entries(times)) {
    const c = record.cast[id] || (record.cast[id] = { time: 0, runs: 0, stages: 0 });
    c.time += seconds;
    if (seconds / total >= PLAYED_SHARE) { c.runs++; c.stages += stage; }
  }
  save(record);
}

export function recordLine(record = loadRecord()) {
  return `RUN ${record.runs} · ${record.wins} ${record.wins === 1 ? 'WIN' : 'WINS'}`;
}
