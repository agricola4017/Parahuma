import { SoundFX } from './engine/audio.js';
import { InputManager } from './engine/input.js';
import { JuiceSystem } from './engine/juice.js';
import { FIXED_DT, PhysicsEngine } from './engine/physics.js';
import { GameSimulation } from './game/simulation.js';
import { WORLD_H, WORLD_W } from './game/world.js';
import { GameRenderer } from './render/renderer.js';
import { createSpriteBank } from './render/sprites.js';

function bootParahuma() {
  const canvas = document.getElementById('game');
  const btnMode = document.getElementById('btn-mode');
  const btnDebug = document.getElementById('btn-debug');
  const btnSfx = document.getElementById('btn-sfx');
  const btnTouch = document.getElementById('btn-touch');
  const btnReset = document.getElementById('btn-reset');
  const elLegend = document.getElementById('legend');
  const elTouch = document.getElementById('touch');
  const elStick = document.getElementById('stick');
  const elKnob = document.getElementById('knob');

  const sfx = new SoundFX();
  const juice = new JuiceSystem();
  const physics = new PhysicsEngine();
  const input = new InputManager(canvas, WORLD_W, WORLD_H);
  const sprites = createSpriteBank();
  const sim = new GameSimulation(physics, juice, sfx, input);
  const renderer = new GameRenderer(canvas, sprites);

  function syncLegendAndButtons() {
    const per = sim.getActivePersona();
    btnMode.textContent = sim.mode === 'sandbox' ? 'Mode: Sandbox' : 'Mode: Combat';
    btnMode.classList.toggle('accent', sim.mode === 'sandbox');
    btnDebug.classList.toggle('on', renderer.debug);
    btnSfx.textContent = sfx.enabled ? 'SFX: ON' : 'SFX: OFF';
    btnSfx.classList.toggle('on', sfx.enabled);

    elLegend.innerHTML =
      `<span><kbd>WASD</kbd> Move</span>` +
      `<span><kbd>LMB/J</kbd> ${per.primary.name}</span>` +
      `<span><kbd>RMB/K</kbd> ${per.spell1.name} (1E)</span>` +
      `<span><kbd>E/L</kbd> ${per.spell2.name} (2E)</span>` +
      `<span><kbd>Shift/F</kbd> Counter (+1E)</span>` +
      `<span><kbd>Q/1-3</kbd> Shift Persona</span>` +
      `<span><kbd>Space</kbd> Dash</span>`;
  }

  let lastPersonaIdx = sim.player.personaIndex;
  const doToggleDebug = () => { renderer.toggleDebug(); syncLegendAndButtons(); canvas.focus({ preventScroll: true }); };
  const doToggleMode = () => { sim.toggleMode(); syncLegendAndButtons(); canvas.focus({ preventScroll: true }); };
  const doReset = () => { sim.reset(); syncLegendAndButtons(); canvas.focus({ preventScroll: true }); };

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

  // Virtual thumbstick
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

  // Render initial crisp hero frame immediately
  renderer.render(sim, juice);

  let accumulator = 0;
  let lastTime = performance.now();

  function frame(now) {
    const elapsed = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;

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
