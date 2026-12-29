import { angleBetween, normalizeVec } from './math.js';

export const INPUT_BUFFER_WINDOW = 0.12;

export class InputManager {
  constructor(canvas, worldW, worldH) {
    this.canvas = canvas;
    this.worldW = worldW;
    this.worldH = worldH;
    this.keys = Object.create(null);
    this.buffers = Object.create(null);
    this.held = { atk: false, sp1: false };
    this.mouseX = worldW * 0.65;
    this.mouseY = worldH * 0.52;
    this.mouseMoved = false;
    this.lmb = false;
    this.rmb = false;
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
    this.held.sp1 = false;
    this.lmb = false;
    this.rmb = false;
    this.stickX = 0;
    this.stickY = 0;
  }

  getMoveVector() {
    let x = this.stickX;
    let y = this.stickY;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) x -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) y -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) y += 1;
    const n = normalizeVec(x, y);
    if (n.len > 1) return { x: n.x, y: n.y, len: 1 };
    return { x, y, len: n.len };
  }

  isPrimaryHeld() {
    return this.lmb || this.held.atk || this.keys['KeyJ'];
  }

  isSpell1Held() {
    return this.rmb || this.held.sp1;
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
    if (Math.hypot(x, y) > 0.1) this.anyActivity = true;
  }

  triggerTouch(action, down) {
    this.touchActive = true;
    this.anyActivity = true;
    if (action === 'atk') {
      this.held.atk = down;
      if (down) this.bufferAction('atk');
    } else if (action === 'sp1') {
      this.held.sp1 = down;
      if (down) this.bufferAction('sp1');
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
      if (e.code === 'KeyR') { if (this.callbacks.reset) this.callbacks.reset(); return; }

      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        this.anyActivity = true;
      }
      if (e.code === 'Space') this.bufferAction('dash');
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyF') this.bufferAction('ctr');
      if (e.code === 'KeyJ') this.bufferAction('atk');
      if (e.code === 'KeyK') this.bufferAction('sp1');
      if (e.code === 'KeyE' || e.code === 'KeyL') this.bufferAction('sp2');
      if (e.code === 'KeyQ' || e.code === 'Tab') this.bufferAction('shift');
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
      if (e.button === 2) this.rmb = false;
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }
}
