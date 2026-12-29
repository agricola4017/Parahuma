import { SoundFX } from './engine/audio.js';
import { InputManager } from './engine/input.js';
import { JuiceSystem } from './engine/juice.js';
import { FIXED_DT, PhysicsEngine } from './engine/physics.js';
import { ALL_SLOTS, PAIR_META, RELICS } from './game/relics.js';
import { getForkOptions } from './game/run.js';
import { GameSimulation } from './game/simulation.js';
import { WORLD_H, WORLD_W } from './game/world.js';
import { GameRenderer } from './render/renderer.js';
import { createSpriteBank } from './render/sprites.js';

function drawRelicIconCanvas(kind, accent) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  c.className = 'mcard-icon';
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#0b0710';
  g.fillRect(0, 0, 16, 16);
  g.fillStyle = accent;
  if (kind === 'needle') {
    g.fillRect(7, 2, 2, 11);
    g.fillRect(6, 10, 4, 2);
    g.fillStyle = '#f2e5c6';
    g.fillRect(7, 3, 1, 7);
  } else if (kind === 'cloak') {
    g.fillRect(4, 3, 8, 9);
    g.fillStyle = '#6b183c';
    g.fillRect(5, 5, 6, 7);
    g.fillStyle = '#ffcb47';
    g.fillRect(6, 3, 4, 2);
  } else if (kind === 'ricochet') {
    g.fillRect(2, 11, 5, 2);
    g.fillRect(6, 7, 3, 3);
    g.fillRect(9, 4, 5, 2);
    g.fillStyle = '#ffcb47';
    g.fillRect(10, 3, 3, 3);
  } else if (kind === 'mine') {
    g.fillRect(3, 5, 10, 6);
    g.fillStyle = '#e8432e';
    g.fillRect(6, 7, 4, 2);
    g.fillStyle = '#f2e5c6';
    g.fillRect(4, 5, 8, 1);
  } else if (kind === 'prism') {
    g.fillRect(7, 2, 2, 12);
    g.fillRect(3, 7, 10, 2);
    g.fillStyle = '#f2e5c6';
    g.fillRect(6, 6, 4, 4);
  } else if (kind === 'boot' || kind === 'dash') {
    g.fillRect(4, 9, 9, 4);
    g.fillRect(6, 4, 4, 5);
    g.fillStyle = '#f2e5c6';
    g.fillRect(2, 10, 2, 1);
    g.fillRect(1, 12, 3, 1);
  } else if (kind === 'shove' || kind === 'kick') {
    g.fillRect(3, 6, 6, 4);
    g.fillRect(9, 4, 2, 8);
    g.fillRect(11, 6, 2, 4);
    g.fillStyle = '#ffcb47';
    g.fillRect(4, 7, 4, 2);
  } else {
    g.fillRect(3, 3, 10, 10);
    g.fillStyle = '#0b0710';
    g.fillRect(5, 5, 2, 2);
    g.fillRect(9, 9, 2, 2);
    g.fillStyle = '#e8432e';
    g.fillRect(7, 7, 2, 2);
  }
  return c;
}

function bootParahuma() {
  const canvas = document.getElementById('game');
  const btnMode = document.getElementById('btn-mode');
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
  let activePickHandlers = [];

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

  function closeModal() {
    modalOpen = false;
    activePickHandlers = [];
    elModal.classList.remove('show');
    input.clearTransient();
    canvas.focus({ preventScroll: true });
  }

  function showModal(modal) {
    if (!modal) {
      closeModal();
      syncRelicBar();
      return;
    }
    modalOpen = true;
    activePickHandlers = [];
    elModalCards.innerHTML = '';
    elModalActions.innerHTML = '';

    if (modal.kind === 'relic' || modal.kind === 'footwork' || modal.kind === 'bridge') {
      const isFootwork = modal.kind === 'footwork';
      const isBridge = modal.kind === 'bridge';
      elModalTitle.textContent = modal.title || (isBridge ? 'CHOOSE A BRIDGE RELIC' : (isFootwork ? 'CHOOSE FOOTWORK' : 'CHOOSE A HOUSE RULE'));
      elModalSub.textContent = modal.sub || (isBridge
        ? '5th Bridge Slot: links cross-persona payoffs. Pick with click or 1-3.'
        : (isFootwork
          ? '4th Movement Slot: max Lv.2. Works with nothing on the floor. Pick with click or 1-2.'
          : 'Hard cap: 1 relic per Persona Pair, max Lv.2. Pick with click or 1-3.'));
      modal.choices.forEach((choice, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mcard';
        btn.style.borderColor = choice.def.accent;
        const head = document.createElement('div');
        head.className = 'mcard-head';
        const leftWrap = document.createElement('div');
        leftWrap.style.cssText = 'display:flex;align-items:center;gap:8px;';
        leftWrap.appendChild(drawRelicIconCanvas(choice.def.icon, choice.def.accent));
        const nm = document.createElement('div');
        nm.className = 'mcard-name';
        nm.textContent = choice.def.name;
        leftWrap.appendChild(nm);
        const pill = document.createElement('span');
        pill.className = 'mcard-pill';
        const slotKey = choice.pair || choice.slot || (isBridge ? 'bridge' : (isFootwork ? 'footwork' : 'snip_von'));
        const slotLabel = (PAIR_META[slotKey] && PAIR_META[slotKey].label) || slotKey.toUpperCase();
        pill.textContent = choice.isRecast
          ? 'RECAST LV.' + choice.level
          : (choice.isBridge
            ? 'BRIDGE RELIC'
            : (choice.isUpgrade ? 'LV.2 UPGRADE' : slotLabel));
        head.appendChild(leftWrap);
        head.appendChild(pill);

        const desc = document.createElement('div');
        desc.className = 'mcard-desc';
        desc.textContent = (choice.isUpgrade || (choice.isRecast && choice.level >= 2))
          ? (choice.def.desc2 || choice.def.desc1)
          : choice.def.desc1;

        const keyHint = document.createElement('div');
        keyHint.className = 'mcard-key';
        keyHint.textContent = `[${idx + 1}] Select`;

        btn.appendChild(head);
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
    syncRelicBar();
  }

  sim.onModalChange = showModal;

  // Intercept 1–3 / Enter cleanly when modal is open so persona shifts never leak!
  window.addEventListener('keydown', (e) => {
    if (!modalOpen) return;
    if (['Digit1', 'Digit2', 'Digit3', 'Enter', 'Space'].includes(e.code)) {
      e.preventDefault();
      e.stopImmediatePropagation();
      const idx = e.code === 'Digit1' ? 0 : (e.code === 'Digit2' ? 1 : (e.code === 'Digit3' ? 2 : 0));
      if (activePickHandlers[idx]) activePickHandlers[idx]();
    }
  }, true);

  function syncLegendAndButtons() {
    const per = sim.getActivePersona();
    const labels = { run: 'Mode: Run', misscue: 'Mode: Miss Cue', boss: 'Mode: Panning', sandbox: 'Mode: Sandbox', combat: 'Mode: Combat' };
    btnMode.textContent = labels[sim.mode] || 'Mode: Run';
    btnMode.classList.toggle('accent', sim.mode === 'misscue' || sim.mode === 'run' || sim.mode === 'boss');
    btnDebug.classList.toggle('on', renderer.debug);
    btnSfx.textContent = sfx.enabled ? 'SFX: ON' : 'SFX: OFF';
    btnSfx.classList.toggle('on', sfx.enabled);

    elLegend.innerHTML =
      `<span><kbd>WASD</kbd> Move</span>` +
      `<span><kbd>LMB</kbd> ${per.primary.name}</span>` +
      `<span><kbd>RMB/Q/E</kbd> Spells</span>` +
      `<span><kbd>R</kbd> Encore</span>` +
      `<span><kbd>F/1-3/Wheel</kbd> Shift</span>` +
      `<span><kbd>Space</kbd> Dash</span>` +
      `<span><kbd>Shift</kbd> Counter</span>`;
  }

  let lastPersonaIdx = sim.player.personaIndex;
  let lastEndState = false;
  const doToggleDebug = () => { renderer.toggleDebug(); syncLegendAndButtons(); canvas.focus({ preventScroll: true }); };
  const doToggleMode = () => { sim.toggleMode(); syncLegendAndButtons(); syncRelicBar(); canvas.focus({ preventScroll: true }); };
  const doReset = () => { sim.reset(); syncLegendAndButtons(); syncRelicBar(); canvas.focus({ preventScroll: true }); };

  input.on('debug', doToggleDebug);
  input.on('mode', doToggleMode);
  input.on('reset', doReset);
  btnDebug.addEventListener('click', doToggleDebug);
  btnMode.addEventListener('click', doToggleMode);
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
