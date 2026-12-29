export function clampVal(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

export function lerpVal(a, b, t) {
  return a + (b - a) * t;
}

export function distSq(ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

export function distBetween(ax, ay, bx, by) {
  return Math.hypot(bx - ax, by - ay);
}

export function angleBetween(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}

export function angleDiff(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

export function normalizeVec(x, y) {
  const len = Math.hypot(x, y);
  if (len < 1e-6) return { x: 0, y: 0, len: 0 };
  return { x: x / len, y: y / len, len };
}

export function pointInRect(x, y, box) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

export function circleHitsArc(cx, cy, r, ox, oy, arcAngle, arcRadius, halfSpread) {
  const d = distBetween(ox, oy, cx, cy);
  if (d > arcRadius + r) return false;
  if (d < r + 7) return true;
  return Math.abs(angleDiff(angleBetween(ox, oy, cx, cy), arcAngle)) <= halfSpread;
}
