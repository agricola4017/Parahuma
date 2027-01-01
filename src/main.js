import { SoundFX } from './engine/audio.js';
import { InputManager } from './engine/input.js';
import { JuiceSystem } from './engine/juice.js';
import { FIXED_DT, PhysicsEngine } from './engine/physics.js';
import { PERSONAS, PERSONA_ORDER } from './game/personas.js';
import { TUNES } from './game/tunes.js';
import {
  COMBO_CODEX,
  COMBO_ORDER,
  PERSONA_LORE,
  getSuggestedCombos,
  isCounterUnlocked,
  isPersonaUnlocked,
  isSlotUnlocked,
  resetComboMemory,
  setComboMuted,
  setDisableAllTooltips
} from './game/progression.js';
import { castChange, loadRecord, recordLine, storySeen, markStorySeen } from './game/record.js';
import { drawPrologue, PROLOGUE_BEATS, PROLOGUE_W, PROLOGUE_H } from './render/prologue.js';
import { FIRST_TIPS } from './game/tips.js';
import { INTRO_SLOW_RATE } from './game/shotintro.js';
import { ALL_SLOTS, PAIR_META, RELICS, cardHeadline } from './game/relics.js';
import { GameSimulation } from './game/simulation.js';
import { describeBlow, getRunTips } from './game/tips.js';
import { comboLesson, currentStep, markRehearsed, rehearsed } from './game/tutorial.js';
import { RUN_STAGES } from './game/run.js';
import { HUD_BAND, WORLD_H, WORLD_W } from './game/world.js';
import { drawDiagramCanvas } from './render/diagrams.js';
import { GameRenderer } from './render/renderer.js';
import { createSpriteBank } from './render/sprites.js';

// Combo notation: a persona token followed by a key becomes one coloured keycap ("2Q": swap to 2, press Q).
const RICH_TOKEN_RE = /\[([123]):(?:SNIP|RIG|VON)\]\s*\[K:([^\]]+)\]|\[(1:SNIP|2:RIG|3:VON|K:[^\]]+)\]/g;
const PERSONA_BY_NUM = { 1: 'snip', 2: 'rig', 3: 'von' };

function mouseIcon(button) {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 14 19');
  svg.setAttribute('class', 'mouse-icon');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', button === 'LMB' ? 'left click' : 'right click');
  const path = (d, attrs) => {
    const el = document.createElementNS(NS, 'path');
    el.setAttribute('d', d);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    svg.appendChild(el);
  };
  const line = { fill: 'none', stroke: 'currentColor', 'stroke-width': '1.6' };
  path('M7 1C3.7 1 1 3.7 1 7v5c0 3.3 2.7 6 6 6s6-2.7 6-6V7c0-3.3-2.7-6-6-6z', line);
  path('M7 1v7M1 8h12', line);
  path(button === 'LMB' ? 'M7 1C3.7 1 1 3.7 1 8h6z' : 'M7 1c3.3 0 6 2.7 6 7H7z', { fill: 'currentColor' });
  return svg;
}

function makeKeyCap(key, num) {
  const cap = document.createElement('kbd');
  cap.className = num ? `kcap swap ${PERSONA_BY_NUM[num]}` : 'kcap';
  if (num) {
    cap.title = `${PERSONA_BY_NUM[num].toUpperCase()}: press ${num}, then ${key}`;
    cap.appendChild(document.createTextNode(num));
  }
  if (key === 'LMB' || key === 'RMB') {
    cap.title = cap.title || (key === 'LMB' ? 'Left click' : 'Right click');
    cap.appendChild(mouseIcon(key));
    cap.appendChild(document.createTextNode(key[0]));
  } else {
    cap.appendChild(document.createTextNode(key));
  }
  return cap;
}

function renderRichText(container, text) {
  const s = String(text || '');
  let last = 0;
  let m;
  RICH_TOKEN_RE.lastIndex = 0;
  while ((m = RICH_TOKEN_RE.exec(s)) !== null) {
    if (m.index > last) {
      container.appendChild(document.createTextNode(s.slice(last, m.index)));
    }
    const tok = m[3];
    if (m[1]) {
      container.appendChild(makeKeyCap(m[2], m[1]));
    } else if (tok.startsWith('K:')) {
      container.appendChild(makeKeyCap(tok.slice(2)));
    } else {
      const [num, name] = tok.split(':');
      const chip = document.createElement('span');
      chip.className = `kchip ${name.toLowerCase()}`;
      const kb = document.createElement('kbd');
      kb.textContent = num;
      chip.appendChild(kb);
      chip.appendChild(document.createTextNode(` ${name}`));
      container.appendChild(chip);
    }
    last = RICH_TOKEN_RE.lastIndex;
  }
  if (last < s.length) {
    container.appendChild(document.createTextNode(s.slice(last)));
  }
}

function makeRichEl(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  renderRichText(el, text);
  return el;
}

function bootParaphrenia() {
  const canvas = document.getElementById('game');
  const btnMode = document.getElementById('btn-mode');
  const btnKit = document.getElementById('btn-kit');
  const btnCodex = document.getElementById('btn-codex');
  const btnPause = document.getElementById('btn-pause');
  const btnLoadout = document.getElementById('btn-loadout');
  const btnDebug = document.getElementById('btn-debug');
  const btnSfx = document.getElementById('btn-sfx');
  const btnTouch = document.getElementById('btn-touch');
  const btnReset = document.getElementById('btn-reset');
  const elLegend = document.getElementById('legend');
  const elRelicBar = document.getElementById('relic-bar');
  const elTouch = document.getElementById('touch');
  const elStick = document.getElementById('stick');
  const elKnob = document.getElementById('knob');
  const elModal = document.getElementById('modal');
  const elModalPanel = elModal.querySelector('.modal-panel');
  const elModalTitle = document.getElementById('modal-title');
  const elModalSub = document.getElementById('modal-sub');
  const elModalCards = document.getElementById('modal-cards');
  const elModalActions = document.getElementById('modal-actions');

  const sfx = new SoundFX();
  const juice = new JuiceSystem();
  const physics = new PhysicsEngine();
  const input = new InputManager(canvas, WORLD_W, WORLD_H + HUD_BAND);
  const sprites = createSpriteBank();
  const sim = new GameSimulation(physics, juice, sfx, input);
  const renderer = new GameRenderer(canvas, sprites);

  let modalOpen = false;
  let codexOpen = false;
  let loadoutOpen = false;
  let pauseOpen = false;
  let returnToPause = false;
  let activeModalKind = null;
  let activeCodexFilter = 'all';
  let activePickHandlers = [];
  let modalUnlockAt = 0;
  let discoveryQueue = [];

  function startTutorial() {
    markRehearsed();
    discoveryQueue = [];
    returnToPause = false;
    sim.startPractice();
    closeModal();
    syncRelicBar();
    canvas.focus({ preventScroll: true });
  }

  function leaveTutorial() {
    if (!sim.endPractice()) sim.reset('run');
    syncLegendAndButtons();
    syncRelicBar();
    canvas.focus({ preventScroll: true });
  }

  function syncRelicBar() {
    elRelicBar.innerHTML = '';
    for (const slotKey of ALL_SLOTS) {
      const slot = sim.run.relics.slots[slotKey];
      const div = document.createElement('div');
      div.className = 'rslot' +
        (slot ? ' filled' : '') +
        (slotKey === 'soloist' ? ' soloist' : '') +
        (slotKey === 'spotlight' ? ' spotlight' : '') +
        (slotKey === 'footwork' ? ' footwork' : '') +
        (slotKey === 'bridge' ? ' bridge' : '');
      const slotLabel = (PAIR_META[slotKey] && PAIR_META[slotKey].label) || slotKey.toUpperCase();
      const left = document.createElement('span');
      const def = slot ? RELICS[slot.id] : null;
      if (slot && def) {
        const pairSpan = document.createElement('span');
        pairSpan.className = 'rpair';
        pairSpan.textContent = slotLabel;
        const nameSpan = document.createElement('span');
        nameSpan.className = 'rname';
        nameSpan.style.color = def.accent;
        nameSpan.textContent = def.name;
        left.appendChild(pairSpan);
        left.appendChild(document.createTextNode(' '));
        left.appendChild(nameSpan);
        const lv = document.createElement('span');
        lv.className = 'rlv';
        lv.textContent = `Lv.${slot.level}`;
        div.appendChild(left);
        div.appendChild(lv);
      } else {
        const pairSpan = document.createElement('span');
        pairSpan.className = 'rpair';
        pairSpan.textContent = slotLabel;
        left.appendChild(pairSpan);
        left.appendChild(document.createTextNode(' EMPTY'));
        div.appendChild(left);
      }
      elRelicBar.appendChild(div);
    }
  }

  function syncLegendAndButtons() {
    const per = sim.getActivePersona();
    const labels = { run: 'Mode: Run', tutorial: 'Mode: Rehearsal', misscue: 'Mode: Miss Cue', boss: 'Mode: Panning', playwright: 'Mode: Playwright', sandbox: 'Mode: Sandbox', combat: 'Mode: Combat', rehearse: 'Mode: Practice' };
    btnMode.textContent = labels[sim.mode] || 'Mode: Run';
    btnMode.classList.toggle('accent', sim.mode === 'misscue' || sim.mode === 'run' || sim.mode === 'boss' || sim.mode === 'playwright');
    const fullKit = !!(sim.prog && sim.prog.fullKit);
    btnKit.textContent = fullKit ? 'Kit: Full' : 'Kit: Ramp';
    btnKit.classList.toggle('on', fullKit);
    btnCodex.classList.toggle('on', codexOpen);
    if (btnPause) btnPause.classList.toggle('on', pauseOpen);
    btnDebug.classList.toggle('on', renderer.debug);
    btnSfx.textContent = sfx.enabled ? 'SFX: ON' : 'SFX: OFF';
    btnSfx.classList.toggle('on', sfx.enabled);

    const hasW = isSlotUnlocked(sim.prog, 'w', per.id);
    const hasE = isSlotUnlocked(sim.prog, 'e', per.id);
    const hasR = isSlotUnlocked(sim.prog, 'r');
    const hasCtr = isCounterUnlocked(sim.prog);
    const spellKeys = ['RMB', hasW && 'Q', hasE && 'E'].filter(Boolean).join('/');
    let html =
      `<span><kbd>WASD</kbd> Move</span>` +
      `<span><kbd>LMB</kbd> ${per.primary.name}${per.id === 'snip' ? ' (hold to charge)' : ''}</span>` +
      (per.id === 'rig' ? '<span><kbd>X</kbd> Reload</span>' : '') +
      `<span><kbd>${spellKeys}</kbd> Spells</span>`;
    if (hasR) html += `<span><kbd>R</kbd> Encore</span>`;
    html += `<span><kbd>F/1-3/Wheel</kbd> Shift</span>`;
    html += `<span><kbd>Space</kbd> Tap: hop · Hold: dash · Wall-Kick</span>`;
    if (hasCtr) html += `<span><kbd>Shift</kbd> Parry</span>`;
    html += `<span><kbd>C</kbd> Playbill</span>`;
    html += `<span><kbd>I</kbd> Loadout</span>`;
    html += `<span><kbd>Esc</kbd> Pause</span>`;
    elLegend.innerHTML = html;
    const tReload = document.getElementById('tbtn-reload');
    if (tReload) tReload.style.display = per.id === 'rig' ? '' : 'none';
  }

  function resetPanelClasses() {
    if (!elModalPanel) return;
    elModalPanel.classList.remove('compact', 'playbill-panel', 'fork-panel', 'intermission-panel', 'loadout-panel', 'end-panel', 'won', 'lost');
  }

  function renderBonusUnlockRibbon(container, bonus) {
    if (!bonus) return;
    const ribbon = document.createElement('div');
    ribbon.className = 'unlock-ribbon';
    const accent = bonus.accent || '#ffcb47';

    const diag = drawDiagramCanvas(bonus.diagram || bonus.unlockType || 'unlock_r', accent);
    diag.classList.add('unlock-ribbon-diagram');
    ribbon.appendChild(diag);

    const body = document.createElement('div');
    body.className = 'unlock-ribbon-body';

    const head = document.createElement('div');
    head.className = 'unlock-ribbon-head';
    if (bonus.badge) {
      const badge = document.createElement('span');
      badge.className = 'unlock-ribbon-badge';
      badge.style.borderColor = accent;
      badge.style.color = accent;
      badge.textContent = bonus.badge;
      head.appendChild(badge);
    }
    const nm = makeRichEl('span', 'unlock-ribbon-name', bonus.name || '');
    nm.style.color = accent;
    head.appendChild(nm);
    body.appendChild(head);

    if (bonus.desc) {
      body.appendChild(makeRichEl('div', 'unlock-ribbon-desc', bonus.desc));
    }

    ribbon.appendChild(body);
    container.appendChild(ribbon);
  }

  function drawPersonaPortraitCanvas(personaId, cls = 'hijack-portrait', pose = 'attack') {
    const c = document.createElement('canvas');
    c.width = 56;
    c.height = 56;
    c.className = cls;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0d0912';
    g.fillRect(0, 0, 56, 56);
    const pData = sprites.chars.personas[personaId] || sprites.chars.personas.snip;
    const portrait = pData && pData.portraits && (pData.portraits[pose] || pData.portraits.normal);
    if (portrait) {
      g.drawImage(portrait, 0, 0, 56, 56);
    }
    return c;
  }

  // Portrait, theme and a little history for one persona
  function makeProfileCard(personaId, quote) {
    const L = PERSONA_LORE[personaId] || PERSONA_LORE.snip;
    const card = document.createElement('div');
    card.className = 'profile-card';
    card.style.borderColor = L.accent;
    const top = document.createElement('div');
    top.className = 'profile-top';
    const port = drawPersonaPortraitCanvas(personaId, 'intro-portrait', quote ? 'attack' : 'normal');
    port.style.borderColor = L.accent;
    top.appendChild(port);
    const meta = document.createElement('div');
    const name = makeRichEl('div', 'profile-name', `[K:${L.num}] ${L.name}`);
    name.style.color = L.accent;
    meta.appendChild(name);
    meta.appendChild(makeRichEl('div', 'profile-role', L.dept.toUpperCase()));
    top.appendChild(meta);
    card.appendChild(top);
    const theme = makeRichEl('div', 'profile-theme', L.theme);
    theme.style.color = L.accent;
    card.appendChild(theme);
    card.appendChild(makeRichEl('div', 'profile-how', L.how));
    card.appendChild(makeRichEl('div', 'profile-bio', L.bio));
    if (quote) {
      const q = makeRichEl('div', 'profile-quote', `"${quote}"`);
      q.style.color = L.accent;
      card.appendChild(q);
    }
    return card;
  }

  // Lifetime: how long each persona has been on stage and how far runs with them get
  function makeCastRecord() {
    const record = loadRecord();
    const table = document.createElement('div');
    table.className = 'cast-record';
    const cell = (text, cls) => {
      const node = makeRichEl('span', cls || '', text);
      table.appendChild(node);
      return node;
    };
    ['', 'TIME PLAYED', 'RUNS', 'AVG STAGE'].forEach((h) => cell(h, 'cast-head'));
    // what this run adds: already in the record once filed, otherwise what it would add if it ended now
    const run = sim.mode === 'run' && sim.started ? sim.runShare() : null;
    const clock = (s) => (s >= 60 ? `${Math.floor(s / 60)}m ${Math.floor(s % 60)}s` : `${Math.floor(s)}s`);
    PERSONA_ORDER.forEach((pid) => {
      const c = record.cast[pid] || { time: 0, runs: 0, stages: 0 };
      const L = PERSONA_LORE[pid];
      cell(L.name, 'cast-name').style.color = L.accent;
      const d = run && castChange(c, run.times, pid, run.stage, run.filed);
      const value = (text, delta, tone) => {
        const node = cell(text);
        if (delta) node.appendChild(makeRichEl('span', `cast-delta ${tone}`, delta));
      };
      const total = d ? d.after : c;
      value(clock(total.time), d && d.time >= 1 ? `+${clock(d.time)}` : '', 'flat');
      value(String(total.runs), d && d.runs ? `+${d.runs}` : '', 'flat');
      const avg = total.runs ? total.stages / total.runs : 0;
      const shift = d && d.avg !== null && Math.abs(d.avg) >= 0.05 ? d.avg : 0;
      value(avg ? `${avg.toFixed(1)} / ${RUN_STAGES}` : '-', shift ? `${shift > 0 ? '+' : ''}${shift.toFixed(1)}` : '', shift > 0 ? 'up' : 'down');
    });
    return table;
  }

  // This run, split by who was on stage, and what did the hurting
  function makeRunSplit() {
    const run = sim.run;
    const box = document.createElement('div');
    const table = document.createElement('div');
    table.className = 'cast-record split';
    const cell = (text, cls) => table.appendChild(makeRichEl('span', cls || '', text));
    ['', 'ON STAGE', 'DAMAGE', 'DPS ATTACKING', 'HEARTS LOST'].forEach((h) => cell(h, 'cast-head'));
    PERSONA_ORDER.forEach((pid) => {
      const time = sim.charTime[pid] || 0;
      const own = run.byPersona[pid];
      if (!time && !isPersonaUnlocked(sim.prog, pid)) return;
      const L = PERSONA_LORE[pid];
      cell(L.name, 'cast-name').style.color = L.accent;
      cell(`${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`);
      cell(String(Math.round(own.dealt)));
      const active = own.active || 0; // time spent attacking, not just on stage
      cell(active >= 1 ? (own.dealt / active).toFixed(1) : '-');
      cell(String(own.lost));
    });
    box.appendChild(table);
    const hits = Object.entries(run.hitTypes).sort((a, b) => b[1] - a[1]);
    const row = document.createElement('div');
    row.className = 'sum-combos hit-types';
    row.appendChild(makeRichEl('span', 'cast-head', 'HEARTS LOST TO'));
    hits.forEach(([type, hearts]) => {
      const pill = makeRichEl('span', 'sum-combo-pill hit-pill', `${type} ×${hearts}`);
      if (run.hitIcons[type]) pill.prepend(renderer.portrait(sim, run.hitIcons[type]));
      row.appendChild(pill);
    });
    if (!hits.length) row.appendChild(makeRichEl('span', 'sum-combo-pill', 'Nothing yet'));
    box.appendChild(row);
    return box;
  }

  // The whole run's damage rate, one point per second of fighting; the dashed line is the average
  function makeDpsGraph(series) {
    const c = document.createElement('canvas');
    c.className = 'end-dps';
    c.width = 560; c.height = 90;
    const g = c.getContext('2d');
    const { width: w, height: h } = c;
    const top = Math.max(30, ...series);
    const xAt = (i) => (i / (series.length - 1)) * w;
    const yAt = (v) => h - 2 - (v / top) * (h - 6);
    g.fillStyle = '#3a2335';
    g.fillRect(0, h - 2, w, 2);
    g.beginPath();
    series.forEach((v, i) => (i ? g.lineTo(xAt(i), yAt(v)) : g.moveTo(xAt(i), yAt(v))));
    g.strokeStyle = '#ffcb47'; g.lineWidth = 2; g.stroke();
    g.lineTo(w, h); g.lineTo(0, h); g.closePath();
    g.fillStyle = 'rgba(255, 203, 71, 0.18)'; g.fill();
    const avg = series.reduce((a, b) => a + b, 0) / series.length;
    g.fillStyle = '#8a6a3a';
    for (let x = 0; x < w; x += 10) g.fillRect(x, Math.round(yAt(avg)), 5, 2);
    return c;
  }

  // Top of every reward card: what it gives or buffs
  function makeHeadline(card) {
    const [verb, what] = cardHeadline(card);
    const box = document.createElement('div');
    box.className = 'mcard-buffs';
    box.appendChild(makeRichEl('span', 'mcard-verb', verb));
    box.appendChild(makeRichEl('span', 'mcard-what', what));
    return box;
  }

  // tips and rehearsal notes sit under the stage, never over the arena
  const elCoach = document.createElement('div');
  elCoach.className = 'coach';
  canvas.parentElement.after(elCoach);
  const elTip = document.createElement('div');
  elTip.className = 'tip-card';
  elTip.hidden = true;
  elCoach.appendChild(elTip);
  let shownTip = null;
  const elTut = document.createElement('div');
  elTut.className = 'tut-card';
  elTut.hidden = true;
  elCoach.appendChild(elTut);
  let shownTut = '';
  function syncTutorial() {
    const t = modalOpen ? null : sim.tutorial;
    const key = t ? `${t.lessons[t.lesson].id}.${t.step}.${t.count}.${t.wait > 0}.${t.finished}` : '';
    if (key === shownTut) return;
    shownTut = key;
    elTut.hidden = !t;
    if (!t) return;
    elTut.innerHTML = '';
    const button = (parent, label, cls, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.textContent = label;
      b.addEventListener('click', () => { onClick(); canvas.focus({ preventScroll: true }); });
      parent.appendChild(b);
    };
    const row = (cls) => { const d = document.createElement('div'); d.className = cls; elTut.appendChild(d); return d; };
    const lesson = t.lessons[t.lesson];
    if (!lesson.practice) {
      const tabs = row('tut-row');
      t.lessons.forEach((l, i) => button(tabs, l.title, i === t.lesson && !t.finished ? 'accent' : '', () => sim.setLesson(i)));
    }
    const back = sim.drill ? 'NEXT ROOM' : (sim._saved?.props.started ? 'BACK TO YOUR RUN' : '');
    const step = currentStep(t);
    const count = step && step.times > 1 ? `  ${t.count}/${step.times}` : '';
    elTut.appendChild(makeRichEl('div', 'tip-title', t.finished ? 'REHEARSAL COMPLETE' : `${lesson.practice ? `PRACTICE: ${lesson.title}` : `STEP ${t.step + 1} OF ${lesson.steps.length}`}${count}${t.wait > 0 ? '  ✓ NICE' : ''}`));
    elTut.appendChild(makeRichEl('div', 'tip-text', t.finished ? (lesson.practice ? 'You have it.' : 'More combos come from relics during a run. Come back any time with the Tutorial button.') : step.text));
    const actions = row('tut-row');
    if (!t.finished && !lesson.practice) button(actions, 'Skip step', '', () => sim.skipStep());
    button(actions, back || (t.finished ? 'START THE RUN' : 'Skip tutorial'), t.finished ? 'accent' : '', sim.drill ? () => sim.endDrill() : leaveTutorial);
    elTut.classList.toggle('done', t.wait > 0 || t.finished);
  }

  const elShot = document.createElement('div');
  elShot.className = 'shot-card';
  elShot.hidden = true;
  elCoach.appendChild(elShot);
  let shownShot = null;
  function resumeShot() {
    sim.resumeShotIntro();
    canvas.focus({ preventScroll: true });
  }
  function syncShotIntro() {
    const intro = modalOpen ? null : sim.shotIntro;
    if (intro === shownShot) return;
    shownShot = intro;
    elShot.hidden = !intro;
    if (!intro) return;
    elShot.innerHTML = '';
    elShot.style.borderColor = intro.accent;
    const title = makeRichEl('div', 'tip-title', intro.title);
    title.style.color = intro.accent;
    elShot.appendChild(title);
    const row = document.createElement('div');
    row.className = 'shot-options';
    for (const line of intro.options) row.appendChild(makeRichEl('span', line.endsWith('✗') ? 'tip-text off' : 'tip-text', line));
    elShot.appendChild(row);
    elShot.appendChild(makeRichEl('div', 'tip-text', 'You can always dodge.'));
    const go = makeRichEl('button', 'accent', 'GOT IT  [K:Enter]');
    go.type = 'button';
    go.addEventListener('click', resumeShot);
    elShot.appendChild(go);
    elShot.scrollIntoView?.({ block: 'nearest' });
  }
  window.addEventListener('keydown', (e) => {
    if (modalOpen || !sim.shotIntro || (e.code !== 'Enter' && e.code !== 'NumpadEnter')) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) resumeShot();
  }, true);

  function syncTip() {
    const id = sim.tip && !modalOpen && !sim.shotIntro ? sim.tip.id : null;
    if (id === shownTip) return;
    shownTip = id;
    elTip.hidden = !id;
    if (!id) return;
    const tip = FIRST_TIPS[id];
    elTip.innerHTML = '';
    elTip.style.borderColor = tip.accent;
    const title = makeRichEl('div', 'tip-title', tip.title);
    title.style.color = tip.accent;
    elTip.appendChild(title);
    // only describe personas you actually have
    const perks = Object.entries(tip.perks || {}).filter(([pid]) => isPersonaUnlocked(sim.prog, pid)).map(([, line]) => line);
    elTip.appendChild(makeRichEl('div', 'tip-text', [tip.text, ...perks].join(' ')));
  }

  // closing the tab mid-run still files what was played
  window.addEventListener('pagehide', () => { sim.endPractice(); sim.fileRunRecord(); });

  // This run beside the best one on record
  function makeComparison({ run, previous, isBest }) {
    const box = document.createElement('div');
    box.className = 'cast-record compare';
    const cell = (text, cls) => box.appendChild(makeRichEl('span', cls || '', text));
    const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const reached = (r) => (r.win ? 'CLEARED' : `${Math.ceil(r.stage / 6)}-${((r.stage - 1) % 6) + 1}`);
    const banner = !previous ? 'FIRST RUN ON RECORD' : isBest ? 'NEW BEST RUN!' : '';
    ['', 'THIS RUN', previous ? (isBest ? 'OLD BEST' : 'BEST RUN') : ''].forEach((h) => cell(h, 'cast-head'));
    [
      ['REACHED', reached, (r) => r.stage + (r.win ? 1 : 0)],
      ['TIME', (r) => clock(r.time), null],
      ['DAMAGE', (r) => String(r.damage), (r) => r.damage],
      ['PEAK DPS', (r) => String(r.peakDps), (r) => r.peakDps],
      ['MAX COMBO', (r) => String(r.maxCombo), (r) => r.maxCombo],
      ['FOES', (r) => String(r.kills), (r) => r.kills]
    ].forEach(([label, show, score]) => {
      cell(label, 'cast-head');
      // time only counts for or against you once both runs went the distance
      const better = previous && (score ? score(run) > score(previous) : run.win && previous.win && run.time < previous.time);
      cell(show(run), better ? 'compare-up' : '');
      cell(previous ? show(previous) : '', 'compare-old');
    });
    const wrap = document.createElement('div');
    if (banner) wrap.appendChild(makeRichEl('div', 'compare-banner', banner));
    wrap.appendChild(box);
    return wrap;
  }

  // The story, a page at a time; Space moves on, Esc skips to the cast
  let skipStory = null;
  function showStory(intro, beat = 0) {
    modalOpen = true;
    codexOpen = false;
    pauseOpen = false;
    activeModalKind = 'intro';
    resetPanelClasses();
    elModalCards.innerHTML = '';
    elModalActions.innerHTML = '';
    const page = PROLOGUE_BEATS[beat];
    elModalTitle.textContent = page.title;
    elModalSub.textContent = `${beat + 1} / ${PROLOGUE_BEATS.length}`;

    const wrap = document.createElement('div');
    wrap.className = 'story';
    const scene = document.createElement('canvas');
    scene.width = PROLOGUE_W;
    scene.height = PROLOGUE_H;
    scene.className = 'story-scene';
    wrap.appendChild(scene);
    wrap.appendChild(makeRichEl('div', 'story-text', page.text));
    elModalCards.appendChild(wrap);
    const g = scene.getContext('2d');
    const started = performance.now();
    const animate = (now) => {
      if (!scene.isConnected) return;
      drawPrologue(g, beat, Math.max(0, now - started) / 1000, sprites);
      requestAnimationFrame(animate);
    };
    drawPrologue(g, beat, 0, sprites);
    requestAnimationFrame(animate);

    const openedAt = performance.now();
    const done = () => {
      skipStory = null;
      markStorySeen();
      showModal(intro);
    };
    const next = () => {
      if (performance.now() - openedAt < 250) return; // a held key must not flip through the pages
      if (beat + 1 < PROLOGUE_BEATS.length) showStory(intro, beat + 1);
      else done();
    };
    skipStory = done;
    const button = (label, cls, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.textContent = label;
      b.addEventListener('click', onClick);
      elModalActions.appendChild(b);
    };
    button(beat + 1 < PROLOGUE_BEATS.length ? '[Space] NEXT' : '[Space] MEET THEM', 'accent', next);
    button('[Esc] SKIP', '', done);
    activePickHandlers = [next];
    elModal.classList.add('show');
  }

  function openNextDiscovery() {
    if (discoveryQueue.length === 0) return false;
    const entry = discoveryQueue.shift();
    showDiscoveryModal(entry);
    return true;
  }

  function closeModal() {
    modalOpen = false;
    codexOpen = false;
    pauseOpen = false;
    loadoutOpen = false;
    activeModalKind = null;
    activePickHandlers = [];
    resetPanelClasses();
    elModal.classList.remove('show');
    input.clearTransient();
    if (!sim.run.pendingModal && discoveryQueue.length > 0 && sim.isCalm()) {
      openNextDiscovery();
      return;
    }
    syncLegendAndButtons();
    canvas.focus({ preventScroll: true });
  }

  function showDiscoveryModal(entry) {
    if (!entry) return;
    modalOpen = true;
    codexOpen = false;
    pauseOpen = false;
    activeModalKind = 'discovery';
    activePickHandlers = [];
    modalUnlockAt = performance.now() + 350;
    resetPanelClasses();
    if (elModalPanel) elModalPanel.classList.add('compact');
    elModalCards.innerHTML = '';
    elModalActions.innerHTML = '';

    const accent = entry.accent || '#ffcb47';
    elModalTitle.textContent = '★ NEW COMBO DISCOVERED — PAUSED';
    elModalSub.textContent = 'Added to your Combo Playbill [C].';

    const box = document.createElement('div');
    box.className = 'disc-box';
    box.style.borderColor = accent;

    const diag = drawDiagramCanvas(entry.diagram || entry.id, accent);
    diag.className = 'disc-diagram';
    diag.style.borderColor = accent;
    box.appendChild(diag);

    const nm = document.createElement('div');
    nm.className = 'disc-name';
    nm.style.color = accent;
    nm.textContent = entry.name;
    box.appendChild(nm);

    const formula = makeRichEl('div', 'disc-formula', entry.formula || '');
    box.appendChild(formula);

    const rows = document.createElement('div');
    rows.className = 'disc-rows';

    const howRow = document.createElement('div');
    howRow.className = 'disc-row';
    const howLbl = document.createElement('span');
    howLbl.className = 'disc-label';
    howLbl.textContent = 'HOW';
    const howCopy = makeRichEl('div', 'disc-copy', entry.how || entry.formula || '');
    howRow.appendChild(howLbl);
    howRow.appendChild(howCopy);
    rows.appendChild(howRow);

    const effRow = document.createElement('div');
    effRow.className = 'disc-row';
    const effLbl = document.createElement('span');
    effLbl.className = 'disc-label eff';
    effLbl.textContent = 'EFFECT';
    const effCopy = makeRichEl('div', 'disc-copy', entry.effect || entry.spiel || '');
    effRow.appendChild(effLbl);
    effRow.appendChild(effCopy);
    rows.appendChild(effRow);

    box.appendChild(rows);

    const prefs = document.createElement('div');
    prefs.className = 'disc-prefs';
    const muteBtn = document.createElement('button');
    muteBtn.type = 'button';
    const syncPrefBtns = () => {
      const isMuted = !!(sim.prog && sim.prog.mutedCombos && sim.prog.mutedCombos.has(entry.id));
      const allOff = !!(sim.prog && sim.prog.disableAllTooltips);
      muteBtn.className = 'pref-btn' + (isMuted ? ' active' : '');
      muteBtn.textContent = isMuted ? `Muted: ${entry.name} (click to unmute)` : `Don't show ${entry.name} again`;
      allBtn.className = 'pref-btn' + (allOff ? ' active' : '');
      allBtn.textContent = allOff ? 'All combo popups: OFF (click to enable)' : 'Turn OFF all combo popups';
    };
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    muteBtn.addEventListener('click', () => {
      const cur = !!(sim.prog && sim.prog.mutedCombos && sim.prog.mutedCombos.has(entry.id));
      setComboMuted(sim.prog, entry.id, !cur);
      syncPrefBtns();
    });
    allBtn.addEventListener('click', () => {
      const cur = !!(sim.prog && sim.prog.disableAllTooltips);
      setDisableAllTooltips(sim.prog, !cur);
      if (!cur) discoveryQueue = [];
      syncPrefBtns();
    });
    syncPrefBtns();
    prefs.appendChild(muteBtn);
    prefs.appendChild(allBtn);
    box.appendChild(prefs);

    if (discoveryQueue.length > 0) {
      const note = document.createElement('div');
      note.className = 'disc-note';
      note.textContent = `+${discoveryQueue.length} more combo${discoveryQueue.length > 1 ? 's' : ''} queued`;
      box.appendChild(note);
    }

    elModalCards.appendChild(box);

    const okBtn = document.createElement('button');
    okBtn.type = 'button';
    okBtn.className = 'accent';
    okBtn.style.cssText = 'padding:10px 20px;font-size:12.5px;';
    okBtn.textContent = discoveryQueue.length > 0 ? '[Space / Enter / Esc] NEXT COMBO' : '[Space / Enter / Esc] GOT IT — RESUME';
    const dismiss = () => {
      if (performance.now() < modalUnlockAt) return;
      if (discoveryQueue.length > 0) openNextDiscovery();
      else closeModal();
    };
    okBtn.addEventListener('click', dismiss);
    activePickHandlers.push(dismiss);
    elModalActions.appendChild(okBtn);

    elModal.classList.add('show');
    syncLegendAndButtons();
  }

  function queueDiscovery(entry) {
    if (!entry) return;
    discoveryQueue.push(entry);
    if (!modalOpen && sim.isCalm()) openNextDiscovery();
  }

  function showPauseModal() {
    modalOpen = true;
    codexOpen = false;
    pauseOpen = true;
    returnToPause = false;
    activeModalKind = 'pause';
    activePickHandlers = [];
    resetPanelClasses();
    if (elModalPanel) elModalPanel.classList.add('compact');
    elModalCards.innerHTML = '';
    elModalActions.innerHTML = '';

    elModalTitle.textContent = 'GAME PAUSED';
    elModalSub.textContent = `${sim.getRoomLabel()} · ${sim.run.kills || 0} slain · ${sim.time.toFixed(1)}s`;

    const grid = document.createElement('div');
    grid.className = 'pause-grid';
    const controls = [
      ['[K:WASD]', 'Move'],
      ['[K:LMB]', 'Primary Attack'],
      ['[K:RMB]', 'Spell 1 (Setup)'],
      ['[K:Q]', 'Spell 2 (Special)'],
      ['[K:E]', 'Spell 3 (Signature)'],
      ['[K:R]', 'Encore Overdrive (100)'],
      ['[K:F] / [K:1][K:2][K:3]', 'Shift Persona'],
      ['[K:Space]', 'Tap to hop, hold to dash. Wall-Kick (X1.3/X1.6)'],
      ['[K:Shift]', 'Parry'],
      ['[K:C] / [K:Esc]', 'Playbill / Pause'],
      ['[K:I]', 'Loadout & Run Stats']
    ];
    controls.forEach(([keys, act]) => {
      const row = document.createElement('div');
      row.className = 'pause-row';
      row.appendChild(makeRichEl('span', '', keys));
      const lbl = document.createElement('span');
      lbl.className = 'pause-act';
      lbl.textContent = act;
      row.appendChild(lbl);
      grid.appendChild(row);
    });
    elModalCards.appendChild(grid);

    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.className = 'accent';
    resumeBtn.style.cssText = 'padding:9px 18px;font-size:12px;';
    resumeBtn.textContent = '[Esc] RESUME';
    resumeBtn.addEventListener('click', closeModal);

    const codexBtn = document.createElement('button');
    codexBtn.type = 'button';
    codexBtn.style.cssText = 'padding:9px 16px;font-size:12px;';
    codexBtn.textContent = '[C] COMBO PLAYBILL';
    codexBtn.addEventListener('click', () => {
      returnToPause = true;
      showCodexModal(activeCodexFilter);
    });

    const restartBtn = document.createElement('button');
    restartBtn.type = 'button';
    restartBtn.style.cssText = 'padding:9px 16px;font-size:12px;';
    restartBtn.textContent = 'RESTART RUN';
    restartBtn.addEventListener('click', () => {
      discoveryQueue = [];
      returnToPause = false;
      sim.reset();
      syncLegendAndButtons();
      syncRelicBar();
    });

    const popToggleBtn = document.createElement('button');
    popToggleBtn.type = 'button';
    popToggleBtn.className = 'pref-btn' + (sim.prog && sim.prog.disableAllTooltips ? ' active' : '');
    popToggleBtn.textContent = sim.prog && sim.prog.disableAllTooltips ? 'Combo Popups: OFF' : 'Combo Popups: ON';
    popToggleBtn.addEventListener('click', () => {
      const nextOff = !(sim.prog && sim.prog.disableAllTooltips);
      setDisableAllTooltips(sim.prog, nextOff);
      if (nextOff) discoveryQueue = [];
      showPauseModal();
    });

    const resetMemBtn = document.createElement('button');
    resetMemBtn.type = 'button';
    resetMemBtn.className = 'pref-btn';
    resetMemBtn.textContent = 'Reset Combo Memory';
    resetMemBtn.addEventListener('click', () => {
      resetComboMemory(sim.prog);
      discoveryQueue = [];
      resetMemBtn.textContent = 'Memory Reset!';
      popToggleBtn.className = 'pref-btn';
      popToggleBtn.textContent = 'Combo Popups: ON';
    });

    const loadoutBtn = document.createElement('button');
    loadoutBtn.type = 'button';
    loadoutBtn.style.cssText = 'padding:9px 16px;font-size:12px;';
    loadoutBtn.textContent = '[I] LOADOUT & STATS';
    loadoutBtn.addEventListener('click', toggleLoadout);

    activePickHandlers.push(closeModal);
    elModalActions.appendChild(resumeBtn);
    elModalActions.appendChild(loadoutBtn);
    elModalActions.appendChild(codexBtn);
    elModalActions.appendChild(restartBtn);
    const tutorialBtn = document.createElement('button');
    tutorialBtn.type = 'button';
    tutorialBtn.style.cssText = 'padding:9px 16px;font-size:12px;';
    tutorialBtn.textContent = 'TUTORIAL';
    tutorialBtn.addEventListener('click', () => startTutorial());
    elModalActions.appendChild(tutorialBtn);
    elModalActions.appendChild(popToggleBtn);
    elModalActions.appendChild(resetMemBtn);

    elModal.classList.add('show');
    syncLegendAndButtons();
  }

  // Loadout: current kit, relics and live run stats. Opening it pauses; closing returns where you were.
  function showLoadoutModal() {
    modalOpen = true;
    loadoutOpen = true;
    pauseOpen = false;
    codexOpen = false;
    activeModalKind = 'loadout';
    activePickHandlers = [];
    resetPanelClasses();
    if (elModalPanel) elModalPanel.classList.add('loadout-panel');
    elModalCards.innerHTML = '';
    elModalActions.innerHTML = '';

    const run = sim.run;
    const prog = sim.prog;
    const p = sim.player;
    elModalTitle.textContent = 'LOADOUT';
    elModalSub.textContent = `${sim.getRoomLabel()} · game paused`;

    const wrap = document.createElement('div');
    wrap.className = 'run-summary';
    const section = (title) => wrap.appendChild(makeRichEl('div', 'sum-section-title', title));

    section('ALL-TIME');
    wrap.appendChild(makeCastRecord());

    if (run.tunes?.length) {
      section('TUNE-UPS');
      for (const t of TUNES.filter((x) => run.tunes.includes(x.id))) wrap.appendChild(makeRichEl('div', 'mcard-desc', `${t.name}: ${t.desc}`));
    }

    section('RUN STATS');
    const stats = document.createElement('div');
    stats.className = 'sum-stats';
    [
      ['RUNS / WINS', `${loadRecord().runs} / ${loadRecord().wins}`],
      ['HEARTS', `${Math.max(0, p.hp)} / ${p.maxHp}`],
      ['ENCORE', isSlotUnlocked(prog, 'r') ? `${Math.floor(p.encore)} / ${p.maxEncore}` : 'LOCKED'],
      ['TIME', `${sim.time.toFixed(1)}s`],
      ['FOES SLAIN', String(run.kills || 0)],
      ['DAMAGE DEALT', String(run.dmgDealt || 0)],
      ['MAX COMBO', String(run.maxCombo || 0)],
      ['BEST PHRASE', String(run.bestPhrase || 0)],
      ['PEAK DPS', String(Math.round(run.peakDps || 0))],
      ['PARRIES / KICKS', `${run.counters || 0} / ${run.wallKicks || 0}`]
    ].forEach(([label, val]) => {
      const box = document.createElement('div');
      box.className = 'sum-stat';
      box.appendChild(makeRichEl('span', 'sum-label', label));
      box.appendChild(makeRichEl('span', 'sum-val', val));
      stats.appendChild(box);
    });
    wrap.appendChild(stats);
    wrap.appendChild(makeRunSplit());

    section('CAST');
    const cast = document.createElement('div');
    cast.className = 'loadout-grid';
    PERSONA_ORDER.forEach((pid) => {
      const per = PERSONAS[pid];
      const open = isPersonaUnlocked(prog, pid);
      const card = document.createElement('div');
      card.className = 'loadout-card' + (open ? '' : ' locked');
      if (open) card.style.borderColor = per.accent;
      const head = document.createElement('div');
      head.className = 'loadout-head';
      if (open) head.appendChild(drawPersonaPortraitCanvas(pid, 'loadout-portrait', 'idle'));
      const nm = makeRichEl('span', 'loadout-name', `[K:${PERSONA_ORDER.indexOf(pid) + 1}] ${open ? per.name : '???'}`);
      if (open) nm.style.color = per.accent;
      head.appendChild(nm);
      card.appendChild(head);
      if (open) {
        [
          ['LMB', per.primary.name, true],
          ['RMB', per.spells.q.name, isSlotUnlocked(prog, 'q')],
          ['Q', per.spells.w.name, isSlotUnlocked(prog, 'w', pid)],
          ['E', per.spells.e.name, isSlotUnlocked(prog, 'e', pid)],
          ['R', per.spells.r.name, isSlotUnlocked(prog, 'r')]
        ].forEach(([key, name, has]) => {
          const num = PERSONA_ORDER.indexOf(pid) + 1;
          const row = makeRichEl('div', 'loadout-move' + (has ? '' : ' locked'), `[${num}:${per.name}] [K:${key}] ${has ? name : 'Locked'}`);
          card.appendChild(row);
        });
        card.appendChild(makeRichEl('div', 'loadout-move', per.primary.style));
      } else {
        card.appendChild(makeRichEl('div', 'loadout-move locked', 'Empty seat. Someone will take it.'));
      }
      cast.appendChild(card);
    });
    wrap.appendChild(cast);
    wrap.appendChild(makeRichEl('div', 'loadout-move' + (isCounterUnlocked(prog) ? '' : ' locked'),
      isCounterUnlocked(prog) ? '[K:Shift] Parry · [K:Space] Dash & Wall-Kick' : '[K:Space] Dash & Wall-Kick · Parry locked'));

    section('RELICS');
    const relics = document.createElement('div');
    relics.className = 'loadout-grid';
    for (const slotKey of ALL_SLOTS) {
      const entry = run.relics.slots[slotKey];
      const def = entry ? RELICS[entry.id] : null;
      const card = document.createElement('div');
      card.className = 'loadout-card' + (def ? '' : ' locked');
      if (def) card.style.borderColor = def.accent;
      const slotLabel = (PAIR_META[slotKey] && PAIR_META[slotKey].label) || slotKey.toUpperCase();
      card.appendChild(makeRichEl('div', 'sum-label', def && def.desc2 ? `${slotLabel} · Lv.${entry.level}` : slotLabel));
      if (def) {
        const nm = makeRichEl('div', 'loadout-name', def.name);
        nm.style.color = def.accent;
        card.appendChild(nm);
        card.appendChild(drawDiagramCanvas(def.diagram || entry.id, def.accent));
        card.appendChild(makeRichEl('div', 'loadout-desc', def.desc1));
        if (def.desc2) {
          const active = entry.level >= 2;
          card.appendChild(makeRichEl('div', 'loadout-desc' + (active ? '' : ' locked'), `${active ? 'Lv.2' : 'Next, Lv.2'}: ${def.desc2}`));
        }
      } else {
        card.appendChild(makeRichEl('div', 'loadout-move locked', 'Empty'));
      }
      relics.appendChild(card);
    }
    wrap.appendChild(relics);
    section('COMBOS YOU CAN USE');
    const learned = document.createElement('div');
    learned.className = 'sum-combos';
    for (const id of COMBO_ORDER) {
      if (id === 'counter' || !sim.hasComboUnlocked(id)) continue;
      const entry = COMBO_CODEX[id];
      if (!entry.personas.every((pid) => isPersonaUnlocked(sim.prog, pid))) continue;
      const pill = makeRichEl('span', 'sum-combo-pill', `${entry.name}: ${entry.formula}`);
      pill.style.borderColor = entry.accent || '#ffcb47';
      learned.appendChild(pill);
    }
    wrap.appendChild(learned);
    if (run.criticCurse) {
      wrap.appendChild(makeRichEl('div', 'sum-relic critic-dare', "CRITIC'S DARE: +1 foe per Act 2 scene"));
    }

    section('COMBOS THIS RUN');
    const combos = document.createElement('div');
    combos.className = 'sum-combos';
    const counts = run.comboCounts || {};
    const used = Object.keys(counts).filter((k) => COMBO_CODEX[k] && counts[k] > 0).sort((a, b) => counts[b] - counts[a]);
    used.forEach((id) => {
      const pill = makeRichEl('span', 'sum-combo-pill', `${COMBO_CODEX[id].name} ×${counts[id]}`);
      pill.style.borderColor = pill.style.color = COMBO_CODEX[id].accent || '#ffcb47';
      combos.appendChild(pill);
    });
    if (used.length === 0) combos.appendChild(makeRichEl('span', 'sum-combo-pill', 'None yet'));
    wrap.appendChild(combos);
    elModalCards.appendChild(wrap);

    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'accent';
    back.style.cssText = 'padding:9px 18px;font-size:12px;';
    back.textContent = '[I] / [Esc] BACK';
    back.addEventListener('click', closeLoadout);
    elModalActions.appendChild(back);

    elModal.classList.add('show');
    if (elModalPanel) elModalPanel.scrollTop = 0;
    syncLegendAndButtons();
  }

  function closeLoadout() {
    loadoutOpen = false;
    if (returnToPause) showPauseModal();
    else if (sim.run.pendingModal) showModal(sim.run.pendingModal);
    else closeModal();
  }

  function toggleLoadout() {
    if (loadoutOpen) { closeLoadout(); return; }
    if (activeModalKind === 'discovery' || activeModalKind === 'end') return;
    if (sim.dyingTimer > 0 || sim.dead || sim.bossVictory) return;
    returnToPause = pauseOpen || (codexOpen && returnToPause);
    showLoadoutModal();
  }

  function togglePause() {
    if (loadoutOpen) { closeLoadout(); return; }
    if (pauseOpen) {
      closeModal();
      return;
    }
    if (codexOpen) {
      if (returnToPause) showPauseModal();
      else closeModal();
      return;
    }
    if (activeModalKind === 'discovery') {
      if (performance.now() < modalUnlockAt) return;
      if (discoveryQueue.length > 0) openNextDiscovery();
      else closeModal();
      return;
    }
    if (modalOpen) return;
    if (sim.dyingTimer > 0) return;
    if (sim.dead || sim.bossVictory) return;
    showPauseModal();
  }

  function matchesCodexFilter(entry, discoveredSet, filter) {
    if (filter === 'all') return true;
    if (filter === 'core') return entry.tier === 'core';
    if (filter === 'relic') return entry.tier === 'relic';
    if (filter === 'found') return discoveredSet.has(entry.id);
    if (filter === 'snip' || filter === 'rig' || filter === 'von') {
      return Array.isArray(entry.personas) && entry.personas.includes(filter);
    }
    return true;
  }

  function showCodexModal(filter = activeCodexFilter) {
    activeCodexFilter = filter;
    modalOpen = true;
    codexOpen = true;
    pauseOpen = false;
    activeModalKind = 'codex';
    activePickHandlers = [];
    resetPanelClasses();
    if (elModalPanel) elModalPanel.classList.add('playbill-panel');
    elModalCards.innerHTML = '';
    elModalActions.innerHTML = '';

    const discoveredSet = (sim.prog && sim.prog.discovered) || new Set();
    let discoveredCount = 0;
    for (let i = 0; i < COMBO_ORDER.length; i++) {
      if (discoveredSet.has(COMBO_ORDER[i])) discoveredCount++;
    }

    elModalTitle.textContent = 'COMBO PLAYBILL';
    elModalSub.textContent = `${discoveredCount} / ${COMBO_ORDER.length} combos landed so far · Scroll to browse · [C] or [Esc] to close.`;

    const filterDefs = [
      { id: 'all', label: 'ALL' },
      { id: 'core', label: 'CORE' },
      { id: 'relic', label: 'RELIC' },
      { id: 'snip', label: '1: SNIP' },
      { id: 'rig', label: '2: RIG' },
      { id: 'von', label: '3: VON' },
      { id: 'found', label: 'FOUND' }
    ];

    const filterBar = document.createElement('div');
    filterBar.className = 'codex-filters';
    filterDefs.forEach((f) => {
      const count = COMBO_ORDER.filter((id) => COMBO_CODEX[id] && matchesCodexFilter(COMBO_CODEX[id], discoveredSet, f.id)).length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cfilter' + (f.id === activeCodexFilter ? ' active' : '');
      btn.textContent = `${f.label} (${count})`;
      btn.addEventListener('click', () => showCodexModal(f.id));
      filterBar.appendChild(btn);
    });
    const toolbar = document.createElement('div');
    toolbar.className = 'codex-toolbar';
    toolbar.appendChild(filterBar);

    const memControls = document.createElement('div');
    memControls.className = 'codex-mem';
    const globalPopBtn = document.createElement('button');
    globalPopBtn.type = 'button';
    const allOff = !!(sim.prog && sim.prog.disableAllTooltips);
    globalPopBtn.className = 'pref-btn' + (allOff ? ' active' : '');
    globalPopBtn.textContent = allOff ? 'Popups: OFF' : 'Popups: ON';
    globalPopBtn.addEventListener('click', () => {
      const nextOff = !(sim.prog && sim.prog.disableAllTooltips);
      setDisableAllTooltips(sim.prog, nextOff);
      if (nextOff) discoveryQueue = [];
      showCodexModal(activeCodexFilter);
    });
    const resetAllBtn = document.createElement('button');
    resetAllBtn.type = 'button';
    resetAllBtn.className = 'pref-btn';
    resetAllBtn.textContent = 'Reset All Memory';
    resetAllBtn.addEventListener('click', () => {
      resetComboMemory(sim.prog);
      discoveryQueue = [];
      showCodexModal(activeCodexFilter);
    });
    memControls.appendChild(globalPopBtn);
    memControls.appendChild(resetAllBtn);
    toolbar.appendChild(memControls);
    elModalCards.appendChild(toolbar);

    const scroller = document.createElement('div');
    scroller.className = 'codex-scroll';
    const grid = document.createElement('div');
    grid.className = 'codex-grid';

    const items = COMBO_ORDER
      .map((id) => COMBO_CODEX[id])
      .filter((entry) => entry && matchesCodexFilter(entry, discoveredSet, activeCodexFilter));

    if (items.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'codex-empty';
      empty.textContent = 'No combos match this filter yet — keep experimenting!';
      grid.appendChild(empty);
    }

    items.forEach((entry) => {
      const id = entry.id;
      const discovered = discoveredSet.has(id);
      const lockedPersonas = (entry.personas || []).filter((pid) => !isPersonaUnlocked(sim.prog, pid));
      const hasPersonas = id === 'counter'
        ? isCounterUnlocked(sim.prog)
        : lockedPersonas.length === 0;
      const unlocked = sim.hasComboUnlocked(id);

      const card = document.createElement('div');
      card.className = 'codex-card' + (discovered ? '' : ' undiscovered');
      if (discovered && entry.accent) card.style.borderColor = entry.accent;

      const head = document.createElement('div');
      head.className = 'codex-card-head';
      const title = document.createElement('div');
      title.className = 'codex-card-title';
      if (discovered && entry.accent) title.style.color = entry.accent;
      title.textContent = discovered ? entry.name : '???';
      head.appendChild(title);

      const tools = document.createElement('div');
      tools.className = 'codex-card-tools';
      const usedCount = (sim.prog && sim.prog.lifetimeCounts && sim.prog.lifetimeCounts[id]) || 0;
      if (usedCount > 0) {
        const usedPill = document.createElement('span');
        usedPill.className = 'codex-used';
        usedPill.textContent = `USED ${usedCount}×`;
        tools.appendChild(usedPill);
      }
      const isMuted = !!(sim.prog && sim.prog.mutedCombos && sim.prog.mutedCombos.has(id));
      const cpopBtn = document.createElement('button');
      cpopBtn.type = 'button';
      cpopBtn.className = 'cpop-btn' + (isMuted ? ' muted' : '');
      cpopBtn.textContent = isMuted ? 'Popup: OFF' : 'Popup: ON';
      cpopBtn.addEventListener('click', () => {
        setComboMuted(sim.prog, id, !isMuted);
        showCodexModal(activeCodexFilter);
      });
      tools.appendChild(cpopBtn);

      const status = document.createElement('span');
      status.className = 'mcard-tag' + (discovered ? ' unlock' : '');
      if (discovered) status.textContent = entry.tier === 'core' ? 'CORE · FOUND' : 'RELIC · FOUND';
      else if (!hasPersonas) status.textContent = 'LOCKED';
      else if (entry.tier === 'relic' && !unlocked) status.textContent = 'NEEDS RELIC';
      else status.textContent = 'UNDISCOVERED';
      tools.appendChild(status);
      head.appendChild(tools);
      card.appendChild(head);

      const body = document.createElement('div');
      body.className = 'codex-card-body';
      const diag = drawDiagramCanvas(entry.diagram || id, discovered ? entry.accent : '#554457');
      diag.className = 'codex-diagram';
      body.appendChild(diag);

      const info = document.createElement('div');
      info.className = 'codex-info';

      if (discovered) {
        info.appendChild(makeRichEl('div', 'codex-card-formula', entry.formula || ''));
        const how = document.createElement('div');
        how.className = 'codex-line';
        const hk = document.createElement('span');
        hk.className = 'codex-k';
        hk.textContent = 'HOW:';
        how.appendChild(hk);
        renderRichText(how, entry.how || '');
        info.appendChild(how);

        const eff = document.createElement('div');
        eff.className = 'codex-line';
        const ek = document.createElement('span');
        ek.className = 'codex-k eff';
        ek.textContent = 'EFFECT:';
        eff.appendChild(ek);
        renderRichText(eff, entry.effect || entry.spiel || '');
        info.appendChild(eff);
      } else {
        const personaHint = id === 'counter'
          ? '[K:Shift] PARRY = ???'
          : `${(entry.personas || []).map((pid) => (PERSONA_LORE[pid] && PERSONA_LORE[pid].token) || pid.toUpperCase()).join(' + ')} = ???`;
        info.appendChild(makeRichEl('div', 'codex-card-formula', personaHint));
        const hint = document.createElement('div');
        hint.className = 'codex-line';
        if (!hasPersonas) {
          if (id === 'counter') renderRichText(hint, 'Clear Scene 1-1 to unlock Parry ([K:Shift]).');
          else {
            const needTokens = lockedPersonas.map((pid) => (PERSONA_LORE[pid] && PERSONA_LORE[pid].token) || pid.toUpperCase()).join(' / ');
            renderRichText(hint, `Defeat Lord Panning (Act 1) to unlock ${needTokens}.`);
          }
        } else if (entry.tier === 'relic' && !unlocked) {
          renderRichText(hint, 'Equip a matching House Rule relic to unlock this combo.');
        } else {
          renderRichText(hint, 'Trigger this combo in combat to record it on the Playbill.');
        }
        info.appendChild(hint);
      }

      body.appendChild(info);
      card.appendChild(body);
      grid.appendChild(card);
    });

    scroller.appendChild(grid);
    elModalCards.appendChild(scroller);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'accent';
    closeBtn.style.cssText = 'padding:9px 18px;font-size:12px;';
    closeBtn.textContent = returnToPause ? '[Esc] Back to Pause' : '[C / Esc] Close Playbill';
    closeBtn.addEventListener('click', () => {
      if (returnToPause) showPauseModal();
      else closeModal();
    });
    elModalActions.appendChild(closeBtn);

    elModal.classList.add('show');
    syncLegendAndButtons();
  }

  function toggleCodex() {
    if (codexOpen) {
      if (returnToPause) showPauseModal();
      else closeModal();
      return;
    }
    if (pauseOpen) {
      returnToPause = true;
      showCodexModal(activeCodexFilter);
      return;
    }
    if (modalOpen) return;
    returnToPause = false;
    showCodexModal(activeCodexFilter);
  }

  function showModal(modal) {
    if (!modal) {
      closeModal();
      syncRelicBar();
      return;
    }
    if (modal.kind === 'intro' && !storySeen()) {
      showStory(modal);
      return;
    }
    if (modal.kind === 'codex') {
      showCodexModal(activeCodexFilter);
      return;
    }
    modalOpen = true;
    codexOpen = false;
    pauseOpen = false;
    activeModalKind = modal.kind;
    activePickHandlers = [];
    resetPanelClasses();
    if (elModalPanel && (modal.compact && modal.kind !== 'intro')) {
      elModalPanel.classList.add('compact');
    }
    elModalCards.innerHTML = '';
    elModalActions.innerHTML = '';

    if (modal.kind === 'practice') {
      const entry = COMBO_CODEX[modal.combo];
      elModalTitle.textContent = `NEW COMBO: ${entry.name}`;
      elModalSub.textContent = 'Try it on dummies first? They drop in right here.';
      const how = makeRichEl('div', 'intro-goal', entry.formula);
      how.style.gridColumn = '1 / -1';
      elModalCards.appendChild(how);
      const offer = (label, cls, onClick) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = cls;
        b.style.cssText = 'padding:10px 20px;font-size:12.5px;';
        b.textContent = label;
        b.addEventListener('click', onClick);
        activePickHandlers.push(onClick);
        elModalActions.appendChild(b);
      };
      offer('[Space] KEEP GOING', 'accent', () => sim.dismissPractice());
      offer('[2] PRACTISE IT', '', () => { sim.beginDrill(comboLesson(modal.combo, entry.name, entry.how)); canvas.focus({ preventScroll: true }); });
      elModal.classList.add('show');
    } else if (modal.kind === 'intro') {
      elModalTitle.textContent = modal.title || 'PARAPHRENIA — OPENING NIGHT';
      const record = loadRecord();
      elModalSub.textContent = `${modal.sub || 'ACT I · THE UNDERSTUDY'}${record.runs ? ` · ${recordLine(record)} SO FAR` : ''}`;

      const wrap = document.createElement('div');
      wrap.style.gridColumn = '1 / -1';

      // seat order, matching the HUD tabs
      const cast = document.createElement('div');
      cast.className = 'profile-row';
      PERSONA_ORDER.filter((pid) => (modal.cast || []).includes(pid)).forEach((pid) => cast.appendChild(makeProfileCard(pid)));
      wrap.appendChild(cast);

      wrap.appendChild(makeRichEl('div', 'intro-story', modal.story));
      wrap.appendChild(makeRichEl('div', 'intro-goal', modal.goal));

      // label above a row of key + meaning pairs
      const keyRow = (label, pairs, cls) => {
        if (!pairs || !pairs.length) return;
        const box = document.createElement('div');
        box.className = `intro-keys ${cls}`;
        box.appendChild(makeRichEl('div', 'intro-keys-label', label));
        const row = document.createElement('div');
        row.className = 'intro-keys-row';
        pairs.forEach(([key, what]) => {
          const pair = document.createElement('span');
          pair.appendChild(makeRichEl('b', '', key));
          pair.appendChild(makeRichEl('span', '', what));
          row.appendChild(pair);
        });
        box.appendChild(row);
        wrap.appendChild(box);
      };
      keyRow('CONTROLS', modal.controls, 'controls');
      keyRow('UNLOCKS', modal.unlocks, 'unlocks');
      elModalCards.appendChild(wrap);

      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'accent';
      startBtn.style.cssText = 'padding:10px 20px;font-size:12.5px;';
      startBtn.textContent = modal.cta || '[Space / Enter] STEP ONTO STAGE';
      const startGame = () => {
        sim.dismissIntroModal();
        syncLegendAndButtons();
        syncRelicBar();
      };
      startBtn.addEventListener('click', () => { markRehearsed(); startGame(); });
      // first visit: rehearsal is the offer, the stage is the skip
      const learn = document.createElement('button');
      learn.type = 'button';
      learn.style.cssText = 'padding:10px 20px;font-size:12.5px;';
      learn.addEventListener('click', () => startTutorial());
      if (rehearsed()) {
        learn.textContent = 'TUTORIAL';
        activePickHandlers.push(startGame);
        elModalActions.appendChild(startBtn);
        elModalActions.appendChild(learn);
      } else {
        learn.textContent = '[Space / Enter] LEARN THE ROPES (2 MIN)';
        learn.className = 'accent';
        startBtn.className = '';
        startBtn.textContent = 'SKIP, START THE RUN';
        activePickHandlers.push(() => startTutorial());
        elModalActions.appendChild(learn);
        elModalActions.appendChild(startBtn);
      }
      const replay = document.createElement('button');
      replay.type = 'button';
      replay.textContent = 'REPLAY STORY';
      replay.addEventListener('click', () => showStory(modal));
      elModalActions.appendChild(replay);
    } else if (modal.kind === 'relic' || modal.kind === 'footwork' || modal.kind === 'bridge') {
      const isFootwork = modal.kind === 'footwork';
      const isBridge = modal.kind === 'bridge';
      const pickRange = modal.choices.length <= 1 ? '1' : `1-${modal.choices.length}`;
      elModalTitle.textContent = modal.title || (isBridge ? 'CHOOSE A BRIDGE RELIC' : (isFootwork ? 'CHOOSE FOOTWORK' : 'CHOOSE A HOUSE RULE'));
      elModalSub.textContent = modal.sub || (isBridge
        ? `5th Bridge Slot: links cross-persona payoffs. Click or press ${pickRange}.`
        : (isFootwork
          ? `4th Movement Slot (max Lv.2). Click or press ${pickRange}.`
          : `A new combo, spell or relic. Click or press ${pickRange}.`));
      renderBonusUnlockRibbon(elModalCards, modal.bonusUnlock);
      modal.choices.forEach((choice, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mcard';
        btn.style.borderColor = choice.def.accent;
        btn.appendChild(makeHeadline(choice));

        const head = document.createElement('div');
        head.className = 'mcard-head';
        const nm = document.createElement('div');
        nm.className = 'mcard-name';
        nm.textContent = choice.def.name;
        const pill = document.createElement('span');
        pill.className = 'mcard-pill';
        const slotKey = choice.pair || choice.slot || (isBridge ? 'bridge' : (isFootwork ? 'footwork' : 'snip_von'));
        const slotLabel = (PAIR_META[slotKey] && PAIR_META[slotKey].label) || slotKey.toUpperCase();
        pill.textContent = choice.isRecast
          ? 'RECAST LV.' + choice.level
          : (choice.isBridge
            ? 'BRIDGE RELIC'
            : (choice.isUpgrade ? 'LV.2 UPGRADE' : slotLabel));
        head.appendChild(nm);
        head.appendChild(pill);
        btn.appendChild(head);

        btn.appendChild(drawDiagramCanvas(choice.def.diagram || choice.id, choice.def.accent));

        const rawDesc = (choice.isUpgrade || (choice.isRecast && choice.level >= 2))
          ? (choice.def.desc2 || choice.def.desc1)
          : choice.def.desc1;
        btn.appendChild(makeRichEl('div', 'mcard-desc', rawDesc));

        const keyHint = document.createElement('div');
        keyHint.className = 'mcard-key';
        keyHint.textContent = `[${idx + 1}] Select`;
        btn.appendChild(keyHint);

        const pick = () => {
          sim.chooseRelic(choice.id, { recast: !!choice.isRecast });
          syncRelicBar();
        };
        btn.addEventListener('click', pick);
        activePickHandlers.push(pick);
        elModalCards.appendChild(btn);
      });
    } else if (modal.kind === 'unlock' || modal.kind === 'hijack') {
      const isHijack = modal.kind === 'hijack';
      modalUnlockAt = performance.now() + 350;
      elModalTitle.textContent = modal.title || (isHijack ? 'HIJACK! NEW PERSONA JOINS' : 'NEW KIT UNLOCKED');
      elModalSub.innerHTML = '';
      renderRichText(elModalSub, modal.sub || '');

      if (isHijack) {
        const solo = makeProfileCard(modal.personaId || 'snip', modal.quote || 'MOVE OVER.');
        solo.style.gridColumn = '1 / -1';
        elModalCards.appendChild(solo);
      }

      (isHijack ? [] : modal.items || []).forEach((item) => {
        const card = document.createElement('div');
        card.className = 'mcard';
        card.style.borderColor = item.accent || '#ffcb47';
        card.style.cursor = 'default';

        const head = document.createElement('div');
        head.className = 'mcard-head';
        const nm = makeRichEl('div', 'mcard-name', item.name || '');
        nm.style.color = item.accent || '#ffcb47';
        head.appendChild(nm);
        card.appendChild(head);

        card.appendChild(drawDiagramCanvas(item.diagram || item.name, item.accent || '#ffcb47'));
        card.appendChild(makeRichEl('div', 'mcard-desc', item.desc || ''));
        elModalCards.appendChild(card);
      });

      const contBtn = document.createElement('button');
      contBtn.type = 'button';
      contBtn.className = 'accent';
      contBtn.style.cssText = 'padding:10px 20px;font-size:12.5px;';
      contBtn.textContent = isHijack ? '[Space / Enter] TAKE THE STAGE' : '[Space / Enter] CONTINUE';
      const goNext = () => {
        if (performance.now() < modalUnlockAt) return;
        sim.continueUnlockModal();
        syncLegendAndButtons();
        syncRelicBar();
      };
      contBtn.addEventListener('click', goNext);
      activePickHandlers.push(goNext);
      elModalActions.appendChild(contBtn);
    } else if (modal.kind === 'primer') {
      modalUnlockAt = performance.now() + 500;
      elModalTitle.textContent = 'READ THE SHOTS';
      elModalSub.textContent = 'Can you use it on this colour? Characters mean their left click (SNIP: charged for violet and orange).';
      const table = document.createElement('div');
      table.style.cssText = 'grid-column:1/-1;display:grid;grid-template-columns:auto repeat(5,1fr);gap:6px;align-items:stretch;font-size:13.5px;';
      const cell = (text, css = '') => {
        const d = document.createElement('div');
        d.textContent = text;
        d.style.cssText = `display:flex;align-items:center;justify-content:center;padding:9px 8px;text-align:center;font-weight:700;${css}`;
        table.appendChild(d);
      };
      const head = 'font-size:12px;letter-spacing:1px;border-bottom:1px solid #6b183c;';
      cell('SHOT', head + 'color:#9c8899;');
      cell('DASH [Space]', head + 'color:#d8c3d8;');
      cell('PARRY [Shift]', head + 'color:#d8c3d8;');
      for (const id of ['snip', 'rig', 'von']) cell(PERSONAS[id].name, head + `color:${({ snip: '#ff3d9a', rig: '#5ee0a8', von: '#dfa43a' })[id]};`);
      // [words, tone]: y works, n does nothing, x punishes you
      const tone = { y: 'color:#5ee0a8;background:rgba(94,224,168,0.12);', n: 'color:#6f6275;', x: 'color:#ff8f7d;background:rgba(232,67,46,0.14);' };
      const no = ['NO', 'n'];
      for (const [col, name, ...cells] of [
        ['#e8432e', 'RED', ['NO', 'x'], ['NO: LOCKS IT', 'x'], no, no, no],
        ['#a855f7', 'VIOLET', ['NO', 'x'], ['YES: SENDS BACK', 'y'], ['YES: CHARGED', 'y'], no, no],
        ['#fff6e5', 'WHITE', ['YES', 'y'], no, ['YES: BREAKS', 'y'], ['YES: BREAKS', 'y'], ['YES: BREAKS', 'y']],
        ['#ff9d2e', 'ORANGE', ['YES', 'y'], ['NO: LOCKS IT', 'x'], ['YES: EXPLODES', 'x'], no, ['YES: EXPLODES', 'x']]
      ]) {
        cell(`● ${name}`, `justify-content:flex-start;color:${col};`);
        for (const [text, t] of cells) cell(text, tone[t]);
      }
      elModalCards.appendChild(table);
      const go = document.createElement('button');
      go.type = 'button';
      go.style.cssText = 'padding:10px 20px;font-size:13px;';
      go.textContent = '[SPACE / ENTER] BEGIN';
      const begin = () => {
        if (performance.now() < modalUnlockAt) return;
        sim.dismissPrimer();
        syncLegendAndButtons();
      };
      go.addEventListener('click', begin);
      activePickHandlers.push(begin);
      elModalActions.appendChild(go);
    } else if (modal.kind === 'tune') {
      modalUnlockAt = performance.now() + 300;
      if (elModalPanel) elModalPanel.classList.add('intermission-panel');
      elModalTitle.textContent = 'TUNE UP';
      elModalSub.textContent = `Sharpen your left click. Pick ${modal.left} more.`;
      modal.options.forEach((t, idx) => {
        const per = Object.values(PERSONAS).find((q) => q.id === t.who);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mcard deal-card';
        btn.style.borderColor = per.accent;
        const head = document.createElement('div');
        head.className = 'mcard-head';
        const nm = document.createElement('div');
        nm.className = 'mcard-name';
        nm.textContent = t.name;
        const pill = document.createElement('span');
        pill.className = 'mcard-pill';
        pill.style.color = per.accent;
        pill.textContent = t.who.toUpperCase();
        head.appendChild(nm);
        head.appendChild(pill);
        btn.appendChild(head);
        btn.appendChild(makeRichEl('div', 'mcard-desc', t.desc));
        const key = document.createElement('div');
        key.className = 'mcard-key';
        key.textContent = `[${idx + 1}]`;
        btn.appendChild(key);
        const pick = () => {
          if (performance.now() < modalUnlockAt) return;
          sim.chooseTune(idx);
          syncLegendAndButtons();
          syncRelicBar();
        };
        btn.addEventListener('click', pick);
        activePickHandlers.push(pick);
        elModalCards.appendChild(btn);
      });
    } else if (modal.kind === 'intermission') {
      modalUnlockAt = performance.now() + 300;
      if (elModalPanel) elModalPanel.classList.add('intermission-panel');
      elModalTitle.textContent = modal.title || 'GREEN ROOM INTERMISSION';
      elModalSub.textContent = modal.sub || 'Choose one deal before the next curtain rises.';
      renderBonusUnlockRibbon(elModalCards, modal.bonusUnlock);

      if (modal.hijack) {
        const hj = modal.hijack;
        const solo = makeProfileCard(hj.personaId || 'snip', hj.quote || 'MOVE OVER.');
        solo.style.gridColumn = '1 / -1';
        elModalCards.appendChild(solo);
      }

      (modal.deals || []).forEach((deal, idx) => {
        const isCurse = !!deal.curse;
        const accent = deal.accent || (isCurse ? '#e8432e' : '#ffcb47');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mcard deal-card' + (isCurse ? ' curse' : '');
        if (!isCurse) btn.style.borderColor = accent;

        const head = document.createElement('div');
        head.className = 'mcard-head';
        const nm = document.createElement('div');
        nm.className = 'mcard-name';
        nm.style.color = isCurse ? '#ff8f7d' : '#fff6e5';
        nm.textContent = deal.title || `Deal ${idx + 1}`;
        const pill = document.createElement('span');
        pill.className = 'mcard-pill' + (isCurse ? ' curse' : '');
        pill.textContent = deal.tag || (isCurse ? "CRITIC'S DARE" : 'DEAL');
        head.appendChild(nm);
        head.appendChild(pill);
        btn.appendChild(head);

        btn.appendChild(drawDiagramCanvas(deal.diagram || deal.id || (isCurse ? 'critic_dare' : 'boost'), accent));

        const chips = document.createElement('div');
        chips.className = 'deal-chips';
        if (deal.healAmount > 0) {
          const ch = document.createElement('span');
          ch.className = 'deal-chip heal';
          ch.textContent = `+${deal.healAmount} ${deal.healAmount === 1 ? 'HEART' : 'HEARTS'}`;
          chips.appendChild(ch);
        }
        if (deal.upgradeEquipped) {
          const ch = document.createElement('span');
          ch.className = 'deal-chip upgrade';
          ch.textContent = 'LV.2 UPGRADE';
          chips.appendChild(ch);
        }
        if (deal.bridgeChoice && deal.bridgeChoice.def) {
          const ch = document.createElement('span');
          ch.className = 'deal-chip bridge';
          ch.textContent = `${deal.bridgeChoice.isRecast ? 'RECAST' : 'BRIDGE'}: ${deal.bridgeChoice.def.name}`;
          chips.appendChild(ch);
        }
        if (isCurse) {
          const ch = document.createElement('span');
          ch.className = 'deal-chip curse';
          ch.textContent = '+1 ENEMY/SCENE';
          chips.appendChild(ch);
        }
        if (chips.childNodes.length > 0) btn.appendChild(chips);

        if (deal.desc) {
          btn.appendChild(makeRichEl('div', 'mcard-desc', deal.desc));
        }

        const keyHint = document.createElement('div');
        keyHint.className = 'mcard-key';
        keyHint.textContent = `[${idx + 1}] ${isCurse ? 'ACCEPT DARE' : 'TAKE DEAL'}`;
        btn.appendChild(keyHint);

        const pick = () => {
          if (performance.now() < modalUnlockAt) return;
          sim.chooseIntermission(idx);
          syncLegendAndButtons();
          syncRelicBar();
        };
        btn.addEventListener('click', pick);
        activePickHandlers.push(pick);
        elModalCards.appendChild(btn);
      });
    } else if (modal.kind === 'end') {
      const run = sim.run || {};
      elModalTitle.textContent = modal.victory ? (sim.victoryTitle || 'CRITIC SILENCED!') : 'MIND FRACTURED';
      elModalSub.textContent = '';
      if (elModalPanel) elModalPanel.classList.add('end-panel', modal.victory ? 'won' : 'lost');

      const summary = document.createElement('div');
      summary.className = 'run-summary';
      const el = (cls, text, parent = summary) => {
        const node = makeRichEl('div', cls, text || '');
        parent.appendChild(node);
        return node;
      };

      // Where the run ended, as a track of scenes.
      const totalTime = modal.victory && modal.time > 0 ? modal.time : sim.time;
      const clock = `${Math.floor(totalTime / 60)}:${String(Math.floor(totalTime % 60)).padStart(2, '0')}`;
      if (sim.mode === 'run') {
        // two acts of six, then three stops to the Playwright
        const act = run.act || 1;
        const at = modal.victory ? RUN_STAGES : (act - 1) * 6 + (run.sceneIndex || 0);
        const track = el('end-track');
        for (let i = 0; i < RUN_STAGES; i++) {
          if (i === 6 || i === 12) el('end-act-gap', '', track);
          const star = i % 6 === 5 || i === RUN_STAGES - 1;
          const node = el('end-node' + (i < at ? ' done' : i === at ? ' fell' : '') + (star ? ' boss' : ''), '', track);
          el('end-dot', i === at ? '✖' : star ? '★' : '', node);
          el('end-node-label', `${Math.floor(i / 6) + 1}-${(i % 6) + 1}`, node);
        }
      }

      // The one thing to learn from this death.
      const coach = modal.victory ? null : getRunTips(run, sim.prog);
      const blow = modal.victory ? null : describeBlow(run.deathBlow, sim.prog);
      if (!modal.victory) {
        const killer = el('end-killer');
        el('end-eyebrow', 'FELLED BY', killer);
        if (blow) {
          el('end-killer-name', blow.attack, killer);
          const who = el('end-hearts', '', killer);
          who.style.cssText = 'display:flex;gap:8px;justify-content:center;align-items:center;';
          if (run.deathBlow.icon) who.appendChild(renderer.portrait(sim, run.deathBlow.icon));
          who.appendChild(document.createTextNode(` ${blow.foe}`));
          blow.tips.forEach((tip) => el('end-tip', tip, killer));
        } else {
          el('end-killer-name', (run.killedBy || 'ENEMY FIRE').toUpperCase(), killer);
          if (coach && coach.tips.length > 0) el('end-tip', coach.tips[0], killer);
        }
      }

      const head = summary.children.length; // above this spans both columns

      // the comparison carries the headline numbers; without one, show them large
      const extras = [`${run.counters || 0} parries`, `${run.wallKicks || 0} wall-kicks`, `best phrase ${run.bestPhrase || 0}`];
      if (sim.mode === 'run' && sim.comparison) {
        summary.appendChild(makeComparison(sim.comparison));
      } else {
        const big = el('end-big');
        [['TIME', clock], ['PEAK DPS', Math.round(run.peakDps || 0)], ['MAX COMBO', run.maxCombo || 0]].forEach(([label, val]) => {
          const box = el('end-num', '', big);
          el('end-num-val', String(val), box);
          el('end-eyebrow', label, box);
        });
        extras.unshift(`${run.kills || 0} foes`, `${run.dmgDealt || 0} damage`);
      }
      el('end-small', extras.join('  ·  '));

      // Cast and relics
      const build = el('end-build');
      PERSONA_ORDER.forEach((pid) => {
        if (!isPersonaUnlocked(sim.prog, pid) || !PERSONA_LORE[pid]) return;
        const face = drawPersonaPortraitCanvas(pid, 'end-face', 'idle');
        face.style.borderColor = PERSONA_LORE[pid].accent;
        build.appendChild(face);
      });
      const slots = (run.relics && run.relics.slots) || {};
      for (const slotKey of ALL_SLOTS) {
        const entry = slots[slotKey];
        const def = entry ? RELICS[entry.id] : null;
        if (!def) continue;
        const pill = el('end-relic', `${def.name}${entry.level > 1 ? ' II' : ''}`, build);
        pill.style.color = pill.style.borderColor = def.accent;
      }
      if (run.criticCurse) el('end-relic critic-dare', "CRITIC'S DARE", build);

      // Combos, longest bar first
      const runCombos = run.comboCounts || {};
      const triggered = Object.keys(runCombos)
        .filter((k) => COMBO_CODEX[k] && runCombos[k] > 0)
        .sort((x, y) => runCombos[y] - runCombos[x]);
      if (triggered.length > 0) {
        const bars = el('end-bars');
        triggered.slice(0, 5).forEach((cid) => {
          const ce = COMBO_CODEX[cid];
          const row = el('end-bar-row', '', bars);
          el('end-bar-name', ce.name, row);
          el('end-bar-keys', ce.formula, row);
          const bar = el('end-bar', '', row);
          const fill = el('end-bar-fill', '', bar);
          fill.style.width = `${Math.max(4, (runCombos[cid] / runCombos[triggered[0]]) * 100)}%`;
          fill.style.background = ce.accent || '#ffcb47';
          el('end-bar-count', `×${runCombos[cid]}`, row);
        });
      }

      // One combo to try next time
      const next = getSuggestedCombos(sim.prog, runCombos, (id) => sim.hasComboUnlocked(id), 1)[0];
      if (next) {
        const card = el('end-next');
        card.style.borderColor = next.accent || '#6b4c24';
        card.appendChild(drawDiagramCanvas(next.diagram || next.id, next.accent || '#ffcb47'));
        const info = el('end-next-info', '', card);
        el('end-eyebrow', 'TRY NEXT RUN', info);
        const nm = el('end-next-name', next.name, info);
        nm.style.color = next.accent || '#ffcb47';
        el('end-next-keys', next.formula, info);
      }

      const split = summary.children.length; // from here on: the right column
      const series = run.dpsSeries || [];
      if (series.length > 1) {
        el('end-eyebrow', `DAMAGE PER SECOND · PEAK ${Math.round(run.peakDps || 0)}`);
        summary.appendChild(makeDpsGraph(series));
      }

      el('end-eyebrow', 'BY CHARACTER');
      summary.appendChild(makeRunSplit());

      if (sim.mode === 'run') {
        el('end-eyebrow', recordLine());
        summary.appendChild(makeCastRecord());
      }
      const parts = [...summary.children];
      const cols = el('end-cols');
      el('end-col', '', cols).append(...parts.slice(head, split));
      el('end-col', '', cols).append(...parts.slice(split));
      elModalCards.appendChild(summary);

      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'accent';
      retry.style.cssText = 'padding:10px 20px;font-size:12.5px;';
      retry.textContent = modal.victory ? '[Space] PLAY AGAIN' : '[Space] TRY AGAIN';
      retry.addEventListener('click', () => {
        discoveryQueue = [];
        returnToPause = false;
        sim.reset();
        syncLegendAndButtons();
        syncRelicBar();
      });
      activePickHandlers.push(() => retry.click());
      elModalActions.appendChild(retry);

      if (blow) {
        const drill = document.createElement('button');
        drill.type = 'button';
        drill.style.cssText = 'padding:10px 20px;font-size:12.5px;';
        drill.textContent = `[2] PRACTISE ${blow.attack || 'THIS'}`;
        drill.addEventListener('click', () => {
          discoveryQueue = [];
          returnToPause = false;
          const death = run.deathBlow;
          closeModal();
          sim.startAttackPractice({ ...death, label: blow.attack || blow.foe });
          syncLegendAndButtons();
          syncRelicBar();
        });
        activePickHandlers.push(() => drill.click());
        elModalActions.appendChild(drill);
      }
    }

    if (['relic', 'footwork', 'bridge', 'fork', 'intermission', 'unlock', 'tune'].includes(modal.kind)) {
      const peek = document.createElement('button');
      peek.type = 'button';
      peek.style.cssText = 'padding:8px 16px;font-size:12px;';
      peek.textContent = '[I] VIEW LOADOUT';
      peek.addEventListener('click', toggleLoadout);
      elModalActions.appendChild(peek);
    }

    elModal.classList.add('show');
    syncLegendAndButtons();
    syncRelicBar();
  }

  // Left-hand feed: your damage rate, and the keys for each combo you just pulled off.
  const feed = document.createElement('div');
  feed.className = 'combo-feed';
  const toasts = document.createElement('div');
  toasts.className = 'combo-toasts';
  feed.append(toasts);
  canvas.parentElement.after(feed); // under the stage, never over the arena
  const EXTRA_COMBOS = {
    shatter: { name: 'BLADE SHATTER', formula: '[1:SNIP] [K:RMB] ▶ [3:VON] [K:LMB]' },
    punish: { name: 'PUNISH', formula: 'MISSED SWING ▶ MELEE' },
    bowl: { name: 'BOWL', formula: 'THROW ▶ CROWD' }
  };
  const live = new Map();
  sim.onCombo = (kind) => {
    const entry = EXTRA_COMBOS[kind] || COMBO_CODEX[kind];
    if (!entry) return;
    let item = live.get(kind);
    if (!item) {
      const el = makeRichEl('div', 'combo-toast', '');
      const name = makeRichEl('div', 'combo-toast-name', entry.name);
      el.append(name, makeRichEl('div', 'combo-toast-keys', entry.formula));
      item = { el, name, label: entry.name, n: 0, timer: 0 };
      live.set(kind, item);
    }
    item.n++;
    item.name.textContent = item.n > 1 ? `${item.label} ×${item.n}` : item.label;
    toasts.prepend(item.el);
    while (toasts.children.length > 3) toasts.lastChild.remove();
    clearTimeout(item.timer);
    item.timer = setTimeout(() => { item.el.remove(); live.delete(kind); }, 2600);
  };
  sim.onModalChange = showModal;
  sim.onDiscovery = queueDiscovery;
  sim.onRelicChange = syncRelicBar;
  if (sim.run && sim.run.pendingModal) showModal(sim.run.pendingModal);

  // Intercept modal keys cleanly so gameplay actions never leak while paused!
  window.addEventListener('keydown', (e) => {
    // Enter leaves an attack practice
    if (!modalOpen && sim.mode === 'rehearse' && e.code === 'Enter') {
      e.preventDefault();
      sim.reset('run');
      syncLegendAndButtons();
      syncRelicBar();
      return;
    }
    if (!modalOpen) return;
    if (loadoutOpen) {
      if (['Escape', 'KeyI', 'KeyC', 'Space', 'Enter', 'Digit1', 'Digit2', 'Digit3'].includes(e.code)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if ((e.code === 'Escape' || e.code === 'KeyI') && !e.repeat) closeLoadout();
      }
      return;
    }
    if (codexOpen) {
      if (e.code === 'Escape' || e.code === 'KeyC') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (returnToPause) showPauseModal();
        else closeModal();
      }
      return;
    }
    if (pauseOpen) {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeModal();
      } else if (e.code === 'KeyC') {
        e.preventDefault();
        e.stopImmediatePropagation();
        returnToPause = true;
        showCodexModal(activeCodexFilter);
      }
      return;
    }
    if (activeModalKind === 'discovery') {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (performance.now() < modalUnlockAt) return;
        if (discoveryQueue.length > 0) openNextDiscovery();
        else closeModal();
      }
      return;
    }
    if (activeModalKind === 'intro' && skipStory && e.code === 'Escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      skipStory();
      return;
    }
    if (activeModalKind === 'intro' || activeModalKind === 'unlock' || activeModalKind === 'hijack') {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (activePickHandlers[0]) activePickHandlers[0]();
      }
      return;
    }
    const digit = /^Digit([1-9])$/.exec(e.code);
    if (digit || e.code === 'Enter' || e.code === 'Space') {
      e.preventDefault();
      e.stopImmediatePropagation();
      // a stray Space or Enter must not spend a tune-up
      if (activeModalKind === 'tune' && !digit) return;
      if ((activeModalKind === 'fork' || activeModalKind === 'intermission') && performance.now() < modalUnlockAt) {
        return;
      }
      const idx = digit ? Number(digit[1]) - 1 : 0;
      if (activePickHandlers[idx]) activePickHandlers[idx]();
    }
  }, true);

  let lastPersonaIdx = sim.player.personaIndex;
  let lastEndState = false;
  const doToggleDebug = () => { renderer.toggleDebug(); syncLegendAndButtons(); canvas.focus({ preventScroll: true }); };
  const doToggleMode = () => { discoveryQueue = []; returnToPause = false; sim.toggleMode(); syncLegendAndButtons(); syncRelicBar(); canvas.focus({ preventScroll: true }); };
  const doToggleKit = () => { discoveryQueue = []; returnToPause = false; sim.setFullKit(!sim.prog.fullKit); syncLegendAndButtons(); syncRelicBar(); canvas.focus({ preventScroll: true }); };
  const doReset = () => { discoveryQueue = []; returnToPause = false; sim.reset(); syncLegendAndButtons(); syncRelicBar(); canvas.focus({ preventScroll: true }); };

  input.on('debug', doToggleDebug);
  input.on('mode', doToggleMode);
  input.on('codex', toggleCodex);
  input.on('loadout', toggleLoadout);
  if (btnLoadout) btnLoadout.addEventListener('click', toggleLoadout);
  elRelicBar.addEventListener('click', toggleLoadout);
  input.on('pause', togglePause);
  input.on('reset', doReset);
  btnDebug.addEventListener('click', doToggleDebug);
  btnMode.addEventListener('click', doToggleMode);
  document.getElementById('btn-tutorial').addEventListener('click', () => startTutorial());
  btnKit.addEventListener('click', doToggleKit);
  btnCodex.addEventListener('click', toggleCodex);
  if (btnPause) btnPause.addEventListener('click', togglePause);
  btnReset.addEventListener('click', doReset);
  btnSfx.addEventListener('click', () => {
    sfx.setEnabled(!sfx.enabled);
    syncLegendAndButtons();
    canvas.focus({ preventScroll: true });
  });

  let touchVisible = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  function syncTouch() {
    elTouch.classList.toggle('show', touchVisible);
    btnTouch.classList.toggle('on', touchVisible);
  }
  btnTouch.addEventListener('click', () => {
    touchVisible = !touchVisible;
    syncTouch();
  });
  syncTouch();
  syncLegendAndButtons();
  syncRelicBar();

  let stickId = null;
  function updateStick(e) {
    const r = elStick.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const max = r.width * 0.36;
    const d = Math.hypot(dx, dy);
    const k = d > max ? max / d : 1;
    input.setTouchStick((dx * k) / max, (dy * k) / max);
    elKnob.style.left = `${30 + dx * k}px`;
    elKnob.style.top = `${30 + dy * k}px`;
  }
  elStick.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    stickId = e.pointerId;
    elStick.setPointerCapture(e.pointerId);
    updateStick(e);
  });
  elStick.addEventListener('pointermove', (e) => {
    if (e.pointerId === stickId) updateStick(e);
  });
  function releaseStick(e) {
    if (e.pointerId !== stickId) return;
    stickId = null;
    input.setTouchStick(0, 0);
    elKnob.style.left = '30px';
    elKnob.style.top = '30px';
  }
  elStick.addEventListener('pointerup', releaseStick);
  elStick.addEventListener('pointercancel', releaseStick);

  document.querySelectorAll('.tbtn').forEach((btn) => {
    const act = btn.dataset.act;
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      input.triggerTouch(act, true);
    });
    const up = () => input.triggerTouch(act, false);
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
  });

  renderer.render(sim, juice, modalOpen);

  let accumulator = 0;
  let lastTime = performance.now();

  function frame(now) {
    const elapsed = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

    if (!modalOpen && !sim.shotIntro) {
      if (juice.hitstopCd > 0) juice.hitstopCd = Math.max(0, juice.hitstopCd - elapsed);
      if (juice.hitstop > 0) {
        juice.hitstop -= elapsed;
        accumulator = Math.min(accumulator, FIXED_DT);
        juice.update(elapsed * 0.25);
      } else {
        const slow = sim.shotSlow > 0;
        if (slow) sim.shotSlow -= elapsed;
        accumulator += slow ? elapsed * INTRO_SLOW_RATE : elapsed;
        while (accumulator >= FIXED_DT) {
          sim.step(FIXED_DT, sprites);
          juice.update(FIXED_DT);
          accumulator -= FIXED_DT;
        }
      }
    }

    syncTip();
    syncShotIntro();
    syncTutorial();
    if (!modalOpen && discoveryQueue.length > 0 && sim.isCalm()) openNextDiscovery();
    const endNow = sim.dead || sim.bossVictory;
    if (endNow && !lastEndState && !modalOpen) {
      lastEndState = true;
      showModal({ kind: 'end', victory: sim.bossVictory, time: sim.bossClearTime, payoffs: sim.bossPayoffKinds.size });
    } else if (!endNow) {
      lastEndState = false;
    }

    if (sim.player.personaIndex !== lastPersonaIdx) {
      lastPersonaIdx = sim.player.personaIndex;
      syncLegendAndButtons();
    }

    renderer.render(sim, juice, modalOpen);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

bootParaphrenia();
