import { SoundFX } from './engine/audio.js';
import { InputManager } from './engine/input.js';
import { JuiceSystem } from './engine/juice.js';
import { FIXED_DT, PhysicsEngine } from './engine/physics.js';
import { COMBO_CODEX, COMBO_ORDER, isCounterUnlocked, isPersonaUnlocked, isSlotUnlocked } from './game/progression.js';
import { ALL_SLOTS, PAIR_META, RELICS } from './game/relics.js';
import { getForkOptions } from './game/run.js';
import { GameSimulation } from './game/simulation.js';
import { WORLD_H, WORLD_W } from './game/world.js';
import { drawDiagramCanvas } from './render/diagrams.js';
import { GameRenderer } from './render/renderer.js';
import { createSpriteBank } from './render/sprites.js';

function bootParahuma() {
  const canvas = document.getElementById('game');
  const btnMode = document.getElementById('btn-mode');
  const btnKit = document.getElementById('btn-kit');
  const btnCodex = document.getElementById('btn-codex');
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
  const elToast = document.getElementById('toast');

  const sfx = new SoundFX();
  const juice = new JuiceSystem();
  const physics = new PhysicsEngine();
  const input = new InputManager(canvas, WORLD_W, WORLD_H);
  const sprites = createSpriteBank();
  const sim = new GameSimulation(physics, juice, sfx, input);
  const renderer = new GameRenderer(canvas, sprites);

  let modalOpen = false;
  let codexOpen = false;
  let activeModalKind = null;
  let activePickHandlers = [];
  let toastTimer = null;
  let toastQueue = [];
  let toastActive = false;

  function drainToastQueue() {
    if (!elToast || toastActive || toastQueue.length === 0) return;
    const entry = toastQueue.shift();
    toastActive = true;
    const durMs = toastQueue.length > 0 ? 2600 : 4600;
    const accent = entry.accent || '#ffcb47';

    elToast.innerHTML = '';
    elToast.style.borderColor = accent;
    elToast.style.boxShadow = `0 0 26px ${accent}73, 0 10px 24px rgba(0, 0, 0, 0.88)`;

    const kicker = document.createElement('div');
    kicker.className = 'toast-kicker';
    kicker.textContent = '★ NEW COMBO DISCOVERED';
    elToast.appendChild(kicker);

    const body = document.createElement('div');
    body.className = 'toast-body';
    body.appendChild(drawDiagramCanvas(entry.diagram || entry.id, accent));

    const text = document.createElement('div');
    text.className = 'toast-text';
    const title = document.createElement('div');
    title.className = 'toast-title';
    title.style.color = accent;
    title.textContent = entry.name;
    const formula = document.createElement('div');
    formula.className = 'toast-formula';
    formula.textContent = entry.formula || '';
    const spiel = document.createElement('div');
    spiel.className = 'toast-spiel';
    spiel.textContent = entry.spiel || '';
    text.appendChild(title);
    text.appendChild(formula);
    text.appendChild(spiel);
    body.appendChild(text);
    elToast.appendChild(body);

    const barWrap = document.createElement('div');
    barWrap.className = 'toast-bar-wrap';
    const bar = document.createElement('div');
    bar.className = 'toast-bar';
    bar.style.background = accent;
    bar.style.animationDuration = `${(durMs / 1000).toFixed(2)}s`;
    barWrap.appendChild(bar);
    elToast.appendChild(barWrap);

    elToast.classList.remove('show');
    void elToast.offsetWidth;
    elToast.classList.add('show');

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      elToast.classList.remove('show');
      toastTimer = null;
      toastActive = false;
      drainToastQueue();
    }, durMs);
  }

  function showDiscoveryToast(entry) {
    if (!entry || !elToast) return;
    toastQueue.push(entry);
    drainToastQueue();
  }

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
    html += `<span><kbd>Space</kbd> Dash</span>`;
    if (hasCtr) html += `<span><kbd>Shift</kbd> Counter</span>`;
    html += `<span><kbd>C</kbd> Playbill</span>`;
    elLegend.innerHTML = html;
  }

  function closeModal() {
    modalOpen = false;
    codexOpen = false;
    activeModalKind = null;
    activePickHandlers = [];
    if (elModalPanel) elModalPanel.classList.remove('compact');
    elModal.classList.remove('show');
    input.clearTransient();
    syncLegendAndButtons();
    canvas.focus({ preventScroll: true });
  }

  function drawPersonaPortraitCanvas(personaId, cls = 'hijack-portrait', pose = 'attack') {
    const c = document.createElement('canvas');
    c.width = 48;
    c.height = 48;
    c.className = cls;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#0d0912';
    g.fillRect(0, 0, 48, 48);
    const pData = sprites.chars.personas[personaId] || sprites.chars.personas.snip;
    const portrait = pData && pData.portraits && (pData.portraits[pose] || pData.portraits.normal);
    if (portrait) {
      g.drawImage(portrait, 0, 0, 48, 48);
    }
    return c;
  }

  function showCodexModal() {
    modalOpen = true;
    codexOpen = true;
    activeModalKind = 'codex';
    activePickHandlers = [];
    if (elModalPanel) elModalPanel.classList.remove('compact');
    elModalCards.innerHTML = '';
    elModalActions.innerHTML = '';

    const discoveredSet = (sim.prog && sim.prog.discovered) || new Set();
    let discoveredCount = 0;
    for (let i = 0; i < COMBO_ORDER.length; i++) {
      if (discoveredSet.has(COMBO_ORDER[i])) discoveredCount++;
    }

    elModalTitle.textContent = 'COMBO PLAYBILL';
    elModalSub.textContent = `${discoveredCount} / ${COMBO_ORDER.length} combos discovered. Press C or Esc to close.`;

    const wrap = document.createElement('div');
    wrap.style.gridColumn = '1 / -1';

    const sections = [
      { title: 'CORE PHYSICS', tier: 'core' },
      { title: 'RELIC-UNLOCKED COMBOS', tier: 'relic' }
    ];

    sections.forEach((sec) => {
      const box = document.createElement('div');
      box.className = 'codex-section';
      const head = document.createElement('div');
      head.className = 'codex-heading';
      head.textContent = sec.title;
      box.appendChild(head);

      const grid = document.createElement('div');
      grid.className = 'codex-grid';

      COMBO_ORDER.forEach((id) => {
        const entry = COMBO_CODEX[id];
        if (!entry || entry.tier !== sec.tier) return;
        const discovered = discoveredSet.has(id);
        const hasPersonas = id === 'counter'
          ? isCounterUnlocked(sim.prog)
          : (entry.personas || []).every((pid) => isPersonaUnlocked(sim.prog, pid));
        const unlocked = sim.hasComboUnlocked(id);

        const card = document.createElement('div');
        card.className = 'codex-card' + (discovered ? '' : ' undiscovered');
        if (discovered && entry.accent) card.style.borderColor = entry.accent;

        const top = document.createElement('div');
        top.className = 'codex-card-top';
        top.appendChild(drawDiagramCanvas(entry.diagram || id, discovered ? entry.accent : '#554457'));

        const status = document.createElement('span');
        status.className = 'mcard-tag' + (discovered ? ' unlock' : '');
        if (discovered) status.textContent = 'ACTIVE';
        else if (!hasPersonas) status.textContent = 'LOCKED';
        else if (entry.tier === 'relic' && !unlocked) status.textContent = 'NEEDS RELIC';
        else status.textContent = 'UNDISCOVERED';
        top.appendChild(status);
        card.appendChild(top);

        const title = document.createElement('div');
        title.className = 'codex-card-title';
        if (discovered && entry.accent) title.style.color = entry.accent;
        title.textContent = discovered ? entry.name : '???';
        card.appendChild(title);

        const formula = document.createElement('div');
        formula.className = 'codex-card-formula';
        formula.textContent = discovered
          ? entry.formula
          : (id === 'counter' ? 'SHIFT PARRY = ???' : `${(entry.personas || []).map((pid) => pid.toUpperCase()).join(' + ')} = ???`);
        card.appendChild(formula);

        const spiel = document.createElement('div');
        spiel.className = 'codex-card-spiel';
        if (discovered) spiel.textContent = entry.spiel;
        else if (!hasPersonas) spiel.textContent = id === 'counter' ? 'Clear Scene 1-1 to unlock Timing Counter.' : 'Clear Dress Rehearsal (1-3) to unlock SNIP.';
        else if (entry.tier === 'relic' && !unlocked) spiel.textContent = 'Equip a matching House Rule relic to unlock.';
        else spiel.textContent = 'Trigger in combat to record on the Playbill.';
        card.appendChild(spiel);

        grid.appendChild(card);
      });

      box.appendChild(grid);
      wrap.appendChild(box);
    });

    elModalCards.appendChild(wrap);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'accent';
    closeBtn.style.cssText = 'padding:8px 16px;font-size:11px;';
    closeBtn.textContent = '[C / Esc] Close Playbill';
    closeBtn.addEventListener('click', closeModal);
    elModalActions.appendChild(closeBtn);

    elModal.classList.add('show');
    syncLegendAndButtons();
  }

  function toggleCodex() {
    if (modalOpen && !codexOpen) return;
    if (codexOpen) closeModal();
    else showCodexModal();
  }

  function showModal(modal) {
    if (!modal) {
      closeModal();
      syncRelicBar();
      return;
    }
    if (modal.kind === 'codex') {
      showCodexModal();
      return;
    }
    modalOpen = true;
    codexOpen = false;
    activeModalKind = modal.kind;
    activePickHandlers = [];
    if (elModalPanel) elModalPanel.classList.toggle('compact', !!(modal.kind === 'intro' || modal.compact));
    elModalCards.innerHTML = '';
    elModalActions.innerHTML = '';

    if (modal.kind === 'intro') {
      elModalTitle.textContent = modal.title || 'PARAHUMA — OPENING NIGHT';
      elModalSub.textContent = modal.sub || 'ACT I · THE UNDERSTUDY';

      const wrap = document.createElement('div');
      wrap.style.gridColumn = '1 / -1';

      const cast = document.createElement('div');
      cast.className = 'intro-cast';

      const rigSlot = document.createElement('div');
      rigSlot.className = 'intro-slot';
      const rigPort = drawPersonaPortraitCanvas('rig', 'intro-portrait', 'normal');
      rigPort.style.borderColor = '#5ee0a8';
      const rigLbl = document.createElement('div');
      rigLbl.className = 'intro-label';
      rigLbl.style.color = '#5ee0a8';
      rigLbl.textContent = 'RIG';
      rigSlot.appendChild(rigPort);
      rigSlot.appendChild(rigLbl);

      const emptySlot = document.createElement('div');
      emptySlot.className = 'intro-slot';
      const emptyBox = document.createElement('div');
      emptyBox.className = 'intro-empty';
      emptyBox.textContent = '???';
      const emptyLbl = document.createElement('div');
      emptyLbl.className = 'intro-label';
      emptyLbl.style.color = '#ff85c0';
      emptyLbl.textContent = 'EMPTY SEAT';
      emptySlot.appendChild(emptyBox);
      emptySlot.appendChild(emptyLbl);

      const vonSlot = document.createElement('div');
      vonSlot.className = 'intro-slot';
      const vonPort = drawPersonaPortraitCanvas('von', 'intro-portrait', 'normal');
      vonPort.style.borderColor = '#dfa43a';
      const vonLbl = document.createElement('div');
      vonLbl.className = 'intro-label';
      vonLbl.style.color = '#dfa43a';
      vonLbl.textContent = 'VON';
      vonSlot.appendChild(vonPort);
      vonSlot.appendChild(vonLbl);

      cast.appendChild(rigSlot);
      cast.appendChild(emptySlot);
      cast.appendChild(vonSlot);
      wrap.appendChild(cast);

      const linesBox = document.createElement('div');
      linesBox.className = 'intro-lines';
      (modal.lines || []).forEach((line) => {
        const p = document.createElement('div');
        p.className = 'intro-line';
        p.textContent = line;
        linesBox.appendChild(p);
      });
      wrap.appendChild(linesBox);

      if (modal.tip) {
        const tip = document.createElement('div');
        tip.className = 'intro-tip';
        tip.textContent = modal.tip;
        wrap.appendChild(tip);
      }

      elModalCards.appendChild(wrap);

      const startBtn = document.createElement('button');
      startBtn.type = 'button';
      startBtn.className = 'accent';
      startBtn.style.cssText = 'padding:10px 18px;font-size:12px;';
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
        ? `5th Bridge Slot: links cross-persona payoffs. Pick with click or ${pickRange}.`
        : (isFootwork
          ? `4th Movement Slot: max Lv.2. Works with nothing on the floor. Pick with click or ${pickRange}.`
          : `Hard cap: 1 relic per Persona Pair, max Lv.2. Pick with click or ${pickRange}.`));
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

        const desc = document.createElement('div');
        desc.className = 'mcard-desc';
        desc.textContent = (choice.isUpgrade || (choice.isRecast && choice.level >= 2))
          ? (choice.def.desc2 || choice.def.desc1)
          : choice.def.desc1;

        const keyHint = document.createElement('div');
        keyHint.className = 'mcard-key';
        keyHint.textContent = `[${idx + 1}] Select`;

        btn.appendChild(desc);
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
      elModalTitle.textContent = modal.title || (isHijack ? 'HIJACK! SNIP TAKES THE STAGE' : 'NEW KIT UNLOCKED');
      elModalSub.textContent = modal.sub || '';

      if (isHijack) {
        const hero = document.createElement('div');
        hero.className = 'hijack-hero';
        hero.style.gridColumn = '1 / -1';
        hero.appendChild(drawPersonaPortraitCanvas(modal.personaId || 'snip', 'hijack-portrait', 'attack'));
        const quote = document.createElement('div');
        quote.className = 'hijack-quote';
        quote.textContent = modal.quote || 'TERRIBLE FIT. MOVE OVER.';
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
        const nm = document.createElement('div');
        nm.className = 'mcard-name';
        nm.style.color = item.accent || '#ffcb47';
        nm.textContent = item.name;
        head.appendChild(nm);
        card.appendChild(head);

        card.appendChild(drawDiagramCanvas(item.diagram || item.name, item.accent || '#ffcb47'));

        const desc = document.createElement('div');
        desc.className = 'mcard-desc';
        desc.textContent = item.desc || '';
        card.appendChild(desc);

        elModalCards.appendChild(card);
      });

      const contBtn = document.createElement('button');
      contBtn.type = 'button';
      contBtn.className = 'accent';
      contBtn.style.cssText = 'padding:10px 18px;font-size:12px;';
      contBtn.textContent = isHijack ? '[Space / Enter] TAKE THE STAGE' : '[Space / Enter] CONTINUE';
      const goNext = () => {
        sim.continueUnlockModal();
        syncLegendAndButtons();
        syncRelicBar();
      };
      contBtn.addEventListener('click', goNext);
      activePickHandlers.push(goNext);
      elModalActions.appendChild(contBtn);
    } else if (modal.kind === 'fork') {
      const act = (sim.run && sim.run.act) || 1;
      elModalTitle.textContent = modal.title || `ACT ${act} PLAYBILL FORK — PICK NEXT SCENE`;
      elModalSub.textContent = modal.sub || 'The room you skip becomes Scene 3 (Dress Rehearsal).';
      getForkOptions(act).forEach((opt, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mcard';
        btn.style.borderColor = opt.accent;

        const head = document.createElement('div');
        head.className = 'mcard-head';
        const nm = document.createElement('span');
        nm.className = 'mcard-name';
        nm.style.color = opt.accent;
        nm.textContent = opt.title;
        const pill = document.createElement('span');
        pill.className = 'mcard-pill';
        pill.textContent = opt.tag;
        head.appendChild(nm);
        head.appendChild(pill);
        btn.appendChild(head);

        if (opt.rewardTag) {
          const rw = document.createElement('div');
          rw.className = 'mcard-reward';
          rw.textContent = opt.rewardTag;
          btn.appendChild(rw);
        }

        const desc = document.createElement('div');
        desc.className = 'mcard-desc';
        const strong = document.createElement('strong');
        strong.textContent = opt.enemies;
        desc.appendChild(strong);
        desc.appendChild(document.createElement('br'));
        desc.appendChild(document.createTextNode(opt.desc));
        btn.appendChild(desc);

        const keyHint = document.createElement('div');
        keyHint.className = 'mcard-key';
        keyHint.textContent = `[${idx + 1}] Enter Scene 2`;
        btn.appendChild(keyHint);

        const pick = () => sim.chooseFork(opt.roomId);
        btn.addEventListener('click', pick);
        activePickHandlers.push(pick);
        elModalCards.appendChild(btn);
      });
    } else if (modal.kind === 'end') {
      elModalTitle.textContent = modal.victory ? (sim.victoryTitle || 'CRITIC SILENCED!') : 'MIND FRACTURED';
      elModalSub.textContent = modal.victory
        ? `Cleared in ${modal.time.toFixed(1)}s · ${modal.payoffs} unique payoffs used.`
        : `Fell at ${sim.getRoomLabel()} · ${sim.bossPayoffKinds.size} unique payoffs used.`;

      const summary = document.createElement('div');
      summary.className = 'run-summary';
      const stats = document.createElement('div');
      stats.className = 'sum-stats';
      const run = sim.run || {};
      const act1Val = run.act1Time > 0
        ? `${run.act1Time.toFixed(1)}s`
        : (modal.victory && modal.time > 0 && !(run.act2Time > 0) ? `${modal.time.toFixed(1)}s` : '--');
      const statItems = [
        { label: 'ACT 1 TIME', val: act1Val }
      ];
      if (run.act2Time > 0) {
        statItems.push({ label: 'ACT 2 TIME', val: `${run.act2Time.toFixed(1)}s` });
      }
      statItems.push({ label: 'UNIQUE PAYOFFS', val: String(modal.victory && modal.payoffs != null ? modal.payoffs : sim.bossPayoffKinds.size) });
      statItems.push({ label: 'MAX COMBO', val: String(run.maxCombo || 0) });

      statItems.forEach((st) => {
        const box = document.createElement('div');
        box.className = 'sum-stat';
        const lbl = document.createElement('span');
        lbl.className = 'sum-label';
        lbl.textContent = st.label;
        const val = document.createElement('span');
        val.className = 'sum-val';
        val.textContent = st.val;
        box.appendChild(lbl);
        box.appendChild(val);
        stats.appendChild(box);
      });
      summary.appendChild(stats);

      const relicsWrap = document.createElement('div');
      relicsWrap.className = 'sum-relics';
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
        empty.style.color = '#8f7a8c';
        empty.textContent = 'No relics equipped';
        relicsWrap.appendChild(empty);
      }
      summary.appendChild(relicsWrap);
      elModalCards.appendChild(summary);

      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'accent';
      retry.style.cssText = 'padding:10px 18px;font-size:12px;';
      retry.textContent = modal.victory ? 'Play Again' : 'Retry';
      retry.addEventListener('click', () => {
        sim.reset();
        syncLegendAndButtons();
        syncRelicBar();
      });
      activePickHandlers.push(() => retry.click());
      elModalActions.appendChild(retry);
    }

    elModal.classList.add('show');
    syncLegendAndButtons();
    syncRelicBar();
  }

  sim.onModalChange = showModal;
  sim.onDiscovery = showDiscoveryToast;
  if (sim.run && sim.run.pendingModal) showModal(sim.run.pendingModal);

  // Intercept modal keys cleanly so gameplay actions never leak while paused!
  window.addEventListener('keydown', (e) => {
    if (!modalOpen) return;
    if (codexOpen) {
      if (e.code === 'Escape' || e.code === 'KeyC') {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeModal();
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
      const idx = e.code === 'Digit1' ? 0 : (e.code === 'Digit2' ? 1 : (e.code === 'Digit3' ? 2 : 0));
      if (activePickHandlers[idx]) activePickHandlers[idx]();
    }
  }, true);

  let lastPersonaIdx = sim.player.personaIndex;
  let lastEndState = false;
  const doToggleDebug = () => { renderer.toggleDebug(); syncLegendAndButtons(); canvas.focus({ preventScroll: true }); };
  const doToggleMode = () => { sim.toggleMode(); syncLegendAndButtons(); syncRelicBar(); canvas.focus({ preventScroll: true }); };
  const doToggleKit = () => { sim.setFullKit(!sim.prog.fullKit); syncLegendAndButtons(); syncRelicBar(); canvas.focus({ preventScroll: true }); };
  const doReset = () => { sim.reset(); syncLegendAndButtons(); syncRelicBar(); canvas.focus({ preventScroll: true }); };

  input.on('debug', doToggleDebug);
  input.on('mode', doToggleMode);
  input.on('codex', toggleCodex);
  input.on('reset', doReset);
  btnDebug.addEventListener('click', doToggleDebug);
  btnMode.addEventListener('click', doToggleMode);
  btnKit.addEventListener('click', doToggleKit);
  btnCodex.addEventListener('click', toggleCodex);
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

  renderer.render(sim, juice);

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

    renderer.render(sim, juice);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

bootParahuma();
