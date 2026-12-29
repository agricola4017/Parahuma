// Parahuma — persona-fracture transitions, psyche masks and signature spell VFX.
// Baked once at load: opaque-or-transparent pixels only, fully deterministic.
// Directional art faces RIGHT (angle 0). Radial art is centred on its canvas.
import { PAL } from '../palette.js';
import {
  applyPixelOutline,
  createPixelCanvas,
  drawPixelGrid,
  pxLine,
  pxRect,
  pxTri
} from '../pixels.js';

const FRC_TAU = Math.PI * 2;

/* ------------------------------------------------------------------ */
/* Keys                                                                */
/* ------------------------------------------------------------------ */

// Hero key: mirrors characters.js so transition frames cut in seamlessly.
// The few raw hexes are that sheet's skin and cloth ramps.
const FRC_HERO_KEY = {
  k: PAL.ink,
  w: PAL.parchmentHi, p: PAL.parchment, s: PAL.parchmentSh, d: PAL.parchmentDeep,
  f: '#eebf94', F: '#c4835f', D: '#7a463f', E: '#4f2228',
  m: PAL.magenta, M: PAL.magentaHi, n: PAL.magentaDark,
  R: '#b32c62', r: PAL.carpetHi, q: PAL.carpetMain, Q: PAL.carpetOuter,
  g: PAL.mint, G: PAL.mintHi, h: PAL.mintDark,
  u: '#34675f', t: '#21423e', T: '#162e2c',
  x: PAL.charcoal, X: PAL.charcoalLight,
  v: PAL.vermilion, V: PAL.vermilionDark,
  B: PAL.brassLight, b: PAL.brass, c: PAL.brassDark, C: PAL.brassDeep,
  1: PAL.plumDark, 2: PAL.plum, 3: PAL.plumMid, 4: PAL.plumLight, 5: '#9d5cff',
  j: '#33222f', J: '#6b4a5a'
};

// VFX key: pure PAL.
const FRC_KEY = {
  k: PAL.ink,
  W: PAL.parchmentHi, P: PAL.parchment, S: PAL.parchmentSh, p: PAL.parchmentDeep,
  H: PAL.mintHi, m: PAL.mint, d: PAL.mintDark,
  L: PAL.brassLight, b: PAL.brass, D: PAL.brassDark, e: PAL.brassDeep,
  h: PAL.magentaHi, M: PAL.magenta, x: PAL.magentaDark,
  F: PAL.flameCore, a: PAL.amber, E: PAL.ember, v: PAL.vermilion, V: PAL.vermilionDark,
  l: PAL.plumLight, u: PAL.plum, U: PAL.plumDark,
  r: PAL.carpetHi, q: PAL.carpetMain, Q: PAL.carpetOuter
};

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

function frcMake(w, h, draw, outline = PAL.ink) {
  const { canvas, ctx } = createPixelCanvas(w, h);
  draw(ctx, w, h);
  return outline ? applyPixelOutline(canvas, outline) : canvas;
}

function frcFrames(n, build) {
  return Array.from({ length: n }, (_, i) => build(i));
}

// Stable pseudo-noise in [0, 1).
function frcHash(n) {
  const s = Math.sin(n * 91.7 + 4.3) * 24634.6345;
  return s - Math.floor(s);
}

function frcDot(ctx, x, y, col) {
  ctx.fillStyle = col;
  ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
}

// Per-pixel colour picker sampled at pixel centres.
function frcField(ctx, w, h, pick) {
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const col = pick(x + 0.5, y + 0.5);
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

// Four-point comic sparkle.
function frcSpark(ctx, x, y, r, core, arm) {
  pxRect(ctx, x - r, y, r * 2 + 1, 1, arm);
  pxRect(ctx, x, y - r, 1, r * 2 + 1, arm);
  if (r > 1) {
    pxRect(ctx, x - 1, y - 1, 3, 3, arm);
    pxRect(ctx, x - 1, y, 3, 1, core);
    pxRect(ctx, x, y - 1, 1, 3, core);
  }
  frcDot(ctx, x, y, core);
}

// Spiky comic star; radius(i) is the length of spike i, bands = [[limit, colour], ...].
function frcStar(ctx, w, h, { cx, cy, points, inner, radius, rot = 0, squash = 1, bands }) {
  frcField(ctx, w, h, (px, py) => {
    const dx = px - cx;
    const dy = (py - cy) / squash;
    const r = Math.hypot(dx, dy);
    const turn = ((((Math.atan2(dy, dx) - rot) / FRC_TAU) % 1) + 1) % 1 * points;
    const near = Math.round(turn);
    const off = Math.abs(turn - near) * 2;
    const edge = inner + (radius(near % points) - inner) * Math.pow(1 - off, 1.6);
    if (r >= edge) return null;
    for (const [limit, col] of bands) if (r / edge < limit) return col;
    return bands[bands.length - 1][1];
  });
}

/* ------------------------------------------------------------------ */
/* Shift poses — wardrobe                                              */
/* ------------------------------------------------------------------ */

const FRC_SNIP_HEAD = [
  '.....w......w.....',
  '..w..ww..ww.ww.w..',
  '..ww.wwwwwwwwwww..',
  '...wwwpwwwwwwwww..',
  'w.wwwppwwwwpwwwww.',
  '.wwwwpwwwwppwwwpw.',
  '..wwppwwwwpwwppfw.',
  '.wwwpswwwpwwpfffp.',
  'wwwppswwppwpffff..',
  '..wpsswwpwpfffff..',
  '.wwpsppppfffffff..',
  '..wsssFFffffffff..',
  '.ws.ssFFfffffff...',
  '......sFFfffff....',
  '........FFFf......'
];

const FRC_RIG_HEAD = [
  '..xxxxx...........',
  '.xXXxxxxx.........',
  '.xXXxxxxxx........',
  '..xXXxxxxxx.pp....',
  '..xXXxxxxxxppvp...',
  '...hgGGgggggpvp...',
  '...hhggggggghp....',
  '..xxXXXxxxxxxxx...',
  'xXXXXXxxxxxxxxxxx.',
  '.kkxxkkkkkkkkxxxxx',
  '..pskDDDDDDDDDkk..',
  '.pps.DFFFFFFFF....',
  '..ps.DFFffffff....',
  '...s..FFfffff.....',
  '.......FFFFf......'
];

// Hair revealed when the hat jumps off his skull.
const FRC_RIG_BARE = [
  '......pp.p.p......',
  '...p.pppppppp.....',
  '...ppppppsppppp...',
  '..pppspppsppspp...'
];

const FRC_VON_HEAD = [
  '.wB............Bw.',
  '.Bb............bBw',
  '.bBb...w..w....cbB',
  '.cbB..www.www..bBb',
  '..cbBwwwwwwwwwbBc.',
  '...cbwwpwwwpwwwc..',
  '..w.wwppwwppwwww..',
  '..wwwwpwwwpfwwfpw.',
  '..wwppwwwpfffwff..',
  '.wwppswppffffff...',
  '...wpssFfffffff...',
  '...spsFFfffffff...',
  '....s.FFfffffff...',
  '.......FFfffff....',
  '........FFFf......'
];

const FRC_SNIP_COAT = [
  '.MR.........RM.',
  '.nRR.kkkkk.RRn.',
  '..qRRkkMkkRRn..',
  '..qrRRkMkRRr...',
  '..QrRRkMkRRrq..',
  '..QqrBRkRBrq...',
  '..QqrRRRRRrq...',
  '...QqrBRBrq....',
  '...QrRRRRRrq...',
  '..QqrRBrBRrrq..',
  '..QqrRRQqRRrq..',
  '.QqrrRq..QRrrq.',
  '.nnmmn....nmmn.'
];

const FRC_RIG_COAT = [
  '..ut..wwww..tu..',
  '..ubb.wvvw.bbu..',
  '..tubBwvVwBbut..',
  '..TtubBvvBbut...',
  '..TttubvVbutt...',
  '...TttbvvbtT....',
  '...TttuBcbtT....',
  '...TttubbutT....',
  '..TttuuBcuutT...',
  '..TttuutTuutT...',
  '..TtuutT.TuutT..',
  '.TttuT....Tuut..',
  '.hhhg......hhg..'
];

const FRC_VON_COAT = [
  '.54...........45.',
  '.244.........442.',
  '..2344.....4432..',
  '..2344mMmMm4432..',
  '.23344mMMMm44332.',
  '.233144nmn441332.',
  '233123cxBxc321332',
  '23312.cxxxc.21332',
  '23312.cxBxc.21332',
  '.2BBb1cxxxc1bBB2.',
  '..12331xBx133321.',
  '.1233321.1233321.',
  '1BbbbB1...1BbbbB1'
];

const FRC_SKINS = {
  snip: {
    head: FRC_SNIP_HEAD, coat: FRC_SNIP_COAT, coatDx: -7,
    pant: '#4a2338', pantSh: PAL.carpetDeep,
    boot: '#33222f', bootSh: '#21141f', bootHi: '#6b4a5a', sole: PAL.magentaDark,
    tail: [PAL.carpetMain, PAL.carpetHi, PAL.carpetOuter, PAL.magentaDark],
    scarf: ['#3b2536', '#7d5a6c', '#21141f', PAL.magenta],
    hair: [PAL.parchmentHi, PAL.parchmentHi, PAL.parchmentSh, PAL.parchment],
    sleeve: PAL.carpetHi, sleeveHi: '#b32c62', sleeveSh: PAL.carpetMain,
    cuff: PAL.magenta, glove: ['#4a3244', '#7d5a6c', '#2c1a28'],
    eye: PAL.magenta, eyeHi: PAL.magentaHi, eyeDark: PAL.magentaDark, eyeAt: [10, 8], mouthAt: [10, 12]
  },
  rig: {
    head: FRC_RIG_HEAD, coat: FRC_RIG_COAT, coatDx: -8,
    pant: '#3a4c4a', pantSh: '#243231',
    boot: '#34423f', bootSh: '#212c2b', bootHi: '#6f9488', sole: PAL.brassDark,
    tail: ['#21423e', '#34675f', '#162e2c', PAL.mintDark],
    scarf: [PAL.vermilion, PAL.ember, PAL.vermilionDark, PAL.vermilionDark],
    hair: [PAL.parchment, PAL.parchmentHi, PAL.parchmentSh, PAL.parchmentSh],
    sleeve: '#21423e', sleeveHi: '#34675f', sleeveSh: '#162e2c',
    cuff: PAL.brass, glove: [PAL.parchment, PAL.parchmentHi, PAL.parchmentSh],
    eye: PAL.mint, eyeHi: PAL.mintHi, eyeDark: PAL.mintDark, eyeAt: [8, 9], mouthAt: [9, 13]
  },
  von: {
    head: FRC_VON_HEAD, coat: FRC_VON_COAT, coatDx: -8,
    pant: '#3a2a44', pantSh: '#241a2c',
    boot: '#33222f', bootSh: '#21141f', bootHi: PAL.brass, sole: PAL.brassDark,
    tail: [PAL.plum, PAL.plumLight, PAL.plumDark, PAL.brass],
    scarf: [PAL.magenta, PAL.magentaHi, PAL.magentaDark, PAL.magentaDark],
    hair: [PAL.parchmentHi, PAL.parchmentHi, PAL.parchmentSh, PAL.parchment],
    sleeve: PAL.plumMid, sleeveHi: PAL.plumLight, sleeveSh: PAL.plum,
    cuff: PAL.brass, glove: [PAL.parchment, PAL.parchmentHi, PAL.parchmentSh],
    eye: PAL.brass, eyeHi: PAL.brassLight, eyeDark: PAL.brassDark, eyeAt: [9, 8], mouthAt: [9, 12]
  }
};

/* ------------------------------------------------------------------ */
/* Shift poses — body painters                                         */
/* ------------------------------------------------------------------ */

// Fluttering cloth or hair. cols = [body, lit edge, shaded edge, tip]
function frcRibbon(ctx, x0, y0, dx, dy, len, w0, w1, phase, amp, cols) {
  const mag = Math.max(Math.abs(dx), Math.abs(dy)) || 1;
  const sx = dx / mag;
  const sy = dy / mag;
  const flat = Math.abs(dx) >= Math.abs(dy);
  for (let i = 0; i <= len; i++) {
    const t = i / len;
    const wave = Math.round(Math.sin(i * 0.75 - phase * Math.PI * 0.5) * amp * t);
    const th = Math.max(1, Math.round(w0 + (w1 - w0) * t));
    const x = Math.round(x0 + sx * i) + (flat ? 0 : wave);
    const y = Math.round(y0 + sy * i) + (flat ? wave : 0);
    const body = i >= len - 1 ? cols[3] : cols[0];
    pxRect(ctx, x, y, flat ? 1 : th, flat ? th : 1, body);
    if (th > 1) pxRect(ctx, flat ? x : x + th - 1, y, 1, 1, cols[1]);
    if (th > 2) pxRect(ctx, x, flat ? y + th - 1 : y, 1, 1, cols[2]);
  }
}

// Sole always lands on y = 29. 'toe' lifts the heel.
function frcBoot(ctx, x, pitch, main, hi, sole) {
  const y = 29;
  if (pitch === 'toe') {
    pxRect(ctx, x - 2, y - 3, 3, 2, main);
    pxRect(ctx, x - 1, y - 1, 3, 1, main);
    pxRect(ctx, x + 1, y, 2, 1, sole);
    pxRect(ctx, x - 2, y - 3, 1, 1, hi);
    return;
  }
  pxRect(ctx, x - 1, y - 3, 3, 3, main);
  pxRect(ctx, x + 2, y - 1, 2, 1, main);
  pxRect(ctx, x - 1, y, 5, 1, sole);
  pxRect(ctx, x + 1, y - 3, 1, 1, hi);
  pxRect(ctx, x + 2, y - 1, 1, 1, hi);
}

// leg = [hipX, kneeX, kneeY, footX, pitch]
function frcLeg(ctx, leg, skin, far) {
  const [hx, kx, ky, fx, pitch] = leg;
  const pant = far ? skin.pantSh : skin.pant;
  pxLine(ctx, hx, 23, kx, ky, pant, 2);
  pxLine(ctx, kx, ky, fx - 1, 25, pant, 2);
  frcBoot(ctx, fx, pitch, far ? skin.bootSh : skin.boot, far ? skin.boot : skin.bootHi, skin.sole);
}

// arm = [shoulderX, shoulderY, elbowX, elbowY, wristX, wristY]
function frcArm(ctx, arm, skin, far) {
  const [sx, sy, ex, ey, hx, hy] = arm;
  const main = far ? skin.sleeveSh : skin.sleeve;
  const hi = far ? skin.sleeve : skin.sleeveHi;
  pxLine(ctx, sx, sy, ex, ey, main, 3);
  pxLine(ctx, ex, ey, hx, hy, main, 3);
  pxLine(ctx, sx, sy, ex, ey, hi, 1);
  pxLine(ctx, ex, ey, hx, hy, hi, 1);
  pxRect(ctx, hx, hy, 3, 3, skin.cuff);
}

// Rigid clawed hand: ink-separated fingers digging in. dir = way the fingers point.
const FRC_CLAWS = {
  right: ['.kkkk.', 'kaaaak', 'kbkkk.', 'kaaaak', 'kbkkk.', 'kbbak.', '.kkk..'],
  left: ['.kkkk.', 'kaaaak', '.kkkbk', 'kaaaak', '.kkkbk', '.kabbk', '..kkk.'],
  up: ['.k.k.k.', 'kakakak', 'kakakak', 'kbababk', '.kcbbk.', '..kkk..']
};

function frcClaw(ctx, x, y, dir, skin) {
  drawPixelGrid(ctx, x, y, FRC_CLAWS[dir], {
    k: PAL.ink, a: skin.glove[1], b: skin.glove[0], c: skin.glove[2]
  });
}

// One giant tailor's shear-blade: ring grip, pivot screw, two-tone steel.
function frcShear(ctx, x0, y0, x1, y1) {
  const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
  const ox = steep ? 1 : 0;
  const oy = steep ? 0 : 1;
  const mx = Math.round(x0 + (x1 - x0) * 0.85);
  const my = Math.round(y0 + (y1 - y0) * 0.85);
  pxLine(ctx, x0 + ox, y0 + oy, mx + ox, my + oy, PAL.parchmentSh, 1);
  pxLine(ctx, x0, y0, x1, y1, PAL.parchmentHi, 1);
  const bx = x0 - (steep ? 0 : Math.sign(x1 - x0) * 2);
  const by = y0 - (steep ? Math.sign(y1 - y0) * 2 : 0);
  pxRect(ctx, bx - 1, by - 1, 3, 3, PAL.magenta);
  pxRect(ctx, bx - 1, by - 1, 2, 1, PAL.magentaHi);
  frcDot(ctx, bx, by, PAL.ink);
}

function frcCard(ctx, x, y, flat) {
  if (flat) {
    pxRect(ctx, x, y, 4, 2, PAL.mintHi);
    pxRect(ctx, x + 1, y + 1, 2, 1, PAL.mintDark);
    return;
  }
  pxRect(ctx, x, y, 3, 4, PAL.mintHi);
  pxRect(ctx, x, y, 3, 1, PAL.parchmentHi);
  pxRect(ctx, x + 1, y + 1, 1, 2, PAL.mintDark);
}

// panic: one eye blown wide with a pinprick iris, the other screwed shut.
// flare: both eyes solid light (the streak itself is painted after the outline).
function frcEyes(ctx, x, y, mode, skin) {
  if (mode === 'panic') {
    pxRect(ctx, x - 1, y - 2, 4, 1, PAL.ink);
    pxRect(ctx, x - 1, y - 1, 4, 4, PAL.parchmentHi);
    pxRect(ctx, x - 1, y - 1, 1, 1, PAL.ink);
    pxRect(ctx, x - 1, y + 3, 3, 1, skin.eyeDark);
    pxRect(ctx, x + 1, y, 2, 2, skin.eye);
    pxRect(ctx, x + 1, y, 1, 1, PAL.ink);
    pxRect(ctx, x + 4, y, 1, 1, PAL.ink);
    pxRect(ctx, x + 5, y + 1, 1, 1, PAL.ink);
    pxRect(ctx, x + 4, y + 2, 1, 1, PAL.ink);
    return;
  }
  // brow drowned in shadow so the light has something to burn against
  pxRect(ctx, x - 2, y - 1, 8, 4, FRC_HERO_KEY.F);
  pxRect(ctx, x - 1, y - 1, 7, 3, FRC_HERO_KEY.E);
  pxRect(ctx, x - 1, y - 1, 3, 1, PAL.ink);
  pxRect(ctx, x + 4, y - 1, 2, 1, PAL.ink);
  pxRect(ctx, x + 2, y, 1, 1, PAL.ink);
  for (let i = 0; i < 2; i++) {
    pxRect(ctx, x + i * 4, y, 2, 2, PAL.parchmentHi);
    pxRect(ctx, x + i * 4, y + 2, 2, 1, skin.eye);
  }
}

function frcMouth(ctx, x, y, mode) {
  const lip = FRC_HERO_KEY.E;
  if (mode === 'scream') {
    pxRect(ctx, x, y - 1, 4, 3, lip);
    pxRect(ctx, x, y - 1, 4, 1, PAL.parchmentHi);
    pxRect(ctx, x + 1, y + 1, 2, 1, PAL.vermilion);
  } else if (mode === 'grit') {
    pxRect(ctx, x - 1, y - 1, 5, 3, lip);
    pxRect(ctx, x - 1, y, 5, 1, PAL.parchmentHi);
    pxRect(ctx, x + 1, y, 1, 1, PAL.parchmentSh);
  } else {
    pxRect(ctx, x - 1, y, 5, 1, PAL.parchmentHi);
    frcDot(ctx, x - 1, y - 1, lip);
    frcDot(ctx, x + 4, y - 1, lip);
    pxRect(ctx, x, y + 1, 3, 1, lip);
  }
}

// Broken lens streak ripping forward past the face, plus a flicker behind the near eye.
function frcEyeFlare(ctx, x, y, skin) {
  pxRect(ctx, x + 6, y + 1, 2, 1, skin.eyeHi);
  pxRect(ctx, x + 8, y + 1, 3, 1, skin.eye);
  pxRect(ctx, x + 12, y + 1, 2, 1, skin.eye);
  pxRect(ctx, x - 3, y + 1, 3, 1, skin.eye);
  pxRect(ctx, x + 5, y - 2, 1, 2, skin.eye);
  pxRect(ctx, x + 6, y - 4, 1, 2, skin.eyeHi);
}

// Jagged stress-cracks around a splitting skull.
function frcCracks(ctx, zigs, main, hi) {
  zigs.forEach((pts, i) => {
    for (let k = 0; k < pts.length - 1; k++) {
      pxLine(ctx, pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], i % 2 ? hi : main);
    }
  });
}

function frcPose(id, pose) {
  const skin = FRC_SKINS[id];
  const { canvas, ctx } = createPixelCanvas(30, 32);
  const { bx, lean = 0, sink = 0 } = pose;
  const headX = bx - 8 + Math.round(lean * 12) + (pose.headX || 0);
  const headY = 2 + sink + (pose.headY || 0);

  for (const [kind, ...r] of pose.ribbons) frcRibbon(ctx, ...r, skin[kind]);
  if (pose.back) pose.back(ctx, headX, headY);
  if (pose.farArm) frcArm(ctx, pose.farArm, skin, true);
  frcLeg(ctx, pose.legs[0], skin, true);
  frcLeg(ctx, pose.legs[1], skin, false);
  const last = skin.coat.length - 1;
  skin.coat.forEach((row, r) => {
    const y = 13 + sink + r;
    if (y <= 28) drawPixelGrid(ctx, bx + skin.coatDx + Math.round((last - r) * lean), y, [row], FRC_HERO_KEY);
  });
  if (pose.head) pose.head(ctx, headX, headY);
  else drawPixelGrid(ctx, headX, headY, skin.head, FRC_HERO_KEY);
  const ex = headX + skin.eyeAt[0];
  const ey = headY + skin.eyeAt[1];
  frcEyes(ctx, ex, ey, pose.eyes, skin);
  frcMouth(ctx, headX + skin.mouthAt[0], headY + skin.mouthAt[1], pose.mouth);
  if (id === 'snip') {
    pxLine(ctx, headX + 3, headY + 1, headX + 7, headY + 6, PAL.magenta);
    pxLine(ctx, headX + 7, headY + 2, headX + 4, headY + 6, PAL.magentaDark);
    pxRect(ctx, headX + 2, headY, 2, 2, PAL.magenta);
    pxRect(ctx, headX + 7, headY + 1, 2, 2, PAL.magentaHi);
  }
  if (pose.nearArm) frcArm(ctx, pose.nearArm, skin, false);
  if (pose.over) pose.over(ctx, headX, headY, skin);
  applyPixelOutline(canvas, PAL.ink);
  if (pose.eyes === 'flare') frcEyeFlare(ctx, ex, ey, skin);
  if (pose.glow) pose.glow(ctx, headX, headY);
  return canvas;
}

function frcShiftSnip() {
  return [
    // Doubled over, nails in the scalp, scissor-pins rattling loose.
    frcPose('snip', {
      bx: 14, lean: -0.08, sink: 3, eyes: 'panic', mouth: 'scream',
      legs: [[15, 17, 26, 20, 'flat'], [11, 11, 26, 7, 'flat']],
      ribbons: [
        ['hair', 7, 9, -1, -0.3, 6, 3, 1, 0, 1.5],
        ['scarf', 8, 20, -1, -0.2, 7, 3, 2, 1, 2],
        ['tail', 8, 23, -1, 0.3, 6, 4, 2, 0, 1.2]
      ],
      farArm: [18, 20, 24, 17, 22, 13],
      nearArm: [8, 20, 3, 18, 4, 14],
      over: (c, x, y, skin) => {
        frcClaw(c, x + 1, y + 5, 'right', skin);
        frcClaw(c, x + 14, y + 4, 'left', skin);
      },
      glow: (c) => frcCracks(c, [
        [[2, 7], [4, 5], [3, 3], [5, 1]],
        [[23, 6], [25, 5], [24, 3], [27, 1]],
        [[26, 9], [28, 8]]
      ], PAL.magenta, PAL.magentaHi)
    }),
    // Marionette-snapped upright, both shears flung wide.
    frcPose('snip', {
      bx: 14, lean: 0, sink: 0, eyes: 'flare', mouth: 'grin',
      legs: [[15, 18, 25, 19, 'flat'], [11, 9, 25, 8, 'flat']],
      ribbons: [
        ['hair', 7, 7, -1, -0.7, 6, 3, 1, 1, 1.5],
        ['scarf', 9, 16, -1, -0.45, 8, 3, 2, 1, 2],
        ['tail', 9, 21, -1, 0.35, 8, 5, 2, 0, 1.4],
        ['tail', 18, 22, 1, 0.45, 7, 4, 2, 2, 1.2]
      ],
      back: (c) => frcShear(c, 24, 18, 27, 9),
      farArm: [17, 17, 21, 19, 23, 18],
      nearArm: [8, 17, 5, 20, 3, 19],
      over: (c) => frcShear(c, 4, 23, 1, 29),
      glow: (c) => frcSpark(c, 27, 8, 1, PAL.parchmentHi, PAL.magentaHi)
    })
  ];
}

function frcShiftRig() {
  return [
    // Crushing the hat down over his ears while the marked deck spills out.
    frcPose('rig', {
      bx: 14, lean: -0.1, sink: 3, eyes: 'panic', mouth: 'grit',
      legs: [[15, 17, 26, 20, 'flat'], [11, 12, 26, 7, 'flat']],
      ribbons: [
        ['scarf', 9, 19, -1, -0.3, 8, 2, 3, 1, 2],
        ['tail', 8, 23, -1, 0.3, 6, 4, 3, 0, 1.2]
      ],
      farArm: [18, 20, 24, 17, 22, 13],
      nearArm: [8, 20, 3, 18, 4, 13],
      over: (c, x, y, skin) => {
        frcClaw(c, x + 1, y + 3, 'right', skin);
        frcClaw(c, x + 13, y + 4, 'left', skin);
        frcCard(c, 25, 23, false);
        frcCard(c, 1, 27, true);
      },
      glow: (c) => frcCracks(c, [
        [[1, 9], [3, 7], [2, 5], [4, 3]],
        [[20, 5], [22, 4], [21, 2], [24, 1]],
        [[25, 8], [27, 6], [28, 7]]
      ], PAL.mint, PAL.mintHi)
    }),
    // Hat jumps clean off as the dealer's light fills the skull.
    frcPose('rig', {
      bx: 14, lean: 0, sink: 2, headY: -1, eyes: 'flare', mouth: 'grin',
      legs: [[15, 18, 25, 19, 'flat'], [11, 9, 25, 8, 'flat']],
      ribbons: [
        ['scarf', 9, 17, -1, -0.5, 8, 2, 4, 1, 2],
        ['tail', 9, 22, -1, 0.25, 8, 5, 3, 0, 1.4],
        ['tail', 18, 22, 1, 0.4, 7, 5, 2, 2, 1.2]
      ],
      head: (c, x, y) => {
        drawPixelGrid(c, x, y + 10, FRC_RIG_HEAD.slice(10), FRC_HERO_KEY);
        drawPixelGrid(c, x, y + 7, FRC_RIG_BARE, FRC_HERO_KEY);
        drawPixelGrid(c, x - 2, y - 2, FRC_RIG_HEAD.slice(0, 9), FRC_HERO_KEY);
      },
      farArm: [17, 19, 21, 20, 23, 17],
      nearArm: [9, 19, 5, 21, 3, 19],
      over: (c, x, y, skin) => {
        frcClaw(c, 22, 12, 'up', skin);
        frcCard(c, 25, 6, false);
        frcCard(c, 1, 15, true);
      },
      glow: (c) => {
        frcDot(c, 22, 5, PAL.mintHi);
        frcDot(c, 27, 3, PAL.mint);
        frcDot(c, 2, 11, PAL.mint);
      }
    })
  ];
}

function frcShiftVon() {
  return [
    // The only time his hands ever leave his pockets: wrenching at his own horns.
    frcPose('von', {
      bx: 14, lean: -0.08, sink: 3, eyes: 'panic', mouth: 'grit',
      legs: [[15, 17, 26, 20, 'flat'], [11, 12, 26, 7, 'flat']],
      ribbons: [
        ['scarf', 8, 19, -1, -0.3, 7, 3, 2, 1, 2],
        ['tail', 7, 23, -1, 0.3, 5, 4, 3, 0, 1.2]
      ],
      farArm: [19, 19, 25, 16, 23, 12],
      nearArm: [7, 19, 2, 17, 3, 13],
      over: (c, x, y, skin) => {
        frcClaw(c, x, y + 3, 'right', skin);
        frcClaw(c, x + 14, y + 3, 'left', skin);
      },
      glow: (c) => frcCracks(c, [
        [[10, 1], [11, 3], [10, 4], [12, 6]],
        [[15, 6], [14, 4], [16, 3], [15, 1]],
        [[27, 6], [28, 4]]
      ], PAL.vermilion, PAL.brassLight)
    }),
    // Hands already back in the pockets; the coat erupts like bat wings.
    frcPose('von', {
      bx: 14, lean: 0, sink: 0, eyes: 'flare', mouth: 'grin',
      legs: [[15, 18, 25, 19, 'flat'], [11, 9, 25, 8, 'flat']],
      ribbons: [
        ['scarf', 9, 15, -1, -0.6, 8, 3, 2, 1, 2]
      ],
      back: (c) => {
        pxTri(c, 9, 15, 1, 18, 10, 28, PAL.plum);
        pxTri(c, 9, 18, 1, 26, 10, 28, PAL.plumDark);
        pxTri(c, 19, 15, 28, 18, 18, 28, PAL.plumMid);
        pxTri(c, 19, 18, 27, 26, 18, 28, PAL.plum);
        pxLine(c, 9, 15, 1, 18, PAL.brass);
        pxLine(c, 19, 15, 28, 18, PAL.brassLight);
        pxLine(c, 8, 20, 1, 26, PAL.plumLight);
        pxLine(c, 20, 20, 27, 26, PAL.plumLight);
      },
      glow: (c) => {
        frcDot(c, 2, 14, PAL.amber);
        frcDot(c, 4, 29, PAL.ember);
        frcDot(c, 26, 29, PAL.amber);
        frcDot(c, 27, 14, PAL.flameCore);
        frcDot(c, 28, 22, PAL.ember);
      }
    })
  ];
}

/* ------------------------------------------------------------------ */
/* Psyche masks (28x28)                                                */
/* ------------------------------------------------------------------ */

// Left halves, mirrored about the centre line.
const FRC_MASK_SNIP = [
  '......PWWW',
  '...PWWWWWW',
  '..PWWWWWWW',
  '.PWWWWWWWW',
  '.WkkWWWWWW',
  'PWkMkkWWWW',
  'PWkhMMkkWW',
  'PWWkMhMkWP',
  'PkWWkkkWWS',
  'kMkWWWWWWS',
  'kMMkkWWWWW',
  'SkWMWkkkkk',
  '.SkMWMWMWM',
  '.SkkMWMWMW',
  '..SkkkMWMW',
  '...SSkkkkk',
  '.....SSPPP'
];

const FRC_MASK_RIG = [
  '............H',
  '...........mH',
  '..........mmH',
  '..v......mmmH',
  '.vEv....mmmmm',
  'vEFEv...mmkmm',
  '.vEv.....k.dm',
  '..v...L....dm',
  '..b..bLb..bbL',
  '..bL.bLb.bbLL',
  '..bbLbbbLbbLv',
  '..DbbbbbbbbLv',
  'm..DDDDDDDDDD',
  'mm.dddddddddd',
  'mHmmmmmmmmddd',
  '.mHHHHHHmmmmm',
  '.mkkkkkmHHmmm',
  '.mkFLLkkkmHmm',
  '..mkkFLLkkmmH',
  '..dmkkkkkkmmm',
  '...dmmmmmmmdd',
  '..k.ddddddd..',
  '.kWk.........',
  '.kbWkkkkkkkkk',
  '..kkWkWWkWWkW',
  '....kkkkkkkkk'
];

const FRC_MASK_VON = [
  '..W..........',
  '.LW..........',
  '.Lb.........L',
  'LbD......L..b',
  'Lb.......b.Lv',
  'LbD...L..bLbv',
  'bLb...b.lbbbb',
  'bbLb..bblbbbL',
  'DbbLbblLbLbbb',
  '.DbbLbDDDDDDD',
  '..DbbvvvVvvvE',
  '...DvvvvvVvvE',
  '...vEvvvvvVvv',
  '...vkkvvvvvvv',
  '...vkakkvvvvE',
  '...VkFFakkvvv',
  '...VvkaFFkvvv',
  '....VvkkkkvVk',
  '....VVvvvvvVk',
  '.....VVvvvvvv',
  '....bkVVkkkkk',
  '....LWkWkWWkW',
  '.....WkkWkWWk',
  '......kVkkkkk',
  '......VVvvVvv',
  '........VVVvv'
];

const FRC_MASKS = {
  snip: {
    half: FRC_MASK_SNIP, y: 6,
    rim: PAL.magenta, fill: PAL.carpetDeep, hot: PAL.magentaHi, dark: PAL.magentaDark,
    hotFrom: 'Mh', burst: [PAL.magentaDark, PAL.magenta], points: 16
  },
  rig: {
    half: FRC_MASK_RIG, y: 1,
    rim: PAL.mint, fill: PAL.hudBg, hot: PAL.brassLight, dark: PAL.mintDark,
    hotFrom: 'FLW', burst: [PAL.mintDark, PAL.mint], points: 16
  },
  von: {
    half: FRC_MASK_VON, y: 1,
    rim: PAL.brass, fill: PAL.plumDark, hot: PAL.vermilion, dark: PAL.plumLight,
    hotFrom: 'FaW', burst: [PAL.plum, PAL.plumLight], points: 16
  }
};

function frcMirror(half) {
  return half.map((row) => row + row.split('').reverse().join(''));
}

// Crossed scissors riding behind SNIP's grin.
function frcMaskScissors(ctx, steel, edge, grip) {
  for (const s of [1, -1]) {
    const mx = (x) => (s > 0 ? x : 27 - x);
    pxLine(ctx, mx(2), 2, mx(18), 22, edge);
    pxLine(ctx, mx(3), 2, mx(19), 22, steel);
    pxLine(ctx, mx(3), 4, mx(18), 23, steel);
    pxRect(ctx, s > 0 ? 20 : 3, 20, 5, 6, grip);
    pxRect(ctx, s > 0 ? 21 : 4, 21, 3, 4, PAL.ink);
  }
}

// Mask layer only, already ink-outlined. silhouette = dark fill, neon rim, hot features.
function frcMaskFace(id, silhouette) {
  const m = FRC_MASKS[id];
  const rows = frcMirror(m.half);
  const ox = 14 - rows[0].length / 2;
  const { canvas, ctx } = createPixelCanvas(28, 28);
  if (id === 'snip') {
    if (silhouette) frcMaskScissors(ctx, m.dark, m.rim, m.dark);
    else frcMaskScissors(ctx, PAL.parchmentSh, PAL.parchmentHi, PAL.magenta);
    applyPixelOutline(canvas, PAL.ink);
  }
  const face = frcMake(28, 28, (c) => {
    if (!silhouette) {
      drawPixelGrid(c, ox, m.y, rows, FRC_KEY);
      return;
    }
    const solid = (r, q) => rows[r] !== undefined && rows[r][q] !== undefined && rows[r][q] !== '.';
    rows.forEach((row, r) => {
      for (let q = 0; q < row.length; q++) {
        if (row[q] === '.') continue;
        const rim = !solid(r - 1, q) || !solid(r + 1, q) || !solid(r, q - 1) || !solid(r, q + 1);
        const hot = m.hotFrom.includes(row[q]) && !rim;
        frcDot(c, ox + q, m.y + r, hot ? m.hot : rim ? m.rim : m.fill);
      }
    });
  });
  ctx.drawImage(face, 0, 0);
  return canvas;
}

function frcMaskPeak(id) {
  const m = FRC_MASKS[id];
  return frcMake(28, 28, (ctx) => {
    frcStar(ctx, 28, 28, {
      cx: 14, cy: 14, points: m.points, inner: 11, rot: -Math.PI / 2,
      radius: (i) => [13, 14, 17.5, 14][i % 4],
      bands: [[0.86, m.burst[0]], [2, m.burst[1]]]
    });
    ctx.drawImage(frcMaskFace(id, false), 0, 0);
    if (id === 'snip') frcSpark(ctx, 23, 4, 3, PAL.parchmentHi, PAL.magentaHi);
  });
}

// Splits the finished mask along jagged radial cracks and throws the pieces outward.
function frcMaskShatter(id) {
  const m = FRC_MASKS[id];
  const src = frcMaskFace(id, false).getContext('2d').getImageData(0, 0, 28, 28).data;
  const n = 6;
  return frcMake(28, 28, (ctx) => {
    for (let y = 0; y < 28; y++) {
      for (let x = 0; x < 28; x++) {
        const i = (y * 28 + x) * 4;
        if (!src[i + 3]) continue;
        const dx = x - 13.5;
        const dy = y - 13.5;
        const r = Math.hypot(dx, dy);
        const turn = ((Math.atan2(dy, dx) / FRC_TAU + 1) % 1) * n + Math.sin(r * 1.1) * 0.16;
        const sector = ((Math.floor(turn) % n) + n) % n;
        const cut = 7.5 + frcHash(sector + 3) * 3;
        const outer = r > cut;
        const shard = sector * 2 + (outer ? 1 : 0);
        // crack gaps, hollowed heart, and some shards already burnt away
        const gap = Math.min(turn - Math.floor(turn), Math.ceil(turn) - turn) * (FRC_TAU / n) * r;
        if (gap < 0.55 || Math.abs(r - cut) < 0.6 || r < 2.6) continue;
        if (outer && frcHash(shard + 21) < 0.12) continue;
        const a = ((sector + 0.5) / n) * FRC_TAU;
        const push = outer ? 2.6 : 1.6;
        const nx = x + Math.round(Math.cos(a) * push);
        const ny = y + Math.round(Math.sin(a) * push);
        if (nx < 1 || ny < 1 || nx > 26 || ny > 26) continue;
        const dim = frcHash(shard + 40) < 0.35;
        const lum = src[i] + src[i + 1] + src[i + 2];
        frcDot(ctx, nx, ny, dim ? (lum > 380 ? m.rim : m.dark) : `rgb(${src[i]},${src[i + 1]},${src[i + 2]})`);
      }
    }
    frcSpark(ctx, 14, 14, 2, PAL.flameCore, m.hot);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * FRC_TAU + frcHash(k) * 0.5;
      const rad = 9 + frcHash(k + 9) * 5;
      frcDot(ctx, 13.5 + Math.cos(a) * rad, 13.5 + Math.sin(a) * rad, k % 2 ? m.hot : m.rim);
    }
  });
}

function frcBuildMask(id) {
  return [frcMaskFace(id, true), frcMaskPeak(id), frcMaskShatter(id)];
}

/* ------------------------------------------------------------------ */
/* RIG — loaded dice                                                   */
/* ------------------------------------------------------------------ */

const FRC_DIE_BODY = [
  '..............',
  '..LLLLLLLLLb..',
  '.LFWWWWWWWWFb.',
  '.LWWWWWWWWWPb.',
  '.LWWWWWWWWWPD.',
  '.LWWWWWWWWWPD.',
  '.LWWWWWWWWWPD.',
  '.LWWWWWWWWWPD.',
  '.LWWWWWWWWWPD.',
  '.LWWWWWWWWWPD.',
  '.bWWWWWWWWWPD.',
  '.bLPPPPPPPPLD.',
  '..bbDDDDDDDD..',
  '..............'
];

// Pip slots on a 3x3 lattice: [column, row]
const FRC_PIPS = [
  [],
  [[0, 0], [2, 2]],
  [[0, 0], [1, 1], [2, 2]],
  [[0, 0], [2, 0], [0, 2], [2, 2]],
  [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]],
  [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]]
];

function frcBuildDie(face) {
  return frcMake(14, 14, (ctx) => {
    drawPixelGrid(ctx, 0, 0, FRC_DIE_BODY, FRC_KEY);
    if (face === 0) {
      // the ace is a fat blood-red eye
      drawPixelGrid(ctx, 5, 5, ['.vv.', 'vEvV', 'vvvV', '.VV.'], FRC_KEY);
      return;
    }
    for (const [c, r] of FRC_PIPS[face]) pxRect(ctx, 3 + c * 3, 3 + r * 3, 2, 2, PAL.ink);
  });
}

function frcBuildJackpot() {
  return frcMake(16, 16, (ctx) => drawPixelGrid(ctx, 0, 0, [
    '.......FF.......',
    '.m.....LL.....m.',
    '..Hm...bb...mH..',
    '..mFLLLLLLLLFm..',
    '...LFbbbbbbFL...',
    '...LbFFFFFFbb...',
    '...LbFFmmFFbb...',
    'FLbLbFmHHmFbbbLF',
    'FLbLbFmHHmFbbbLF',
    '...LbFFmmFFbD...',
    '...LbFFFFFFbD...',
    '...bFbbbbbbFD...',
    '..mFbbDDDDDDFm..',
    '..Hm...bb...mH..',
    '.m.....LL.....m.',
    '.......FF.......'
  ], FRC_KEY));
}

/* ------------------------------------------------------------------ */
/* SNIP — garrote hook & grand hemline shears                          */
/* ------------------------------------------------------------------ */

const FRC_HOOKS = [
  [
    '..............',
    '......hMMh....',
    '..LL....xMM...',
    '.bLbb..h.xMM..',
    'xbMMLMMMMMhWW.',
    '.DxxbxxxxxhW..',
    '..DD....xMM...',
    '.x....xMMx....',
    'x.............',
    '..............'
  ],
  [
    '..............',
    '......hMMh....',
    '..LL....xMM...',
    '.bLbb....xMM..',
    '.bxMLMMhhMWWW.',
    'xDMMbxxxxxMW..',
    '.xDD....xMM...',
    '......xMMx....',
    '..............',
    '..............'
  ]
];

// Colour of a pixel in one half's local space: +x to the tip, cutting edge on y = 0,
// spine on -y, finger ring trailing behind on +y.
function frcShearHalf(lx, ly) {
  const ring = Math.hypot((lx + 13.5) / 1.15, ly - 5.5);
  if (ring < 5.2) {
    if (ring < 2.7) return null;
    return ly - 5.5 + (lx + 13.5) * 0.5 < -1 ? PAL.magentaHi : ring > 4.2 ? PAL.magentaDark : PAL.magenta;
  }
  if (lx > -10.5 && lx < 0) {
    // shank swells from the ring into the pivot
    const mid = 2.6 + (lx / 10.5) * -1.4 - 2;
    if (Math.abs(ly - mid) < 2.1) return ly < mid - 0.8 ? PAL.magentaHi : ly > mid + 0.9 ? PAL.magentaDark : PAL.magenta;
  }
  if (lx >= -1 && lx < 25) {
    const t = Math.max(0, lx) / 25;
    const depth = 7 * Math.pow(1 - t, 0.62);
    if (ly <= 1.5 && ly > 1.5 - depth) {
      const u = (1.5 - ly) / depth;
      if (1.5 - ly < 1.2) return PAL.parchmentHi;
      if (u > 0.74) return t < 0.62 ? PAL.carpetHi : PAL.magenta;
      return u > 0.52 ? PAL.parchmentSh : PAL.parchment;
    }
  }
  return null;
}

function frcBuildHemline(f) {
  const open = [0.68, 0.32, 0][f];
  const px0 = 20;
  const py0 = 24;
  const half = (side) => frcMake(48, 48, (ctx) => {
    const c = Math.cos(open);
    const s = Math.sin(open);
    frcField(ctx, 48, 48, (x, y) => {
      const dx = x - px0;
      const dy = (y - py0) * side;
      return frcShearHalf(dx * c - dy * s, dx * s + dy * c);
    });
  });
  const { canvas, ctx } = createPixelCanvas(48, 48);

  if (f === 1) {
    // broken speed arcs swept out behind each closing blade
    const smear = frcMake(48, 48, (sc) => frcField(sc, 48, 48, (x, y) => {
      const r = Math.hypot(x - px0, y - py0);
      const a = Math.abs(Math.atan2(y - py0, x - px0));
      const lane = Math.floor((r - 12) / 4);
      const lag = a - open - 0.12;
      if (r < 12 || r > 26 || (r - 12) % 4 > 2 - lag * 2.2 || lag < 0 || lag > 0.3 + lane * 0.1) return null;
      return lag < 0.18 ? PAL.parchment : lag < 0.38 ? PAL.magentaHi : PAL.magenta;
    }));
    ctx.drawImage(smear, 0, 0);
  }
  ctx.drawImage(half(-1), 0, 0);
  ctx.drawImage(half(1), 0, 0);

  const deco = frcMake(48, 48, (dc) => {
    // brass pivot screw
    pxRect(dc, px0 - 2, py0 - 1, 4, 2, PAL.brass);
    pxRect(dc, px0 - 1, py0 - 2, 2, 4, PAL.brass);
    pxRect(dc, px0 - 1, py0 - 2, 2, 1, PAL.brassLight);
    pxRect(dc, px0 - 1, py0 - 1, 1, 1, PAL.flameCore);
    if (f === 0) {
      frcSpark(dc, 41, 8, 2, PAL.parchmentHi, PAL.magentaHi);
      frcSpark(dc, 41, 39, 2, PAL.parchmentHi, PAL.magentaHi);
    }
    if (f === 2) {
      // slammed shut: tapered X flash across the bite
      const cx = 34;
      const cy = 24;
      for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const reachY = sx > 0 ? 20 : 17;
        for (let k = 0; k <= reachY; k++) {
          const th = k < 6 ? 5 : k < 11 ? 3 : 1;
          const x = cx + sx * Math.round(k * 0.62);
          pxRect(dc, x - (th >> 1), cy + sy * k, th, 1, k < 11 ? PAL.magentaHi : PAL.magenta);
          if (th > 1) pxRect(dc, x - (th >> 1) + 1, cy + sy * k, th - 2, 1, PAL.parchmentHi);
        }
      }
      pxRect(dc, cx - 3, cy - 1, 7, 3, PAL.flameCore);
      // severed threads spat off the edge
      for (const [x, y, w] of [[24, 13, 3], [22, 34, 4], [40, 16, 4], [41, 31, 3], [27, 8, 2], [43, 35, 2]]) {
        pxRect(dc, x, y, w, 1, PAL.magenta);
        frcDot(dc, x + w - 1, y, PAL.magentaHi);
      }
    }
  });
  ctx.drawImage(deco, 0, 0);
  return canvas;
}

/* ------------------------------------------------------------------ */
/* RIG — all-in roulette                                               */
/* ------------------------------------------------------------------ */

// The wheel has 90-degree symmetry, so three 30-degree steps loop seamlessly.
function frcBuildRoulette(f) {
  const rot = (f / 3) * (Math.PI / 2);
  const pockets = 16;
  const cx = 28;
  const cy = 28;
  const felt = [
    [PAL.carpetMain, PAL.carpetHi],
    [PAL.plumDark, PAL.plum],
    [PAL.carpetMain, PAL.carpetHi],
    [PAL.mintDark, PAL.mint]
  ];
  return frcMake(56, 56, (ctx) => {
    frcField(ctx, 56, 56, (x, y) => {
      const dx = x - cx;
      const dy = y - cy;
      const r = Math.hypot(dx, dy);
      const lit = (dx + dy) / (r || 1);
      const brass = lit < -0.75 ? PAL.brassLight : lit > 0.8 ? PAL.brassDark : PAL.brass;
      const a = Math.atan2(dy, dx) - rot;
      if (r > 27) return null;
      if (r > 24.6) {
        // studded outer rail
        const stud = ((((a / FRC_TAU) * 24) % 1) + 1) % 1;
        return r > 25.2 && r < 26.4 && stud < 0.28 ? PAL.flameCore : brass;
      }
      if (r > 23.6) return PAL.ink;
      if (r > 15) {
        const t = ((((a / FRC_TAU) % 1) + 1) % 1) * pockets;
        const edge = Math.min(t % 1, 1 - (t % 1)) * (FRC_TAU / pockets) * r;
        if (edge < 0.55) return PAL.brass;
        const [base, glow] = felt[Math.floor(t) % 4];
        return r > 21.8 ? glow : base;
      }
      if (r > 14) return PAL.ink;
      if (r > 12.2) return brass;
      // four turned-brass spokes with mint veins
      const arm = ((a % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2);
      const off = Math.min(arm, Math.PI / 2 - arm);
      const side = Math.sin(off) * r;
      if (r > 5.4 && side < 1.6) return side < 0.6 ? PAL.mintHi : PAL.brass;
      if (r > 7.2) return null;
      if (r > 5.4) return brass;
      if (r > 4.4) return PAL.ink;
      return lit < -0.5 && r > 1.5 ? PAL.mintHi : r < 1.6 ? PAL.flameCore : PAL.mint;
    });
    // suit pip in every pocket
    for (let i = 0; i < pockets; i++) {
      const a = rot + ((i + 0.5) / pockets) * FRC_TAU;
      const x = Math.floor(cx + Math.cos(a) * 18.6);
      const y = Math.floor(cy + Math.sin(a) * 18.6);
      const kind = i % 4;
      const col = kind === 3 ? PAL.mintHi : kind === 1 ? PAL.parchment : PAL.brassLight;
      pxRect(ctx, x - 1, y, 3, 1, col);
      pxRect(ctx, x, y - 1, 1, 3, col);
      if (kind === 3) pxRect(ctx, x, y, 1, 1, PAL.flameCore);
    }
    // ivory ball skitters against the spin, a third of a lap per frame
    const b = -0.9 - (f / 3) * FRC_TAU;
    const bx = Math.round(cx + Math.cos(b) * 22) - 2;
    const by = Math.round(cy + Math.sin(b) * 22) - 2;
    drawPixelGrid(ctx, bx - 1, by - 1, ['.kkkk.', 'kWWWPk', 'kWWWPk', 'kWWPSk', 'kPPSSk', '.kkkk.'], FRC_KEY);
  });
}

/* ------------------------------------------------------------------ */
/* VON — royal decree crater (48x36, floor perspective)                 */
/* ------------------------------------------------------------------ */

const FRC_CRATER = { cx: 24, cy: 18, squash: 0.7, cracks: 9 };

function frcCraterCrack(i, reach) {
  const { cx, cy, squash, cracks } = FRC_CRATER;
  const a0 = ((i + 0.2 + frcHash(i) * 0.5) / cracks) * FRC_TAU;
  const len = reach * (0.78 + frcHash(i + 20) * 0.22);
  return [0.25, 0.5, 0.75, 1].map((t, k) => {
    const a = a0 + (k % 2 ? 1 : -1) * (0.08 + frcHash(i * 4 + k) * 0.13);
    return [cx + Math.cos(a) * len * t, cy + Math.sin(a) * len * t * squash];
  });
}

function frcCraterCracks(ctx, reach, hot, warm, cool) {
  for (let i = 0; i < FRC_CRATER.cracks; i++) {
    const p = frcCraterCrack(i, reach);
    pxLine(ctx, p[0][0], p[0][1], p[1][0], p[1][1], hot, 2);
    pxLine(ctx, p[1][0], p[1][1], p[2][0], p[2][1], warm, 2);
    pxLine(ctx, p[2][0], p[2][1], p[3][0], p[3][1], cool, 1);
  }
}

// Broken shock ring: keep(turn) decides which arcs survive.
function frcCraterRing(ctx, radius, thick, keep, lit, dark) {
  const { cx, cy, squash } = FRC_CRATER;
  frcField(ctx, 48, 36, (x, y) => {
    const dx = x - cx;
    const dy = (y - cy) / squash;
    const r = Math.hypot(dx, dy);
    if (r > radius || r < radius - thick) return null;
    const turn = ((Math.atan2(dy, dx) / FRC_TAU) + 1) % 1;
    if (!keep(turn)) return null;
    return r > radius - thick * 0.5 ? lit : dark;
  });
}

// Flagstone wedges heaved up around the rim, points kicked outward.
function frcCraterSlabs(ctx, radius, lift) {
  const { cx, cy, squash } = FRC_CRATER;
  for (let i = 0; i < 7; i++) {
    const a = ((i + 0.5) / 7) * FRC_TAU + (frcHash(i + 60) - 0.5) * 0.5;
    const x = Math.round(cx + Math.cos(a) * radius);
    const y = Math.round(cy + Math.sin(a) * radius * squash);
    const w = 3 + Math.round(frcHash(i + 70) * 1.5);
    const tipX = x + Math.round(Math.cos(a) * 4);
    const tipY = Math.max(2, y - 2 - Math.round(lift * (0.6 + frcHash(i + 80) * 0.8)));
    const slab = frcMake(48, 36, (c) => {
      pxTri(c, x - w, y + 1, x + w, y + 2, tipX, tipY, PAL.charcoalLight);
      pxTri(c, x, y + 2, x + w, y + 2, tipX, tipY, PAL.charcoal);
      pxLine(c, x - w, y + 1, tipX, tipY, PAL.parchmentDeep);
    });
    ctx.drawImage(slab, 0, 0);
  }
}

function frcBuildCrater(f) {
  const { cx, cy, squash } = FRC_CRATER;
  return frcMake(48, 36, (ctx) => {
    if (f === 0) {
      frcStar(ctx, 48, 36, {
        cx, cy, squash, points: 14, inner: 11, rot: 0.1,
        radius: (i) => 16 + (i % 2 ? 0 : 4) + frcHash(i + 5) * 3,
        bands: [[0.36, PAL.parchmentHi], [0.55, PAL.flameCore], [0.7, PAL.brassLight], [0.84, PAL.amber], [2, PAL.vermilion]]
      });
      // fist-print already splitting the stone under the flash
      for (let i = 0; i < FRC_CRATER.cracks; i += 2) {
        const p = frcCraterCrack(i, 13);
        pxLine(ctx, p[1][0], p[1][1], p[2][0], p[2][1], PAL.ink);
        pxLine(ctx, p[2][0], p[2][1], p[3][0], p[3][1], PAL.vermilionDark);
      }
      return;
    }
    if (f === 1) {
      frcCraterRing(ctx, 23, 2.6, (t) => frcHash(Math.floor(t * 22) + 2) > 0.22, PAL.brassLight, PAL.brass);
      frcCraterCracks(ctx, 21, PAL.flameCore, PAL.amber, PAL.ember);
      frcCraterSlabs(ctx, 15, 3);
      frcStar(ctx, 48, 36, {
        cx, cy, squash, points: 9, inner: 6.5, rot: 0.3, radius: (i) => 9 + frcHash(i + 31) * 2.5,
        bands: [[0.3, PAL.flameCore], [0.5, PAL.amber], [0.68, PAL.ember], [0.84, PAL.vermilionDark], [2, PAL.ink]]
      });
      for (const [x, y, s] of [[8, 5, 2], [39, 4, 2], [30, 2, 1], [16, 2, 1], [4, 27, 1], [43, 28, 2], [21, 32, 1]]) {
        pxRect(ctx, x, y, s, s, s > 1 ? PAL.brass : PAL.brassLight);
        if (s > 1) frcDot(ctx, x, y, PAL.brassLight);
      }
      return;
    }
    frcCraterRing(ctx, 23, 1.3, (t) => frcHash(Math.floor(t * 26) + 9) > 0.7, PAL.brassDark, PAL.brassDark);
    frcCraterCracks(ctx, 20, PAL.vermilion, PAL.vermilionDark, PAL.charcoalLight);
    frcCraterSlabs(ctx, 15, 1);
    frcStar(ctx, 48, 36, {
      cx, cy, squash, points: 9, inner: 6.5, rot: 0.3, radius: (i) => 9 + frcHash(i + 31) * 2.5,
      bands: [[0.22, PAL.ember], [0.4, PAL.vermilionDark], [0.8, PAL.charcoal], [2, PAL.ink]]
    });
    for (const [x, y, c] of [[14, 8, 'a'], [33, 6, 'E'], [24, 4, 'L'], [38, 13, 'v'], [9, 16, 'E'], [29, 11, 'a'], [19, 27, 'v'], [35, 27, 'E']]) {
      frcDot(ctx, x, y, FRC_KEY[c]);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Click-to-move marker (16x10)                                        */
/* ------------------------------------------------------------------ */

const FRC_CLICKS = [
  [
    '................',
    '................',
    '.....LF..FL.....',
    '....LFr..rFL....',
    '...LFr.FF.rFL...',
    '...LFr.FF.rFL...',
    '....LFr..rFL....',
    '.....LF..FL.....',
    '................',
    '................'
  ],
  [
    '................',
    '...bL......Lb...',
    '..bLr......rLb..',
    '.bLr........rLb.',
    '.Lr....rr....rL.',
    '.Lr....rr....rL.',
    '.bLr........rLb.',
    '..bLr......rLb..',
    '...bL......Lb...',
    '................'
  ],
  [
    '................',
    '...D........D...',
    '..b..........b..',
    '................',
    '.r............r.',
    '.r............r.',
    '................',
    '..b..........b..',
    '...D........D...',
    '................'
  ]
];

/* ------------------------------------------------------------------ */
/* Public factory                                                      */
/* ------------------------------------------------------------------ */

export function createFractureAssets() {
  return {
    shiftPoses: { snip: frcShiftSnip(), rig: frcShiftRig(), von: frcShiftVon() },
    psycheMasks: { snip: frcBuildMask('snip'), rig: frcBuildMask('rig'), von: frcBuildMask('von') },
    loadedDie: frcFrames(6, frcBuildDie),
    jackpotDie: frcBuildJackpot(),
    garroteHook: FRC_HOOKS.map((rows) => frcMake(14, 10, (c) => drawPixelGrid(c, 0, 0, rows, FRC_KEY))),
    hemlineShears: frcFrames(3, frcBuildHemline),
    rouletteRing: frcFrames(3, frcBuildRoulette),
    slamCrater: frcFrames(3, frcBuildCrater),
    clickMarker: FRC_CLICKS.map((rows) => frcMake(16, 10, (c) => drawPixelGrid(c, 0, 0, rows, FRC_KEY)))
  };
}
