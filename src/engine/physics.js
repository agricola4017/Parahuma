import { clampVal, pointInRect } from './math.js';

export const FIXED_DT = 1 / 60;
export const WALL_SPLAT_SPEED = 140;
export const BOWLING_SPEED = 115;
export const WALL_KICK_SPEED = 125;

export class PhysicsEngine {
  constructor() {
    this.wallSplats = [];
    this.bowlingHits = [];
    this.playerWallHits = [];
  }

  beginStep() {
    this.wallSplats.length = 0;
    this.bowlingHits.length = 0;
    this.playerWallHits.length = 0;
  }

  integrateBody(body, dt, drag = 0.015) {
    body.x += body.vx * dt;
    body.y += body.vy * dt;
    const damp = Math.pow(drag, dt);
    body.vx *= damp;
    body.vy *= damp;
    if (Math.abs(body.vx) < 0.25) body.vx = 0;
    if (Math.abs(body.vy) < 0.25) body.vy = 0;
  }

  resolveBounds(body, bounds, canSplat = false, recordWallKick = false) {
    const minX = bounds.x + body.r;
    const maxX = bounds.x + bounds.w - body.r;
    const minY = bounds.y + body.r;
    const maxY = bounds.y + bounds.h - body.r;

    if (body.x < minX) {
      const impact = -body.vx;
      body.x = minX;
      if (canSplat && impact >= WALL_SPLAT_SPEED && body.splatCd <= 0) {
        this.wallSplats.push({ body, nx: 1, ny: 0, speed: impact });
      }
      if (recordWallKick && (impact > 35 || body.dashTimer > 0)) {
        this.playerWallHits.push({ nx: 1, ny: 0, x: body.x, y: body.y });
      }
      body.vx = Math.abs(body.vx) * 0.35;
    } else if (body.x > maxX) {
      const impact = body.vx;
      body.x = maxX;
      if (canSplat && impact >= WALL_SPLAT_SPEED && body.splatCd <= 0) {
        this.wallSplats.push({ body, nx: -1, ny: 0, speed: impact });
      }
      if (recordWallKick && (impact > 35 || body.dashTimer > 0)) {
        this.playerWallHits.push({ nx: -1, ny: 0, x: body.x, y: body.y });
      }
      body.vx = -Math.abs(body.vx) * 0.35;
    }

    if (body.y < minY) {
      const impact = -body.vy;
      body.y = minY;
      if (canSplat && impact >= WALL_SPLAT_SPEED && body.splatCd <= 0) {
        this.wallSplats.push({ body, nx: 0, ny: 1, speed: impact });
      }
      if (recordWallKick && (impact > 35 || body.dashTimer > 0)) {
        this.playerWallHits.push({ nx: 0, ny: 1, x: body.x, y: body.y });
      }
      body.vy = Math.abs(body.vy) * 0.35;
    } else if (body.y > maxY) {
      const impact = body.vy;
      body.y = maxY;
      if (canSplat && impact >= WALL_SPLAT_SPEED && body.splatCd <= 0) {
        this.wallSplats.push({ body, nx: 0, ny: -1, speed: impact });
      }
      if (recordWallKick && (impact > 35 || body.dashTimer > 0)) {
        this.playerWallHits.push({ nx: 0, ny: -1, x: body.x, y: body.y });
      }
      body.vy = -Math.abs(body.vy) * 0.35;
    }
  }

  resolveCircleAABB(body, box, canSplat = false, recordWallKick = false) {
    const cx = clampVal(body.x, box.x, box.x + box.w);
    const cy = clampVal(body.y, box.y, box.y + box.h);
    const dx = body.x - cx;
    const dy = body.y - cy;
    const d2 = dx * dx + dy * dy;
    if (d2 >= body.r * body.r) return false;

    let nx = 0;
    let ny = 0;
    let pen = 0;

    if (d2 > 1e-6) {
      const d = Math.sqrt(d2);
      nx = dx / d;
      ny = dy / d;
      pen = body.r - d;
    } else {
      const dl = Math.abs(body.x - box.x);
      const dr = Math.abs(box.x + box.w - body.x);
      const dt = Math.abs(body.y - box.y);
      const db = Math.abs(box.y + box.h - body.y);
      const m = Math.min(dl, dr, dt, db);
      if (m === dl) { nx = -1; pen = dl + body.r; }
      else if (m === dr) { nx = 1; pen = dr + body.r; }
      else if (m === dt) { ny = -1; pen = dt + body.r; }
      else { ny = 1; pen = db + body.r; }
    }

    body.x += nx * pen;
    body.y += ny * pen;

    const vn = body.vx * nx + body.vy * ny;
    if (recordWallKick && (vn < -35 || body.dashTimer > 0)) {
      this.playerWallHits.push({ nx, ny, x: body.x, y: body.y });
    }
    if (vn < 0) {
      const impact = -vn;
      if (canSplat && impact >= WALL_SPLAT_SPEED && body.splatCd <= 0) {
        this.wallSplats.push({ body, nx, ny, speed: impact });
      }
      // Bounce gently along normal while preserving tangent slide
      body.vx -= (1.35 * vn) * nx;
      body.vy -= (1.35 * vn) * ny;
    }
    return true;
  }

  resolveCirclePairs(bodies) {
    for (let i = 0; i < bodies.length; i++) {
      const a = bodies[i];
      for (let j = i + 1; j < bodies.length; j++) {
        const b = bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const minD = a.r + b.r + 1;
        if (d <= 0.0001 || d >= minD) continue;

        const nx = dx / d;
        const ny = dy / d;
        const overlap = (minD - d) * 0.5;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        // Bowling-ball collision when a knocked-back enemy slams another
        const sa = Math.hypot(a.vx, a.vy);
        const sb = Math.hypot(b.vx, b.vy);
        if (sa >= BOWLING_SPEED && a.isThrown && !b.hitByBowling?.has(a.id)) {
          this.bowlingHits.push({ thrower: a, victim: b, nx, ny, speed: sa });
        } else if (sb >= BOWLING_SPEED && b.isThrown && !a.hitByBowling?.has(b.id)) {
          this.bowlingHits.push({ thrower: b, victim: a, nx: -nx, ny: -ny, speed: sb });
        }
      }
    }
  }

  stepProjectile(proj, dt, bounds, blocks, onSubstep) {
    const speed = Math.hypot(proj.vx, proj.vy);
    const steps = Math.max(1, Math.ceil((speed * dt) / 4));
    const subDt = dt / steps;

    for (let s = 0; s < steps; s++) {
      proj.x += proj.vx * subDt;
      proj.y += proj.vy * subDt;

      // Bounds hit check with outward normal
      let bnx = 0;
      let bny = 0;
      if (proj.x - proj.r < bounds.x) { proj.x = bounds.x + proj.r; bnx = 1; }
      else if (proj.x + proj.r > bounds.x + bounds.w) { proj.x = bounds.x + bounds.w - proj.r; bnx = -1; }
      if (proj.y - proj.r < bounds.y) { proj.y = bounds.y + proj.r; bny = 1; }
      else if (proj.y + proj.r > bounds.y + bounds.h) { proj.y = bounds.y + bounds.h - proj.r; bny = -1; }
      if (bnx !== 0 || bny !== 0) {
        const nl = Math.hypot(bnx, bny) || 1;
        return { hitWall: true, nx: bnx / nl, ny: bny / nl, block: null };
      }

      // Cover AABB check with face normal
      for (let i = 0; i < blocks.length; i++) {
        const box = blocks[i];
        if (!pointInRect(proj.x, proj.y, box)) continue;
        const dl = Math.abs(proj.x - box.x);
        const dr = Math.abs(box.x + box.w - proj.x);
        const dtTop = Math.abs(proj.y - box.y);
        const db = Math.abs(box.y + box.h - proj.y);
        const m = Math.min(dl, dr, dtTop, db);
        let nx = 0;
        let ny = 0;
        if (m === dl) { nx = -1; proj.x = box.x - proj.r; }
        else if (m === dr) { nx = 1; proj.x = box.x + box.w + proj.r; }
        else if (m === dtTop) { ny = -1; proj.y = box.y - proj.r; }
        else { ny = 1; proj.y = box.y + box.h + proj.r; }
        return { hitWall: true, nx, ny, block: box };
      }

      if (onSubstep) {
        const res = onSubstep(proj, subDt);
        if (res && res.stop) return res;
      }
    }
    return { hitWall: false };
  }
}

export function pushPointOutOfBlocks(x, y, r, bounds, blocks) {
  let px = clampVal(x, bounds.x + r, bounds.x + bounds.w - r);
  let py = clampVal(y, bounds.y + r, bounds.y + bounds.h - r);
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < blocks.length; i++) {
      const box = blocks[i];
      const cx = clampVal(px, box.x, box.x + box.w);
      const cy = clampVal(py, box.y, box.y + box.h);
      const dx = px - cx;
      const dy = py - cy;
      const d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        px += (dx / d) * (r - d);
        py += (dy / d) * (r - d);
      } else {
        const dl = Math.abs(px - box.x);
        const dr = Math.abs(box.x + box.w - px);
        const dtTop = Math.abs(py - box.y);
        const db = Math.abs(box.y + box.h - py);
        const m = Math.min(dl, dr, dtTop, db);
        if (m === dl) px = box.x - r;
        else if (m === dr) px = box.x + box.w + r;
        else if (m === dtTop) py = box.y - r;
        else py = box.y + box.h + r;
      }
    }
    px = clampVal(px, bounds.x + r, bounds.x + bounds.w - r);
    py = clampVal(py, bounds.y + r, bounds.y + bounds.h - r);
  }
  return { x: px, y: py };
}
