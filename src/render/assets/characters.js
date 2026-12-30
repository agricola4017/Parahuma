// Paraphrenia — hero sprites, portraits & haunted gauntlets.
// One host body, three personas. Everything faces RIGHT; boots plant on y = h - 3.
import { PAL } from '../palette.js';
import {
  applyPixelOutline,
  createPixelCanvas,
  drawPixelGrid,
  makeWhiteFlashSprite,
  pxLine,
  pxRect,
  pxTri
} from '../pixels.js';

/* ------------------------------------------------------------------ */
/* Palette key shared by every hand-placed grid                        */
/* ------------------------------------------------------------------ */

const CHAR_KEY = {
  k: PAL.ink,
  // hair / bone / linen
  w: PAL.parchmentHi, p: PAL.parchment, s: PAL.parchmentSh, d: PAL.parchmentDeep,
  // host-body skin: lit, shade, deep shade
  f: '#eebf94', F: '#c4835f', D: '#7a463f', E: '#4f2228',
  // SNIP cloth (obsidian-slate coat with bright magenta trims)
  m: PAL.magenta, M: PAL.magentaHi, n: PAL.magentaDark,
  R: '#524452', r: '#403442', q: '#2e2431', Q: '#1e1622',
  // RIG cloth & hat felt
  g: PAL.mint, G: PAL.mintHi, h: PAL.mintDark,
  u: '#34675f', t: '#21423e', T: '#162e2c',
  x: PAL.charcoal, X: PAL.charcoalLight, z: '#7d6758',
  v: PAL.vermilion, V: PAL.vermilionDark,
  // brass
  B: PAL.brassLight, b: PAL.brass, c: PAL.brassDark, C: PAL.brassDeep,
  // VON cloth
  1: PAL.plumDark, 2: PAL.plum, 3: PAL.plumMid, 4: PAL.plumLight, 5: '#9d5cff',
  // boots & heat
  j: '#33222f', J: '#6b4a5a',
  o: PAL.amber, O: PAL.ember, y: PAL.flameCore
};

/* ------------------------------------------------------------------ */
/* In-game grids                                                       */
/* ------------------------------------------------------------------ */

const CHAR_SNIP_HEAD = [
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

const CHAR_RIG_HEAD = [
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

const CHAR_VON_HEAD = [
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

const CHAR_SNIP_COAT = [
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

const CHAR_RIG_COAT = [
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

const CHAR_VON_COAT = [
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

// Arrogantly folded sleeves for the counter pose
const CHAR_VON_ARMS = [
  '.55.........55.',
  '5443.......3445',
  '44443kkkkk34444',
  '4444444444cBpp4',
  '3444444444cBps3',
  'kkkkkkkkkkkkkkk',
  '2ppBc33333333k.',
  '.pscB2222222k..'
];

/* ------------------------------------------------------------------ */
/* Body-part painters                                                  */
/* ------------------------------------------------------------------ */

// Row-wise integer shear, anchored on the hem, so coats can lean without blur.
function charStampLean(ctx, ox, oy, rows, lean) {
  const last = rows.length - 1;
  for (let r = 0; r <= last; r++) {
    drawPixelGrid(ctx, ox + Math.round((last - r) * lean), oy + r, [rows[r]], CHAR_KEY);
  }
}

// Fluttering cloth (scarves, coat tails, threads) made of integer slabs.
// cols = [body, lit edge, shaded edge, tip]
function charRibbon(ctx, x0, y0, dx, dy, len, w0, w1, phase, amp, cols) {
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
    const body = i >= len - 1 && cols[3] ? cols[3] : cols[0];
    if (flat) {
      pxRect(ctx, x, y, 1, th, body);
      if (th > 1) pxRect(ctx, x, y, 1, 1, cols[1]);
      if (th > 2) pxRect(ctx, x, y + th - 1, 1, 1, cols[2]);
    } else {
      pxRect(ctx, x, y, th, 1, body);
      if (th > 1) pxRect(ctx, x + th - 1, y, 1, 1, cols[1]);
      if (th > 2) pxRect(ctx, x, y, 1, 1, cols[2]);
    }
  }
}

// pitch: 'flat' planted, 'heel' toe raised, 'toe' heel raised, 'tuck' airborne knee-up
function charDrawBoot(ctx, x, y, pitch, main, hi, sole) {
  if (pitch === 'heel') {
    pxRect(ctx, x - 1, y - 3, 3, 3, main);
    pxRect(ctx, x - 1, y, 2, 1, sole);
    pxRect(ctx, x + 1, y - 2, 3, 2, main);
    pxRect(ctx, x + 3, y - 3, 1, 1, hi);
    pxRect(ctx, x, y - 3, 1, 2, hi);
  } else if (pitch === 'toe') {
    pxRect(ctx, x - 2, y - 3, 3, 2, main);
    pxRect(ctx, x - 1, y - 1, 3, 1, main);
    pxRect(ctx, x + 1, y, 2, 1, sole);
    pxRect(ctx, x - 2, y - 3, 1, 1, hi);
  } else {
    pxRect(ctx, x - 1, y - 3, 3, 3, main);
    pxRect(ctx, x + 2, y - 1, 2, 1, main);
    pxRect(ctx, x - 1, y, 5, 1, sole);
    pxRect(ctx, x + 1, y - 3, 1, 1, hi);
    pxRect(ctx, x + 2, y - 1, 1, 1, hi);
  }
}

// leg = [hipX, kneeX, kneeY, footX, footY, pitch]
function charDrawLeg(ctx, leg, skin, far) {
  const [hx, kx, ky, fx, fy, pitch] = leg;
  const pant = far ? skin.pantSh : skin.pant;
  pxLine(ctx, hx, 23, kx, ky, pant, 2);
  pxLine(ctx, kx, ky, fx - 1, fy - 4, pant, 2);
  charDrawBoot(ctx, fx, fy, pitch, far ? skin.bootSh : skin.boot, far ? skin.boot : skin.bootHi, skin.sole);
}

// arm = [shoulderX, shoulderY, elbowX, elbowY, handX, handY]
function charDrawArm(ctx, arm, main, hi, cuff, glove) {
  const [sx, sy, ex, ey, hx, hy] = arm;
  pxLine(ctx, sx, sy, ex, ey, main, 3);
  pxLine(ctx, ex, ey, hx, hy, main, 3);
  pxLine(ctx, sx, sy, ex, ey, hi, 1);
  pxLine(ctx, ex, ey, hx, hy, hi, 1);
  pxRect(ctx, hx, hy, 3, 3, cuff);
  // the fist pokes out along the forearm, leaving one row or column of cuff
  const side = Math.abs(hx - ex) >= Math.abs(hy - ey);
  const gx = hx + (side ? Math.sign(hx - ex) : 0);
  const gy = hy + (side ? 0 : Math.sign(hy - ey));
  pxRect(ctx, gx, gy, 3, 3, glove[0]);
  pxRect(ctx, gx, gy, 3, 1, glove[1]);
  pxRect(ctx, gx, gy + 2, 1, 1, glove[2]);
}

// One giant tailor's shear-blade: ring grip, pivot screw, tapered two-tone steel.
function charDrawShear(ctx, x0, y0, x1, y1) {
  const steep = Math.abs(y1 - y0) > Math.abs(x1 - x0);
  const ox = steep ? 1 : 0;
  const oy = steep ? 0 : 1;
  const at = (t) => [Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t)];
  const [hx, hy] = at(0.45);
  const [mx, my] = at(0.85);
  pxLine(ctx, x0 + ox * 2, y0 + oy * 2, hx + ox * 2, hy + oy * 2, PAL.parchmentDeep, 1);
  pxLine(ctx, x0 + ox, y0 + oy, mx + ox, my + oy, PAL.parchmentSh, 1);
  pxLine(ctx, x0, y0, x1, y1, PAL.parchmentHi, 1);
  const bx = x0 - Math.sign(x1 - x0) * (steep ? 0 : 2);
  const by = y0 - Math.sign(y1 - y0) * (steep ? 2 : 0);
  pxRect(ctx, bx - 1, by - 1, 3, 3, PAL.magenta);
  pxRect(ctx, bx - 1, by - 1, 2, 1, PAL.magentaHi);
  pxRect(ctx, bx, by, 1, 1, PAL.ink);
  pxRect(ctx, x0 + ox, y0 + oy, 1, 1, PAL.brassLight);
}

function charDrawCard(ctx, x, y) {
  pxRect(ctx, x, y, 3, 4, PAL.mintHi);
  pxRect(ctx, x, y, 3, 1, PAL.parchmentHi);
  pxRect(ctx, x + 1, y + 1, 1, 2, PAL.mintDark);
}

// Stubby hex-revolver pointing right, grip under (x, y).
function charDrawRevolver(ctx, x, y) {
  pxRect(ctx, x, y, 7, 2, PAL.brass);
  pxRect(ctx, x, y, 7, 1, PAL.brassLight);
  pxRect(ctx, x + 1, y, 3, 3, PAL.charcoalLight);
  pxRect(ctx, x + 2, y + 1, 1, 1, PAL.mint);
  pxRect(ctx, x - 1, y + 1, 2, 3, PAL.brassDark);
}

// Four-point comic sparkle, painted after the outline pass so it glows.
function charSpark(ctx, x, y, r, core, arm) {
  pxRect(ctx, x - r, y, r * 2 + 1, 1, arm);
  pxRect(ctx, x, y - r, 1, r * 2 + 1, arm);
  if (r > 1) pxRect(ctx, x - 1, y - 1, 3, 3, arm);
  pxRect(ctx, x, y, 1, 1, core);
  if (r > 1) {
    pxRect(ctx, x - 1, y, 3, 1, core);
    pxRect(ctx, x, y - 1, 1, 3, core);
  }
}

// Two 2x3 eyes; (x, y) is the top-left of the near eye, the far eye sits 4px ahead.
function charDrawEyes(ctx, x, y, mode, main, hi, glint) {
  for (let i = 0; i < 2; i++) {
    const ex = x + i * 4;
    if (mode === 'blink') {
      pxRect(ctx, ex, y + 2, 2, 1, PAL.ink);
      continue;
    }
    if (mode === 'half') {
      pxRect(ctx, ex, y, 2, 1, CHAR_KEY.F);
      pxRect(ctx, ex, y + 1, 2, 1, PAL.ink);
      pxRect(ctx, ex, y + 2, 1, 1, main);
      pxRect(ctx, ex + 1, y + 2, 1, 1, hi);
      continue;
    }
    pxRect(ctx, ex, y, 2, 1, PAL.ink);
    pxRect(ctx, ex, y + 1, 2, 2, main);
    pxRect(ctx, ex + 1, y + 1, 1, 1, glint);
    pxRect(ctx, ex, y + 2, 1, 1, hi);
    if (mode === 'fierce') {
      // brows slam toward the nose
      pxRect(ctx, i ? ex + 1 : ex, y - 1, 1, 1, PAL.ink);
      pxRect(ctx, i ? ex : ex + 1, y + 1, 1, 1, PAL.ink);
      pxRect(ctx, i ? ex + 1 : ex, y + 1, 1, 1, glint);
    }
  }
}

function charDrawMouth(ctx, x, y, mode) {
  if (mode === 'grin') {
    pxRect(ctx, x - 1, y, 5, 1, PAL.parchmentHi);
    pxRect(ctx, x - 1, y, 1, 1, CHAR_KEY.E);
    pxRect(ctx, x, y + 1, 3, 1, CHAR_KEY.E);
  } else if (mode === 'sly') {
    pxRect(ctx, x, y, 1, 1, CHAR_KEY.E);
    pxRect(ctx, x + 1, y, 3, 1, PAL.parchmentHi);
  } else {
    pxRect(ctx, x, y, 3, 1, CHAR_KEY.E);
    pxRect(ctx, x + 3, y - 1, 1, 1, CHAR_KEY.E);
  }
}

/* ------------------------------------------------------------------ */
/* Persona wardrobe                                                    */
/* ------------------------------------------------------------------ */

const CHAR_SKINS = {
  snip: {
    head: CHAR_SNIP_HEAD, coat: CHAR_SNIP_COAT, coatDx: -7, headDx: -8,
    pant: '#261f2b', pantSh: '#17111b',
    boot: CHAR_KEY.j, bootSh: '#21141f', bootHi: CHAR_KEY.J, sole: PAL.magentaDark,
    tail: ['#2e2431', '#403442', '#1e1622', PAL.magentaDark],
    scarf: ['#3b2536', '#7d5a6c', '#21141f', PAL.magenta],
    sleeve: '#403442', sleeveHi: '#524452', sleeveSh: '#2e2431',
    cuff: PAL.magenta, glove: ['#4a3244', '#7d5a6c', '#2c1a28'],
    eye: PAL.magenta, eyeHi: PAL.magentaHi, eyeAt: [10, 8], mouthAt: [10, 12], smile: 'smirk'
  },
  rig: {
    head: CHAR_RIG_HEAD, coat: CHAR_RIG_COAT, coatDx: -8, headDx: -8,
    pant: '#3a4c4a', pantSh: '#243231',
    boot: '#34423f', bootSh: '#212c2b', bootHi: '#6f9488', sole: PAL.brassDark,
    tail: [CHAR_KEY.t, CHAR_KEY.u, CHAR_KEY.T, PAL.mintDark],
    scarf: [PAL.vermilion, PAL.ember, PAL.vermilionDark, PAL.vermilionDark],
    sleeve: CHAR_KEY.t, sleeveHi: CHAR_KEY.u, sleeveSh: CHAR_KEY.T,
    cuff: PAL.brass, glove: [PAL.parchment, PAL.parchmentHi, PAL.parchmentSh],
    eye: PAL.mint, eyeHi: PAL.mint, glint: PAL.mintHi, eyeAt: [8, 9], mouthAt: [9, 13], smile: 'sly'
  },
  von: {
    head: CHAR_VON_HEAD, coat: CHAR_VON_COAT, coatDx: -8, headDx: -8,
    pant: '#3a2a44', pantSh: '#241a2c',
    boot: '#33222f', bootSh: '#21141f', bootHi: PAL.brass, sole: PAL.brassDark,
    tail: [PAL.plum, PAL.plumLight, PAL.plumDark, PAL.brass],
    scarf: [PAL.magenta, PAL.magentaHi, PAL.magentaDark, PAL.magentaDark],
    sleeve: PAL.plumMid, sleeveHi: PAL.plumLight, sleeveSh: PAL.plum,
    cuff: PAL.brass, glove: [PAL.parchment, PAL.parchmentHi, PAL.parchmentSh],
    eye: PAL.brass, eyeHi: PAL.flameCore, eyeAt: [9, 8], mouthAt: [9, 12], smile: 'smirk'
  }
};

// Composites one frame from a pose. Coordinates in the pose are absolute pixels.
function charRenderFrame(skin, w, pose) {
  const { canvas, ctx } = createPixelCanvas(w, 32);
  const bx = pose.bx;
  const lean = pose.lean || 0;
  const bob = pose.bob || 0;
  const coatY = 13 + bob + (pose.sink || 0);
  const headX = bx + skin.headDx + Math.round(lean * 12) + (pose.headX || 0);
  const headY = 2 + bob + (pose.sink || 0) + (pose.headY || 0);
  const ribbons = pose.ribbons || [];

  for (const r of ribbons) {
    charRibbon(ctx, r[1], r[2], r[3], r[4], r[5], r[6], r[7], r[8], r[9], skin[r[0]]);
  }
  if (pose.back) pose.back(ctx);
  if (pose.farArm) charDrawArm(ctx, pose.farArm, skin.sleeveSh, skin.sleeve, skin.cuff, skin.glove);
  charDrawLeg(ctx, pose.legs[0], skin, true);
  charDrawLeg(ctx, pose.legs[1], skin, false);
  charStampLean(ctx, bx + skin.coatDx, coatY, pose.coat || skin.coat, lean);
  drawPixelGrid(ctx, headX, headY, skin.head, CHAR_KEY);
  charDrawEyes(ctx, headX + skin.eyeAt[0], headY + skin.eyeAt[1], pose.eyes || 'open', skin.eye, skin.eyeHi, skin.glint || PAL.parchmentHi);
  charDrawMouth(ctx, headX + skin.mouthAt[0], headY + skin.mouthAt[1], pose.mouth || skin.smile);
  if (skin === CHAR_SKINS.snip) charDrawHairPins(ctx, headX, headY);
  if (pose.front) pose.front(ctx);
  if (pose.nearArm) charDrawArm(ctx, pose.nearArm, skin.sleeve, skin.sleeveHi, skin.cuff, skin.glove);
  if (pose.over) pose.over(ctx);
  applyPixelOutline(canvas, PAL.ink);
  if (pose.glow) pose.glow(ctx, headX, headY);
  return canvas;
}

// Scissor-pins jammed through SNIP's crown.
function charDrawHairPins(ctx, x, y) {
  pxLine(ctx, x + 3, y + 1, x + 7, y + 6, PAL.magenta);
  pxLine(ctx, x + 7, y + 2, x + 4, y + 6, PAL.magentaDark);
  pxRect(ctx, x + 2, y, 2, 2, PAL.magenta);
  pxRect(ctx, x + 7, y + 1, 2, 2, PAL.magentaHi);
}

/* ------------------------------------------------------------------ */
/* Shared leg cycles: [far, near] = [hipX, kneeX, kneeY, footX, footY]  */
/* ------------------------------------------------------------------ */

function charIdleLegs(bx, spread) {
  return [
    [bx + 1, bx + spread, 25, bx + spread, 29, 'flat'],
    [bx - 3, bx - spread, 25, bx - spread - 1, 29, 'flat']
  ];
}

function charRunLegs(bx, frame, stride) {
  const lead = [bx, bx + stride - 2, 24, bx + stride, 29, 'heel'];
  const push = [bx - 2, bx - 3, 25, bx - stride - 1, 29, 'toe'];
  const plant = [bx - 1, bx, 25, bx, 29, 'flat'];
  const lift = [bx - 1, bx + 3, 24, bx + 1, 27, 'toe'];
  if (frame === 0) return [push, lead];
  if (frame === 1) return [lift, plant];
  if (frame === 2) return [lead, push];
  return [plant, lift];
}

/* ------------------------------------------------------------------ */
/* SNIP — The Couturier                                                */
/* ------------------------------------------------------------------ */

function charBuildSnip() {
  const skin = CHAR_SKINS.snip;
  const bobs = [0, -1, -1, 0];

  const idle = bobs.map((bob, i) => charRenderFrame(skin, 30, {
    bx: 14, bob,
    eyes: i === 3 ? 'blink' : 'open',
    legs: charIdleLegs(14, 3),
    ribbons: [
      ['scarf', 9, 17 + bob, -1, 0.35, 8, 3, 2, i, 1.6],
      ['tail', 8, 21 + bob, -0.35, 1, 6, 4, 3, i, 1]
    ],
    back: (c) => charDrawShear(c, 8, 21 + bob, 2, 27 + bob),
    front: (c) => {
      charDrawThreads(c, 19, 23 + bob, i);
      charDrawShear(c, 20, 20 + bob, 25, 27 + bob);
    },
    nearArm: [8, 18 + bob, 7, 20 + bob, 9, 22 + bob],
    glow: i === 1 ? (c) => charSpark(c, 25, 25, 1, PAL.parchmentHi, PAL.magentaHi) : null
  }));

  const run = [0, 1, 2, 3].map((i) => {
    const bob = i % 2 ? -1 : 0;
    const swing = [-3, 0, 4, 0][i];
    return charRenderFrame(skin, 30, {
      bx: 13, bob, lean: 0.28, headY: 1,
      eyes: 'fierce', mouth: 'smirk',
      legs: charRunLegs(13, i, 6),
      ribbons: [
        ['scarf', 11, 16 + bob, -1, 0.05, 10, 3, 2, i + 1, 2.2],
        ['tail', 9, 21 + bob, -1, 0.35 + (i % 2) * 0.25, 7, 4, 2, i, 1.4]
      ],
      back: (c) => charDrawShear(c, 9, 20 + bob, 2, 25 + bob - (i % 2)),
      nearArm: [11, 18 + bob, 10 + Math.round(swing / 3), 21 + bob, 13 + swing, 21 + bob]
    });
  });

  const dash = [0, 1].map((i) => charRenderFrame(skin, 30, {
    bx: 11, lean: 0.55, sink: 3, headY: 1,
    eyes: 'fierce', mouth: 'grin',
    legs: [
      [12, 17, 25, 18 + i, 29, 'flat'],
      [9, 6, 27, 4 - i, 29, 'toe']
    ],
    ribbons: [
      ['scarf', 11, 17, -1, 0, 10, 3, 1, i * 2 + 1, 1.6],
      ['tail', 9, 21, -1, 0.15, 8, 5, 2, i * 2, 1.2]
    ],
    over: (c) => charDrawShear(c, 19, 23, 27, 23),
    nearArm: [13, 20, 15, 22, 17, 22],
    glow: (c) => {
      pxRect(c, 1, 14 + i * 2, 5, 1, PAL.magentaHi);
      pxRect(c, 2, 25 - i, 4, 1, PAL.magenta);
      charSpark(c, 26, 23, i ? 2 : 1, PAL.parchmentHi, PAL.magentaHi);
    }
  }));

  const attack = [
    charRenderFrame(skin, 32, {
      bx: 16, lean: -0.12, sink: 1,
      eyes: 'fierce', mouth: 'smirk',
      legs: [[17, 20, 25, 20, 29, 'flat'], [13, 11, 26, 10, 29, 'flat']],
      ribbons: [
        ['scarf', 13, 18, 1, 0.1, 13, 3, 2, 0, 1.6],
        ['tail', 11, 22, -0.4, 1, 6, 4, 3, 1, 1]
      ],
      back: (c) => charDrawShear(c, 9, 12, 3, 4),
      over: (c) => charDrawShear(c, 8, 17, 2, 9),
      nearArm: [11, 19, 8, 20, 8, 18],
      glow: (c) => charSpark(c, 3, 4, 1, PAL.parchmentHi, PAL.magentaHi)
    }),
    charRenderFrame(skin, 32, {
      bx: 12, lean: 0.35, sink: 2,
      eyes: 'fierce', mouth: 'grin',
      legs: [[13, 18, 25, 19, 29, 'flat'], [10, 7, 26, 4, 29, 'toe']],
      ribbons: [
        ['scarf', 11, 17, -1, -0.1, 9, 3, 1, 1, 2],
        ['tail', 9, 21, -1, 0.3, 7, 5, 2, 2, 1.2]
      ],
      back: (c) => {
        charDrawSweep(c);
        charDrawShear(c, 21, 17, 29, 11);
      },
      over: (c) => charDrawShear(c, 21, 22, 29, 25),
      nearArm: [13, 19, 16, 21, 18, 21]
    }),
    charRenderFrame(skin, 32, {
      bx: 14, lean: 0.12, sink: 1,
      eyes: 'open', mouth: 'smirk',
      legs: [[15, 19, 25, 19, 29, 'flat'], [11, 9, 25, 8, 29, 'flat']],
      ribbons: [
        ['scarf', 10, 18, -1, 0.3, 9, 3, 2, 3, 1.6],
        ['tail', 9, 22, -0.8, 1, 6, 4, 3, 2, 1]
      ],
      back: (c) => charDrawShear(c, 20, 21, 28, 27),
      over: (c) => charDrawShear(c, 17, 24, 24, 28),
      nearArm: [11, 19, 12, 22, 15, 22]
    })
  ];

  const counter = [0, 1].map((i) => charRenderFrame(skin, 30, {
    bx: 12, lean: i ? 0 : 0.08, sink: 1,
    eyes: 'fierce', mouth: i ? 'grin' : 'smirk',
    legs: [[13, 16, 25, 17, 29, 'flat'], [9, 7, 25, 6, 29, 'flat']],
    ribbons: [
      ['scarf', 9, 17, -1, i ? -0.3 : 0.2, 8, 3, 2, i * 2, 1.8],
      ['tail', 7, 22, -0.8, 1, 6, 4, 3, i, 1]
    ],
    over: (c) => {
      charDrawShear(c, 19, 24, 26, 12);
      charDrawShear(c, 26, 24, 19, 12);
    },
    nearArm: [9, 19, 13, 22, 16, 22],
    glow: (c) => charSpark(c, 23, 17, i ? 3 : 1, PAL.flameCore, i ? PAL.brass : PAL.brassLight)
  }));

  return { idle, run, dash, attack, counter };
}

function charDrawThreads(ctx, x, y, phase) {
  const sway = [0, 1, 1, 0][phase & 3];
  pxLine(ctx, x, y, x + sway, y + 4, PAL.magenta);
  pxLine(ctx, x - 2, y + 1, x - 2 + sway, y + 3, PAL.magentaDark);
}

// Hard-edged crescent left by the twin-shear sweep.
function charDrawSweep(ctx) {
  const rows = [[19, 6], [23, 8], [26, 10], [28, 13], [29, 17], [29, 21], [27, 25], [24, 27]];
  for (let i = 0; i < rows.length - 1; i++) {
    const [ax, ay] = rows[i];
    const [bx, by] = rows[i + 1];
    pxLine(ctx, ax - 2, ay, bx - 2, by, PAL.magentaDark, 2);
    pxLine(ctx, ax, ay, bx, by, i > 1 && i < 6 ? PAL.magentaHi : PAL.magenta, 1);
  }
}

/* ------------------------------------------------------------------ */
/* RIG — The Croupier                                                  */
/* ------------------------------------------------------------------ */

// Three razor cards splayed out of a gloved hand at (x, y).
function charDrawCardFan(ctx, x, y, spread) {
  const drop = spread > 3 ? 1 : 2;
  const wing = ['ww', 'GG', 'hG', 'GG', 'GG'];
  drawPixelGrid(ctx, x - 4, y - 6 + drop, wing, CHAR_KEY);
  drawPixelGrid(ctx, x + 3, y - 6 + drop, wing.map((r) => r[1] + r[0]), CHAR_KEY);
  drawPixelGrid(ctx, x - 2, y - 6, ['.www.', 'kwvwk', 'kwvwk', 'kGGGk', 'kGGGk', 'kGGGk'], CHAR_KEY);
}

function charBuildRig() {
  const skin = CHAR_SKINS.rig;
  const bobs = [0, -1, -1, 0];

  const idle = bobs.map((bob, i) => charRenderFrame(skin, 30, {
    bx: 14, bob,
    eyes: i === 3 ? 'blink' : 'open',
    legs: charIdleLegs(14, 3),
    ribbons: [
      ['tail', 8, 21 + bob, -0.4, 1, 6, 4, 3, i, 1.2]
    ],
    back: (c) => charDrawCardFan(c, 23, 20 + bob, i === 1 || i === 2 ? 4 : 3),
    farArm: [17, 18 + bob, 19, 21 + bob, 22, 21 + bob],
    front: (c) => charRibbon(c, 14, 17 + bob, 0.2, 1, 6, 2, 3, i, 1, skin.scarf),
    nearArm: [8, 18 + bob, 6, 21 + bob, 7, 23 + bob],
    glow: i === 2 ? (c) => charSpark(c, 23, 14, 1, PAL.parchmentHi, PAL.mintHi) : null
  }));

  const run = [0, 1, 2, 3].map((i) => {
    const bob = i % 2 ? -1 : 0;
    const swing = [4, 1, -3, 1][i];
    return charRenderFrame(skin, 30, {
      bx: 14, bob, lean: 0.1, headX: i === 0 ? 1 : 0,
      eyes: 'open',
      legs: charRunLegs(14, i, 5),
      ribbons: [
        ['scarf', 11, 16 + bob, -1, 0.1, 9, 2, 3, i, 2],
        ['tail', 9, 21 + bob, -0.9, i % 2 ? 1 : 0.6, 6, 4, 3, i, 1.2]
      ],
      back: (c) => charDrawCardFan(c, 23, 21 + bob, 3),
      farArm: [17, 18 + bob, 19, 22 + bob, 22, 22 + bob],
      nearArm: [9, 18 + bob, 8, 21 + bob, 8 + swing, 23 + bob]
    });
  });

  const dash = [0, 1].map((i) => charRenderFrame(skin, 30, {
    bx: 14, lean: -0.22, sink: 3, headY: 0,
    eyes: 'fierce', mouth: 'grin',
    legs: [
      [16, 20, 25, 23 + i, 29, 'heel'],
      [12, 11, 27, 14, 29, 'flat']
    ],
    ribbons: [
      ['scarf', 10, 18, -1, -0.15, 9, 2, 3, i * 2, 1.6],
      ['tail', 10, 22, -1, 0.35, 8, 5, 3, i * 2 + 1, 1.2]
    ],
    farArm: [16, 20, 20, 21, 22, 20],
    back: (c) => charDrawRevolver(c, 22, 19),
    nearArm: [9, 20, 6, 22, 4, 21],
    glow: (c) => {
      pxRect(c, 17 + i, 29, 5, 1, PAL.mint);
      pxRect(c, 5 + i, 29, 5, 1, PAL.mintDark);
      pxRect(c, 27, 27 - i, 1, 1, PAL.brassLight);
      pxRect(c, 28, 25, 1, 1, PAL.mintHi);
    }
  }));

  const attack = [
    charRenderFrame(skin, 32, {
      bx: 15, lean: -0.05,
      eyes: 'fierce',
      legs: [[16, 18, 25, 18, 29, 'flat'], [12, 11, 25, 10, 29, 'flat']],
      ribbons: [['tail', 9, 22, -0.5, 1, 6, 4, 3, 1, 1]],
      front: (c) => charRibbon(c, 15, 17, 0.2, 1, 6, 2, 3, 0, 1, skin.scarf),
      back: (c) => charDrawCardFan(c, 24, 18, 4),
      nearArm: [11, 19, 15, 21, 20, 18]
    }),
    charRenderFrame(skin, 32, {
      bx: 12, lean: -0.14, sink: 1,
      eyes: 'fierce', mouth: 'grin',
      legs: [[13, 17, 25, 18, 29, 'flat'], [9, 7, 26, 5, 29, 'flat']],
      ribbons: [
        ['scarf', 9, 17, -1, -0.3, 7, 2, 3, 1, 1.6],
        ['tail', 7, 22, -1, 0.7, 6, 5, 3, 2, 1]
      ],
      over: (c) => charDrawRevolver(c, 19, 16),
      nearArm: [10, 19, 13, 19, 16, 18],
      glow: (c) => {
        pxLine(c, 26, 15, 30, 19, PAL.mint);
        pxLine(c, 30, 15, 26, 19, PAL.mint);
        charSpark(c, 28, 17, 3, PAL.flameCore, PAL.mintHi);
        pxRect(c, 24, 12, 1, 2, PAL.brassLight);
        pxRect(c, 22, 10, 1, 1, PAL.brass);
      }
    }),
    charRenderFrame(skin, 32, {
      bx: 14, lean: 0.05,
      eyes: 'open',
      legs: [[15, 18, 25, 18, 29, 'flat'], [11, 10, 25, 9, 29, 'flat']],
      ribbons: [
        ['tail', 8, 22, -0.6, 1, 6, 4, 3, 3, 1]
      ],
      front: (c) => charRibbon(c, 14, 17, 0.2, 1, 6, 2, 3, 2, 1, skin.scarf),
      over: (c) => charDrawRevolver(c, 21, 20),
      nearArm: [10, 19, 14, 22, 18, 21],
      glow: (c) => {
        pxRect(c, 28, 17, 1, 2, PAL.parchmentSh);
        pxRect(c, 29, 15, 1, 2, PAL.parchmentSh);
      }
    })
  ];

  const counter = [0, 1].map((i) => charRenderFrame(skin, 30, {
    bx: 13, lean: -0.05, sink: 1,
    eyes: 'fierce', mouth: i ? 'grin' : 'smirk',
    legs: [[14, 17, 25, 18, 29, 'flat'], [10, 8, 25, 7, 29, 'flat']],
    ribbons: [
      ['scarf', 9, 17, -1, i ? -0.3 : 0.2, 7, 2, 3, i * 2, 1.6]
    ],
    back: (c) => {
      // coat snapped open like bat wings, mint silk lining facing out
      const flare = i ? 2 : 0;
      pxTri(c, 9, 17, 3 - flare, 26, 11, 27, CHAR_KEY.T);
      pxTri(c, 9, 18, 5 - flare, 25, 11, 26, PAL.mintDark);
      pxTri(c, 17, 17, 24 + flare, 27, 15, 27, CHAR_KEY.u);
      pxTri(c, 17, 19, 22 + flare, 26, 15, 26, PAL.mintDark);
    },
    over: (c) => {
      charDrawCard(c, 23, 10);
      charDrawCard(c, 25, 15);
      charDrawCard(c, 23, 20);
    },
    nearArm: [10, 19, 15, 21, 20, 18],
    glow: (c) => charSpark(c, 26, 17, i ? 3 : 1, PAL.flameCore, i ? PAL.brass : PAL.brassLight)
  }));

  return { idle, run, dash, attack, counter };
}

/* ------------------------------------------------------------------ */
/* VON — The Aristocrat (hands never leave the pockets)                 */
/* ------------------------------------------------------------------ */

function charBuildVon() {
  const skin = CHAR_SKINS.von;
  const bobs = [0, -1, -1, 0];

  const idle = bobs.map((bob, i) => charRenderFrame(skin, 30, {
    bx: 14, bob, eyes: 'half',
    legs: charIdleLegs(14, 3),
    ribbons: [
      ['scarf', 9, 16 + bob, -1, 0.35, 7, 3, 2, i, 1.8],
      ['tail', 7, 21 + bob, -0.4, 1, 5, 4, 4, i, 1]
    ],
    glow: i === 3 ? (c, hx, hy) => charSpark(c, hx + 14, hy + 10, 1, PAL.parchmentHi, PAL.brassLight) : null
  }));

  const run = [0, 1, 2, 3].map((i) => {
    const bob = i % 2 ? -1 : 0;
    return charRenderFrame(skin, 30, {
      bx: 14, bob, lean: 0.12, eyes: 'half',
      legs: charRunLegs(14, i, 5),
      ribbons: [
        ['scarf', 10, 16 + bob, -1, 0, 9, 3, 2, i, 2.4],
        ['tail', 8, 20 + bob, -1, i % 2 ? 0.9 : 0.5, 7, 5, 3, i + 1, 1.4]
      ]
    });
  });

  const dash = [0, 1].map((i) => charRenderFrame(skin, 30, {
    bx: 11, lean: 0.42, sink: 2, headY: 1,
    eyes: 'fierce', mouth: 'grin',
    legs: [
      [12, 17, 25, 18 + i, 29, 'flat'],
      [9, 7, 26, 4 - i, 29, 'toe']
    ],
    ribbons: [
      ['scarf', 11, 16, -1, -0.1, 10, 3, 1, i * 2, 1.8],
      ['tail', 9, 20, -1, 0.2, 8, 6, 3, i * 2 + 1, 1.4]
    ],
    glow: (c) => {
      // brimstone bow-wave off the leading shoulder
      const wave = [[25, 14], [27, 17], [28, 20], [28, 23], [27, 26], [25, 28]];
      for (let k = 0; k < wave.length - 1; k++) {
        const [ax, ay] = wave[k];
        const [ex, ey] = wave[k + 1];
        pxLine(c, ax - 1, ay, ex - 1, ey, (k + i) % 2 ? PAL.amber : PAL.brassLight);
        pxLine(c, ax, ay, ex, ey, PAL.ember);
      }
      pxRect(c, 27, 19 + i, 1, 4, PAL.flameCore);
      pxRect(c, 2 + i, 26 - i, 2, 1, PAL.ember);
      pxRect(c, 1, 29, 2 + i, 1, PAL.amber);
    }
  }));

  const attack = [
    charRenderFrame(skin, 32, {
      bx: 15, lean: -0.14, eyes: 'half', headX: -1, headY: 1,
      legs: [[16, 18, 25, 18, 29, 'flat'], [12, 11, 25, 10, 29, 'flat']],
      ribbons: [
        ['scarf', 9, 17, -1, 0.5, 6, 3, 2, 0, 1.4],
        ['tail', 7, 21, -0.4, 1, 5, 4, 4, 0, 1]
      ],
      glow: (c, hx, hy) => charSpark(c, hx + 14, hy + 11, 1, PAL.parchmentHi, PAL.brassLight)
    }),
    charRenderFrame(skin, 32, {
      bx: 14, lean: 0.3, sink: 1, headY: 1,
      eyes: 'fierce', mouth: 'grin',
      legs: [[15, 20, 25, 21, 29, 'flat'], [11, 9, 26, 6, 29, 'toe']],
      ribbons: [
        ['scarf', 10, 15, -1, -0.4, 9, 3, 1, 1, 2],
        ['tail', 9, 20, -1, 0.1, 8, 6, 3, 2, 1.4]
      ],
      glow: (c) => {
        pxRect(c, 28, 11, 3, 1, PAL.brassLight);
        pxRect(c, 28, 17, 3, 1, PAL.brass);
        pxRect(c, 29, 14, 2, 1, PAL.flameCore);
      }
    }),
    charRenderFrame(skin, 32, {
      bx: 15, lean: 0.08, eyes: 'half',
      legs: [[16, 18, 25, 18, 29, 'flat'], [12, 11, 25, 10, 29, 'flat']],
      ribbons: [
        ['scarf', 9, 17, -1, 0.3, 7, 3, 2, 3, 1.6],
        ['tail', 8, 21, -0.7, 1, 5, 5, 4, 2, 1]
      ]
    })
  ];

  const counter = [0, 1].map((i) => charRenderFrame(skin, 30, {
    bx: 14, sink: 1, headY: i ? -1 : 0,
    eyes: i ? 'fierce' : 'half', mouth: i ? 'grin' : 'smirk',
    legs: [[15, 17, 25, 18, 29, 'flat'], [11, 9, 25, 8, 29, 'flat']],
    ribbons: [
      ['scarf', 9, 17, -1, i ? -0.5 : 0.2, 7, 3, 2, i * 2, 1.8]
    ],
    back: (c) => {
      const flare = i ? 3 : 1;
      pxTri(c, 9, 16, 5 - flare, 27, 13, 27, PAL.plum);
      pxTri(c, 9, 18, 6 - flare, 26, 12, 26, PAL.magentaDark);
      pxTri(c, 19, 16, 24 + flare, 27, 16, 27, PAL.plumLight);
      pxTri(c, 19, 18, 23 + flare, 26, 16, 26, PAL.magentaDark);
    },
    over: (c) => {
      drawPixelGrid(c, 7, 17, CHAR_VON_ARMS, CHAR_KEY);
    },
    glow: (c) => charSpark(c, i ? 24 : 21, 19, i ? 3 : 1, PAL.flameCore, i ? PAL.brass : PAL.brassLight)
  }));

  return { idle, run, dash, attack, counter };
}

/* ------------------------------------------------------------------ */
/* Portraits (24x24 busts)                                             */
/* ------------------------------------------------------------------ */

const CHAR_SNIP_BUST = [
  '........................',
  '....mm.......w....w.....',
  '...m..m.w...ww..www..w..',
  '...m..mwww.wwwwwww..ww..',
  '....mmwnwwwwwwwwwwwwww..',
  '.ww.wwmnpwwwwwwwwwwww...',
  '..wwwmpwnwwwwpwwwwpwww..',
  '...wwwppwwwwppwwwwwpwww.',
  '.wwwwpswwwwppwwwpwwwpww.',
  '..wwwpswwwwpwwwpfpwwfpw.',
  '..wwpsswwwppwwpfffpwffp.',
  '.wwppswwwppwwpfffffpffs.',
  '..wpsswwwpswwpffffffffs.',
  '.wwpsswwppwwpfffffffff..',
  '.wwpsspwpspwpfffffffff..',
  '..wpssFppfppffffffffff..',
  '...pssFFpffffffffffff...',
  '...spsFFfffffffffffff...',
  '.R..sssFFfffffffffFF..R.',
  '.RR...ssFFffffffffF..RR.',
  '.rRR....sFFfffffFF..RRr.',
  'rrRRR..kk.FFffFF.k.RRrr.',
  'rrrRRRkkjkkFFFkkkkRRRrrr',
  'qrrrRRRkkjkkmkkkkRRRrrqq'
];

const CHAR_RIG_BUST = [
  '........................',
  '....xxxxxxxx............',
  '...xXXxxxxxxxx..........',
  '...xXXXxxxxxxxx..pp.....',
  '...xXXXxxxxxxxxxppp.....',
  '....xXXxxxxxxxxxpvpp....',
  '....hgGGGgggggghpvvp....',
  '.....hggggggggghppvp....',
  '..xxXhhhhhhhhhhhxpp.....',
  'xXXXXXXXxxxxxxxxxxxxxx..',
  '.xXXXXxxxxxxxxxxxxxxxxx.',
  '..kkkxxkkkkkkkkkkkkxxxxx',
  '...ppkDDDDDDDDDDDDDDkk..',
  '..ppsDDDDDDDDDDDDDDDs...',
  '..pssFDFFFFFFFFFFFFFp...',
  '...psFFFFFFFFFFFFFFF....',
  '...ssFFFfffffffffffF....',
  '....sFFFffffffffffFF....',
  '.....sFFfffffffffFF.....',
  '.......FFfffffffFF......',
  '..u......FFfffFF....u...',
  '.uBB...w..FFFF..w..BBu..',
  'ttbBBb.wwpkvvkpww.bBBbut',
  'tTtbBBbBwwvVvwwBbBBbttTT'
];

const CHAR_VON_BUST = [
  '........................',
  '..wB................Bw..',
  '.wBb................bBw.',
  '.Bbc....w...ww......cbB.',
  '.bBb...wwwwwww.ww...bBb.',
  '.cbBb.wwwwwwwwwww..bBbc.',
  '..cbBbwwwwwwwwwwwwbBbc..',
  '...cbbwwwppwwwwpwwbbc...',
  '..w.wwwwppwwwwppwwww....',
  '..wwwwwwpswwwppwwwpwww..',
  '...wwwwpswwwwpwwffwwpp..',
  '.wwwwppspwwwpfwfffwfpw..',
  '..wwpsswppwpffffffffps..',
  '...wpsspfppfffffffffs...',
  '..wwpssFfpffffffffff....',
  '...wpsFFffffffffffff....',
  '....psFFffffffffffff....',
  '.5..ssFFfffffffffff...5.',
  '.45...FFFfffffffffF..54.',
  '.445....FFffffffFF..544.',
  '.3444.....FFffFF...4443.',
  '.33444.mmmMMmMMmmm44433.',
  '2333444nmMMmmmMmn4443332',
  '22333444nmmmnmmnB4433322'
];

// Diagonal comic panels: hard bands plus a screentone fringe.
function charDrawBackdrop(ctx, cols) {
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < 24; x++) {
      const d = x + y;
      let col = cols[0];
      if (d >= 20 && d < 32) col = cols[1];
      if (d >= 32) col = cols[2];
      if ((d === 19 || d === 33) && y % 2 === 0) col = cols[1];
      if (d === 20) col = cols[3];
      pxRect(ctx, x, y, 1, 1, col);
    }
  }
}

function charDrawBustEyes(ctx, x, y, mode, main, hi, dark, lid) {
  for (let i = 0; i < 2; i++) {
    const ex = x + i * 6;
    const out = i ? ex + 3 : ex;      // outer corner
    const inn = i ? ex : ex + 3;      // inner corner
    if (mode === 'hurt' && i === 0) {
      // squeezed shut: > shape
      pxLine(ctx, ex, y + 1, ex + 3, y + 2, PAL.ink);
      pxLine(ctx, ex + 3, y + 2, ex, y + 4, PAL.ink);
      continue;
    }
    if (mode === 'lidded') {
      // half-mast lids; only the far brow bothers to rise
      if (i) pxLine(ctx, ex, y, ex + 3, y - 1, PAL.parchmentDeep);
      pxRect(ctx, ex, y + 1, 4, 1, lid);
      pxRect(ctx, ex, y + 2, 4, 1, PAL.ink);
      pxRect(ctx, out, y + 1, 1, 1, PAL.ink);
      pxRect(ctx, ex, y + 3, 4, 1, PAL.parchmentHi);
      pxRect(ctx, ex + 1, y + 3, 2, 2, main);
      pxRect(ctx, ex + 1, y + 3, 1, 1, dark);
      pxRect(ctx, ex + 2, y + 4, 1, 1, PAL.brassLight);
      continue;
    }
    pxRect(ctx, ex, y, 4, 1, PAL.ink);
    pxRect(ctx, ex, y + 1, 4, 3, PAL.parchmentHi);
    if (mode === 'manic') {
      // blown-wide whites, pinprick iris, brow slammed toward the nose
      pxRect(ctx, ex + 1, y + 2, 2, 2, main);
      pxRect(ctx, ex + 1 + (i ? 0 : 1), y + 2, 1, 1, PAL.ink);
      pxRect(ctx, ex + 1, y + 4, 2, 1, PAL.parchmentHi);
      pxRect(ctx, out, y - 1, 1, 1, PAL.ink);
      pxRect(ctx, out, y, 1, 1, PAL.parchmentHi);
      pxRect(ctx, inn, y + 1, 1, 1, PAL.ink);
    } else {
      pxRect(ctx, ex + 1, y + 1, 2, 3, main);
      pxRect(ctx, ex + 1, y + 1, 1, 2, dark);
      pxRect(ctx, ex + 2, y + 1, 1, 1, PAL.parchmentHi);
      pxRect(ctx, ex + 1, y + 3, 2, 1, hi);
      pxRect(ctx, mode === 'hurt' ? inn : out, y - 1, 1, 1, PAL.ink);
    }
  }
}

function charDrawBustMouth(ctx, x, y, mode) {
  const lip = CHAR_KEY.E;
  if (mode === 'smirk') {
    pxRect(ctx, x, y, 5, 1, lip);
    pxRect(ctx, x + 5, y - 1, 2, 1, lip);
    pxRect(ctx, x + 2, y + 1, 2, 1, CHAR_KEY.F);
  } else if (mode === 'stitch') {
    // smirk sewn up into the cheek
    pxRect(ctx, x, y, 4, 1, lip);
    pxRect(ctx, x + 4, y - 1, 2, 1, lip);
    pxRect(ctx, x + 6, y - 2, 2, 1, lip);
    pxRect(ctx, x + 1, y - 1, 1, 3, PAL.magentaDark);
    pxRect(ctx, x + 4, y - 2, 1, 3, PAL.magentaDark);
    pxRect(ctx, x + 7, y - 3, 1, 3, PAL.magentaDark);
  } else if (mode === 'sly') {
    pxRect(ctx, x, y, 2, 1, lip);
    pxRect(ctx, x + 2, y - 1, 5, 1, PAL.parchmentHi);
    pxRect(ctx, x + 2, y, 4, 1, lip);
    pxRect(ctx, x + 4, y - 1, 1, 1, PAL.brass);
    pxRect(ctx, x + 7, y - 2, 1, 1, lip);
  } else if (mode === 'grin') {
    // open fanged grin, corners hooked up into the cheeks
    pxRect(ctx, x - 1, y - 2, 1, 1, lip);
    pxRect(ctx, x + 7, y - 2, 1, 1, lip);
    pxRect(ctx, x - 1, y - 1, 9, 1, lip);
    pxRect(ctx, x, y - 1, 7, 1, PAL.parchmentHi);
    pxRect(ctx, x + 2, y - 1, 1, 1, PAL.parchmentSh);
    pxRect(ctx, x + 5, y - 1, 1, 1, PAL.parchmentSh);
    pxRect(ctx, x, y, 7, 1, lip);
    pxRect(ctx, x + 1, y, 1, 1, PAL.parchmentHi);
    pxRect(ctx, x + 5, y, 1, 1, PAL.parchmentHi);
    pxRect(ctx, x + 1, y + 1, 5, 1, lip);
    pxRect(ctx, x + 2, y + 1, 3, 1, PAL.vermilionDark);
  } else {
    // gritted
    pxRect(ctx, x, y - 2, 5, 1, lip);
    pxRect(ctx, x - 1, y - 1, 7, 2, PAL.parchmentHi);
    pxRect(ctx, x + 1, y - 1, 1, 2, PAL.parchmentSh);
    pxRect(ctx, x + 3, y - 1, 1, 2, PAL.parchmentSh);
    pxRect(ctx, x, y + 1, 5, 1, lip);
    pxRect(ctx, x - 2, y, 1, 1, lip);
    pxRect(ctx, x + 6, y, 1, 1, lip);
  }
}

const CHAR_BUSTS = {
  snip: {
    rows: CHAR_SNIP_BUST, eyes: [10, 11], mouth: [10, 19], calm: 'open', smile: 'stitch',
    iris: [PAL.magenta, PAL.magentaHi, PAL.magentaDark],
    back: [PAL.carpetDeep, PAL.carpetOuter, PAL.carpetMain, PAL.magentaDark],
    burst: [PAL.magentaDark, PAL.carpetMain, PAL.magentaDark, PAL.magenta],
    slash: [PAL.magenta, PAL.magentaHi]
  },
  rig: {
    rows: CHAR_RIG_BUST, eyes: [8, 12], mouth: [9, 19], calm: 'open', smile: 'sly',
    iris: [PAL.mint, PAL.mintHi, PAL.mintDark],
    back: ['#10201f', CHAR_KEY.T, CHAR_KEY.t, PAL.mintDark],
    burst: [PAL.mintDark, CHAR_KEY.t, PAL.mintDark, PAL.mint],
    slash: [PAL.mint, PAL.mintHi]
  },
  von: {
    rows: CHAR_VON_BUST, eyes: [9, 11], mouth: [10, 18], calm: 'lidded', smile: 'smirk',
    iris: [PAL.brass, PAL.flameCore, PAL.brassDark],
    back: [PAL.plumDark, '#331a47', PAL.plum, PAL.brassDark],
    burst: [PAL.brassDark, PAL.plum, PAL.brassDark, PAL.brassLight],
    slash: [PAL.brass, PAL.brassLight]
  }
};

const CHAR_RECOIL_SHADE = {
  w: 'p', p: 's', s: 'd', f: 'F', F: 'D', m: 'n', M: 'm', R: 'r', r: 'q', q: 'Q',
  g: 'h', G: 'g', u: 't', t: 'T', X: 'x', B: 'b', b: 'c', c: 'C', v: 'V',
  5: '4', 4: '3', 3: '2', 2: '1'
};

function charRenderPortrait(id, mood) {
  const bust = CHAR_BUSTS[id];
  const { canvas, ctx } = createPixelCanvas(24, 24);
  const layer = createPixelCanvas(24, 24);
  const lc = layer.ctx;
  const hurt = mood === 'hurt';
  const attack = mood === 'attack';
  const ox = hurt ? -1 : 0;
  const oy = 0;

  for (let r = 0; r < bust.rows.length; r++) {
    let row = bust.rows[r];
    // recoil: the back edge of the face and hair falls into shade
    if (hurt) {
      const cut = 5 + Math.floor(r / 4);
      row = row.split('').map((ch, c) => (c < cut && CHAR_RECOIL_SHADE[ch]) || ch).join('');
    }
    // head tilts back one pixel per third while shoulders stay put
    const tilt = hurt ? (r < 7 ? -1 : r < 16 ? 0 : 1) : 0;
    drawPixelGrid(lc, ox + tilt, oy + r, [row], CHAR_KEY);
  }
  const [ex, ey] = bust.eyes;
  const [mx, my] = bust.mouth;
  const [iris, irisHi, irisDark] = bust.iris;
  charDrawBustEyes(lc, ex + ox, ey, hurt ? 'hurt' : attack ? 'manic' : bust.calm, iris, irisHi, irisDark, CHAR_KEY.F);
  charDrawBustMouth(lc, mx + ox, my, hurt ? 'grit' : attack ? 'grin' : bust.smile);
  if (hurt) {
    pxRect(lc, ex + 9, ey + 4, 2, 1, PAL.vermilion);
    pxRect(lc, ex + 8, ey + 5, 2, 1, PAL.vermilion);
  }
  applyPixelOutline(layer.canvas, PAL.ink);

  charDrawBackdrop(ctx, hurt ? [PAL.wallDark, '#3a0f12', PAL.vermilionDark, PAL.vermilion] : attack ? bust.burst : bust.back);
  ctx.drawImage(layer.canvas, 0, 0);
  if (attack) {
    pxLine(ctx, 16, 23, 23, 16, bust.slash[0], 2);
    pxLine(ctx, 17, 23, 23, 17, PAL.parchmentHi, 1);
  }
  return canvas;
}

function charBuildPortraits(id) {
  return {
    normal: charRenderPortrait(id, 'normal'),
    attack: charRenderPortrait(id, 'attack'),
    hurt: charRenderPortrait(id, 'hurt')
  };
}

/* ------------------------------------------------------------------ */
/* VON's haunted gauntlets (22x18, pointing right)                      */
/* ------------------------------------------------------------------ */

const CHAR_GAUNTLET_CUFF = [
  '.bb.....',
  'bBBbb...',
  'bzXXBbb.',
  'bXwXXXbb',
  'bXXXXXxb',
  'bXvvvXxb',
  'bvoyOvxb',
  'bvyOOvxb',
  'bXvOvXxb',
  'bXXvXxxb',
  'bXwXXxcb',
  'bxxxccc.',
  'bbbcc...',
  '.cc.....'
];

// Seen from above: iron hand-plate, four brass knuckles up front, thumb below.
const CHAR_GAUNTLET_FIST = [
  '...cbbbbc....',
  '..zXXXXkbBBb.',
  '.zXXXXXkBwwBb',
  'zXbbbbXkcbbcC',
  'XbwwBbckbBBBb',
  'XbwBBbckBwwBb',
  'XbBBbbckcbbcC',
  'XkcccckkbBBBb',
  'XXXXXXxkBwwBb',
  'xXXXXxxkcbbcC',
  '.xXkkkkkbBBb.',
  '.kcbBBBbkbBb.',
  '..cbBwBbkcc..',
  '...cbbbcc....'
];

function charBuildGauntlet(kind, frame) {
  const { canvas, ctx } = createPixelCanvas(22, 18);
  const punch = kind === 'punch';
  const bladed = kind === 'bladeClamped';
  const y = punch ? 2 : 2 - frame;
  const fx = bladed ? 5 : 8;

  drawPixelGrid(ctx, 1, y, CHAR_GAUNTLET_CUFF, CHAR_KEY);
  drawPixelGrid(ctx, fx, y, CHAR_GAUNTLET_FIST, CHAR_KEY);
  if (frame === 1) {
    // brimstone rune pulses
    pxRect(ctx, 3, y + 6, 2, 2, PAL.flameCore);
  }

  if (punch) {
    // knuckle row glows white-hot; the plate behind catches the light
    const heat = { b: PAL.amber, B: PAL.flameCore, w: PAL.parchmentHi, c: PAL.ember, C: PAL.vermilion };
    CHAR_GAUNTLET_FIST.forEach((row, r) => {
      if (r > 0 && r < 11) drawPixelGrid(ctx, fx + 8, y + r, [row.slice(8)], heat);
    });
    pxRect(ctx, fx + 6, y + 2, 1, 7, frame ? PAL.amber : CHAR_KEY.z);
  }

  if (bladed) {
    // crimson silk lashed twice around the hand, knot on top
    pxLine(ctx, fx + 2, y + 1, fx + 5, y + 11, PAL.magentaDark, 2);
    pxLine(ctx, fx + 5, y + 1, fx + 2, y + 11, PAL.magenta, 2);
    pxRect(ctx, fx + 3, y + 5, 3, 3, PAL.magentaHi);
    pxRect(ctx, fx + 4, y + 6, 1, 1, PAL.ink);
    // shear-blades clamped along the knuckles
    for (const [r, tip] of [[1, 19], [5, 20], [9, 19]]) {
      const x0 = fx + 7;
      pxRect(ctx, x0, y + r, tip - x0 - 2, 1, PAL.parchment);
      pxRect(ctx, x0, y + r + 1, tip - x0 + 1, 1, PAL.parchmentHi);
      pxRect(ctx, x0, y + r + 2, tip - x0 - 1, 1, PAL.magenta);
      pxRect(ctx, x0, y + r, 1, 3, PAL.brassLight);
    }
  }
  applyPixelOutline(canvas, PAL.ink);

  if (punch) {
    const hot = frame ? PAL.flameCore : PAL.amber;
    pxRect(ctx, 21, y + 1 + frame, 1, 2, hot);
    pxRect(ctx, 21, y + 5, 1, 1 + frame, PAL.ember);
    pxRect(ctx, 21, y + 8, 1, 2, hot);
    pxLine(ctx, 19 - frame, 1, 20 + frame, 0, PAL.amber);
    pxLine(ctx, 19 - frame, 16, 20 + frame, 17, PAL.ember);
  } else {
    const aura = bladed ? [PAL.magenta, PAL.magentaHi] : [PAL.plumLight, PAL.amber];
    const pts = frame
      ? [[0, 0, 0], [7, 0, 1], [18, 0, 0], [2, 16, 1], [9, 17, 0], [18, 15, 0]]
      : [[0, 1, 1], [8, 1, 0], [18, 1, 1], [1, 17, 0], [6, 16, 1], [19, 16, 0]];
    for (const [ax, ay, c] of pts) pxRect(ctx, ax, ay, 1, 1, aura[c]);
  }
  return canvas;
}

function charBuildGauntletPair(kind) {
  return [charBuildGauntlet(kind, 0), charBuildGauntlet(kind, 1)];
}

/* ------------------------------------------------------------------ */
/* Public factory                                                      */
/* ------------------------------------------------------------------ */

export function createCharacterAssets() {
  const flashCache = new WeakMap();
  const getFlashCanvas = (srcCanvas) => {
    let flash = flashCache.get(srcCanvas);
    if (!flash) {
      flash = makeWhiteFlashSprite(srcCanvas);
      flashCache.set(srcCanvas, flash);
    }
    return flash;
  };

  return {
    personas: {
      snip: { anims: charBuildSnip(), portraits: charBuildPortraits('snip') },
      rig: { anims: charBuildRig(), portraits: charBuildPortraits('rig') },
      von: { anims: charBuildVon(), portraits: charBuildPortraits('von') }
    },
    gauntlets: {
      idle: charBuildGauntletPair('idle'),
      punch: charBuildGauntletPair('punch'),
      bladeClamped: charBuildGauntletPair('bladeClamped')
    },
    getFlashCanvas
  };
}
