import { pxEllipse, pxEllipseRing, pxLine, pxRect, pxStrokeRect } from './pixels.js';

const DGM_PAL = {
  bg: '#0d0912',
  border: '#3a2738',
  ink: '#0b0710',
  snip: '#ff3d9a',
  snipHi: '#ff85c0',
  rig: '#5ee0a8',
  rigHi: '#a6ffe0',
  von: '#dfa43a',
  vonDark: '#7a521b',
  gold: '#ffcb47',
  red: '#e8432e',
  redDark: '#822015',
  parch: '#f2e5c6',
  parchSh: '#baa483',
  wall: '#5a464f',
  wallDark: '#36272f',
  plum: '#9d5cff',
  white: '#fff7e6'
};

function DGM_fist(g, x, y, col = DGM_PAL.von) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxRect(g, rx - 4, ry - 4, 8, 8, DGM_PAL.ink);
  pxRect(g, rx - 3, ry - 3, 6, 6, col);
  pxRect(g, rx - 3, ry - 3, 4, 2, DGM_PAL.parch);
  pxRect(g, rx + 2, ry - 3, 2, 2, DGM_PAL.gold);
  pxRect(g, rx + 2, ry, 2, 2, DGM_PAL.gold);
  pxRect(g, rx - 5, ry - 2, 2, 4, DGM_PAL.vonDark);
}

function DGM_slug(g, x, y, col = DGM_PAL.rig, boosted = false) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (boosted) {
    pxRect(g, rx - 7, ry - 1, 5, 2, DGM_PAL.von);
    pxRect(g, rx - 4, ry - 2, 3, 4, DGM_PAL.gold);
  }
  pxRect(g, rx - 2, ry - 2, 5, 4, DGM_PAL.ink);
  pxRect(g, rx - 1, ry - 1, 3, 2, col);
  pxRect(g, rx, ry - 1, 2, 1, DGM_PAL.white);
}

function DGM_mine(g, x, y, hot = false) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxEllipse(g, rx, ry, 4, 4, DGM_PAL.ink);
  pxEllipse(g, rx, ry, 3, 3, hot ? DGM_PAL.gold : DGM_PAL.von);
  pxRect(g, rx - 2, ry - 3, 4, 1, DGM_PAL.parch);
  pxRect(g, rx - 1, ry - 1, 2, 2, hot ? DGM_PAL.white : DGM_PAL.red);
}

function DGM_pin(g, x, y, col = DGM_PAL.snip, horiz = false) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (horiz) {
    pxRect(g, rx - 5, ry - 1, 10, 3, DGM_PAL.ink);
    pxRect(g, rx - 4, ry, 8, 1, col);
    pxRect(g, rx + 3, ry, 2, 1, DGM_PAL.white);
    pxRect(g, rx - 6, ry - 2, 3, 5, DGM_PAL.ink);
    pxRect(g, rx - 5, ry - 1, 1, 3, DGM_PAL.parch);
  } else {
    pxRect(g, rx - 1, ry - 5, 3, 10, DGM_PAL.ink);
    pxRect(g, rx, ry - 4, 1, 8, col);
    pxRect(g, rx, ry + 3, 1, 2, DGM_PAL.white);
    pxRect(g, rx - 2, ry - 6, 5, 3, DGM_PAL.ink);
    pxRect(g, rx - 1, ry - 5, 3, 1, DGM_PAL.parch);
  }
}

function DGM_prism(g, x, y) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxRect(g, rx - 1, ry - 4, 3, 9, DGM_PAL.ink);
  pxRect(g, rx - 4, ry - 1, 9, 3, DGM_PAL.ink);
  pxRect(g, rx - 2, ry - 2, 5, 5, DGM_PAL.rig);
  pxRect(g, rx, ry - 3, 1, 7, DGM_PAL.rigHi);
  pxRect(g, rx - 3, ry, 7, 1, DGM_PAL.rigHi);
  pxRect(g, rx, ry, 1, 1, DGM_PAL.white);
}

function DGM_die(g, x, y, face = 6) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxRect(g, rx - 4, ry - 4, 9, 9, DGM_PAL.ink);
  pxRect(g, rx - 3, ry - 3, 7, 7, face === 6 ? DGM_PAL.gold : DGM_PAL.parch);
  pxRect(g, rx - 3, ry + 3, 7, 1, face === 6 ? DGM_PAL.vonDark : DGM_PAL.parchSh);
  const pip = face === 6 ? DGM_PAL.redDark : DGM_PAL.ink;
  if (face === 6) {
    pxRect(g, rx - 2, ry - 2, 1, 1, pip);
    pxRect(g, rx + 2, ry - 2, 1, 1, pip);
    pxRect(g, rx - 2, ry, 1, 1, pip);
    pxRect(g, rx + 2, ry, 1, 1, pip);
    pxRect(g, rx - 2, ry + 2, 1, 1, pip);
    pxRect(g, rx + 2, ry + 2, 1, 1, pip);
  } else if (face === 4) {
    pxRect(g, rx - 2, ry - 2, 1, 1, pip);
    pxRect(g, rx + 2, ry - 2, 1, 1, pip);
    pxRect(g, rx - 2, ry + 2, 1, 1, pip);
    pxRect(g, rx + 2, ry + 2, 1, 1, pip);
  } else {
    pxRect(g, rx, ry, 1, 1, pip);
    pxRect(g, rx - 2, ry - 2, 1, 1, pip);
    pxRect(g, rx + 2, ry + 2, 1, 1, pip);
  }
}

function DGM_wall(g, x, y, w, h) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxRect(g, rx, ry, w, h, DGM_PAL.ink);
  pxRect(g, rx + 1, ry + 1, w - 2, h - 2, DGM_PAL.wallDark);
  pxRect(g, rx + 1, ry + 1, w - 2, 2, DGM_PAL.wall);
  for (let row = 4; row < h - 2; row += 5) {
    pxRect(g, rx + 1, ry + row, w - 2, 1, DGM_PAL.ink);
    if (w >= 6) {
      pxRect(g, rx + (row % 2 === 0 ? 3 : 2), ry + row - 4, 1, 4, DGM_PAL.ink);
    }
  }
}

function DGM_blast(g, x, y, r = 7, col = DGM_PAL.red) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxEllipseRing(g, rx, ry, r, r, col, 2, 0);
  pxLine(g, rx - r + 1, ry, rx + r - 1, ry, DGM_PAL.gold, 1);
  pxLine(g, rx, ry - r + 1, rx, ry + r - 1, DGM_PAL.gold, 1);
  const d = Math.max(2, Math.round(r * 0.65));
  pxLine(g, rx - d, ry - d, rx + d, ry + d, col, 1);
  pxLine(g, rx - d, ry + d, rx + d, ry - d, col, 1);
  pxEllipse(g, rx, ry, Math.max(2, Math.round(r * 0.42)), Math.max(2, Math.round(r * 0.42)), DGM_PAL.gold);
  pxRect(g, rx - 1, ry - 1, 2, 2, DGM_PAL.white);
}

function DGM_slash(g, x, y, r = 7, col = DGM_PAL.snip, flip = false) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const dir = flip ? -1 : 1;
  pxLine(g, rx - r * dir, ry + r, rx + r * dir, ry - r, col, 2);
  pxLine(g, rx - (r - 1) * dir, ry + r, rx + (r - 1) * dir, ry - r, DGM_PAL.white, 1);
  pxRect(g, rx + r * dir, ry - r - 1, 2, 2, DGM_PAL.snipHi);
}

function DGM_parryRing(g, x, y, r = 7, col = DGM_PAL.gold) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxEllipseRing(g, rx, ry, r, r, col, 0, 0);
  pxEllipseRing(g, rx, ry, Math.max(2, r - 2), Math.max(2, r - 2), DGM_PAL.white, 2, 1);
  pxRect(g, rx - 1, ry - r - 1, 2, 2, DGM_PAL.white);
  pxRect(g, rx - 1, ry + r, 2, 2, DGM_PAL.white);
}

function DGM_enemy(g, x, y, hurt = false) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxEllipse(g, rx, ry + 1, 4, 5, DGM_PAL.ink);
  pxEllipse(g, rx, ry + 1, 3, 4, hurt ? DGM_PAL.white : DGM_PAL.red);
  pxRect(g, rx - 2, ry - 3, 5, 3, hurt ? DGM_PAL.gold : DGM_PAL.parch);
  pxRect(g, rx - 1, ry - 2, 1, 1, DGM_PAL.ink);
  pxRect(g, rx + 1, ry - 2, 1, 1, DGM_PAL.ink);
}

function DGM_arrow(g, x0, y0, x1, y1, col = DGM_PAL.gold) {
  pxLine(g, x0, y0, x1, y1, col, 1);
  const ang = Math.atan2(y1 - y0, x1 - x0);
  const a1 = ang + 2.5;
  const a2 = ang - 2.5;
  pxLine(g, x1, y1, x1 + Math.cos(a1) * 4, y1 + Math.sin(a1) * 4, col, 1);
  pxLine(g, x1, y1, x1 + Math.cos(a2) * 4, y1 + Math.sin(a2) * 4, col, 1);
}

function DGM_thread(g, x0, y0, x1, y1, col = DGM_PAL.snip) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const steps = Math.max(4, Math.round(Math.hypot(dx, dy)));
  for (let i = 0; i <= steps; i++) {
    if (Math.floor(i / 2) % 2 === 1) continue;
    const t = i / steps;
    pxRect(g, Math.round(x0 + dx * t), Math.round(y0 + dy * t), 1, 1, col);
  }
}

function DGM_beam(g, x0, y0, x1, y1, col = DGM_PAL.gold) {
  pxLine(g, x0, y0 - 1, x1, y1 - 1, col, 3);
  pxLine(g, x0, y0, x1, y1, DGM_PAL.white, 1);
}

function DGM_card(g, x, y, col = DGM_PAL.rig) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxRect(g, rx - 3, ry - 4, 6, 8, DGM_PAL.ink);
  pxRect(g, rx - 2, ry - 3, 4, 6, DGM_PAL.parch);
  pxRect(g, rx - 1, ry - 1, 2, 2, col);
}

function DGM_cloak(g, x, y, col = DGM_PAL.von) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  pxRect(g, rx - 3, ry - 4, 6, 9, DGM_PAL.ink);
  pxRect(g, rx - 2, ry - 1, 4, 5, col);
  pxRect(g, rx - 1, ry - 3, 2, 2, DGM_PAL.parch);
}

function DGM_drawGlyphER(g, x, y, ch, col) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  if (ch === 'E') {
    pxRect(g, rx, ry, 4, 1, col);
    pxRect(g, rx, ry + 2, 3, 1, col);
    pxRect(g, rx, ry + 4, 4, 1, col);
    pxRect(g, rx, ry, 1, 5, col);
  } else if (ch === 'R') {
    pxRect(g, rx, ry, 3, 1, col);
    pxRect(g, rx, ry + 2, 3, 1, col);
    pxRect(g, rx, ry, 1, 5, col);
    pxRect(g, rx + 3, ry + 1, 1, 1, col);
    pxRect(g, rx + 2, ry + 3, 1, 1, col);
    pxRect(g, rx + 3, ry + 4, 1, 1, col);
  }
}

function DGM_render(g, id, accent) {
  switch (id) {
    case 'boost':
      DGM_fist(g, 11, 14, DGM_PAL.von);
      DGM_beam(g, 18, 14, 46, 14, DGM_PAL.gold);
      DGM_slug(g, 24, 14, DGM_PAL.rig, true);
      DGM_enemy(g, 52, 14, true);
      break;
    case 'boom':
      DGM_fist(g, 11, 15, DGM_PAL.von);
      DGM_arrow(g, 17, 14, 27, 14, DGM_PAL.gold);
      DGM_blast(g, 37, 14, 9, DGM_PAL.red);
      DGM_mine(g, 37, 14, true);
      DGM_enemy(g, 53, 14, true);
      break;
    case 'counter':
      DGM_slug(g, 11, 10, DGM_PAL.red, false);
      DGM_arrow(g, 14, 11, 24, 14, DGM_PAL.red);
      DGM_parryRing(g, 31, 14, 8, DGM_PAL.gold);
      DGM_arrow(g, 39, 14, 54, 11, DGM_PAL.rigHi);
      DGM_slug(g, 55, 11, DGM_PAL.rig, true);
      break;
    case 'impale':
      DGM_fist(g, 10, 14, DGM_PAL.von);
      DGM_arrow(g, 15, 14, 34, 14, DGM_PAL.gold);
      DGM_enemy(g, 41, 14, true);
      DGM_pin(g, 48, 14, DGM_PAL.snip, true);
      DGM_wall(g, 52, 3, 8, 22);
      break;
    case 'slice':
      DGM_mine(g, 23, 14, false);
      DGM_slash(g, 25, 14, 9, DGM_PAL.snip, false);
      DGM_arrow(g, 33, 11, 53, 6, DGM_PAL.gold);
      DGM_arrow(g, 33, 17, 53, 22, DGM_PAL.gold);
      DGM_slug(g, 54, 6, DGM_PAL.rig, true);
      DGM_slug(g, 54, 22, DGM_PAL.rig, true);
      break;
    case 'bank':
      DGM_beam(g, 8, 20, 22, 9, DGM_PAL.rig);
      DGM_beam(g, 22, 9, 41, 19, DGM_PAL.rigHi);
      DGM_beam(g, 41, 19, 53, 10, DGM_PAL.gold);
      DGM_prism(g, 22, 9);
      DGM_prism(g, 41, 19);
      DGM_enemy(g, 54, 10, true);
      break;
    case 'house_edge':
      DGM_beam(g, 8, 14, 24, 10, DGM_PAL.rig);
      DGM_prism(g, 24, 10);
      DGM_beam(g, 24, 10, 44, 10, DGM_PAL.gold);
      DGM_enemy(g, 47, 10, true);
      DGM_arrow(g, 47, 15, 47, 22, DGM_PAL.rig);
      DGM_slug(g, 36, 22, DGM_PAL.rig, false);
      break;
    case 'marked_deck':
      DGM_card(g, 11, 14, DGM_PAL.rig);
      DGM_beam(g, 16, 14, 30, 8, DGM_PAL.rig);
      DGM_prism(g, 30, 8);
      DGM_enemy(g, 34, 20, false);
      DGM_beam(g, 30, 8, 50, 14, DGM_PAL.gold);
      DGM_enemy(g, 51, 14, true);
      pxEllipseRing(g, 51, 14, 7, 7, DGM_PAL.rigHi, 2, 0);
      break;
    case 'mantle':
      pxEllipseRing(g, 32, 14, 16, 9, DGM_PAL.snip, 2, 1);
      DGM_cloak(g, 32, 14, DGM_PAL.von);
      DGM_pin(g, 16, 14, DGM_PAL.snip, false);
      DGM_pin(g, 48, 14, DGM_PAL.snip, false);
      DGM_pin(g, 32, 6, DGM_PAL.snipHi, true);
      break;
    case 'coat_check':
      DGM_cloak(g, 14, 14, DGM_PAL.von);
      DGM_arrow(g, 20, 10, 44, 7, DGM_PAL.snip);
      DGM_arrow(g, 20, 18, 44, 21, DGM_PAL.snip);
      DGM_pin(g, 49, 7, DGM_PAL.snip, true);
      DGM_pin(g, 49, 21, DGM_PAL.snip, true);
      break;
    case 'lined_coat':
      DGM_slug(g, 10, 14, DGM_PAL.red, false);
      DGM_arrow(g, 14, 14, 24, 14, DGM_PAL.red);
      DGM_pin(g, 29, 10, DGM_PAL.snip, false);
      DGM_blast(g, 29, 14, 5, DGM_PAL.gold);
      DGM_arrow(g, 34, 15, 45, 20, DGM_PAL.snip);
      DGM_pin(g, 50, 20, DGM_PAL.snipHi, false);
      break;
    case 'jackpot':
      DGM_fist(g, 11, 14, DGM_PAL.von);
      DGM_blast(g, 30, 14, 9, DGM_PAL.gold);
      DGM_die(g, 30, 14, 6);
      DGM_arrow(g, 37, 10, 50, 7, DGM_PAL.rig);
      DGM_arrow(g, 37, 18, 50, 21, DGM_PAL.rig);
      DGM_slug(g, 52, 7, DGM_PAL.rig, true);
      DGM_slug(g, 52, 21, DGM_PAL.rig, true);
      break;
    case 'high_roller':
      DGM_fist(g, 10, 14, DGM_PAL.von);
      DGM_arrow(g, 16, 13, 35, 13, DGM_PAL.gold);
      DGM_die(g, 39, 13, 6);
      DGM_wall(g, 51, 3, 8, 22);
      DGM_arrow(g, 43, 7, 19, 7, DGM_PAL.rig);
      DGM_slug(g, 16, 7, DGM_PAL.rig, false);
      DGM_arrow(g, 43, 21, 19, 21, DGM_PAL.rig);
      DGM_slug(g, 16, 21, DGM_PAL.rig, false);
      break;
    case 'split_pot':
      DGM_die(g, 19, 14, 4);
      DGM_slash(g, 19, 14, 8, DGM_PAL.snip, false);
      DGM_arrow(g, 27, 11, 41, 8, DGM_PAL.gold);
      DGM_arrow(g, 27, 17, 41, 20, DGM_PAL.gold);
      DGM_die(g, 48, 8, 6);
      DGM_die(g, 48, 20, 4);
      break;
    case 'carve':
      DGM_enemy(g, 34, 14, true);
      DGM_slash(g, 25, 14, 9, DGM_PAL.snip, false);
      DGM_slash(g, 37, 14, 9, DGM_PAL.red, true);
      pxRect(g, 46, 8, 2, 2, DGM_PAL.snip);
      pxRect(g, 49, 13, 2, 2, DGM_PAL.red);
      pxRect(g, 46, 18, 2, 2, DGM_PAL.snipHi);
      break;
    case 'loose_thread':
      DGM_arrow(g, 9, 14, 24, 14, DGM_PAL.von);
      DGM_enemy(g, 31, 12, true);
      DGM_blast(g, 42, 12, 5, DGM_PAL.gold);
      DGM_wall(g, 48, 3, 9, 22);
      DGM_arrow(g, 36, 16, 25, 22, DGM_PAL.snip);
      DGM_pin(g, 19, 21, DGM_PAL.snip, false);
      break;
    case 'return_stitch':
      DGM_beam(g, 9, 11, 47, 11, DGM_PAL.snip);
      DGM_wall(g, 50, 3, 9, 22);
      DGM_pin(g, 46, 11, DGM_PAL.snipHi, true);
      DGM_thread(g, 12, 20, 45, 13, DGM_PAL.parch);
      DGM_arrow(g, 28, 17, 12, 20, DGM_PAL.gold);
      break;
    case 'cut_fuse':
      DGM_slash(g, 21, 14, 8, DGM_PAL.snip, false);
      DGM_thread(g, 24, 14, 34, 14, DGM_PAL.gold);
      DGM_blast(g, 41, 14, 9, DGM_PAL.red);
      DGM_mine(g, 41, 14, true);
      break;
    case 'long_fuse':
      DGM_mine(g, 48, 14, true);
      DGM_thread(g, 16, 14, 43, 14, DGM_PAL.snip);
      DGM_enemy(g, 16, 14, false);
      DGM_arrow(g, 22, 10, 41, 10, DGM_PAL.snipHi);
      DGM_slash(g, 32, 14, 6, DGM_PAL.snip, false);
      break;
    case 'double_booking':
      DGM_beam(g, 9, 7, 48, 13, DGM_PAL.gold);
      DGM_wall(g, 50, 3, 9, 22);
      DGM_blast(g, 48, 13, 4, DGM_PAL.gold);
      DGM_beam(g, 48, 13, 21, 21, DGM_PAL.rigHi);
      DGM_enemy(g, 17, 21, true);
      break;
    case 'chain_letter':
      DGM_blast(g, 14, 14, 7, DGM_PAL.red);
      DGM_mine(g, 14, 14, true);
      DGM_arrow(g, 21, 14, 27, 14, DGM_PAL.gold);
      DGM_blast(g, 33, 14, 6, DGM_PAL.gold);
      DGM_mine(g, 33, 14, true);
      DGM_arrow(g, 39, 14, 46, 14, DGM_PAL.rig);
      DGM_slug(g, 51, 14, DGM_PAL.rig, true);
      break;
    case 'table_flip':
      pxEllipseRing(g, 32, 14, 8, 6, DGM_PAL.von, 0, 0);
      DGM_fist(g, 32, 14, DGM_PAL.von);
      DGM_arrow(g, 24, 14, 13, 14, DGM_PAL.gold);
      DGM_arrow(g, 40, 14, 51, 14, DGM_PAL.gold);
      DGM_mine(g, 11, 14, true);
      DGM_mine(g, 53, 14, true);
      break;
    case 'quick_change':
      DGM_slug(g, 11, 14, DGM_PAL.red, false);
      DGM_arrow(g, 15, 14, 26, 14, DGM_PAL.red);
      pxLine(g, 28, 22, 36, 6, DGM_PAL.rig, 2);
      DGM_cloak(g, 32, 14, DGM_PAL.rig);
      DGM_arrow(g, 38, 14, 48, 14, DGM_PAL.rigHi);
      DGM_slug(g, 52, 14, DGM_PAL.rig, true);
      break;
    case 'stage_left':
      DGM_wall(g, 5, 3, 7, 22);
      DGM_arrow(g, 14, 14, 30, 14, DGM_PAL.parch);
      DGM_slug(g, 36, 8, DGM_PAL.rig, false);
      DGM_pin(g, 44, 14, DGM_PAL.snip, false);
      DGM_mine(g, 38, 20, false);
      DGM_arrow(g, 46, 14, 56, 14, DGM_PAL.gold);
      break;
    case 'plus_one':
      DGM_beam(g, 7, 14, 31, 14, DGM_PAL.snip);
      DGM_slug(g, 32, 14, DGM_PAL.rig, true);
      DGM_beam(g, 33, 14, 55, 14, DGM_PAL.gold);
      DGM_blast(g, 32, 14, 5, DGM_PAL.gold);
      break;
    case 'trapdoor_clause':
      DGM_wall(g, 50, 3, 9, 22);
      DGM_pin(g, 46, 12, DGM_PAL.snip, true);
      DGM_enemy(g, 39, 12, true);
      DGM_arrow(g, 34, 13, 21, 19, DGM_PAL.gold);
      DGM_mine(g, 18, 20, true);
      break;
    case 'lost_property':
      DGM_prism(g, 16, 14);
      DGM_arrow(g, 23, 10, 40, 10, DGM_PAL.gold);
      DGM_pin(g, 47, 14, DGM_PAL.snip, false);
      pxEllipseRing(g, 47, 14, 7, 7, DGM_PAL.snipHi, 2, 0);
      break;
    case 'coat_tails':
      DGM_slash(g, 17, 14, 8, DGM_PAL.snip, false);
      DGM_enemy(g, 27, 14, true);
      DGM_thread(g, 31, 10, 49, 10, DGM_PAL.gold);
      DGM_arrow(g, 44, 10, 50, 15, DGM_PAL.gold);
      DGM_pin(g, 50, 20, DGM_PAL.snip, false);
      break;
    case 'side_bet':
      DGM_beam(g, 8, 19, 25, 9, DGM_PAL.rig);
      DGM_prism(g, 25, 9);
      DGM_beam(g, 25, 9, 44, 14, DGM_PAL.gold);
      DGM_blast(g, 47, 14, 8, DGM_PAL.gold);
      DGM_die(g, 47, 14, 6);
      break;
    case 'refund_window':
      DGM_blast(g, 24, 14, 10, DGM_PAL.gold);
      DGM_mine(g, 24, 14, true);
      DGM_slug(g, 10, 7, DGM_PAL.red, false);
      DGM_slug(g, 10, 21, DGM_PAL.red, false);
      DGM_arrow(g, 35, 9, 50, 7, DGM_PAL.rigHi);
      DGM_arrow(g, 35, 14, 51, 14, DGM_PAL.rigHi);
      DGM_arrow(g, 35, 19, 50, 21, DGM_PAL.rigHi);
      DGM_slug(g, 53, 7, DGM_PAL.rig, false);
      DGM_slug(g, 53, 14, DGM_PAL.rig, false);
      DGM_slug(g, 53, 21, DGM_PAL.rig, false);
      break;
    case 'unlock_r':
      DGM_blast(g, 32, 11, 10, DGM_PAL.snip);
      pxRect(g, 24, 3, 16, 15, DGM_PAL.ink);
      pxStrokeRect(g, 24, 3, 16, 15, DGM_PAL.gold);
      DGM_drawGlyphER(g, 30, 8, 'R', DGM_PAL.gold);
      pxRect(g, 11, 21, 42, 4, DGM_PAL.ink);
      pxRect(g, 12, 22, 40, 2, DGM_PAL.gold);
      pxRect(g, 12, 22, 14, 2, DGM_PAL.snipHi);
      pxLine(g, 10, 10, 21, 10, DGM_PAL.gold, 1);
      pxLine(g, 43, 10, 54, 10, DGM_PAL.gold, 1);
      break;
    case 'unlock_e':
      DGM_thread(g, 5, 19, 20, 9, DGM_PAL.snip);
      DGM_pin(g, 10, 18, DGM_PAL.snip, false);
      pxRect(g, 22, 5, 20, 18, DGM_PAL.ink);
      pxStrokeRect(g, 22, 5, 20, 18, DGM_PAL.rig);
      DGM_drawGlyphER(g, 30, 12, 'E', DGM_PAL.rigHi);
      DGM_slug(g, 26, 22, DGM_PAL.gold, false);
      DGM_slug(g, 38, 22, DGM_PAL.gold, false);
      DGM_arrow(g, 44, 14, 55, 14, DGM_PAL.von);
      DGM_fist(g, 55, 14, DGM_PAL.von);
      break;
    case 'unlock_e_r':
      pxRect(g, 9, 5, 19, 18, DGM_PAL.ink);
      pxStrokeRect(g, 9, 5, 19, 18, DGM_PAL.rig);
      DGM_drawGlyphER(g, 17, 12, 'E', DGM_PAL.rigHi);
      DGM_arrow(g, 29, 14, 35, 14, DGM_PAL.gold);
      DGM_blast(g, 46, 14, 10, DGM_PAL.red);
      pxRect(g, 38, 6, 16, 16, DGM_PAL.ink);
      pxStrokeRect(g, 38, 6, 16, 16, DGM_PAL.gold);
      DGM_drawGlyphER(g, 44, 12, 'R', DGM_PAL.gold);
      break;
    case 'hijack_snip':
      DGM_cloak(g, 11, 15, DGM_PAL.vonDark);
      DGM_cloak(g, 53, 15, DGM_PAL.rig);
      pxRect(g, 18, 2, 28, 24, '#240b1d');
      pxEllipse(g, 32, 14, 10, 10, DGM_PAL.ink);
      pxEllipse(g, 32, 14, 9, 9, DGM_PAL.parch);
      pxRect(g, 27, 12, 3, 3, DGM_PAL.snip);
      pxRect(g, 34, 12, 3, 3, DGM_PAL.snip);
      pxRect(g, 28, 13, 1, 1, DGM_PAL.white);
      pxRect(g, 35, 13, 1, 1, DGM_PAL.white);
      pxRect(g, 29, 18, 6, 1, DGM_PAL.ink);
      DGM_slash(g, 32, 14, 11, DGM_PAL.snip, false);
      break;
    default: {
      const col = accent || DGM_PAL.gold;
      pxEllipseRing(g, 24, 14, 7, 7, col, 0, 0);
      pxRect(g, 23, 11, 2, 6, col);
      pxRect(g, 21, 13, 6, 2, col);
      DGM_arrow(g, 32, 14, 48, 14, DGM_PAL.parch);
      pxRect(g, 48, 12, 4, 4, col);
      break;
    }
  }
}

export function drawDiagramCanvas(diagramId, accent = '#ffcb47', w = 64, h = 28) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  c.className = 'mcard-diagram';
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = DGM_PAL.bg;
  g.fillRect(0, 0, w, h);
  g.save();
  if (w !== 64 || h !== 28) {
    g.scale(w / 64, h / 28);
  }
  DGM_render(g, diagramId, accent);
  g.restore();
  pxStrokeRect(g, 0, 0, w, h, DGM_PAL.border);
  return c;
}
