// The opening story: four tableaux drawn from the game's own sprites, shown before the first run.
const CAST = ['snip', 'rig', 'von'];
const ACCENT = { snip: '#ff3d9a', rig: '#5ee0a8', von: '#dfa43a' };

export const PROLOGUE_W = 200;
export const PROLOGUE_H = 90;

export const PROLOGUE_BEATS = [
  { title: 'THE UNDERSTUDY', text: 'Opening night at the Velvet Theatre, and the lead never showed. You are the understudy: no lines, no face, nobody in particular.' },
  { title: 'THE MIND BREAK', text: 'Then the spotlight hit you, the house went silent, and something in your head split open.' },
  { title: 'THREE IN ONE HEAD', text: 'Three from backstage climbed in through the cracks: Wardrobe, Box Office and the Royal Box. You are all of them at once. Only one can hold the body at a time.' },
  { title: 'THE SHOW GOES ON', text: 'The critics are waiting. Swap between your selves and chain them together. Break again, and the curtain falls for good.' }
];

const figures = new Map();

// one sprite frame flattened to a single colour, for the understudy's blank shape
function silhouette(frame, col) {
  const key = `${col}:${frame.width}`;
  if (!figures.has(key)) {
    const c = document.createElement('canvas');
    c.width = frame.width; c.height = frame.height;
    const g = c.getContext('2d');
    g.drawImage(frame, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = col;
    g.fillRect(0, 0, c.width, c.height);
    figures.set(key, c);
  }
  return figures.get(key);
}

function px(g, x, y, w, h, col) {
  g.fillStyle = col;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

function stage(g, t, lightAlpha) {
  px(g, 0, 0, PROLOGUE_W, PROLOGUE_H, '#0b0710');
  // spotlight cone
  g.fillStyle = `rgba(255,224,150,${lightAlpha})`;
  g.beginPath();
  g.moveTo(92, 0); g.lineTo(108, 0); g.lineTo(136, 76); g.lineTo(64, 76);
  g.closePath(); g.fill();
  px(g, 0, 76, PROLOGUE_W, 14, '#34231d');
  px(g, 0, 76, PROLOGUE_W, 1, '#6b4c24');
  for (let x = 6; x < PROLOGUE_W; x += 22) px(g, x, 79, 1, 11, '#261915');
  // curtains
  for (const side of [0, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side ? PROLOGUE_W - 6 - i * 6 : i * 6;
      const sway = Math.round(Math.sin(t * 0.9 + i + side * 2));
      px(g, x, 0, 6, 80 + sway - i * 3, i % 2 ? '#561331' : '#8a224d');
    }
  }
}

function figure(g, frame, x, alpha = 1, flip = false) {
  g.save();
  g.globalAlpha = alpha;
  g.translate(Math.round(x), 79);
  g.scale(flip ? -1.4 : 1.4, 1.4);
  g.drawImage(frame, -Math.round(frame.width / 2), -30);
  g.restore();
}

export function drawPrologue(g, beat, t, sprites) {
  g.imageSmoothingEnabled = false;
  const idle = (id) => {
    const frames = sprites.chars.personas[id].anims.idle;
    return frames[Math.floor(t * 5) % frames.length];
  };
  const blank = silhouette(sprites.chars.personas.von.anims.idle[0], '#4a3a52');

  if (beat === 0) {
    stage(g, t, 0.13);
    figure(g, blank, 100);
  } else if (beat === 1) {
    const flicker = Math.floor(t * 9) % 7 === 0;
    stage(g, t, flicker ? 0.34 : 0.16);
    const jolt = flicker ? 2 : 0;
    figure(g, silhouette(sprites.chars.personas.von.anims.idle[0], '#ff3d9a'), 97 - jolt, 0.6);
    figure(g, silhouette(sprites.chars.personas.von.anims.idle[0], '#5ee0a8'), 103 + jolt, 0.6);
    figure(g, blank, 100);
    // cracks spreading from the head, then shards
    for (let i = 0; i < 7; i++) {
      let x = 100;
      let y = 44;
      const a = (i / 7) * Math.PI * 2 + 0.4;
      const len = Math.min(13, 7 + Math.floor((t * 6) % 9)); // they keep splitting
      for (let k = 0; k < len; k++) {
        x += Math.cos(a) * 3.4 + ((k + i) % 2 ? 1.5 : -1.5);
        y += Math.sin(a) * 2.6;
        px(g, x, y, 2, 1, k < 2 ? '#ffffff' : ACCENT[CAST[i % 3]]);
      }
    }
  } else if (beat === 2) {
    stage(g, t, 0.14);
    figure(g, blank, 100, 0.35);
    CAST.forEach((id, i) => {
      const x = 100 + (i - 1) * 46;
      const bob = Math.sin(t * 2 + i * 2) * 2;
      figure(g, idle(id), x, 0.95, i === 2);
      const mask = sprites.fracture.psycheMasks[id][1];
      g.drawImage(mask, Math.round(x - mask.width / 2), Math.round(14 + bob));
      // the thread back to the head they came out of
      for (let k = 1; k < 8; k++) px(g, 100 + (x - 100) * (k / 8), 44 - Math.sin((k / 8) * Math.PI) * 14, 1, 1, ACCENT[id]);
    });
  } else {
    stage(g, t, 0.18);
    // one body, flickering between its three owners
    const turn = Math.floor(t * 1.6) % 3;
    const within = (t * 1.6) % 1;
    figure(g, idle(CAST[turn]), 100);
    if (within > 0.8) figure(g, idle(CAST[(turn + 1) % 3]), 102, (within - 0.8) * 4);
    CAST.forEach((id, i) => px(g, 90 + i * 8, 82, 5, 3, i === turn ? ACCENT[id] : '#4a3a52'));
    // the house: eyes in the dark
    for (let i = 0; i < 9; i++) {
      const x = 36 + ((i * 47) % 130);
      const y = 8 + ((i * 29) % 30);
      if (Math.abs(x - 100) < 24 || Math.sin(t * 1.3 + i * 4) < -0.6) continue;
      px(g, x, y, 2, 1, '#e8432e');
      px(g, x + 5, y, 2, 1, '#e8432e');
    }
  }
}
