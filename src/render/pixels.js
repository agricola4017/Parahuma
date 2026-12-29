const BAYER_MATRIX_4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
];

const BITMAP_FONT = {
  '0':['111','101','101','101','111'],'1':['010','110','010','010','111'],
  '2':['111','001','111','100','111'],'3':['111','001','111','001','111'],
  '4':['101','101','111','001','001'],'5':['111','100','111','001','111'],
  '6':['111','100','111','101','111'],'7':['111','001','010','010','010'],
  '8':['111','101','111','101','111'],'9':['111','101','111','001','111'],
  'A':['010','101','111','101','101'],'B':['110','101','110','101','110'],
  'C':['111','100','100','100','111'],'D':['110','101','101','101','110'],
  'E':['111','100','110','100','111'],'F':['111','100','110','100','100'],
  'G':['111','100','101','101','111'],'H':['101','101','111','101','101'],
  'I':['111','010','010','010','111'],'J':['001','001','001','101','010'],
  'K':['101','101','110','101','101'],'L':['100','100','100','100','111'],
  'M':['101','111','101','101','101'],'N':['111','101','101','101','101'],
  'O':['111','101','101','101','111'],'P':['111','101','111','100','100'],
  'Q':['111','101','101','111','001'],'R':['110','101','110','101','101'],
  'S':['011','100','010','001','110'],'T':['111','010','010','010','010'],
  'U':['101','101','101','101','111'],'V':['101','101','101','101','010'],
  'W':['101','101','101','111','101'],'X':['101','101','010','101','101'],
  'Y':['101','101','010','010','010'],'Z':['111','001','010','100','111'],
  '!':['1','1','1','0','1'],'.':['0','0','0','0','1'],'+':['000','010','111','010','000'],
  '-':['000','000','111','000','000'],':':['0','1','0','1','0'],'/':['001','001','010','100','100'],
  '[':['11','10','10','10','11'],']':['11','01','01','01','11'],'|':['1','1','1','1','1'],
  '&':['010','101','010','101','011'],',':['00','00','00','01','10'],'?':['111','001','011','000','010'],
  ' ':['0','0','0','0','0']
};

export function pxRect(ctx, x, y, w, h, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function pxStrokeRect(ctx, x, y, w, h, col) {
  ctx.strokeStyle = col;
  ctx.lineWidth = 1;
  ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, Math.round(w) - 1, Math.round(h) - 1);
}

export function pxLine(ctx, x0, y0, x1, y1, col, size = 1) {
  x0 = Math.round(x0); y0 = Math.round(y0);
  x1 = Math.round(x1); y1 = Math.round(y1);
  const dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  const dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  ctx.fillStyle = col;
  for (;;) {
    ctx.fillRect(x0, y0, size, size);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

export function pxEllipse(ctx, cx, cy, rx, ry, col) {
  cx = Math.round(cx); cy = Math.round(cy);
  ctx.fillStyle = col;
  for (let dy = -ry; dy <= ry; dy++) {
    const ny = dy / (ry + 0.25);
    if (ny * ny > 1) continue;
    const hw = Math.floor(rx * Math.sqrt(1 - ny * ny));
    ctx.fillRect(cx - hw, cy + dy, hw * 2 + 1, 1);
  }
}

export function pxEllipseRing(ctx, cx, cy, rx, ry, col, dash = 0, phase = 0) {
  const steps = Math.min(64, Math.max(18, Math.round(Math.max(rx, ry) * 3.5)));
  ctx.fillStyle = col;
  for (let i = 0; i < steps; i++) {
    if (dash > 0 && Math.floor((i + phase) / dash) % 2 === 1) continue;
    const a = (i / steps) * Math.PI * 2;
    ctx.fillRect(Math.round(cx + Math.cos(a) * rx), Math.round(cy + Math.sin(a) * ry), 1, 1);
  }
}

export function pxDitherEllipse(ctx, cx, cy, rx, ry, col, strength = 0.85) {
  cx = Math.round(cx); cy = Math.round(cy);
  ctx.fillStyle = col;
  for (let dy = -ry; dy <= ry; dy++) {
    for (let dx = -rx; dx <= rx; dx++) {
      const d2 = (dx / rx) ** 2 + (dy / ry) ** 2;
      if (d2 >= 1) continue;
      const density = (1 - Math.sqrt(d2)) * strength;
      const thr = (BAYER_MATRIX_4[(cy + dy + 400) & 3][(cx + dx + 400) & 3] + 0.5) / 16;
      if (density > thr) ctx.fillRect(cx + dx, cy + dy, 1, 1);
    }
  }
}

export function pxTri(ctx, x0, y0, x1, y1, x2, y2, col) {
  const minY = Math.floor(Math.min(y0, y1, y2));
  const maxY = Math.ceil(Math.max(y0, y1, y2));
  const pts = [[x0, y0], [x1, y1], [x2, y2]];
  ctx.fillStyle = col;
  for (let y = minY; y <= maxY; y++) {
    let lx = 1e9;
    let rx = -1e9;
    for (let i = 0; i < 3; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % 3];
      if ((ay <= y && by > y) || (by <= y && ay > y)) {
        const ix = ax + ((y - ay) / (by - ay)) * (bx - ax);
        if (ix < lx) lx = ix;
        if (ix > rx) rx = ix;
      }
    }
    if (rx >= lx) {
      ctx.fillRect(Math.round(lx), y, Math.max(1, Math.round(rx) - Math.round(lx) + 1), 1);
    }
  }
}

export function pxTextWidth(str) {
  const s = String(str).toUpperCase();
  let tw = 0;
  for (let i = 0; i < s.length; i++) {
    const g = BITMAP_FONT[s[i]] || BITMAP_FONT[' '];
    tw += g[0].length + (i < s.length - 1 ? 1 : 0);
  }
  return tw;
}

export function pxText(ctx, str, x, y, fill = '#f2e5c6', outline = null, align = 'left') {
  const s = String(str).toUpperCase();
  const tw = pxTextWidth(s);
  let sx = Math.round(align === 'center' ? x - tw / 2 : (align === 'right' ? x - tw : x));
  const sy = Math.round(y);
  if (outline) {
    ctx.fillStyle = outline;
    let cx = sx;
    for (let i = 0; i < s.length; i++) {
      const g = BITMAP_FONT[s[i]] || BITMAP_FONT[' '];
      for (let r = 0; r < 5; r++) {
        for (let c = 0; c < g[r].length; c++) {
          if (g[r][c] === '1') {
            ctx.fillRect(cx + c - 1, sy + r, 3, 1);
            ctx.fillRect(cx + c, sy + r - 1, 1, 3);
          }
        }
      }
      cx += g[0].length + 1;
    }
  }
  ctx.fillStyle = fill;
  let cx = sx;
  for (let i = 0; i < s.length; i++) {
    const g = BITMAP_FONT[s[i]] || BITMAP_FONT[' '];
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < g[r].length; c++) {
        if (g[r][c] === '1') ctx.fillRect(cx + c, sy + r, 1, 1);
      }
    }
    cx += g[0].length + 1;
  }
}

function hexColorToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function makeOutlinedSprite(w, h, drawFn, outlineHex = '#0b0710') {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const sc = c.getContext('2d');
  sc.imageSmoothingEnabled = false;
  drawFn(sc);
  if (!outlineHex) return c;

  const img = sc.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(img.data);
  const out = img.data;
  const [or, og, ob] = hexColorToRgb(outlineHex);
  const has = (x, y) => (x >= 0 && y >= 0 && x < w && y < h) && src[(y * w + x) * 4 + 3] > 0;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3] === 0 && (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1))) {
        out[i] = or;
        out[i + 1] = og;
        out[i + 2] = ob;
        out[i + 3] = 255;
      }
    }
  }
  sc.putImageData(img, 0, 0);
  return c;
}

export function makeWhiteFlashSprite(srcCanvas) {
  const c = document.createElement('canvas');
  c.width = srcCanvas.width;
  c.height = srcCanvas.height;
  const sc = c.getContext('2d');
  sc.drawImage(srcCanvas, 0, 0);
  const img = sc.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 0) {
      d[i] = 255; d[i + 1] = 240; d[i + 2] = 210;
    }
  }
  sc.putImageData(img, 0, 0);
  return c;
}

export function drawHeartPx(ctx, x, y, filled, col = '#e8432e') {
  const rows = ['.r.r.', 'rrrrr', 'rrwrr', '.rrr.', '..r..'];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < 5; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      ctx.fillStyle = filled ? (ch === 'w' ? '#f7d5ca' : col) : '#2e202c';
      ctx.fillRect(Math.round(x + c), Math.round(y + r), 1, 1);
    }
  }
}

export function createPixelCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  return { canvas, ctx };
}

export function drawPixelGrid(ctx, ox, oy, rows, charMap) {
  const bx = Math.round(ox);
  const by = Math.round(oy);
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '.' || ch === ' ') continue;
      const col = charMap[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(bx + c, by + r, 1, 1);
    }
  }
}

export function applyPixelOutline(canvas, outlineHex = '#0b0710') {
  if (!outlineHex) return canvas;
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  const img = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(img.data);
  const out = img.data;
  const [or, og, ob] = hexColorToRgb(outlineHex);
  const has = (x, y) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3] === 0 && (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1))) {
        out[i] = or;
        out[i + 1] = og;
        out[i + 2] = ob;
        out[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

export function bakeFlippedCanvas(srcCanvas) {
  const { canvas, ctx } = createPixelCanvas(srcCanvas.width, srcCanvas.height);
  ctx.save();
  ctx.translate(srcCanvas.width, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(srcCanvas, 0, 0);
  ctx.restore();
  return canvas;
}
