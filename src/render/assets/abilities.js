// Player ability & VFX pixel art: slugs, needles, traps, slash smears and bursts.
// Everything is baked once at load from PAL colours with hard-edged, deterministic
// pixels. Directional art faces RIGHT (angle 0). Radial art is centred on the canvas.
import { PAL } from '../palette.js';
import {
  applyPixelOutline,
  createPixelCanvas,
  drawPixelGrid,
  pxLine,
  pxRect
} from '../pixels.js';

const VFX_TAU = Math.PI * 2;

const VFX_CHARS = {
  k: PAL.ink,
  W: PAL.parchmentHi, P: PAL.parchment, S: PAL.parchmentSh, p: PAL.parchmentDeep,
  H: PAL.mintHi, m: PAL.mint, d: PAL.mintDark,
  L: PAL.brassLight, b: PAL.brass, D: PAL.brassDark, e: PAL.brassDeep,
  h: PAL.magentaHi, M: PAL.magenta, x: PAL.magentaDark,
  F: PAL.flameCore, a: PAL.amber, E: PAL.ember, v: PAL.vermilion, V: PAL.vermilionDark,
  c: PAL.charcoal, C: PAL.charcoalLight
};

// ---------------------------------------------------------------------------
// Private helpers
// ---------------------------------------------------------------------------

function vfxMake(w, h, draw, outline = PAL.ink) {
  const { canvas, ctx } = createPixelCanvas(w, h);
  draw(ctx, w, h);
  return outline ? applyPixelOutline(canvas, outline) : canvas;
}

function vfxGrid(w, h, rows, outline = PAL.ink) {
  return vfxMake(w, h, (ctx) => drawPixelGrid(ctx, 0, 0, rows, VFX_CHARS), outline);
}

// Stable pseudo-noise in [0, 1): same input, same art, every load.
function vfxHash(n) {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
}

function vfxDot(ctx, x, y, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

// Runs a per-pixel colour picker over the canvas, sampling at pixel centres.
function vfxField(ctx, w, h, pick) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const col = pick(x + 0.5, y + 0.5);
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function vfxPoly(ctx, pts, col) {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const x0 = Math.floor(Math.min(...xs));
  const x1 = Math.ceil(Math.max(...xs));
  const y0 = Math.floor(Math.min(...ys));
  const y1 = Math.ceil(Math.max(...ys));
  ctx.fillStyle = col;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let inside = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[i];
        const [bx, by] = pts[j];
        if ((ay > py) !== (by > py) && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
      }
      if (inside) ctx.fillRect(x, y, 1, 1);
    }
  }
}

// Picks from [[limit, colour], ...] ordered by ascending limit.
function vfxBand(bands, t) {
  for (const [limit, col] of bands) if (t < limit) return col;
  return bands[bands.length - 1][1];
}

// Little comic twinkle: plus shape with a hot centre.
function vfxSpark(ctx, x, y, size, col, core = PAL.parchmentHi) {
  const cx = Math.round(x);
  const cy = Math.round(y);
  if (size > 0) {
    pxRect(ctx, cx - size, cy, size * 2 + 1, 1, col);
    pxRect(ctx, cx, cy - size, 1, size * 2 + 1, col);
  }
  vfxDot(ctx, cx, cy, core);
}

// Tapered smear with a bright convex leading edge.
// a0 -> a1 is the swing (tail -> head). `streak` frays the tail into speed lines.
function vfxCrescent(ctx, w, h, o) {
  const { cx, cy, rx, ry, a0, a1, thick, peak = 0.6, bands, lead, leadPx = 1.3, streak = 0, seed = 1, edge = null, cut = null } = o;
  vfxField(ctx, w, h, (px, py) => {
    const dx = (px - cx) / rx;
    const dy = (py - cy) / ry;
    const a = Math.atan2(dy, dx);
    const u = (a - a0) / (a1 - a0);
    if (u < 0 || u > 1) return null;
    const depth = ((edge ? edge(a, u) : 1) - Math.hypot(dx, dy)) * rx;
    const taper = u < peak ? Math.pow(u / peak, 0.8) : Math.pow((1 - u) / (1 - peak), 0.55);
    const th = thick * taper;
    if (depth < 0 || depth >= th) return null;
    const lane = Math.floor(depth / 1.5);
    if (streak && lane > 0 && u < vfxHash(seed + lane * 3.1) * streak) return null;
    if (cut && cut(u, depth, lane)) return null;
    if (depth < leadPx) return lead;
    return vfxBand(bands, depth / th);
  });
}

// Spiky comic star. `radius(i)` gives each spike length, `inner` the valley radius.
function vfxStar(ctx, w, h, { cx = w / 2, cy = h / 2, points, inner, radius, rot = 0, bands, hole = 0 }) {
  vfxField(ctx, w, h, (px, py) => {
    const dx = px - cx;
    const dy = py - cy;
    const r = Math.hypot(dx, dy);
    if (r < hole) return null;
    const turn = ((((Math.atan2(dy, dx) - rot) / VFX_TAU) % 1) + 1) % 1 * points;
    const i = Math.round(turn) % points;
    const off = Math.abs(turn - Math.round(turn)) * 2;
    const edge = inner + (radius(i) - inner) * Math.pow(1 - off, 1.7);
    return r < edge ? vfxBand(bands, r / edge) : null;
  });
}

// Cel-shaded cartoon smoke puff, lit from the upper left.
function vfxPuff(ctx, cx, cy, r, base, lit, shade) {
  const s = Math.ceil(r);
  for (let y = -s; y < s; y++) {
    for (let x = -s; x < s; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      if (Math.hypot(px, py) > r) continue;
      let col = base;
      if (Math.hypot(px + r * 0.35, py + r * 0.4) < r * 0.5) col = lit;
      else if (Math.hypot(px + r * 0.3, py + r * 0.35) > r) col = shade;
      vfxDot(ctx, Math.round(cx) + x, Math.round(cy) + y, col);
    }
  }
}

// Two-facet glass sliver pointing outward from the burst centre.
function vfxShard(ctx, cx, cy, ang, dist, len, wid, lightCol, darkCol) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const at = (f, side) => [cx + c * (dist + f) - s * side, cy + s * (dist + f) + c * side];
  const tip = at(len, 0);
  const tail = at(-len * 0.45, 0);
  vfxPoly(ctx, [tip, at(0, wid), tail], darkCol);
  vfxPoly(ctx, [tip, at(0, -wid), tail], lightCol);
  pxLine(ctx, tail[0] - 0.5, tail[1] - 0.5, tip[0] - 0.5, tip[1] - 0.5, lightCol);
}

function vfxFrames(n, build) {
  return Array.from({ length: n }, (_, i) => build(i));
}

// ---------------------------------------------------------------------------
// Slugs
// ---------------------------------------------------------------------------

function vfxBuildHangingZip() {
  return [
    vfxGrid(14, 10, [
      '..............',
      '..............',
      '.....DLbmm....',
      '..d..DLkmHHm..',
      '.dmm.DLkHWWHm.',
      '..mm.DbkmHWHm.',
      '.d...DbkmmHm..',
      '.....eDbdd....',
      '..............',
      '..............'
    ]),
    vfxGrid(14, 10, [
      '..............',
      '..............',
      '.....DLbmm....',
      '.dm..DLkmWHm..',
      '..mH.DLkmHWHm.',
      '.dmm.DbkHHHHm.',
      '..d..DbkmmHm..',
      '.....eDbdd....',
      '..............',
      '..............'
    ])
  ];
}

function vfxBuildHangingHover(f) {
  const pulse = [0, 1, 2, 1][f];
  return vfxMake(18, 18, (ctx) => {
    const r = [4.2, 4.6, 5, 4.6][f];
    vfxField(ctx, 18, 18, (px, py) => {
      const dx = px - 9;
      const dy = py - 9;
      const d = Math.hypot(dx, dy);
      if (d > r) return null;
      if (d > r - 1.3) return dx + dy < -1 ? PAL.brassLight : (dx + dy > 3 ? PAL.brassDark : PAL.brass);
      if (d < 1.1 + pulse * 0.45) return pulse === 2 ? PAL.parchmentHi : PAL.mintHi;
      return dx + dy > 2 ? PAL.mintDark : PAL.mint;
    });
    pxRect(ctx, 7, 6, 2, 1, PAL.parchmentHi);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4 + f / 16) * VFX_TAU;
      for (const rad of [6.8, 7.5]) {
        vfxDot(ctx, 8.5 + Math.cos(a) * rad, 8.5 + Math.sin(a) * rad, rad > 7 ? PAL.mintHi : PAL.mint);
      }
    }
  });
}

function vfxBuildBoosted(f) {
  // Flame-tongue start column for each row, reshuffled per frame.
  const tongues = [
    [99, 13, 8, 10, 4, 1, 2, 5, 9, 7, 14, 99],
    [99, 15, 10, 6, 7, 3, 1, 2, 6, 10, 12, 99],
    [99, 12, 9, 8, 3, 2, 3, 1, 7, 8, 15, 99]
  ][f];
  const ends = [0, 17, 20, 22, 24, 25, 25, 24, 22, 20, 17, 0];
  const heat = [
    [0.18, PAL.vermilionDark], [0.42, PAL.vermilion], [0.6, PAL.ember],
    [0.76, PAL.amber], [0.9, PAL.brassLight], [2, PAL.flameCore]
  ];
  return vfxMake(28, 14, (ctx) => {
    for (let row = 0; row < 12; row++) {
      const from = tongues[row];
      const to = ends[row];
      const mid = 1 - Math.abs(row - 5.5) / 6;
      for (let x = from; x <= to; x++) {
        const t = (x - from) / (to - from + 1);
        vfxDot(ctx, x, row + 1, vfxBand(heat, t * (0.5 + mid * 0.62)));
      }
    }
    // White-hot slug riding inside the flame, brass band still visible.
    pxRect(ctx, 16, 5, 1, 4, PAL.brassDark);
    pxRect(ctx, 17, 5, 1, 4, PAL.brassLight);
    pxRect(ctx, 18, 5, 5, 4, PAL.flameCore);
    pxRect(ctx, 20, 6, 6, 2, PAL.parchmentHi);
    pxRect(ctx, 18, 8, 4, 1, PAL.mintHi);
    // Detached embers spat out of the wake.
    const embers = [[[4, 3], [2, 10]], [[6, 2], [3, 11]], [[3, 2], [5, 11]]][f];
    for (const [ex, ey] of embers) vfxDot(ctx, ex, ey, PAL.amber);
  });
}

function vfxBuildShrapnel() {
  return [
    vfxGrid(12, 8, [
      '............',
      '............',
      '..xMMh......',
      '...xMhWWh...',
      '.x.xMMhhWWW.',
      '....xxMMh...',
      '............',
      '............'
    ]),
    vfxGrid(12, 8, [
      '............',
      '............',
      '..xMhW......',
      '.x.xMhhWh...',
      '...xMMMhhWW.',
      '.x..xxMMh...',
      '............',
      '............'
    ])
  ];
}

function vfxBuildCountered() {
  return [
    vfxGrid(16, 10, [
      '................',
      '.....bb.........',
      '..d..bLLbb......',
      '....DbLFFHHm....',
      '.mHm.bLFWWWWHm..',
      '..mHHLFFWWWWWWm.',
      '....DbLFFHHHm...',
      '.d...bLLbbm.....',
      '.....bb.........',
      '................'
    ]),
    vfxGrid(16, 10, [
      '................',
      '....bb..........',
      '.d..bLLLb.......',
      '..m.DbLFFHHm....',
      '....HbLFFWWWHm..',
      '.dmHHLFWWWWWWWm.',
      '..m.DbLFFHHHm...',
      '....bLLLbmm.....',
      '....bb..........',
      '................'
    ])
  ];
}

// ---------------------------------------------------------------------------
// Needles
// ---------------------------------------------------------------------------

// Two shear blades around a brass eye. Half-turn symmetry makes four 45-degree
// steps loop as one continuous spin.
function vfxBuildPin(f) {
  const ang = (f / 4) * Math.PI;
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  return vfxMake(18, 18, (ctx) => {
    // Silk tails trail behind the direction of spin.
    for (let i = 0; i < 2; i++) {
      for (let k = 0; k < 7; k++) {
        const a = ang + i * Math.PI - 0.55 - k * 0.17;
        const r = 6.9 - k * 0.28;
        vfxDot(ctx, 8.5 + Math.cos(a) * r, 8.5 + Math.sin(a) * r, k < 2 ? PAL.magentaHi : (k < 5 ? PAL.magenta : PAL.magentaDark));
      }
    }
    vfxField(ctx, 18, 18, (px, py) => {
      const dx = px - 9;
      const dy = py - 9;
      const along = dx * c + dy * s;
      const side = (-dx * s + dy * c) * (along < 0 ? -1 : 1);
      const reach = Math.abs(along);
      if (reach > 8.1 || reach < 2) return null;
      const half = Math.max(0.6, 2.9 * (1 - reach / 9.2));
      if (side < -half || side > half) return null;
      if (side > half - 0.9 && reach < 6) return PAL.magenta;
      return side < 0 ? PAL.parchmentHi : PAL.parchmentSh;
    });
    vfxField(ctx, 18, 18, (px, py) => {
      const d = Math.hypot(px - 9, py - 9);
      if (d > 2.6) return null;
      if (d < 1) return PAL.ink;
      return px + py < 17 ? PAL.brassLight : (px + py > 19.5 ? PAL.brassDark : PAL.brass);
    });
  });
}

function vfxBuildMantle(f) {
  const glint = [[5, 2], [8, 3], [11, 4]][f];
  return vfxMake(16, 10, (ctx) => {
    drawPixelGrid(ctx, 0, 0, [
      '................',
      '.....hhhh.......',
      '...MhPPPPhh.....',
      '..xMMhhPPPPhh...',
      '.bLxxMMMhhPPPh..',
      '.Db...xxMMhhPPh.',
      '..D......xxMMhP.',
      '............xMh.',
      '................',
      '................'
    ], VFX_CHARS);
    pxRect(ctx, glint[0], glint[1], 3, 1, PAL.parchmentHi);
    vfxDot(ctx, glint[0] + 1, glint[1] - 1, PAL.parchmentHi);
  });
}

function vfxBuildLance(f) {
  return vfxMake(30, 12, (ctx) => {
    // Whipping two-tone silk ribbon, frayed at the end.
    for (let x = 1; x < 9; x++) {
      const y = 5 + Math.sin(x * 0.72 + f * 2.1) * (9.5 - x) * 0.34;
      vfxDot(ctx, x, y, x < 3 ? PAL.magentaDark : (x > 5 ? PAL.magentaHi : PAL.magenta));
      if (x > 1) vfxDot(ctx, x, Math.round(y) + 1, x < 5 ? PAL.vermilionDark : PAL.vermilion);
    }
    // Wrapped shaft.
    pxRect(ctx, 9, 5, 12, 1, PAL.brassLight);
    pxRect(ctx, 9, 6, 12, 1, PAL.brassDark);
    for (let x = 10 + f; x < 20; x += 3) pxRect(ctx, x, 5, 1, 2, PAL.magenta);
    // Brass eye.
    pxRect(ctx, 8, 4, 3, 4, PAL.brass);
    pxRect(ctx, 8, 4, 2, 1, PAL.brassLight);
    pxRect(ctx, 9, 5, 1, 2, PAL.ink);
    // Barbed harpoon head.
    drawPixelGrid(ctx, 16, 1, [
      'vh..........',
      '.vMhh.......',
      '..xMhWWh....',
      '...bLWWWWWh.',
      '...LFWWWWWWW',
      '...bLFPPPPP.',
      '...DbSPPS...',
      '..xMhSSh....',
      '.vMMx.......',
      'vx..........'
    ], VFX_CHARS);
    // Speed glint sliding along the edge.
    pxRect(ctx, [18, 20, 22][f], [2, 3, 4][f], 2, 1, PAL.flameCore);
  });
}

// ---------------------------------------------------------------------------
// Traps
// ---------------------------------------------------------------------------

function vfxChip(ctx, w, h, { cx, cy, rx, ry, depth, rimA, rimB, sideA, sideB, face, spin = 0 }) {
  const inTop = (px, py) => ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2;
  vfxField(ctx, w, h, (px, py) => {
    const d = inTop(px, py);
    if (d <= 1) {
      if (d < 0.46) return face;
      const a = Math.atan2((py - cy) / ry, (px - cx) / rx) / VFX_TAU + 1 + spin;
      return Math.floor(a * 12) % 2 ? rimA : rimB;
    }
    for (let k = 1; k <= depth; k++) {
      if (py > cy && inTop(px, py - k) <= 1) {
        const a = Math.acos(Math.max(-1, Math.min(1, (px - cx) / rx))) / VFX_TAU + 1 + spin;
        return Math.floor(a * 12) % 2 ? sideA : sideB;
      }
    }
    return null;
  });
}

function vfxBuildTrapArming(f) {
  return vfxMake(16, 12, (ctx) => {
    if (f === 0) {
      vfxChip(ctx, 16, 12, {
        cx: 8, cy: 5.5, rx: 6, ry: 4, depth: 1, face: PAL.charcoal,
        rimA: PAL.mint, rimB: PAL.parchment, sideA: PAL.mintDark, sideB: PAL.parchmentSh
      });
      pxRect(ctx, 7, 4, 2, 3, PAL.brassLight);
      pxRect(ctx, 6, 5, 4, 1, PAL.brass);
    } else {
      // Mid-flip, almost edge-on, with tumble ticks.
      vfxPoly(ctx, [[2, 7], [12, 2], [14, 4], [4, 9.5]], PAL.mint);
      vfxPoly(ctx, [[2, 7], [12, 2], [12.8, 3], [2.8, 8]], PAL.parchmentHi);
      for (const x of [5, 8, 11]) pxRect(ctx, x, 9 - Math.round(x / 2), 1, 2, PAL.brass);
      vfxDot(ctx, 3, 3, PAL.mintHi);
      vfxDot(ctx, 12, 9, PAL.mintHi);
    }
  });
}

function vfxBuildTrapArmed(f) {
  const pulse = [0, 1, 2, 1][f];
  return vfxMake(18, 14, (ctx) => {
    vfxChip(ctx, 18, 14, {
      cx: 9, cy: 6, rx: 8, ry: 5, depth: 2, face: PAL.charcoal,
      rimA: PAL.mint, rimB: PAL.parchment, sideA: PAL.mintDark, sideB: PAL.parchmentDeep
    });
    // Brass inlay ring.
    vfxField(ctx, 18, 14, (px, py) => {
      const d = ((px - 9) / 5.6) ** 2 + ((py - 6) / 3.5) ** 2;
      return d <= 1 && d > 0.5 ? (py < 5 ? PAL.brassLight : PAL.brassDark) : null;
    });
    // Cursed pip: a lidless eye that widens as it pulses.
    const col = [PAL.vermilionDark, PAL.vermilion, PAL.ember][pulse];
    pxRect(ctx, 7, 5, 4, 2, col);
    if (pulse > 0) pxRect(ctx, 6, 5, 6, 2, col);
    if (pulse > 0) pxRect(ctx, 8, 4, 2, 4, col);
    pxRect(ctx, 8, 5, 2, 2, [PAL.vermilion, PAL.brassLight, PAL.flameCore][pulse]);
  });
}

function vfxBuildTrapOvercharged(f) {
  return vfxMake(20, 16, (ctx) => {
    vfxChip(ctx, 20, 16, {
      cx: 10, cy: 7.5, rx: 7, ry: 4.6, depth: 2, face: PAL.vermilionDark, spin: f / 12,
      rimA: PAL.brassLight, rimB: PAL.vermilion, sideA: PAL.brass, sideB: PAL.vermilionDark
    });
    // Core split wide open, alternating cross and blaze.
    pxRect(ctx, f ? 6 : 7, 7, f ? 8 : 6, 1, PAL.ember);
    pxRect(ctx, 8, 6, 4, 3, f ? PAL.brassLight : PAL.ember);
    pxRect(ctx, 9, f ? 6 : 5, 2, f ? 3 : 5, f ? PAL.parchmentHi : PAL.flameCore);
    // Lightning crackle leaping off the rim.
    const bolts = f
      ? [[[4, 3], [3, 2], [5, 1]], [[16, 4], [17, 3], [17, 1]], [[16, 12], [18, 13], [17, 14]], [[3, 12], [1, 13]]]
      : [[[3, 5], [1, 4], [2, 2]], [[14, 3], [15, 1], [17, 2]], [[4, 13], [2, 12], [2, 14]], [[17, 10], [18, 12]]];
    for (const bolt of bolts) {
      for (let i = 1; i < bolt.length; i++) {
        pxLine(ctx, bolt[i - 1][0], bolt[i - 1][1], bolt[i][0], bolt[i][1], i === 1 ? PAL.amber : PAL.flameCore);
      }
    }
  });
}

// ---------------------------------------------------------------------------
// Slashes (face right; leading edge is the convex side)
// ---------------------------------------------------------------------------

const VFX_SILK = [[0.3, PAL.magentaHi], [0.72, PAL.magenta], [2, PAL.magentaDark]];
const VFX_COUTURE = [[0.2, PAL.brassLight], [0.36, PAL.magentaHi], [0.74, PAL.magenta], [2, PAL.magentaDark]];
const VFX_HEXCARD = [[0.6, PAL.mint], [0.84, PAL.mintDark], [2, PAL.brass]];
const VFX_FURNACE = [[0.26, PAL.brassLight], [0.48, PAL.brass], [0.68, PAL.amber], [0.86, PAL.vermilion], [2, PAL.vermilionDark]];
const VFX_BLOODIRON = [[0.2, PAL.brassLight], [0.4, PAL.brass], [0.62, PAL.vermilion], [0.82, PAL.magentaDark], [2, PAL.vermilionDark]];

// Breaks a smear into tapering dashes for the last frame.
function vfxDashes(count, fill, seed) {
  return (u, depth, lane) => {
    const v = u * count + vfxHash(seed + lane) * 0.9;
    return v - Math.floor(v) > fill - lane * 0.07;
  };
}

function vfxBuildSnipLight(f) {
  const w = 38;
  const h = 46;
  return vfxMake(w, h, (ctx) => {
    const base = { cx: 9, cy: 23, lead: PAL.parchmentHi, bands: VFX_SILK };
    if (f === 0) {
      vfxCrescent(ctx, w, h, { ...base, rx: 26, ry: 20, a0: -1.25, a1: 1.05, thick: 9, peak: 0.62 });
      // Second scissor blade chasing the first.
      vfxCrescent(ctx, w, h, { ...base, cx: 5, rx: 18, ry: 14, a0: -0.75, a1: 1.1, thick: 3.6, peak: 0.6, bands: [[2, PAL.magenta]] });
      vfxSpark(ctx, 33, 31, 2, PAL.magentaHi);
    } else if (f === 1) {
      vfxCrescent(ctx, w, h, { ...base, rx: 27.5, ry: 21.5, a0: -1.6, a1: 1.4, thick: 13, peak: 0.66, streak: 0.75, seed: 4 });
      vfxCrescent(ctx, w, h, { ...base, cx: 4, rx: 17, ry: 14, a0: -1.0, a1: 1.3, thick: 3, peak: 0.6, bands: [[2, PAL.magentaDark]], lead: PAL.magentaHi });
    } else {
      vfxCrescent(ctx, w, h, { ...base, rx: 27.5, ry: 21.5, a0: -1.45, a1: 1.5, thick: 7, peak: 0.7, cut: vfxDashes(6, 0.62, 2), lead: PAL.magentaHi });
      vfxSpark(ctx, 30, 11, 1, PAL.magentaHi);
      vfxSpark(ctx, 27, 34, 2, PAL.magenta);
      vfxSpark(ctx, 22, 21, 1, PAL.magentaDark, PAL.parchment);
      // Loose silk thread.
      for (let i = 0; i < 12; i++) vfxDot(ctx, 9 + i, 28 + Math.sin(i * 0.8) * 2.2, i > 8 ? PAL.magentaHi : PAL.magenta);
    }
  });
}

function vfxBuildSnipFinisher(f) {
  const w = 46;
  const h = 54;
  return vfxMake(w, h, (ctx) => {
    const base = { cx: 9, cy: 27, lead: PAL.parchmentHi, leadPx: 2, bands: VFX_COUTURE };
    if (f === 0) {
      vfxCrescent(ctx, w, h, { ...base, rx: 31, ry: 24, a0: -1.35, a1: 1.15, thick: 13, peak: 0.6 });
      vfxStar(ctx, w, h, {
        cx: 36, cy: 30, points: 8, inner: 3, radius: (i) => (i % 2 ? 5 : 9), rot: 0,
        bands: [[0.55, PAL.parchmentHi], [2, PAL.brassLight]]
      });
    } else if (f === 1) {
      vfxCrescent(ctx, w, h, { ...base, rx: 35, ry: 25.5, a0: -1.75, a1: 1.5, thick: 19, peak: 0.64, streak: 0.8, seed: 9 });
      vfxCrescent(ctx, w, h, { ...base, cx: 3, rx: 17, ry: 15, a0: -1.0, a1: 1.3, thick: 3.4, leadPx: 1.2, peak: 0.6, lead: PAL.brassLight, bands: [[2, PAL.brassDark]] });
    } else {
      vfxCrescent(ctx, w, h, { ...base, rx: 35, ry: 25.5, a0: -1.6, a1: 1.6, thick: 9, leadPx: 1.3, peak: 0.7, cut: vfxDashes(7, 0.66, 5) });
      vfxSpark(ctx, 35, 13, 2, PAL.brassLight);
      vfxSpark(ctx, 33, 40, 3, PAL.magentaHi);
      vfxSpark(ctx, 27, 24, 1, PAL.magenta);
      vfxSpark(ctx, 19, 44, 1, PAL.brass);
      vfxSpark(ctx, 21, 11, 1, PAL.magenta);
      for (let i = 0; i < 16; i++) vfxDot(ctx, 8 + i, 31 + Math.sin(i * 0.7) * 2.6, i > 11 ? PAL.magentaHi : PAL.magenta);
    }
  });
}

// One razor card standing on the fan arc, long side pointing outward.
function vfxCard(ctx, cx, cy, ang, dist, len, wid, face, edgeCol) {
  const c = Math.cos(ang);
  const s = Math.sin(ang);
  const at = (f, side) => [cx + c * f - s * side, cy + s * f + c * side];
  vfxPoly(ctx, [at(dist, -wid - 1), at(dist + len + 1, -wid - 1), at(dist + len + 1, wid + 1), at(dist, wid + 1)], PAL.ink);
  vfxPoly(ctx, [at(dist, -wid), at(dist + len, -wid), at(dist + len, wid), at(dist, wid)], face);
  vfxPoly(ctx, [at(dist + len - 1.7, -wid), at(dist + len, -wid), at(dist + len, wid), at(dist + len - 1.7, wid)], edgeCol);
  const pip = at(dist + len * 0.45, 0);
  pxRect(ctx, pip[0] - 1, pip[1] - 1, 2, 2, PAL.mint);
}

function vfxBuildRigCard(f) {
  const w = 32;
  const h = 36;
  return vfxMake(w, h, (ctx) => {
    const base = { cx: 5, cy: 18, lead: PAL.mintHi, bands: VFX_HEXCARD };
    if (f === 0) {
      vfxCrescent(ctx, w, h, { ...base, rx: 20, ry: 15, a0: -1.3, a1: 1.05, thick: 10, peak: 0.62 });
      for (const a of [0.02, 0.26, 0.5]) vfxCard(ctx, 1, 18, a, 18, 9, 2, PAL.parchment, PAL.brassLight);
    } else if (f === 1) {
      vfxCrescent(ctx, w, h, { ...base, rx: 21.5, ry: 16, a0: -1.6, a1: 1.45, thick: 14, peak: 0.6, streak: 0.5, seed: 6 });
      for (const a of [-0.52, -0.26, 0, 0.26, 0.52]) vfxCard(ctx, 1, 18, a, 20, 8.5, 2, PAL.parchment, a === 0 ? PAL.parchmentHi : PAL.brassLight);
    } else {
      vfxCrescent(ctx, w, h, { ...base, rx: 24.5, ry: 16, a0: -1.4, a1: 1.4, thick: 6, peak: 0.6, cut: vfxDashes(5, 0.62, 3) });
      vfxSpark(ctx, 27, 9, 1, PAL.brassLight);
      vfxSpark(ctx, 25, 27, 2, PAL.mint, PAL.mintHi);
      vfxSpark(ctx, 19, 17, 1, PAL.brass);
      pxLine(ctx, 13, 9, 16, 8, PAL.parchment);
      pxLine(ctx, 13, 27, 17, 29, PAL.parchment);
    }
  });
}

// Horizontal punch streaks behind a fist arc.
function vfxPunchLines(ctx, lines) {
  for (const [x, y, len, col] of lines) pxRect(ctx, x, y, len, 1, col);
}

function vfxBuildVonFist(f) {
  const w = 40;
  const h = 46;
  // Four rounded knuckles bulging out of the leading edge.
  const knuckles = (a) => 0.9 + 0.1 * Math.pow(Math.abs(Math.sin((a + 0.92) * (Math.PI / 0.46))), 0.6);
  return vfxMake(w, h, (ctx) => {
    const base = { cx: 6, cy: 23, lead: PAL.flameCore, leadPx: 2, bands: VFX_FURNACE, peak: 0.5, edge: knuckles };
    if (f === 0) {
      vfxCrescent(ctx, w, h, { ...base, rx: 29, ry: 19, a0: -0.98, a1: 0.98, thick: 14 });
      vfxPunchLines(ctx, [[5, 17, 11, PAL.amber], [2, 23, 14, PAL.brassLight], [6, 29, 10, PAL.amber]]);
    } else if (f === 1) {
      vfxCrescent(ctx, w, h, { ...base, rx: 32.5, ry: 22, a0: -1.3, a1: 1.3, thick: 14 });
      vfxPunchLines(ctx, [[10, 15, 9, PAL.vermilion], [6, 20, 13, PAL.amber], [9, 26, 10, PAL.amber], [7, 31, 11, PAL.vermilion]]);
    } else {
      vfxCrescent(ctx, w, h, { ...base, rx: 32.5, ry: 22, a0: -1.35, a1: 1.35, thick: 9, leadPx: 1.3, cut: vfxDashes(5, 0.6, 7) });
      for (const [x, y, s] of [[31, 11, 2], [27, 22, 3], [30, 35, 2], [18, 9, 2], [20, 37, 2]]) {
        pxRect(ctx, x, y, s, s, PAL.vermilion);
        pxRect(ctx, x, y, s - 1, s - 1, PAL.amber);
      }
      vfxSpark(ctx, 22, 16, 1, PAL.brass);
      vfxSpark(ctx, 23, 30, 1, PAL.brass);
    }
  });
}

function vfxBuildVonMantleFist(f) {
  const w = 46;
  const h = 52;
  return vfxMake(w, h, (ctx) => {
    const base = { cx: 5, cy: 26, lead: PAL.brassLight, leadPx: 1.5, bands: VFX_BLOODIRON, peak: 0.5 };
    // Shear blades clamped to the knuckles, punching through the arc.
    const spikes = (r, len, wid, angles) => {
      for (const a of angles) {
        const c = Math.cos(a);
        const s = Math.sin(a) * 0.86;
        const bx = 5 + c * r;
        const by = 26 + s * r;
        const tip = [bx + c * len, by + s * len];
        vfxPoly(ctx, [tip, [bx - s * (wid + 1), by + c * (wid + 1)], [bx - c * 5, by - s * 5], [bx + s * (wid + 1), by - c * (wid + 1)]], PAL.ink);
        vfxPoly(ctx, [tip, [bx - s * wid, by + c * wid], [bx - c * 3, by - s * 3]], PAL.parchmentSh);
        vfxPoly(ctx, [tip, [bx + s * wid, by - c * wid], [bx - c * 3, by - s * 3]], PAL.parchmentHi);
      }
    };
    if (f === 0) {
      vfxCrescent(ctx, w, h, { ...base, rx: 28, ry: 20, a0: -1.05, a1: 1.05, thick: 14 });
      spikes(27, 11, 2.6, [-0.66, -0.22, 0.22, 0.66]);
      vfxPunchLines(ctx, [[3, 20, 12, PAL.vermilion], [1, 26, 15, PAL.brassLight], [4, 32, 11, PAL.vermilion]]);
    } else if (f === 1) {
      vfxCrescent(ctx, w, h, { ...base, rx: 32, ry: 24, a0: -1.4, a1: 1.4, thick: 17 });
      spikes(30, 9, 3, [-0.8, -0.4, 0, 0.4, 0.8]);
      vfxPunchLines(ctx, [[7, 17, 9, PAL.magentaDark], [4, 23, 12, PAL.vermilion], [6, 29, 10, PAL.vermilion], [8, 35, 9, PAL.magentaDark]]);
    } else {
      vfxCrescent(ctx, w, h, { ...base, rx: 34, ry: 24, a0: -1.4, a1: 1.4, thick: 7, cut: vfxDashes(6, 0.6, 11) });
      for (const [a, d] of [[-0.8, 29], [-0.28, 33], [0.3, 32], [0.85, 28]]) {
        vfxShard(ctx, 5, 26, a, d, 5, 1.7, PAL.parchmentHi, PAL.magenta);
      }
      vfxSpark(ctx, 25, 19, 2, PAL.vermilion, PAL.flameCore);
      vfxSpark(ctx, 23, 36, 1, PAL.brass);
      vfxSpark(ctx, 17, 11, 1, PAL.magenta);
    }
  });
}

// ---------------------------------------------------------------------------
// Bursts
// ---------------------------------------------------------------------------

function vfxBuildMineExplosion(f) {
  const s = 58;
  const m = s / 2;
  return vfxMake(s, s, (ctx) => {
    if (f === 0) {
      vfxStar(ctx, s, s, {
        points: 8, inner: 9, radius: (i) => (i % 2 ? 14 : 23),
        bands: [[0.62, PAL.parchmentHi], [0.8, PAL.flameCore], [2, PAL.brassLight]]
      });
    } else if (f === 1) {
      const reach = (i) => 21 + vfxHash(i + 3) * 7;
      vfxStar(ctx, s, s, { points: 14, inner: 17, radius: reach, rot: 0.1, bands: [[2, PAL.vermilionDark]] });
      vfxStar(ctx, s, s, { points: 14, inner: 14.5, radius: (i) => reach(i) - 3, rot: 0.1, bands: [[2, PAL.vermilion]] });
      vfxStar(ctx, s, s, { points: 11, inner: 11, radius: (i) => 16 + vfxHash(i + 20) * 4, rot: 0.3, bands: [[2, PAL.amber]] });
      vfxStar(ctx, s, s, { points: 9, inner: 7.5, radius: (i) => 11 + vfxHash(i + 40) * 4, bands: [[2, PAL.brassLight]] });
      vfxStar(ctx, s, s, { points: 7, inner: 4, radius: () => 8, rot: 0.4, bands: [[2, PAL.parchmentHi]] });
    } else if (f === 2) {
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * VFX_TAU + 0.2;
        const r = 18.5 + vfxHash(i + 60) * 2.5;
        vfxPuff(ctx, m + Math.cos(a) * r, m + Math.sin(a) * r, 5 + vfxHash(i + 70) * 1.9, PAL.charcoalLight, PAL.parchmentDeep, PAL.charcoal);
      }
      // Fire still licking the inside of the ring.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * VFX_TAU + 0.45;
        vfxShard(ctx, m, m, a, 11.5, 5, 2.1, PAL.amber, PAL.vermilion);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * VFX_TAU + 0.1;
        vfxDot(ctx, m + Math.cos(a) * 6, m + Math.sin(a) * 6, PAL.brassLight);
      }
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * VFX_TAU + 0.5;
        const r = 21 + vfxHash(i + 80) * 3;
        vfxPuff(ctx, m + Math.cos(a) * r, m + Math.sin(a) * r, 2 + vfxHash(i + 90) * 1.7, PAL.charcoalLight, PAL.parchmentDeep, PAL.charcoal);
      }
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4;
        const r = 5 + vfxHash(i + 100) * 14;
        const x = m + Math.cos(a) * r;
        const y = m + Math.sin(a) * r;
        if (i % 4 === 0) vfxSpark(ctx, x, y, 1, PAL.vermilion, PAL.brassLight);
        else vfxDot(ctx, x, y, i % 2 ? PAL.amber : PAL.vermilion);
      }
    }
  });
}

function vfxBuildShatterBurst(f) {
  const s = 46;
  const m = s / 2;
  return vfxMake(s, s, (ctx) => {
    if (f === 0) {
      vfxStar(ctx, s, s, {
        points: 10, inner: 6, radius: (i) => 11 + vfxHash(i + 5) * 7, rot: 0.2,
        bands: [[0.5, PAL.parchmentHi], [0.72, PAL.magentaHi], [2, PAL.magenta]]
      });
      return;
    }
    const n = 13;
    const dist = [0, 9, 14.5, 18][f];
    const len = [0, 9, 5.5, 2.8][f];
    const wid = [0, 2.7, 2, 1.2][f];
    for (let i = 0; i < n; i++) {
      const a = ((i + vfxHash(i + 7) * 0.5) / n) * VFX_TAU;
      const d = dist + (vfxHash(i + 17) - 0.5) * 5;
      const k = 0.75 + vfxHash(i + 27) * 0.4;
      if (f === 3 && i % 4 === 3) continue;
      vfxShard(ctx, m, m, a, d, len * k, wid, i % 3 ? PAL.parchmentHi : PAL.magentaHi, i % 3 ? PAL.magenta : PAL.vermilionDark);
    }
    if (f === 1) {
      vfxStar(ctx, s, s, { points: 6, inner: 2.5, radius: () => 7, rot: 0.3, bands: [[0.6, PAL.parchmentHi], [2, PAL.magentaHi]] });
    } else {
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4 + 0.6;
        const r = (f === 2 ? 4 : 7) + vfxHash(i + 37) * 7;
        vfxDot(ctx, m + Math.cos(a) * r, m + Math.sin(a) * r, i % 3 ? PAL.magenta : PAL.parchment);
      }
    }
  });
}

// Octagonal ring with hard steps. `gap` opens notches as it breaks apart.
function vfxSteppedRing(ctx, s, r, bands, gap = 0, count = 8, rot = 0) {
  const m = s / 2;
  const width = bands[bands.length - 1][0];
  vfxField(ctx, s, s, (px, py) => {
    const dx = Math.abs(px - m);
    const dy = Math.abs(py - m);
    const depth = r - Math.max(dx, dy, (dx + dy) * 0.72);
    if (depth < 0 || depth >= width) return null;
    if (gap) {
      const v = (((Math.atan2(py - m, px - m) + rot) / VFX_TAU + 1) % 1) * count;
      if (Math.abs(v - Math.floor(v) - 0.5) > 0.5 - gap / 2) return null;
    }
    return vfxBand(bands, depth);
  });
}

// Classic four-point gleam with concave sides.
function vfxGleam(ctx, s, r, bands) {
  const m = s / 2;
  vfxField(ctx, s, s, (px, py) => {
    const t = Math.pow((Math.sqrt(Math.abs(px - m)) + Math.sqrt(Math.abs(py - m))) / Math.sqrt(r), 2);
    return t < 1 ? vfxBand(bands, t) : null;
  });
}

function vfxBuildCounterFlash(f) {
  const s = 38;
  return vfxMake(s, s, (ctx) => {
    if (f === 0) {
      vfxPoly(ctx, [[12, 12], [19, 16], [26, 12], [22, 19], [26, 26], [19, 22], [12, 26], [16, 19]], PAL.brass);
      vfxGleam(ctx, s, 19, [[0.62, PAL.parchmentHi], [2, PAL.brassLight]]);
    } else if (f === 1) {
      vfxSteppedRing(ctx, s, 13, [[1, PAL.brassLight], [2.2, PAL.brass]]);
      // Points spear clean through the ring, cut out from it in ink.
      pxRect(ctx, 17, 5, 4, 28, PAL.ink);
      pxRect(ctx, 5, 17, 28, 4, PAL.ink);
      pxRect(ctx, 18, 1, 2, 36, PAL.brassLight);
      pxRect(ctx, 1, 18, 36, 2, PAL.brassLight);
      pxRect(ctx, 18, 4, 2, 30, PAL.parchmentHi);
      pxRect(ctx, 4, 18, 30, 2, PAL.parchmentHi);
      vfxGleam(ctx, s, 19, [[0.66, PAL.parchmentHi], [2, PAL.brassLight]]);
    } else {
      vfxSteppedRing(ctx, s, 17.5, [[1.2, PAL.brassLight], [2.4, PAL.brassDark]], 0.45, 8);
      vfxGleam(ctx, s, 10, [[0.5, PAL.parchmentHi], [2, PAL.brass]]);
      for (const [x, y] of [[10, 10], [27, 10], [10, 27], [27, 27]]) vfxSpark(ctx, x, y, 1, PAL.brassLight);
    }
  });
}

function vfxBuildShiftBurst(f) {
  const s = 38;
  return vfxMake(s, s, (ctx) => {
    if (f === 0) {
      vfxStar(ctx, s, s, { points: 12, inner: 9, radius: (i) => (i % 2 ? 13 : 17), hole: 4, bands: [[0.55, PAL.parchmentHi], [0.78, PAL.brassLight], [2, PAL.plumLight]] });
    } else if (f === 1) {
      const reach = (i) => (i % 2 ? 17 : 19);
      vfxStar(ctx, s, s, { points: 12, inner: 12.5, radius: reach, hole: 8.5, bands: [[2, PAL.plumLight]] });
      vfxStar(ctx, s, s, { points: 12, inner: 11.5, radius: (i) => reach(i) - 3, hole: 8.5, bands: [[2, PAL.plum]] });
      vfxStar(ctx, s, s, { points: 12, inner: 10, radius: () => 11.5, hole: 8.5, bands: [[2, PAL.brassLight]] });
    } else {
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * VFX_TAU;
        vfxShard(ctx, 19, 19, a, 13.5, i % 2 ? 3 : 4.2, 1.8, i % 2 ? PAL.brassLight : PAL.plumLight, i % 2 ? PAL.brass : PAL.plum);
      }
    }
  });
}

function vfxBuildWallSplat(f) {
  const s = 26;
  const m = s / 2;
  return vfxMake(s, s, (ctx) => {
    if (f === 0) {
      vfxStar(ctx, s, s, {
        points: 9, inner: 5, radius: (i) => 8.5 + vfxHash(i + 2) * 3.5, rot: 0.15,
        bands: [[0.5, PAL.parchmentHi], [0.75, PAL.brassLight], [2, PAL.brass]]
      });
    } else if (f === 1) {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * VFX_TAU + 0.3;
        vfxPuff(ctx, m + Math.cos(a) * 7.5, m + Math.sin(a) * 7.5, 3 + vfxHash(i + 12), PAL.parchmentSh, PAL.parchment, PAL.parchmentDeep);
      }
      vfxStar(ctx, s, s, { points: 5, inner: 2.5, radius: () => 6.5, rot: -Math.PI / 2, bands: [[0.55, PAL.parchmentHi], [2, PAL.brassLight]] });
      // Stone cracks splitting out between puffs.
      for (const [x0, y0, x1, y1] of [[5, 5, 8, 9], [20, 6, 17, 9], [7, 20, 9, 17], [19, 20, 17, 17]]) pxLine(ctx, x0, y0, x1, y1, PAL.ink);
    } else {
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * VFX_TAU + 0.5;
        vfxPuff(ctx, m + Math.cos(a) * 9, m + Math.sin(a) * 9, 1.5 + vfxHash(i + 22), PAL.parchmentSh, PAL.parchment, PAL.parchmentDeep);
      }
      for (const [x, y] of [[9, 8], [16, 9], [11, 16], [17, 17]]) pxRect(ctx, x, y, 2, 1, PAL.charcoalLight);
      vfxDot(ctx, 13, 12, PAL.brassLight);
    }
  });
}

// ---------------------------------------------------------------------------

export function createAbilityAssets() {
  return {
    slugs: {
      hangingZip: vfxBuildHangingZip(),
      hangingHover: vfxFrames(4, vfxBuildHangingHover),
      boosted: vfxFrames(3, vfxBuildBoosted),
      shrapnel: vfxBuildShrapnel(),
      countered: vfxBuildCountered()
    },
    needles: {
      pin: vfxFrames(4, vfxBuildPin),
      mantle: vfxFrames(3, vfxBuildMantle),
      lance: vfxFrames(3, vfxBuildLance)
    },
    traps: {
      arming: vfxFrames(2, vfxBuildTrapArming),
      armed: vfxFrames(4, vfxBuildTrapArmed),
      overcharged: vfxFrames(2, vfxBuildTrapOvercharged)
    },
    slashes: {
      snipLight: vfxFrames(3, vfxBuildSnipLight),
      snipFinisher: vfxFrames(3, vfxBuildSnipFinisher),
      rigCard: vfxFrames(3, vfxBuildRigCard),
      vonFist: vfxFrames(3, vfxBuildVonFist),
      vonMantleFist: vfxFrames(3, vfxBuildVonMantleFist)
    },
    bursts: {
      mineExplosion: vfxFrames(4, vfxBuildMineExplosion),
      shatterBurst: vfxFrames(4, vfxBuildShatterBurst),
      counterFlash: vfxFrames(3, vfxBuildCounterFlash),
      shiftBurst: vfxFrames(3, vfxBuildShiftBurst),
      wallSplat: vfxFrames(3, vfxBuildWallSplat)
    }
  };
}
