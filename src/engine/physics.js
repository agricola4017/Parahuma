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

      // Bounds hit check
      if (
        proj.x - proj.r < bounds.x ||
        proj.x + proj.r > bounds.x + bounds.w ||
        proj.y - proj.r < bounds.y ||
        proj.y + proj.r > bounds.y + bounds.h
      ) {
        proj.x = clampVal(proj.x, bounds.x + proj.r, bounds.x + bounds.w - proj.r);
        proj.y = clampVal(proj.y, bounds.y + proj.r, bounds.y + bounds.h - proj.r);
        return { hitWall: true };
      }

      // Cover AABB check
      for (let i = 0; i < blocks.length; i++) {
        if (pointInRect(proj.x, proj.y, blocks[i])) {
          return { hitWall: true, block: blocks[i] };
        }
      }

      if (onSubstep) {
        const res = onSubstep(proj, subDt);
        if (res && res.stop) return res;
      }
    }
    return { hitWall: false };
  }
}
