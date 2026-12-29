import { angleBetween, normalizeVec } from './math.js';

export const INPUT_BUFFER_WINDOW = 0.3; // how long an early press stays queued

export class InputManager {
  constructor(canvas, worldW, worldH) {
    this.canvas = canvas;
    this.worldW = worldW;
    this.worldH = worldH;
    this.keys = Object.create(null);
    this.buffers = Object.create(null);
    this.held = { atk: false };
    this.mouseX = worldW * 0.65;
    this.mouseY = worldH * 0.52;
    this.mouseMoved = false;
    this.lmb = false;
    this.touchActive = false;
    this.stickX = 0;
    this.stickY = 0;
    this.anyActivity = false;
    this.callbacks = {};
    this._bindEvents();
  }

  on(name, fn) {
    this.callbacks[name] = fn;
  }

  bufferAction(name, windowSec = INPUT_BUFFER_WINDOW) {
    this.buffers[name] = windowSec;
    this.anyActivity = true;
  }

  consumeBuffered(name) {
    if (this.buffers[name] > 0) {
      this.buffers[name] = 0;
      return true;
    }
    return false;
  }

  peekBuffered(name) {
    return (this.buffers[name] || 0) > 0;
  }

  tick(dt) {
    for (const key in this.buffers) {
      if (this.buffers[key] > 0) {
        this.buffers[key] = Math.max(0, this.buffers[key] - dt);
      }
    }
  }

  clearTransient() {
    this.keys = Object.create(null);
    this.buffers = Object.create(null);
    this.held.atk = false;
    this.lmb = false;
    this.stickX = 0;
    this.stickY = 0;
  }

  getMoveVector() {
    // 1. Touch stick overrides keyboard
    if (Math.hypot(this.stickX, this.stickY) > 0.05) {
      const n = normalizeVec(this.stickX, this.stickY);
      return n.len > 1 ? { x: n.x, y: n.y, len: 1 } : { x: this.stickX, y: this.stickY, len: n.len };
    }

    // 2. WASD / Arrow keys
    let ax = 0;
    let ay = 0;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) ax -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) ax += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) ay -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) ay += 1;
    if (ax !== 0 || ay !== 0) {
      const n = normalizeVec(ax, ay);
      return { x: n.x, y: n.y, len: 1 };
    }

    return { x: 0, y: 0, len: 0 };
  }

  isPrimaryHeld() {
    return this.lmb || this.held.atk;
  }

  getAimAngle(originX, originY, targets, fallback = 0) {
    if (this.mouseMoved && !this.touchActive) {
      return angleBetween(originX, originY, this.mouseX, this.mouseY);
    }
    let best = null;
    let bestD = Infinity;
    for (let i = 0; i < targets.length; i++) {
      const t = targets[i];
      const d = Math.hypot(t.x - originX, t.y - originY);
      if (d < bestD) {
        bestD = d;
        best = t;
      }
    }
    if (best) return angleBetween(originX, originY, best.x, best.y);
    return fallback;
  }

  setTouchStick(x, y) {
    this.stickX = x;
    this.stickY = y;
    this.touchActive = true;
    if (Math.hypot(x, y) > 0.1) {
      this.anyActivity = true;
    }
  }

  triggerTouch(action, down) {
    this.touchActive = true;
    this.anyActivity = true;
    if (action === 'atk') {
      this.held.atk = down;
      if (down) this.bufferAction('atk');
    } else if (down) {
      this.bufferAction(action);
    }
  }

  _updateMouse(e) {
    const r = this.canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    this.mouseX = ((e.clientX - r.left) / r.width) * this.worldW;
    this.mouseY = ((e.clientY - r.top) / r.height) * this.worldH;
    this.mouseMoved = true;
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'F3'].includes(e.code)) {
        e.preventDefault();
      }
      const fresh = !this.keys[e.code];
      this.keys[e.code] = true;
      if (!fresh) return;

      if (e.code === 'F3') { if (this.callbacks.debug) this.callbacks.debug(); return; }
      if (e.code === 'KeyM') { if (this.callbacks.mode) this.callbacks.mode(); return; }
      if (e.code === 'KeyC') { if (this.callbacks.codex) this.callbacks.codex(); return; }
      if (e.code === 'KeyI') { if (this.callbacks.loadout) this.callbacks.loadout(); return; }
      if (e.code === 'Escape') { if (this.callbacks.pause) this.callbacks.pause(); return; }
      if (e.code === 'Backspace') { if (this.callbacks.reset) this.callbacks.reset(); return; }

      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        this.anyActivity = true;
      }

      // Spells (RMB = sp1, Q = sp2, E = sp3, R = sp4 Overdrive)
      if (e.code === 'KeyQ') this.bufferAction('sp2');
      if (e.code === 'KeyE') this.bufferAction('sp3');
      if (e.code === 'KeyR') this.bufferAction('sp4');

      // Core Actions (WASD move, F/Tab shift, Space dash, Shift counter)
      if (e.code === 'KeyF' || e.code === 'Tab') this.bufferAction('shift');
      if (e.code === 'Space') this.bufferAction('dash');
      if (e.code === 'KeyX') this.bufferAction('reload');
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.bufferAction('ctr');

      // Direct Persona Keys
      if (e.code === 'Digit1') this.bufferAction('shift0');
      if (e.code === 'Digit2') this.bufferAction('shift1');
      if (e.code === 'Digit3') this.bufferAction('shift2');
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('blur', () => {
      this.clearTransient();
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse') {
        this.touchActive = false;
        this._updateMouse(e);
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      this.canvas.focus({ preventScroll: true });
      this.anyActivity = true;
      if (e.pointerType === 'mouse') {
        this.touchActive = false;
        this._updateMouse(e);
        // a HUD button eats the click (HUD space is twice the world's)
        const b = this.hudButton;
        const hx = this.mouseX * 2;
        const hy = this.mouseY * 2;
        if (e.button === 0 && b && hx >= b.x && hx <= b.x + b.w && hy >= b.y && hy <= b.y + b.h) {
          this.bufferAction(b.act);
          return;
        }
        if (e.button === 0) {
          this.lmb = true;
          this.bufferAction('atk');
        } else if (e.button === 2) {
          this.bufferAction('sp1');
        }
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.anyActivity = true;
      this.bufferAction(e.deltaY > 0 ? 'shift' : 'shiftPrev');
    }, { passive: false });

    window.addEventListener('pointerup', (e) => {
      if (e.button === 0) this.lmb = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
