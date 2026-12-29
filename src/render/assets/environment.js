// Parahuma environment art: baked arena floor/wall plus prop sprites.
// Everything is integer pixels, palette-locked and deterministic (hash-seeded, never Math.random).
import { PAL } from '../palette.js';
import {
  applyPixelOutline, createPixelCanvas, drawPixelGrid, pxDitherEllipse, pxRect
} from '../pixels.js';

const envW = 320;
const envH = 192;

// Dark oiled walnut ramp for 8px stage floorboards; quiet low-luminance so loud actors pop.
const envWoodRamp = [
  PAL.grout,  // 0: seam / deepest recess
  '#140e0e',  // 1: oiled dark grain / bevel shadow
  '#191110',  // 2: dark walnut A
  '#1e1413',  // 3: mid oiled walnut
  '#241815',  // 4: warm dark walnut B
  '#2c1e19',  // 5: subtle satin lip / grain highlight
  '#35241e'   // 6: rare worn edge glint
];

const envBayer = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

// Shared legend for the hand-placed sprite grids.
const envLegend = {
  k: PAL.ink,
  d: PAL.wallDeep,
  g: PAL.wallMid,
  m: PAL.wallLit,
  t: PAL.wallTrim,
  c: PAL.charcoal,
  C: PAL.charcoalLight,
  h: PAL.parchmentDeep,
  D: PAL.brassDeep,
  b: PAL.brassDark,
  B: PAL.brass,
  L: PAL.brassLight,
  r: PAL.vermilionDark,
  v: PAL.vermilion,
  e: PAL.ember,
  a: PAL.amber,
  f: PAL.flameCore
};

/* ------------------------------------------------------------------ helpers */

function envPx(ctx, x, y, col) {
  ctx.fillStyle = col;
  ctx.fillRect(x, y, 1, 1);
}

function envMod(n, m) {
  return ((n % m) + m) % m;
}

function envHash(x, y, seed = 0) {
  let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(seed + 13, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 16), 2246822519);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

// Smooth value noise, used for broad wear patches.
function envNoise(x, y, cell, seed) {
  const gx = Math.floor(x / cell);
  const gy = Math.floor(y / cell);
  const fx = x / cell - gx;
  const fy = y / cell - gy;
  const top = envHash(gx, gy, seed) * (1 - fx) + envHash(gx + 1, gy, seed) * fx;
  const bot = envHash(gx, gy + 1, seed) * (1 - fx) + envHash(gx + 1, gy + 1, seed) * fx;
  return top * (1 - fy) + bot * fy;
}

function envDither(x, y, density) {
  return density > (envBayer[y & 3][x & 3] + 0.5) / 16;
}

function envInEllipse(dx, dy, rx, ry) {
  const nx = dx / (rx + 0.35);
  const ny = dy / (ry + 0.35);
  return nx * nx + ny * ny <= 1;
}

function envWood(i) {
  return envWoodRamp[Math.max(0, Math.min(envWoodRamp.length - 1, i))];
}

/* ------------------------------------------------------ wooden floorboards */

function envDrawPlank(ctx, x0, y0, w, h, col, row, bx, bw) {
  const seed = envHash(col, row, 1);
  const base = seed < 0.24 ? 2 : seed < 0.68 ? 3 : 4;
  const xStart = Math.max(bx, x0);
  const xEnd = Math.min(bx + bw, x0 + w);
  const grainOffset = envHash(col, row, 17) * 40;

  for (let y = 0; y < h; y++) {
    const wy = y0 + y;
    const isSeamY = y === h - 1;
    const isTopLip = y === 0;
    const isBotLip = y === h - 2;
    for (let wx = xStart; wx < xEnd; wx++) {
      const lx = wx - x0;
      if (isSeamY || lx === w - 1) {
        envPx(ctx, wx, wy, PAL.grout);
        continue;
      }
      let i = base;
      // Stretched horizontal grain and broad quiet oil-sheen variation.
      const grain = envNoise(wx + grainOffset, wy * 3.5, 14, 3);
      if (grain > 0.68) i += 1;
      else if (grain < 0.30) i -= 1;
      const sheen = envNoise(wx, wy * 1.4, 24, 9);
      if (envDither(wx, wy, (sheen - 0.68) * 2.2)) i += 1;
      else if (envDither(wx, wy, (0.30 - sheen) * 2.2)) i -= 1;

      if (isTopLip && envHash(wx, wy, 8) > 0.28) i = Math.min(5, base + 1);
      else if (isBotLip) i = base - 1;
      if (lx === w - 2) i -= 1;
      else if (lx === 0 && envHash(wx, wy, 7) > 0.45) i += 1;
      envPx(ctx, wx, wy, envWood(Math.min(5, i)));
    }
  }

  // Muted stage nails near each plank butt joint.
  for (const nx of [x0 + 1, x0 + w - 3]) {
    if (nx < bx + 1 || nx >= bx + bw - 1) continue;
    for (const ny of [y0 + 2, y0 + 4]) {
      envPx(ctx, nx, ny, envWood(1));
      if (envHash(nx, ny, 41) > 0.55) envPx(ctx, nx + 1, ny, envWood(5));
    }
  }
}

function envDrawFloor(ctx, arena) {
  const { x: bx, y: by, w: bw, h: bh } = arena.bounds;
  pxRect(ctx, 0, by, envW, envH - by, PAL.grout);

  const plankH = 8;
  const lengths = [32, 40, 48, 64];
  for (let row = 0; by + row * plankH < by + bh; row++) {
    const y0 = by + row * plankH;
    const h = Math.min(plankH, by + bh - y0);
    let x0 = bx - Math.floor(envHash(row, 0, 12) * 32);
    let col = 0;
    while (x0 < bx + bw) {
      const len = lengths[Math.floor(envHash(col, row, 2) * lengths.length)];
      envDrawPlank(ctx, x0, y0, len, h, col, row, bx, bw);
      x0 += len;
      col++;
    }
  }
}

/* ------------------------------------------------------------ velvet runner */

function envDrawCarpet(ctx, arena) {
  const { x: bx, w: bw } = arena.bounds;
  const { y: cy, h: ch } = arena.carpet;
  const midY = cy + ch / 2;
  const last = bx + bw - 1;

  for (let y = cy; y < cy + ch; y++) {
    const d = Math.min(y - cy, cy + ch - 1 - y);
    const topSide = y < midY;
    for (let x = bx; x <= last; x++) {
      const e = Math.min(x - bx, last - x);
      let col;
      if (d === 0) col = PAL.carpetDeep;
      else if (d === 1) col = envMod(x - 160, 8) < 2 ? PAL.brassDark : (topSide ? PAL.brass : PAL.brassDark);
      else if (d === 2) col = topSide ? PAL.brassDark : (envMod(x - 160, 8) < 2 ? PAL.brassDark : PAL.brass);
      else if (d === 3) col = PAL.carpetDeep;
      else if (d === 4 || d === 5) {
        // Woven chevron guard band between the two brass trims.
        col = envMod(x + (topSide ? d : -d), 4) < 2 ? PAL.carpetMid : PAL.carpetOuter;
      } else if (d === 6) col = envMod(x - 160, 4) === 0 ? PAL.brass : PAL.brassDark;
      else if (d === 7) col = PAL.carpetDeep;
      else {
        // Damask: interlocked diamonds, alternating fill, ogee lines and a woven bloom.
        const ax = Math.abs(envMod(x - 160 + 10, 20) - 10);
        const ay = Math.abs(envMod(y - midY + 8, 16) - 8);
        const s = ax * 8 + ay * 10;
        const inA = s < 80;
        col = inA ? PAL.carpetMain : PAL.carpetMid;
        if (Math.abs(s - 80) <= 5) col = PAL.carpetOuter;
        else {
          const ux = inA ? ax : 10 - ax;
          const uy = inA ? ay : 8 - ay;
          if (inA && Math.abs(ux * 8 + uy * 10 - 50) <= 4) col = PAL.carpetMid;
          if ((ux === 0 && uy <= 2) || (uy === 0 && ux <= 2)) col = inA ? PAL.carpetHi : PAL.carpetMain;
          if (inA && ux === 0 && uy === 0) col = PAL.carpetDeep;
          if (inA && ux === 1 && uy === 1) col = PAL.carpetOuter;
        }
        // Nap: staggered dark threads and sparse worn-out picks.
        if (y % 2 === 0 && (x + y) % 4 === 0 && col === PAL.carpetMain) col = PAL.carpetMid;
        if (envHash(x, y, 60) < 0.02) col = PAL.carpetOuter;
      }

      // Velvet sinks into shadow toward both gates.
      if (e > 6 && e < 40 && d > 7 && envDither(x, y, (40 - e) / 70)) {
        col = col === PAL.carpetHi ? PAL.carpetMain : col === PAL.carpetMain ? PAL.carpetMid : PAL.carpetOuter;
      }

      // Finished ends: knotted fringe, then a double brass bar.
      if (e <= 2) col = d === 0 ? PAL.grout : (y % 2 === 0 ? (e === 2 ? PAL.brass : PAL.brassDark) : PAL.carpetDeep);
      else if (d > 0 && (e === 3 || e === 5)) col = e === 3 ? PAL.brass : PAL.brassDark;
      else if (d > 2 && e === 4) col = PAL.carpetDeep;
      envPx(ctx, x, y, col);
    }
  }

  // Cast shadow where the runner sits proud of the stone.
  for (let x = bx; x <= last; x++) {
    envPx(ctx, x, cy + ch, PAL.grout);
    if (x & 1) envPx(ctx, x, cy + ch + 1, PAL.grout);
  }

  // Corner studs pinning the runner down.
  for (const sx of [bx + 7, last - 10]) {
    for (const sy of [cy + 2, cy + ch - 6]) {
      drawPixelGrid(ctx, sx, sy, ['kBBk', 'BLBb', 'BBbD', 'kbDk'], envLegend);
    }
  }
}

/* ---------------------------------------------------------------- medallion */

function envDrawMedallion(ctx, cx, cy) {
  const rings = [
    [26, 18, () => PAL.ink],
    [25, 17, (dx, dy) => (dx + dy * 1.4 < -12 ? PAL.brassLight : dx + dy * 1.4 < 14 ? PAL.brass : PAL.brassDark)],
    [24, 16, () => PAL.brassDark],
    [23, 15, () => PAL.carpetDeep],
    [17, 10, () => PAL.ink],
    [16, 9, (dx, dy) => (dx + dy < 6 ? PAL.brass : PAL.brassDark)],
    [15, 8, () => PAL.carpetDeep],
    [14, 7, (dx, dy) => (envDither(cx + dx, cy + dy, 0.5) ? PAL.carpetMid : PAL.carpetOuter)]
  ];
  for (const [rx, ry, shade] of rings) {
    for (let dy = -ry; dy <= ry; dy++) {
      for (let dx = -rx; dx <= rx; dx++) {
        if (envInEllipse(dx, dy, rx, ry)) envPx(ctx, cx + dx, cy + dy, shade(dx, dy));
      }
    }
  }

  // Eight brass rosette studs seated in the dark velvet band.
  const seats = [[17, -6], [10, -11], [-10, -11], [-17, -6], [-17, 6], [-10, 11], [10, 11], [17, 6]];
  seats.forEach(([dx, dy]) => {
    envPx(ctx, cx + dx - 1, cy + dy, PAL.brassDark);
    envPx(ctx, cx + dx + 1, cy + dy, PAL.brassDark);
    envPx(ctx, cx + dx, cy + dy, PAL.brass);
  });

  // Four-point compass star, each blade split into a lit and a shaded facet.
  const starX = 13;
  const starY = 7;
  for (let dy = -starY; dy <= starY; dy++) {
    for (let dx = -starX; dx <= starX; dx++) {
      const ax = Math.abs(dx);
      const ay = Math.abs(dy);
      const onH = ax <= starX && ay * 5 <= starX - ax;
      const onV = ay <= starY && ax * 3 <= starY - ay;
      if (!onH && !onV) continue;
      const lit = onV && ay > ax ? dx < 0 || (dx === 0 && dy < 0) : dy < 0 || (dy === 0 && dx < 0);
      envPx(ctx, cx + dx, cy + dy, lit ? PAL.brass : PAL.brassDark);
    }
  }
  drawPixelGrid(ctx, cx - 3, cy - 2, [
    '..kkk..',
    '.kMHMk.',
    'kMHpMMk',
    '.kMMOk.',
    '..kkk..'
  ], { k: PAL.ink, M: PAL.carpetMain, H: PAL.carpetHi, O: PAL.carpetOuter, p: PAL.parchment });

  // Compass diamonds bridging the rune band at N / E / S / W.
  const diamond = ['..k..', '.kLk.', 'kLBbk', 'kBbDk', '.kDk.', '..k..'];
  drawPixelGrid(ctx, cx - 2, cy - 16, diamond, envLegend);
  drawPixelGrid(ctx, cx - 2, cy + 11, diamond, envLegend);
  const wide = ['..kkk..', '.kLBbk.', 'kLBBbDk', '.kbbDk.', '..kkk..'];
  drawPixelGrid(ctx, cx - 23, cy - 2, wide, envLegend);
  drawPixelGrid(ctx, cx + 17, cy - 2, wide, envLegend);
}

/* --------------------------------------------------------------- north wall */

// Half-width of the pointed arch opening, indexed by rows below the apex.
const envArchHalf = [0, 1, 3, 4, 5, 6, 7, 8, 8, 9];

function envArchInside(dx, dy) {
  if (dy < 0) return false;
  return Math.abs(dx) <= envArchHalf[Math.min(dy, envArchHalf.length - 1)];
}

function envDrawBoxSeat(ctx, cx, topY, botY) {
  const half = 11;
  // Recessed interior with dim warm house-light bounce so watching silhouettes read cleanly.
  for (let y = topY; y < botY; y++) {
    const dy = y - topY;
    for (let dx = -half; dx <= half; dx++) {
      const x = cx + dx;
      const edge = Math.abs(dx) === half;
      if (edge) {
        envPx(ctx, x, y, dx < 0 ? PAL.wallTrim : PAL.wallDark);
        continue;
      }
      if (dy <= 11) {
        const dist = Math.hypot(dx * 0.85, dy - 7);
        const col = dist < 5 ? '#36211c' : dist < 8 ? '#241514' : PAL.wallDeep;
        envPx(ctx, x, y, col);
      } else {
        envPx(ctx, x, y, PAL.wallDeep);
      }
    }
  }

  // Watching silhouettes leaning over the balcony rail (deterministic per box).
  const layout = envHash(cx, 1, 77);
  const drawPatron = (px, headY, hat) => {
    // Shoulders
    pxRect(ctx, px - 3, headY + 4, 7, 5, PAL.ink);
    pxRect(ctx, px - 2, headY + 5, 5, 4, PAL.wallDeep);
    // Head
    pxRect(ctx, px - 1, headY, 3, 4, PAL.ink);
    pxRect(ctx, px - 2, headY + 1, 5, 2, PAL.ink);
    if (hat === 'top') {
      pxRect(ctx, px - 2, headY, 5, 1, PAL.ink);
      pxRect(ctx, px - 1, headY - 3, 3, 3, PAL.ink);
      envPx(ctx, px - 1, headY - 2, PAL.charcoalLight);
    } else if (hat === 'plume') {
      pxRect(ctx, px - 2, headY, 5, 1, PAL.ink);
      envPx(ctx, px + 2, headY - 1, PAL.parchmentDeep);
      envPx(ctx, px + 3, headY - 2, PAL.parchmentSh);
    } else if (hat === 'glasses') {
      envPx(ctx, px - 1, headY + 2, PAL.brassDark);
      envPx(ctx, px + 1, headY + 2, PAL.brassDark);
    }
  };
  if (layout < 0.34) {
    drawPatron(cx - 4, topY + 6, 'top');
    drawPatron(cx + 4, topY + 7, 'plume');
  } else if (layout < 0.67) {
    drawPatron(cx - 3, topY + 7, 'glasses');
    drawPatron(cx + 4, topY + 6, 'top');
  } else {
    drawPatron(cx - 5, topY + 7, 'plume');
    drawPatron(cx + 1, topY + 6, 'glasses');
  }

  // Draped crimson side curtains with brass tie-backs inside the box jambs.
  for (let y = topY + 1; y < topY + 14; y++) {
    const dy = y - topY;
    const pinch = Math.abs(dy - 9) < 2 ? 2 : dy < 6 ? 4 : 3;
    for (const side of [-1, 1]) {
      for (let k = 0; k < pinch; k++) {
        const dx = side * (half - 1 - k);
        const fold = k % 2 === 0 ? PAL.carpetMain : PAL.carpetOuter;
        envPx(ctx, cx + dx, y, dy === 9 && k === pinch - 1 ? PAL.brassLight : fold);
      }
      if (dy === 9) {
        envPx(ctx, cx + side * (half - 1), y, PAL.brass);
        envPx(ctx, cx + side * (half - 2), y, PAL.brassDark);
      }
    }
  }

  // Scalloped velvet valance curtain and brass fringe across the top of the box.
  pxRect(ctx, cx - half, topY - 1, half * 2 + 1, 1, PAL.ink);
  pxRect(ctx, cx - half, topY, half * 2 + 1, 1, PAL.brass);
  pxRect(ctx, cx + 1, topY, half, 1, PAL.brassDark);
  envPx(ctx, cx - half, topY, PAL.brassLight);
  for (let dx = -half + 1; dx <= half - 1; dx++) {
    const scallop = Math.abs(envMod(dx + 10, 7) - 3);
    const drop = 4 - Math.floor(scallop / 1.5);
    for (let dy = 1; dy <= drop; dy++) {
      let col;
      if (dy === drop) col = dx <= 0 ? PAL.brass : PAL.brassDark;
      else if (dy === 1) col = PAL.carpetDeep;
      else col = envMod(dx + 10, 3) === 0 ? PAL.carpetHi : envMod(dx + 10, 3) === 1 ? PAL.carpetMain : PAL.carpetOuter;
      envPx(ctx, cx + dx, topY + dy, col);
    }
    envPx(ctx, cx + dx, topY + drop + 1, PAL.ink);
  }

  // Brass railing, balusters, and plush crimson box apron.
  const railY = topY + 13;
  pxRect(ctx, cx - half + 1, railY - 1, half * 2 - 1, 1, PAL.ink);
  pxRect(ctx, cx - half + 1, railY, half * 2 - 1, 1, PAL.brass);
  pxRect(ctx, cx - half + 1, railY, 8, 1, PAL.brassLight);
  pxRect(ctx, cx + 4, railY, half - 4, 1, PAL.brassDark);
  for (let dx = -half + 2; dx <= half - 2; dx += 3) {
    envPx(ctx, cx + dx, railY + 1, PAL.brass);
    envPx(ctx, cx + dx, railY + 2, PAL.brassDark);
  }
  pxRect(ctx, cx - half + 1, railY + 3, half * 2 - 1, 1, PAL.carpetMain);
  pxRect(ctx, cx - half + 1, railY + 4, half * 2 - 1, 1, PAL.carpetOuter);
  pxRect(ctx, cx - half + 1, railY + 5, half * 2 - 1, 1, PAL.carpetDeep);
  envPx(ctx, cx, railY + 4, PAL.brassDark);
  pxRect(ctx, cx - half, botY - 1, half * 2 + 1, 1, PAL.wallTrim);
}

function envDrawArch(ctx, cx, topY, botY, kind) {
  if (kind === 'box') {
    envDrawBoxSeat(ctx, cx, topY, botY);
    return;
  }
  for (let y = topY - 2; y < botY; y++) {
    for (let dx = -12; dx <= 12; dx++) {
      const dy = y - topY;
      const x = cx + dx;
      if (envArchInside(dx, dy)) {
        // Recess: hard shadow thrown from the upper-left, faint bounce on the far jamb.
        let col = PAL.wallDeep;
        if (!envArchInside(dx - 1, dy) || !envArchInside(dx, dy - 1)) col = PAL.ink;
        else if (!envArchInside(dx + 1, dy)) col = PAL.wallMid;
        else if (!envArchInside(dx + 2, dy) || dy > 15) col = PAL.wallDark;
        envPx(ctx, x, y, col);
        continue;
      }
      const near = envArchInside(dx - 1, dy) || envArchInside(dx + 1, dy) || envArchInside(dx, dy + 1);
      const far = envArchInside(dx - 2, dy) || envArchInside(dx + 2, dy) || envArchInside(dx, dy + 2)
        || envArchInside(dx - 1, dy + 1) || envArchInside(dx + 1, dy + 1);
      if (near) {
        // Voussoir joints every fourth row.
        envPx(ctx, x, y, envMod(dy, 5) === 4 ? PAL.wallMid : dx <= 0 ? PAL.wallTrim : PAL.wallLit);
      } else if (far) envPx(ctx, x, y, dx <= 0 ? PAL.wallLit : PAL.wallDeep);
    }
  }
}

function envDrawBanner(ctx, cx, topY, half, crest) {
  const w = half * 2 + 1;
  const bodyH = 15;
  // Brass rod with ball finials.
  pxRect(ctx, cx - half - 2, topY - 1, w + 4, 3, PAL.ink);
  pxRect(ctx, cx - half - 2, topY, w + 4, 1, PAL.brass);
  pxRect(ctx, cx + 1, topY, half + 1, 1, PAL.brassDark);
  envPx(ctx, cx - half - 2, topY, PAL.brassLight);

  for (let dx = -half - 1; dx <= half + 1; dx++) {
    const ad = Math.abs(dx);
    const drop = topY + 1 + bodyH + Math.floor((half - ad) / 2);
    if (ad > half) {
      pxRect(ctx, cx + dx, topY + 1, 1, bodyH, PAL.ink);
      continue;
    }
    for (let y = topY + 1; y <= drop; y++) {
      const fromHem = drop - y;
      let col;
      if (ad === half || fromHem === 0) col = dx <= 0 ? PAL.brass : PAL.brassDark;
      else if (ad === half - 1 || fromHem === 1) col = PAL.carpetDeep;
      else if (ad === half - 2 || fromHem === 2) col = PAL.brassDark;
      else {
        // Soft vertical folds, lit from the left.
        const fold = envMod(dx + half, 5);
        col = fold === 0 ? PAL.carpetHi : fold === 3 ? PAL.carpetOuter : fold === 4 ? PAL.carpetMid : PAL.carpetMain;
      }
      if (y === topY + 1) col = PAL.carpetDeep;
      else if (y === topY + 2 && ad < half - 2) col = PAL.carpetOuter;
      envPx(ctx, cx + dx, y, col);
    }
    envPx(ctx, cx + dx, drop + 1, PAL.ink);
    // Tassels off alternating hem threads, longest at the point.
    if (envMod(ad, 3) === 0) {
      envPx(ctx, cx + dx, drop + 1, PAL.brassLight);
      envPx(ctx, cx + dx, drop + 2, PAL.brassDark);
      if (ad === 0) envPx(ctx, cx, drop + 3, PAL.brassDark);
    }
  }
  drawPixelGrid(ctx, cx - (crest[0].length >> 1), topY + 5, crest, envLegend);
}

const envCrestSmall = [
  'B...b',
  'BL.Bb',
  '.LBb.',
  '.kBk.',
  '.BBb.',
  '..b..'
];
const envCrestGrand = [
  'B.......b',
  'BL.....Bb',
  '.BLB.BBb.',
  '..LBBBb..',
  '..BkBkb..',
  '..BLBLb..',
  '...BBb...',
  '...kbk...',
  '....b....'
];

function envDrawNorthWall(ctx, wallH) {
  pxRect(ctx, 0, 0, envW, wallH, PAL.wallDeep);

  // Running-bond ashlar, 5px courses.
  for (let row = 0; row < 5; row++) {
    const y0 = 4 + row * 5;
    for (let n = -1; n < 30; n++) {
      const x0 = n * 12 + (row & 1) * 6;
      const tone = envHash(n, row, 80);
      const face = tone < 0.45 ? PAL.wallDark : PAL.wallMid;
      pxRect(ctx, x0, y0, 11, 4, face);
      pxRect(ctx, x0, y0, tone > 0.7 ? 10 : 5, 1, tone < 0.45 ? PAL.wallMid : PAL.wallLit);
      if (tone > 0.6) envPx(ctx, x0 + 3 + Math.floor(tone * 6), y0 + 2, PAL.wallDark);
    }
  }

  // Nine bays, symmetric around the arena centre: four theatre box seats flanking banners.
  const bay = 36;
  for (let n = -4; n <= 4; n++) {
    const cx = 160 + n * bay;
    const ring = Math.abs(n);
    envDrawArch(ctx, cx, 6, 25, ring % 2 === 0 ? 'plain' : 'box');
  }

  // Clustered pilasters between bays.
  for (let n = -5; n <= 4; n++) {
    const px = 160 + n * bay + bay / 2;
    drawPixelGrid(ctx, px - 3, 4, ['ttttmmg', '.tmmgg.', '.kkkkk.'], envLegend);
    for (let y = 7; y < 23; y++) {
      drawPixelGrid(ctx, px - 2, y, [y === 14 ? 'bBBbD' : y === 15 ? 'kkkkk' : 'tmdmg'], envLegend);
    }
    drawPixelGrid(ctx, px - 3, 23, ['.ttmmg.', 'ttttmmg'], envLegend);
  }

  // Dentilled cornice and stepped skirting.
  pxRect(ctx, 0, 0, envW, 1, PAL.ink);
  pxRect(ctx, 0, 1, envW, 1, PAL.wallTrim);
  pxRect(ctx, 0, 2, envW, 1, PAL.wallMid);
  pxRect(ctx, 0, 3, envW, 1, PAL.ink);
  for (let x = 0; x < envW; x += 4) pxRect(ctx, x, 2, 2, 1, PAL.wallLit);
  pxRect(ctx, 0, wallH - 5, envW, 1, PAL.wallTrim);
  pxRect(ctx, 0, wallH - 4, envW, 1, PAL.wallLit);
  pxRect(ctx, 0, wallH - 3, envW, 2, PAL.wallMid);
  pxRect(ctx, 0, wallH - 1, envW, 1, PAL.ink);
  for (let x = 10; x < envW; x += 18) {
    pxRect(ctx, x, wallH - 4, 1, 3, PAL.wallDark);
    envPx(ctx, x + 1, wallH - 3, PAL.wallLit);
  }

  for (let n = -4; n <= 4; n++) {
    const cx = 160 + n * bay;
    if (n === 0) envDrawBanner(ctx, cx, 6, 8, envCrestGrand);
    else if (n % 2 === 0) envDrawBanner(ctx, cx, 6, 6, envCrestSmall);
    // Horned brass keystone.
    drawPixelGrid(ctx, cx - 5, 0, [
      'kBk.....kbk',
      'kLBkkkkkBbk',
      'kkLBkLkBbkk',
      '.kkBLBbbkk.',
      '..kkBBDkk..',
      '...kkDkk...'
    ], envLegend);
  }
}

/* ------------------------------------------------- shadows, border, grates */

function envDrawAmbientOcclusion(ctx, arena) {
  const { x: bx, y: by, w: bw, h: bh } = arena.bounds;
  pxRect(ctx, bx, by, bw, 2, PAL.ink);
  pxRect(ctx, bx, by + 2, bw, 2, PAL.grout);
  for (let y = by + 4; y < by + 10; y++) {
    for (let x = bx; x < bx + bw; x++) {
      if (envDither(x, y, 0.75 - (y - by - 4) * 0.13)) envPx(ctx, x, y, PAL.grout);
    }
  }
  for (let y = by; y < by + bh; y++) {
    if (y >= arena.carpet.y && y < arena.carpet.y + arena.carpet.h) continue;
    pxRect(ctx, bx, y, 2, 1, PAL.grout);
    if (y & 1) envPx(ctx, bx + 2, y, PAL.grout);
    envPx(ctx, bx + bw - 1, y, PAL.grout);
  }
}

function envDrawBorder(ctx, arena) {
  const { x: bx, y: by, w: bw, h: bh } = arena.bounds;
  const right = bx + bw;
  const bottom = by + bh;
  const gateTop = arena.carpet.y - 1;
  const gateBot = arena.carpet.y + arena.carpet.h;

  // Side walls: capstones, then a bevel, brass inlay and ink lip facing the arena.
  for (let y = by; y < envH; y++) {
    const block = Math.floor((y - by) / 14);
    const local = (y - by) % 14;
    for (let i = 0; i < bx; i++) {
      for (const side of [0, 1]) {
        const x = side ? envW - 1 - i : i;
        const fromIn = bx - 1 - i;
        const tone = envHash(block, side, 90);
        let col;
        if (y >= bottom && fromIn < 4) col = PAL.wallDark;
        else if (fromIn === 0) col = PAL.ink;
        else if (fromIn === 1) col = side ? PAL.wallTrim : PAL.wallLit;
        else if (fromIn === 2) col = PAL.brassDark;
        else if (fromIn === 3) col = PAL.ink;
        else if (i === 0 || local === 13) col = PAL.wallDeep;
        else if (local === 0) col = PAL.wallTrim;
        else if ((side ? fromIn === 4 : i === 1)) col = PAL.wallLit;
        else {
          col = tone < 0.4 ? PAL.wallDark : PAL.wallMid;
          if (envHash(x, y, 91) < 0.08) col = PAL.wallDeep;
        }
        envPx(ctx, x, y, col);
      }
    }
  }

  // South parapet: its top edge catches the light, making the lower limit unmistakable.
  for (let y = bottom; y < envH; y++) {
    const d = y - bottom;
    for (let x = bx; x < right; x++) {
      const local = envMod(x - 160, 20);
      const tone = envHash(Math.floor((x - 160) / 20), 7, 92);
      let col;
      if (d === 0) col = PAL.ink;
      else if (d === 1) col = PAL.wallTrim;
      else if (d === 2) col = PAL.brassDark;
      else if (d === 3 || d === 9) col = PAL.ink;
      else if (local === 19) col = PAL.wallDeep;
      else if (d === 4) col = PAL.wallLit;
      else {
        col = local === 0 ? PAL.wallLit : tone < 0.4 ? PAL.wallDark : PAL.wallMid;
        if (envHash(x, y, 93) < 0.08) col = PAL.wallDeep;
      }
      envPx(ctx, x, y, col);
    }
  }

  // Bright studs riding the brass inlay.
  for (let y = by + 21; y < bottom - 8; y += 14) {
    envPx(ctx, bx - 3, y, PAL.brass);
    envPx(ctx, right + 2, y, PAL.brass);
  }
  for (let x = bx + 18; x < right - 12; x += 20) envPx(ctx, x, bottom + 2, PAL.brass);

  // Draped crimson wing curtains with brass tie-backs where the runner meets the side walls.
  for (const side of [0, 1]) {
    const at = (i) => (side ? envW - 1 - i : i);
    const gateH = gateBot - gateTop;
    const tieY = gateTop + 21;
    for (let y = gateTop; y <= gateBot; y++) {
      const dy = y - gateTop;
      const distFromTie = Math.abs(y - tieY);
      // Curtain swells full at top rod and brass-fringed hem, pinches neatly at the tie-back.
      const curtainEnd = dy <= 3 ? bx - 1 : Math.min(bx - 2, Math.max(6, Math.round(5.6 + (distFromTie / 20) * 4.4)));
      for (let i = 0; i < bx; i++) {
        let col;
        if (dy === 0 || dy === gateH) {
          col = PAL.ink;
        } else if (dy === 1 || dy === 2) {
          // Brass wing rod and header bracket.
          if (i === bx - 1) col = PAL.brassLight;
          else if (dy === 1) col = i === 0 ? PAL.ink : PAL.brass;
          else col = i === 0 ? PAL.ink : PAL.brassDark;
        } else if (dy === 3) {
          // Shadow under the wing header.
          col = i === 0 ? PAL.ink : PAL.carpetDeep;
        } else if (i === bx - 1) {
          // Open backstage edge next to the runner.
          col = envDither(at(i), y, 0.35) ? PAL.wallDeep : PAL.ink;
        } else if (i > curtainEnd) {
          // Dark backstage wing slit revealed by the pulled-back curtain.
          col = envDither(at(i), y, (bx - i) / 6) ? PAL.carpetDeep : PAL.ink;
        } else if (i === curtainEnd) {
          // Curtain inner edge caught by warm stage light / ink trim.
          col = dy === gateH - 1 ? PAL.brassDark : PAL.ink;
        } else if (i === 0) {
          col = PAL.ink;
        } else if (dy >= gateH - 2) {
          // Flared bottom hem trimmed in brass fringe.
          col = dy === gateH - 1
            ? (envMod(i, 2) === 0 ? PAL.brass : PAL.brassDark)
            : PAL.carpetDeep;
        } else {
          // Pleated velvet folds narrowing smoothly into the brass tie-back.
          const foldCoord = (i / Math.max(1, curtainEnd)) * 3.4;
          const phase = envMod(Math.floor(foldCoord * 2), 4);
          if (distFromTie <= 2) col = phase === 0 ? PAL.carpetMain : phase === 1 ? PAL.carpetMid : PAL.carpetOuter;
          else if (phase === 0) col = PAL.carpetHi;
          else if (phase === 1) col = PAL.carpetMain;
          else if (phase === 2) col = PAL.carpetMid;
          else col = PAL.carpetOuter;
          // Deep crease under the tie-back knot.
          if (distFromTie === 2 && phase === 3) col = PAL.carpetDeep;
        }
        // Gleaming brass tie-back cord wrapping the pinched waist.
        if (i >= 1 && i <= curtainEnd && y >= tieY - 1 && y <= tieY + 1) {
          if (y === tieY) col = i === curtainEnd ? PAL.brassLight : PAL.brass;
          else if (y === tieY - 1) col = i >= curtainEnd - 2 ? PAL.brassLight : PAL.brassDark;
          else col = PAL.brassDeep;
        }
        // Small dangling brass tassel just off the tie-back edge.
        if (i === Math.min(bx - 2, curtainEnd) && y >= tieY + 2 && y <= tieY + 5) {
          col = y === tieY + 2 ? PAL.brassLight : y === tieY + 5 ? PAL.brassDeep : PAL.brass;
        }
        envPx(ctx, at(i), y, col);
      }
    }
  }

  // Riveted brass corner plates wrapped around each corner of the playable bounds.
  const plate = (cornerX, cornerY, sx, sy) => {
    for (let a = 0; a < 15; a++) {
      for (let b = 0; b < 6; b++) {
        let col = b === 0 || b === 5 || a === 14 ? PAL.ink : b === 1 ? PAL.brass : b === 4 ? PAL.brassDeep : PAL.brassDark;
        if ((a === 4 || a === 11) && b === 2) col = PAL.brassLight;
        if ((a === 4 || a === 11) && b === 3) col = PAL.ink;
        // Vertical arm on the side wall, horizontal arm on the south parapet.
        envPx(ctx, cornerX + sx * b, cornerY - sy * a, col);
        if (sy > 0) envPx(ctx, cornerX - sx * a, cornerY + b, col);
      }
    }
  };
  plate(bx - 1, by, -1, -1);
  plate(right, by, 1, -1);
  plate(bx - 1, bottom, -1, 1);
  plate(right, bottom, 1, 1);
  for (const [cx, sx] of [[bx - 1, -1], [right, 1]]) {
    for (let a = 0; a < 6; a++) {
      for (let b = 0; b < 6; b++) {
        const m = Math.max(a, b);
        const col = m === 5 ? PAL.ink : m === 0 ? PAL.ink : m === 1 ? PAL.brass : m === 4 ? PAL.brassDeep : PAL.brassDark;
        envPx(ctx, cx + sx * a, bottom + b, col);
      }
    }
    envPx(ctx, cx + sx * 2, bottom + 2, PAL.brassLight);
    envPx(ctx, cx + sx * 3, bottom + 3, PAL.ink);
  }
}

// Braziers without a pedestal burn from a flush iron fire-ring set into the floor.
function envDrawFloorGrates(ctx, arena) {
  for (const br of arena.braziers) {
    const onPedestal = arena.pillars.some((p) => p.kind === 'pedestal'
      && br.x >= p.x && br.x <= p.x + p.w && br.y >= p.y - 4 && br.y <= p.y + p.h);
    if (onPedestal) continue;
    drawPixelGrid(ctx, br.x - 9, br.y - 6, [
      '......kkkkkkk......',
      '...kkkCCCCCCCkkk...',
      '..kBLckkkkkkkcbbk..',
      '.kCckkrrrkrrrkkcck.',
      '.kCkrrvrkvvkrvrkck.',
      'kCckrvvkaavakvrkcck',
      'kCckkrkvavavvkrkcck',
      '.kCkrrvkvvakrvrkck.',
      '.kCckkrrkrrrrkkcck.',
      '..kBbCkkkkkkkCbDk..',
      '...kbBLBBBBbbbDk...',
      '....kkkkkkkkkkk....'
    ], envLegend);
  }
}

/* ------------------------------------------------------------- prop sprites */

const envPillarRows = [
  '..................',
  '..L............b..',
  '.LB............bD.',
  '.BBk..........kbD.',
  '.bBBLLBBBBBBbbbDD.',
  '..kkkkkkkkkkkkkk..',
  '.tttttttttttttmmm.',
  '.mmmmmmmmmmgggggd.',
  '..bBLLBBBBBbbbDD..',
  '...kkkkkkkkkkkk...',
  '..CckhCkCCkCckck..',
  '..CckhCkCCkCckck..',
  '..ChhCCCCCCCcccc..',
  '..ckkkkkkkkkkkkk..',
  '..CckBkCkkckbkck..',
  '..CckLBkCckBbkck..',
  '..CckBLBBBbbDkck..',
  '..hcCkkBLBbkkcck..',
  '..hcCkBvBbrDkcck..',
  '..hcCkkBBbDkkcck..',
  '..CckhCkBDkCckck..',
  '..CckhCkkkkCckck..',
  '..CckCCkCCkccdck..',
  '..bBLLBBBBBbbbDD..',
  '..DbbbbbbbbDDDDk..',
  '...kkkkkkkkkkkk...',
  '..ttttttttttmmmg..',
  '..mgggggggggggdd..',
  '.tttttttttttttmmg.',
  '.mgggkggggggkgggd.',
  '.mggggkgggggkggdd.',
  '..................'
];

const envPedestalRows = [
  '................',
  '.L............b.',
  '.BL..........bD.',
  '.bBkCCCCCCCCkbD.',
  '..Ckrrvrrvrrkc..',
  '.CkrvavvavvrrkC.',
  '.CkvaafavaavrkC.',
  '.hCkrvvaavvrkcc.',
  '.bhhCCCCCCCcccD.',
  '..kCCcccccccck..',
  '...kccccccckk...',
  '..bBLBBBBBbbbD..',
  '...kkkkkkkkkk...',
  '..Btttttttmmmb..',
  '..bbggkBbkggbD..',
  '..mggkBvrDkgdd..',
  '..Bbggkbdkggbd..',
  '.ttttttttttmmmg.',
  '.mgggkggggkgddd.',
  '................'
];

const envFlameRows = [
  [ // 0: centre tongue climbing, hooking left
    '..........e.....',
    '................',
    '.....r..........',
    '.....vr.........',
    '......vr....r...',
    '..r...vev...vr..',
    '..vr.rveev.rv...',
    '..rv.veaev.vev..',
    '..vevveaaeveev..',
    '.rveeeaaaaeeevr.',
    '.rveeaaLaaaeevr.',
    '.rveaaLLLLaaevr.',
    '.rveaLLffLLaevr.',
    '.rveaLffffLaevr.',
    '..rveaLffLaevr..',
    '..rrveaLLaevrr..',
    '...rrveeeevrr...',
    '.....rrrrrr.....'
  ],
  [ // 1: whips right, left lick shortens
    '.....e..........',
    '...........v....',
    '.........r......',
    '.........vr.....',
    '........rev.....',
    '...r....veev....',
    '...vr..reaev.r..',
    '...ev..veaev.vr.',
    '..veevveaaevvev.',
    '..veeeeaaaeeeevr',
    '.rveeaaaLaaaeevr',
    '.rveaaaLLLLaaev.',
    '.rveaLLLffLLaev.',
    '.rveaLLfffLaevr.',
    '..rveaLfffLaevr.',
    '..rrveaLLLaevr..',
    '...rrveeeeevr...',
    '.....rrrrrr.....'
  ],
  [ // 2: splits into twin tongues
    '................',
    '.....v..........',
    '............e...',
    '....r.....r.....',
    '....vr....vr....',
    '...rev....rev...',
    '...veev...veev..',
    '.r.veaev.rvaev..',
    '.vrveaaevveaev.r',
    '.vevvaaaeeaaevvr',
    '.rveeaaaaaaaeevr',
    '.rveaaLLaLLaaevr',
    '.rveaLLfLfLLaevr',
    '.rveaLffffLLaev.',
    '..rveaLfffLaevr.',
    '..rrveaLLLaevr..',
    '...rrveeeevrr...',
    '.....rrrrrr.....'
  ],
  [ // 3: gathers and curls back left
    '...e............',
    '................',
    '.......r........',
    '......vr........',
    '.....rev........',
    '.r...veev...r...',
    '.vr..veaev..vr..',
    '.rv.reaaev.rev..',
    '.veveeaaaevveev.',
    'rveeeaaaaaeeeevr',
    'rveeaaaLaaaaeevr',
    '.veaaLLLLLaaevr.',
    '.veaLLffLLLaevr.',
    '.rveaLffffLaevr.',
    '.rveaLfffLaevr..',
    '..rveaLLLaevrr..',
    '...rveeeeevrr...',
    '.....rrrrrr.....'
  ]
];

function envMakeSprite(w, h, rows, outline) {
  const { canvas, ctx } = createPixelCanvas(w, h);
  drawPixelGrid(ctx, 0, 0, rows, envLegend);
  return outline ? applyPixelOutline(canvas, PAL.ink) : canvas;
}

function envMakeFirelight(rx, ry, lift) {
  const { canvas, ctx } = createPixelCanvas(72, 48);
  pxDitherEllipse(ctx, 36, 24, rx, ry, 'rgba(223,164,58,0.20)', 0.85);
  pxDitherEllipse(ctx, 36, 24 - lift, Math.round(rx * 0.58), Math.round(ry * 0.58), 'rgba(232,67,46,0.18)', 0.95);
  pxDitherEllipse(ctx, 36, 24 - lift, Math.round(rx * 0.28), Math.round(ry * 0.28), 'rgba(255,243,196,0.10)', 1);
  return canvas;
}

function envHexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function envRecolorCanvas(canvas, recolorMap) {
  const pairs = Object.entries(recolorMap).map(([src, dst]) => [...envHexToRgb(src), ...envHexToRgb(dst)]);
  if (pairs.length === 0) return;
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    for (let p = 0; p < pairs.length; p++) {
      const pr = pairs[p];
      if (d[i] === pr[0] && d[i + 1] === pr[1] && d[i + 2] === pr[2]) {
        d[i] = pr[3];
        d[i + 1] = pr[4];
        d[i + 2] = pr[5];
        break;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

/* ------------------------------------------------------------------- export */

export function createEnvironmentAssets(arena) {
  const { canvas: floorCanvas, ctx } = createPixelCanvas(envW, envH);
  envDrawFloor(ctx, arena);
  envDrawFloorGrates(ctx, arena);
  envDrawCarpet(ctx, arena);
  envDrawMedallion(ctx, 160, arena.carpet.y + Math.floor(arena.carpet.h / 2));
  envDrawAmbientOcclusion(ctx, arena);
  envDrawBorder(ctx, arena);
  envDrawNorthWall(ctx, arena.bounds.y);
  if (arena.recolor) envRecolorCanvas(floorCanvas, arena.recolor);

  return {
    floorCanvas,
    pillarSprite: envMakeSprite(18, 32, envPillarRows, true),
    pedestalSprite: envMakeSprite(16, 20, envPedestalRows, true),
    brazierFrames: envFlameRows.map((rows) => envMakeSprite(16, 18, rows, false)),
    firelightFrames: [envMakeFirelight(34, 22, 0), envMakeFirelight(31, 20, 1)]
  };
}
