import { SoundFX } from './engine/audio.js';
import { InputManager } from './engine/input.js';
import { JuiceSystem } from './engine/juice.js';
import { FIXED_DT, PhysicsEngine } from './engine/physics.js';
import { PERSONAS, PERSONA_ORDER } from './game/personas.js';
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
import { ALL_SLOTS, PAIR_META, RELICS } from './game/relics.js';
import { GameSimulation } from './game/simulation.js';
import { getRunTips } from './game/tips.js';
import { WORLD_H, WORLD_W } from './game/world.js';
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

function bootParahuma() {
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
  const input = new InputManager(canvas, WORLD_W, WORLD_H);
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

  function syncRelicBar() {
    elRelicBar.innerHTML = '';
    for (const slotKey of ALL_SLOTS) {
      const slot = sim.run.relics.slots[slotKey];
      const div = document.createElement('div');
      div.className = 'rslot' +
        (slot ? ' filled' : '') +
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
    const labels = { run: 'Mode: Run', misscue: 'Mode: Miss Cue', boss: 'Mode: Panning', sandbox: 'Mode: Sandbox', combat: 'Mode: Combat' };
    btnMode.textContent = labels[sim.mode] || 'Mode: Run';
    btnMode.classList.toggle('accent', sim.mode === 'misscue' || sim.mode === 'run' || sim.mode === 'boss');
    const fullKit = !!(sim.prog && sim.prog.fullKit);
    btnKit.textContent = fullKit ? 'Kit: Full' : 'Kit: Ramp';
    btnKit.classList.toggle('on', fullKit);
    btnCodex.classList.toggle('on', codexOpen);
    if (btnPause) btnPause.classList.toggle('on', pauseOpen);
    btnDebug.classList.toggle('on', renderer.debug);
    btnSfx.textContent = sfx.enabled ? 'SFX: ON' : 'SFX: OFF';
    btnSfx.classList.toggle('on', sfx.enabled);

    const hasW = isSlotUnlocked(sim.prog, 'w');
    const hasE = isSlotUnlocked(sim.prog, 'e');
    const hasR = isSlotUnlocked(sim.prog, 'r');
    const hasCtr = isCounterUnlocked(sim.prog);
    const spellKeys = hasE ? 'RMB/Q/E' : (hasW ? 'RMB/Q' : 'RMB');
    let html =
      `<span><kbd>WASD</kbd> Move</span>` +
      `<span><kbd>LMB</kbd> ${per.primary.name}</span>` +
      `<span><kbd>${spellKeys}</kbd> Spells</span>`;
    if (hasR) html += `<span><kbd>R</kbd> Encore</span>`;
    html += `<span><kbd>F/1-3/Wheel</kbd> Shift</span>`;
    html += `<span><kbd>Space</kbd> Dash/Wall-Kick</span>`;
    if (hasCtr) html += `<span><kbd>Shift</kbd> Parry</span>`;
    html += `<span><kbd>C</kbd> Playbill</span>`;
    html += `<span><kbd>I</kbd> Loadout</span>`;
    html += `<span><kbd>Esc</kbd> Pause</span>`;
    elLegend.innerHTML = html;
  }

  function resetPanelClasses() {
    if (!elModalPanel) return;
    elModalPanel.classList.remove('compact', 'playbill-panel', 'fork-panel', 'intermission-panel', 'loadout-panel');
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
    if (!sim.run.pendingModal && discoveryQueue.length > 0) {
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
    if (!modalOpen) openNextDiscovery();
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
      ['[K:Space]', 'Dash & Wall-Kick (X1.3/X1.6)'],
      ['[K:Shift]', 'Timing Parry'],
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

    section('RUN STATS');
    const stats = document.createElement('div');
    stats.className = 'sum-stats';
    [
      ['HEARTS', `${Math.max(0, p.hp)} / ${p.maxHp}`],
      ['ENCORE', isSlotUnlocked(prog, 'r') ? `${Math.floor(p.encore)} / ${p.maxEncore}` : 'LOCKED'],
      ['TIME', `${sim.time.toFixed(1)}s`],
      ['FOES SLAIN', String(run.kills || 0)],
      ['DAMAGE DEALT', String(run.dmgDealt || 0)],
      ['MAX COMBO', String(run.maxCombo || 0)],
      ['BEST PHRASE', String(run.bestPhrase || 0)],
      ['PARRIES / KICKS', `${run.counters || 0} / ${run.wallKicks || 0}`]
    ].forEach(([label, val]) => {
      const box = document.createElement('div');
      box.className = 'sum-stat';
      box.appendChild(makeRichEl('span', 'sum-label', label));
      box.appendChild(makeRichEl('span', 'sum-val', val));
      stats.appendChild(box);
    });
    wrap.appendChild(stats);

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
          ['Q', per.spells.w.name, isSlotUnlocked(prog, 'w')],
          ['E', per.spells.e.name, isSlotUnlocked(prog, 'e')],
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
      isCounterUnlocked(prog) ? '[K:Shift] Timing Parry · [K:Space] Dash & Wall-Kick' : '[K:Space] Dash & Wall-Kick · Parry locked'));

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
    elModalSub.textContent = `${discoveredCount} / ${COMBO_ORDER.length} combos discovered · Scroll to browse · [C] or [Esc] to close.`;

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
          if (id === 'counter') renderRichText(hint, 'Clear Scene 1-1 to unlock Timing Counter ([K:Shift]).');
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
    if (elModalPanel && (modal.kind === 'intro' || modal.compact)) {
      elModalPanel.classList.add('compact');
    }
    elModalCards.innerHTML = '';
    elModalActions.innerHTML = '';

    if (modal.kind === 'intro') {
      elModalTitle.textContent = modal.title || 'PARAHUMA — OPENING NIGHT';
      elModalSub.textContent = modal.sub || 'ACT I · THE UNDERSTUDY';

      const wrap = document.createElement('div');
      wrap.style.gridColumn = '1 / -1';

      // Strictly 1 | 2 | 3 order matching top-center HUD tabs!
      const cast = document.createElement('div');
      cast.className = 'intro-cast';
      PERSONA_ORDER.forEach((pid, idx) => {
        const num = idx + 1;
        const L = PERSONA_LORE[pid] || PERSONA_LORE.rig;
        const unlocked = isPersonaUnlocked(sim.prog, pid);
        const slot = document.createElement('div');
        slot.className = 'intro-slot';
        if (unlocked) {
          const port = drawPersonaPortraitCanvas(pid, 'intro-portrait', 'normal');
          port.style.borderColor = L.accent;
          slot.appendChild(port);
          const lbl = document.createElement('div');
          lbl.className = 'intro-label';
          lbl.style.color = L.accent;
          const kb = document.createElement('kbd');
          kb.textContent = String(num);
          lbl.appendChild(kb);
          lbl.appendChild(document.createTextNode(L.name));
          slot.appendChild(lbl);
        } else {
          const empty = document.createElement('div');
          empty.className = 'intro-empty';
          empty.textContent = '???';
          slot.appendChild(empty);
          const lbl = document.createElement('div');
          lbl.className = 'intro-label';
          lbl.style.color = '#ff85c0';
          const kb = document.createElement('kbd');
          kb.textContent = String(num);
          lbl.appendChild(kb);
          lbl.appendChild(document.createTextNode('EMPTY SEAT'));
          slot.appendChild(lbl);
        }
        cast.appendChild(slot);
      });
      wrap.appendChild(cast);

      const linesBox = document.createElement('div');
      linesBox.className = 'intro-lines';
      (modal.lines || []).forEach((line) => {
        linesBox.appendChild(makeRichEl('div', 'intro-line', line));
      });
      wrap.appendChild(linesBox);

      if (modal.tip) {
        wrap.appendChild(makeRichEl('div', 'intro-tip', modal.tip));
      }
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
      startBtn.addEventListener('click', startGame);
      activePickHandlers.push(startGame);
      elModalActions.appendChild(startBtn);
    } else if (modal.kind === 'relic' || modal.kind === 'footwork' || modal.kind === 'bridge') {
      const isFootwork = modal.kind === 'footwork';
      const isBridge = modal.kind === 'bridge';
      const pickRange = modal.choices.length <= 1 ? '1' : `1-${modal.choices.length}`;
      elModalTitle.textContent = modal.title || (isBridge ? 'CHOOSE A BRIDGE RELIC' : (isFootwork ? 'CHOOSE FOOTWORK' : 'CHOOSE A HOUSE RULE'));
      elModalSub.textContent = modal.sub || (isBridge
        ? `5th Bridge Slot: links cross-persona payoffs. Click or press ${pickRange}.`
        : (isFootwork
          ? `4th Movement Slot (max Lv.2). Click or press ${pickRange}.`
          : `Max 1 relic per pair, up to Lv.2. Click or press ${pickRange}.`));
      renderBonusUnlockRibbon(elModalCards, modal.bonusUnlock);
      modal.choices.forEach((choice, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mcard';
        btn.style.borderColor = choice.def.accent;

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

        const triggerTag = choice.triggerTag || choice.def.triggerTag;
        const unlocksCombo = choice.unlocksCombo || choice.def.unlocksCombo;
        if (triggerTag) {
          const tag = document.createElement('span');
          const isNewUnlock = !!(unlocksCombo && !sim.hasComboUnlocked(unlocksCombo));
          tag.className = 'mcard-tag' + (isNewUnlock ? ' unlock' : '');
          tag.textContent = triggerTag;
          btn.appendChild(tag);
        }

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
        const accent = modal.accent || '#ff3d9a';
        const hero = document.createElement('div');
        hero.className = 'hijack-hero';
        hero.style.borderColor = accent;
        hero.style.gridColumn = '1 / -1';
        const port = drawPersonaPortraitCanvas(modal.personaId || 'snip', 'hijack-portrait', 'attack');
        port.style.borderColor = accent;
        hero.appendChild(port);
        const quote = document.createElement('div');
        quote.className = 'hijack-quote';
        quote.style.color = accent;
        quote.textContent = modal.quote || 'MOVE OVER.';
        hero.appendChild(quote);
        elModalCards.appendChild(hero);
      }

      (modal.items || []).forEach((item) => {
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
    } else if (modal.kind === 'fork') {
      modalUnlockAt = performance.now() + 300;
      if (elModalPanel) elModalPanel.classList.add('fork-panel');
      elModalTitle.textContent = modal.title || 'CHOOSE THE NEXT STAGE';
      elModalSub.textContent = modal.sub || 'Pick a Stage Door — its house rule equips automatically.';
      renderBonusUnlockRibbon(elModalCards, modal.bonusUnlock);

      (modal.doors || []).forEach((door, idx) => {
        const doorAccent = door.accent || '#dfa43a';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mcard door-card';
        btn.style.borderColor = doorAccent;

        const top = document.createElement('div');
        top.className = 'door-top';

        const head = document.createElement('div');
        head.className = 'mcard-head';
        const nm = document.createElement('div');
        nm.className = 'mcard-name';
        nm.style.color = doorAccent;
        nm.textContent = door.title || door.roomId || `Door ${idx + 1}`;
        head.appendChild(nm);
        if (door.hazardTag) {
          const hazard = document.createElement('span');
          hazard.className = 'mcard-pill door-hazard';
          hazard.style.borderColor = doorAccent;
          hazard.textContent = door.hazardTag;
          head.appendChild(hazard);
        }
        top.appendChild(head);

        if (door.castLine) {
          top.appendChild(makeRichEl('div', 'door-cast', door.castLine));
        }
        const roomDiag = drawDiagramCanvas(door.diagram || door.roomId, doorAccent);
        roomDiag.classList.add('door-diagram');
        top.appendChild(roomDiag);
        btn.appendChild(top);

        const divider = document.createElement('div');
        divider.className = 'door-divider';
        const divLbl = document.createElement('span');
        divLbl.textContent = 'EQUIPS ON ENTRY';
        divider.appendChild(divLbl);
        btn.appendChild(divider);

        const rc = door.relicChoice;
        const rdef = rc ? (rc.def || RELICS[rc.id]) : null;
        if (rc && rdef) {
          const relicBox = document.createElement('div');
          relicBox.className = 'door-relic';

          const rHead = document.createElement('div');
          rHead.className = 'mcard-head';
          const rName = document.createElement('div');
          rName.className = 'door-relic-name';
          rName.style.color = rdef.accent || '#ffcb47';
          rName.textContent = rdef.name;
          const rPill = document.createElement('span');
          rPill.className = 'mcard-pill';
          const slotKey = rc.pair || rc.slot || 'snip_von';
          const slotLabel = (PAIR_META[slotKey] && PAIR_META[slotKey].label) || slotKey.toUpperCase();
          rPill.textContent = rc.isRecast
            ? `RECAST LV.${rc.level}`
            : (rc.isBridge
              ? 'BRIDGE RELIC'
              : (rc.isUpgrade ? 'LV.2 UPGRADE' : slotLabel));
          rHead.appendChild(rName);
          rHead.appendChild(rPill);
          relicBox.appendChild(rHead);

          const rRow = document.createElement('div');
          rRow.className = 'door-relic-row';
          rRow.appendChild(drawDiagramCanvas(rdef.diagram || rc.id, rdef.accent || doorAccent));

          const triggerTag = rc.triggerTag || rdef.triggerTag;
          const unlocksCombo = rc.unlocksCombo || rdef.unlocksCombo;
          if (triggerTag) {
            const tag = document.createElement('span');
            const isNewUnlock = !!(unlocksCombo && !sim.hasComboUnlocked(unlocksCombo));
            tag.className = 'mcard-tag' + (isNewUnlock ? ' unlock' : '');
            tag.textContent = triggerTag;
            rRow.appendChild(tag);
          }
          relicBox.appendChild(rRow);

          const rawDesc = (rc.isUpgrade || (rc.isRecast && rc.level >= 2))
            ? (rdef.desc2 || rdef.desc1)
            : rdef.desc1;
          relicBox.appendChild(makeRichEl('div', 'mcard-desc', rawDesc));
          btn.appendChild(relicBox);
        }

        const keyHint = document.createElement('div');
        keyHint.className = 'mcard-key';
        keyHint.textContent = `[${idx + 1}] ENTER & EQUIP`;
        btn.appendChild(keyHint);

        const pick = () => {
          if (performance.now() < modalUnlockAt) return;
          sim.chooseFork(door.roomId);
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
        const accent = hj.accent || '#ff3d9a';
        const hero = document.createElement('div');
        hero.className = 'hijack-hero with-kit';
        hero.style.borderColor = accent;
        hero.style.gridColumn = '1 / -1';

        const hTop = document.createElement('div');
        hTop.className = 'hijack-top';
        const port = drawPersonaPortraitCanvas(hj.personaId || 'snip', 'hijack-portrait', 'attack');
        port.style.borderColor = accent;
        hTop.appendChild(port);

        const meta = document.createElement('div');
        meta.className = 'hijack-meta';
        const eyebrow = document.createElement('div');
        eyebrow.className = 'hijack-eyebrow';
        eyebrow.style.color = accent;
        eyebrow.textContent = `HIJACK · [${hj.num || 1}] ${hj.name || (hj.personaId || 'SNIP').toUpperCase()}${hj.dept ? ` · ${hj.dept}` : ''}`;
        meta.appendChild(eyebrow);
        const quote = document.createElement('div');
        quote.className = 'hijack-quote';
        quote.style.color = '#fff6e5';
        quote.textContent = hj.quote || 'MOVE OVER.';
        meta.appendChild(quote);
        hTop.appendChild(meta);
        hero.appendChild(hTop);

        const hjItems = (hj.items || []).slice(0, 2);
        if (hjItems.length > 0) {
          const strip = document.createElement('div');
          strip.className = 'hijack-kit-strip';
          hjItems.forEach((item) => {
            const chip = document.createElement('div');
            chip.className = 'hijack-kit-chip';
            chip.style.borderColor = item.accent || accent;
            const cDiag = drawDiagramCanvas(item.diagram || item.name, item.accent || accent);
            cDiag.className = 'hijack-chip-diagram';
            chip.appendChild(cDiag);
            const info = document.createElement('div');
            info.className = 'hijack-chip-info';
            const cName = makeRichEl('div', 'hijack-chip-name', item.name || '');
            cName.style.color = item.accent || accent;
            info.appendChild(cName);
            if (item.desc) info.appendChild(makeRichEl('div', 'hijack-chip-desc', item.desc));
            chip.appendChild(info);
            strip.appendChild(chip);
          });
          hero.appendChild(strip);
        }
        elModalCards.appendChild(hero);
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
      elModalSub.textContent = modal.victory
        ? `Cleared in ${modal.time.toFixed(1)}s · ${modal.payoffs} unique payoffs used.`
        : `Fell at ${sim.getRoomLabel()} after ${sim.time.toFixed(1)}s.`;

      const summary = document.createElement('div');
      summary.className = 'run-summary';

      const coach = modal.victory ? null : getRunTips(run, sim.prog);
      if (coach && coach.tips.length > 0) {
        const card = document.createElement('div');
        card.className = 'sum-tips';
        card.appendChild(makeRichEl('div', 'sum-tips-title', `HOW TO BEAT: ${coach.name}`));
        card.appendChild(makeRichEl('div', 'sum-tips-why', `Cost you ${coach.hearts} ${coach.hearts === 1 ? 'heart' : 'hearts'}. ${coach.why}`));
        const list = document.createElement('ul');
        coach.tips.forEach((tip) => list.appendChild(makeRichEl('li', '', tip)));
        card.appendChild(list);
        summary.appendChild(card);
      }

      const stats = document.createElement('div');
      stats.className = 'sum-stats';

      const totalTime = modal.victory && modal.time > 0 ? modal.time : sim.time;
      const statItems = [
        { label: 'REACHED', val: sim.getRoomLabel() },
        ...(modal.victory ? [] : [{ label: 'FELLED BY', val: run.killedBy || 'ENEMY FIRE', danger: true }]),
        { label: 'TIME', val: `${totalTime.toFixed(1)}s` },
        ...(run.act1Time > 0 ? [{ label: 'ACT 1 TIME', val: `${run.act1Time.toFixed(1)}s` }] : []),
        ...(run.act2Time > 0 ? [{ label: 'ACT 2 TIME', val: `${run.act2Time.toFixed(1)}s` }] : []),
        { label: 'FOES SLAIN', val: String(run.kills || 0) },
        { label: 'DAMAGE DEALT', val: String(run.dmgDealt || 0) },
        { label: 'UNIQUE PAYOFFS', val: String(modal.victory && modal.payoffs != null ? modal.payoffs : sim.bossPayoffKinds.size) },
        { label: 'MAX COMBO', val: String(run.maxCombo || 0) },
        { label: 'BEST PHRASE', val: String(run.bestPhrase || 0) },
        { label: 'PARRIES / KICKS', val: `${run.counters || 0} / ${run.wallKicks || 0}` }
      ];

      statItems.forEach((st) => {
        const box = document.createElement('div');
        box.className = 'sum-stat';
        const lbl = document.createElement('span');
        lbl.className = 'sum-label';
        lbl.textContent = st.label;
        const val = document.createElement('span');
        val.className = 'sum-val' + (st.danger ? ' danger' : '');
        val.textContent = st.val;
        box.appendChild(lbl);
        box.appendChild(val);
        stats.appendChild(box);
      });
      summary.appendChild(stats);

      const relicsWrap = document.createElement('div');
      relicsWrap.className = 'sum-relics';
      PERSONA_ORDER.forEach((pid) => {
        if (!isPersonaUnlocked(sim.prog, pid)) return;
        const L = PERSONA_LORE[pid];
        if (!L) return;
        const chip = makeRichEl('span', 'sum-relic', L.token);
        chip.style.borderColor = L.accent;
        relicsWrap.appendChild(chip);
      });
      if (run.criticCurse) {
        const cursePill = document.createElement('span');
        cursePill.className = 'sum-relic critic-dare';
        cursePill.textContent = "CRITIC'S DARE";
        relicsWrap.appendChild(cursePill);
      }
      const slots = (run.relics && run.relics.slots) || {};
      let equippedCount = 0;
      for (const slotKey of ALL_SLOTS) {
        const entry = slots[slotKey];
        const def = entry ? RELICS[entry.id] : null;
        if (!entry || !def) continue;
        equippedCount++;
        const pill = document.createElement('span');
        pill.className = 'sum-relic';
        pill.style.borderColor = def.accent;
        pill.style.color = def.accent;
        pill.textContent = `${def.name} Lv.${entry.level}`;
        relicsWrap.appendChild(pill);
      }
      if (equippedCount === 0) {
        const empty = document.createElement('span');
        empty.className = 'sum-relic';
        empty.style.color = '#9f8a9c';
        empty.textContent = 'No relics equipped';
        relicsWrap.appendChild(empty);
      }
      summary.appendChild(relicsWrap);

      // Per-combo trigger counters for this run
      const runCombos = run.comboCounts || {};
      const triggered = Object.keys(runCombos)
        .filter((k) => COMBO_CODEX[k] && runCombos[k] > 0)
        .sort((a, b) => runCombos[b] - runCombos[a]);
      const comboTitle = document.createElement('div');
      comboTitle.className = 'sum-section-title';
      comboTitle.textContent = 'COMBOS TRIGGERED THIS RUN';
      summary.appendChild(comboTitle);

      const comboRow = document.createElement('div');
      comboRow.className = 'sum-combos';
      if (triggered.length === 0) {
        const none = document.createElement('span');
        none.className = 'sum-combo-pill';
        none.style.color = '#9f8a9c';
        none.textContent = 'No combos triggered yet — check Try Next Run below!';
        comboRow.appendChild(none);
      } else {
        triggered.forEach((cid) => {
          const ce = COMBO_CODEX[cid];
          const pill = document.createElement('span');
          pill.className = 'sum-combo-pill';
          pill.style.borderColor = ce.accent || '#ffcb47';
          pill.style.color = ce.accent || '#ffcb47';
          pill.textContent = `${ce.name} ×${runCombos[cid]}`;
          comboRow.appendChild(pill);
        });
      }
      summary.appendChild(comboRow);

      // Smart "Try Next Run" suggestions for unused combos
      const suggestions = getSuggestedCombos(sim.prog, runCombos, (id) => sim.hasComboUnlocked(id), 2);
      if (suggestions.length > 0) {
        const nextTitle = document.createElement('div');
        nextTitle.className = 'sum-section-title';
        nextTitle.textContent = 'TRY NEXT RUN';
        summary.appendChild(nextTitle);

        const nextGrid = document.createElement('div');
        nextGrid.className = 'next-grid';
        suggestions.forEach((entry) => {
          const card = document.createElement('div');
          card.className = 'next-card';
          card.style.borderColor = entry.accent || '#6b4c24';
          const diag = drawDiagramCanvas(entry.diagram || entry.id, entry.accent || '#ffcb47');
          diag.className = 'next-diagram';
          card.appendChild(diag);
          const info = document.createElement('div');
          info.className = 'next-info';
          const nm = document.createElement('div');
          nm.className = 'next-name';
          nm.style.color = entry.accent || '#ffcb47';
          nm.textContent = entry.name;
          info.appendChild(nm);
          info.appendChild(makeRichEl('div', 'next-formula', entry.formula || ''));
          info.appendChild(makeRichEl('div', 'next-how', entry.how || ''));
          card.appendChild(info);
          nextGrid.appendChild(card);
        });
        summary.appendChild(nextGrid);
      }

      elModalCards.appendChild(summary);

      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'accent';
      retry.style.cssText = 'padding:10px 20px;font-size:12.5px;';
      retry.textContent = modal.victory ? 'Play Again' : 'Retry';
      retry.addEventListener('click', () => {
        discoveryQueue = [];
        returnToPause = false;
        sim.reset();
        syncLegendAndButtons();
        syncRelicBar();
      });
      activePickHandlers.push(() => retry.click());
      elModalActions.appendChild(retry);
    }

    if (['relic', 'footwork', 'bridge', 'fork', 'intermission', 'unlock'].includes(modal.kind)) {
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

  sim.onModalChange = showModal;
  sim.onDiscovery = queueDiscovery;
  if (sim.run && sim.run.pendingModal) showModal(sim.run.pendingModal);

  // Intercept modal keys cleanly so gameplay actions never leak while paused!
  window.addEventListener('keydown', (e) => {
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
    if (activeModalKind === 'intro' || activeModalKind === 'unlock' || activeModalKind === 'hijack') {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (activePickHandlers[0]) activePickHandlers[0]();
      }
      return;
    }
    if (['Digit1', 'Digit2', 'Digit3', 'Enter', 'Space'].includes(e.code)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      if ((activeModalKind === 'fork' || activeModalKind === 'intermission') && performance.now() < modalUnlockAt) {
        return;
      }
      const idx = e.code === 'Digit1' ? 0 : (e.code === 'Digit2' ? 1 : (e.code === 'Digit3' ? 2 : 0));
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

    if (!modalOpen) {
      if (juice.hitstopCd > 0) juice.hitstopCd = Math.max(0, juice.hitstopCd - elapsed);
      if (juice.hitstop > 0) {
        juice.hitstop -= elapsed;
        accumulator = Math.min(accumulator, FIXED_DT);
        juice.update(elapsed * 0.25);
      } else {
        accumulator += elapsed;
        while (accumulator >= FIXED_DT) {
          sim.step(FIXED_DT, sprites);
          juice.update(FIXED_DT);
          accumulator -= FIXED_DT;
        }
      }
    }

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

bootParahuma();
