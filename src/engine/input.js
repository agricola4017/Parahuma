import { angleBetween, normalizeVec } from './math.js';

export const INPUT_BUFFER_WINDOW = 0.14;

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
    this.rmb = false;
    this.moveGoal = null;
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

  clearMoveGoal() {
    this.moveGoal = null;
  }

  tick(dt) {
    for (const key in this.buffers) {
      if (this.buffers[key] > 0) {
        this.buffers[key] = Math.max(0, this.buffers[key] - dt);
      }
    }
    if (this.rmb && !this.touchActive) {
      this.moveGoal = { x: this.mouseX, y: this.mouseY };
    }
  }

  clearTransient() {
    this.keys = Object.create(null);
    this.buffers = Object.create(null);
    this.held.atk = false;
    this.lmb = false;
    this.rmb = false;
    this.moveGoal = null;
    this.stickX = 0;
    this.stickY = 0;
  }

  getMoveVector(playerX = 0, playerY = 0) {
    // 1. Touch stick overrides click-to-move
    if (Math.hypot(this.stickX, this.stickY) > 0.05) {
      this.moveGoal = null;
      const n = normalizeVec(this.stickX, this.stickY);
      return n.len > 1 ? { x: n.x, y: n.y, len: 1 } : { x: this.stickX, y: this.stickY, len: n.len };
    }

    // 2. Optional Arrow keys override click-to-move
    let ax = 0;
    let ay = 0;
    if (this.keys['ArrowLeft']) ax -= 1;
    if (this.keys['ArrowRight']) ax += 1;
    if (this.keys['ArrowUp']) ay -= 1;
    if (this.keys['ArrowDown']) ay += 1;
    if (ax !== 0 || ay !== 0) {
      this.moveGoal = null;
      const n = normalizeVec(ax, ay);
      return { x: n.x, y: n.y, len: 1 };
    }

    // 3. MOBA Click-to-Move (RMB click or hold)
    if (this.moveGoal) {
      const dx = this.moveGoal.x - playerX;
      const dy = this.moveGoal.y - playerY;
      const d = Math.hypot(dx, dy);
      if (d <= 4.5) {
        if (!this.rmb) this.moveGoal = null;
        return { x: 0, y: 0, len: 0 };
      }
      return { x: dx / d, y: dy / d, len: Math.min(1, d / 10) };
    }

    return { x: 0, y: 0, len: 0 };
  }

  isPrimaryHeld() {
    return this.lmb || this.held.atk || this.keys['KeyA'];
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
      this.moveGoal = null;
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
      if (e.code === 'Backspace') { if (this.callbacks.reset) this.callbacks.reset(); return; }

      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        this.anyActivity = true;
      }

      // QWER Spells
      if (e.code === 'KeyQ') this.bufferAction('spQ');
      if (e.code === 'KeyW') this.bufferAction('spW');
      if (e.code === 'KeyE') this.bufferAction('spE');
      if (e.code === 'KeyR') this.bufferAction('spR');

      // ASDF Core Action Row
      if (e.code === 'KeyA') this.bufferAction('atk');
      if (e.code === 'KeyS' || e.code === 'Tab') this.bufferAction('shift');
      if (e.code === 'KeyD' || e.code === 'Space') this.bufferAction('dash');
      if (e.code === 'KeyF' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.bufferAction('ctr');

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
        if (e.button === 0) {
          this.lmb = true;
          this.bufferAction('atk');
        } else if (e.button === 2) {
          this.rmb = true;
          this.moveGoal = { x: this.mouseX, y: this.mouseY };
          this.bufferAction('moveClick');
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
      if (e.button === 2) this.rmb = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
