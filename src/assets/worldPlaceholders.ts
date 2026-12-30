// Placeholder graphics for what the M2c world puts on the map: thresholds (closed and open), places, remains,
// hoards, rich deposits and the hint marks. Simple shapes in the palettes of GAME_DESIGN.md, until real art exists.
// Sizes and anchors are in the manifest and docs/ASSETS.md; everything stands on its bottom middle.

import type * as Phaser from 'phaser';
import { color } from '../scenes/context';
import { Rng } from '../sim/rng';
import { countingSquare, longestLitLine } from '../scenes/countingSquare';
import { hexRowSpans } from './drawing';
import type { PlaceholderDrawer } from './drawing';

type Graphics = Phaser.GameObjects.Graphics;
type Draw = (g: Graphics, cx: number, b: number, width: number, height: number) => void;

const px = (g: Graphics, fill: string, x: number, y: number, w = 1, h = 1, alpha = 1) => {
  g.fillStyle(color(fill), alpha);
  g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
};

/** A drawer that hands the drawing a fresh graphics object, the middle of the bottom edge and the size. */
function drawer(draw: Draw): PlaceholderDrawer {
  return (scene, key, width, height) => {
    const g = scene.make.graphics({}, false);
    draw(g, Math.floor(width / 2), height - 1, width, height);
    g.generateTexture(key, width, height);
    g.destroy();
  };
}

/** A lump of rock: dark outline, body, lighter top. */
function stone(g: Graphics, x: number, y: number, w: number, h: number, body: string, light: string): void {
  px(g, '#100d0a', x - 1, y - 1, w + 2, h + 2);
  px(g, body, x, y, w, h);
  px(g, light, x, y, w - 1, Math.max(1, Math.floor(h / 3)));
}

/** A soft ellipse built from rows, so it stays crisp. */
function ellipse(g: Graphics, cx: number, cy: number, rx: number, ry: number, fill: string, alpha = 1): void {
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    if (half > 0) px(g, fill, cx - half, cy + dy, half * 2, 1, alpha);
  }
}

/** Something lying flat on the hex face (open thresholds): the face's shape, from the bottom. */
function flatSpans(width: number, height: number): Array<[number, number]> {
  return hexRowSpans(width, height);
}

// ---------------------------------------------------------------- thresholds, closed

const rubbleChoke = drawer((g, cx, b) => {
  const rng = new Rng(11);
  // A mound of boulders filling the tunnel, biggest at the bottom.
  for (let row = 0; row < 5; row++) {
    const y = b - 6 - row * 5;
    const half = 13 - row * 2;
    for (let x = cx - half; x < cx + half - 3; x += rng.int(5, 7)) {
      stone(g, x + rng.int(-1, 1), y + rng.int(-1, 1), rng.int(5, 7), rng.int(4, 6), row % 2 ? '#7a6e60' : '#665a4e', '#a89a88');
    }
  }
  px(g, '#2a221c', cx - 12, b - 2, 24, 2);
});

const rootWall = drawer((g, cx, b) => {
  // Thick roots across the tunnel, every which way, with a darker tangle behind them.
  px(g, '#140e08', cx - 13, b - 28, 26, 27);
  px(g, '#24180e', cx - 12, b - 27, 24, 25);
  const roots: Array<[number, number, number, number]> = [
    [-12, -26, 10, -2],
    [11, -27, -9, -3],
    [-4, -28, -2, -1],
    [5, -28, 7, -1],
    [-13, -14, 12, -18],
  ];
  for (const [x0, y0, x1, y1] of roots) {
    const steps = 30;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = cx + x0 + (x1 - x0) * t + Math.sin(t * 6) * 1.5;
      const y = b + y0 + (y1 - y0) * t;
      px(g, '#1a120b', x - 2, y - 1, 5, 3);
      px(g, '#6b4a2a', x - 1, y, 3, 1);
      px(g, '#8a6238', x - 1, y - 1, 1, 1);
    }
  }
});

const saltPlug = drawer((g, cx, b) => {
  // A plug of white salt with a face someone began to carve, and gave up on.
  px(g, '#3a3430', cx - 13, b - 26, 26, 26);
  px(g, '#d8d0c8', cx - 12, b - 25, 24, 24);
  px(g, '#f4eee8', cx - 11, b - 25, 10, 22);
  px(g, '#b8aea4', cx + 6, b - 24, 5, 22);
  for (const [x, y] of [[-8, -20], [3, -12], [-2, -6], [6, -19]] as const) px(g, '#ffffff', cx + x, b + y, 2, 1);
  // The unfinished saint: brows, one eye, a nose.
  px(g, '#8a8078', cx - 5, b - 19, 4, 1);
  px(g, '#8a8078', cx + 1, b - 19, 4, 1);
  px(g, '#6a6058', cx - 4, b - 17, 2, 2);
  px(g, '#8a8078', cx - 1, b - 16, 1, 4);
  px(g, '#a89e94', cx - 12, b - 2, 24, 2);
});

const smoulderingSeam = drawer((g, cx, b) => {
  const rng = new Rng(5);
  // Black coal, cracked, glowing from inside; a little smoke.
  px(g, '#0a0806', cx - 13, b - 24, 26, 24);
  px(g, '#221c18', cx - 12, b - 23, 24, 22);
  px(g, '#2e2622', cx - 12, b - 23, 24, 6);
  for (let i = 0; i < 4; i++) {
    let x = cx + rng.int(-9, 9);
    for (let y = b - 22; y < b - 2; y++) {
      x += rng.int(-1, 1);
      px(g, y % 3 === 0 ? '#f0a040' : '#c84a1a', x, y, 1, 1);
    }
  }
  for (let i = 0; i < 3; i++) {
    const x = cx + rng.int(-6, 6);
    for (let y = 0; y < 5; y++) px(g, '#8a8078', x + Math.round(Math.sin(y + i) * 1.5), b - 25 - y, 1, 1, 0.5);
  }
});

/** A round door of grey stone filling the tunnel (the Hushed), a long face with no mouth carved in it, humming faintly. */
const sealedDoor = drawer((g, cx, b) => {
  px(g, '#100d0a', cx - 14, b - 31, 28, 31);
  px(g, '#2a2622', cx - 13, b - 30, 26, 29);
  const cy = b - 15;
  ellipse(g, cx, cy, 11, 13, '#0b0a0c');
  ellipse(g, cx, cy, 10, 12, '#6a6670');
  ellipse(g, cx - 2, cy - 2, 7, 9, '#7e7a84');
  // The face: brows, closed eyes, a long nose, and smooth stone where a mouth should be.
  px(g, '#3a3640', cx - 4, cy - 7, 3, 1);
  px(g, '#3a3640', cx + 1, cy - 7, 3, 1);
  px(g, '#2a2630', cx - 4, cy - 5, 3, 1);
  px(g, '#2a2630', cx + 1, cy - 5, 3, 1);
  px(g, '#4a4650', cx - 1, cy - 5, 1, 9);
  px(g, '#8e8a94', cx - 3, cy + 6, 5, 1);
  // The hum: faint teal arcs over it.
  for (const r of [12, 14]) for (let a = -2.6; a <= -0.5; a += 0.2) px(g, '#7fe0d6', cx + Math.cos(a) * r, cy + Math.sin(a) * (r + 1), 1, 1, 0.5);
  px(g, '#4a4450', cx - 12, b - 2, 24, 2);
});

// ---------------------------------------------------------------- thresholds, open (lying flat on the floor)

/** The round door of the Hushed, fallen flat on the floor, face up. Still no mouth. */
const sealedDoorOpen = drawer((g, cx, b) => {
  ellipse(g, cx, b - 10, 12, 6, '#0b0a0c', 0.9);
  ellipse(g, cx, b - 10, 11, 5, '#6a6670');
  ellipse(g, cx - 2, b - 11, 7, 3, '#7e7a84');
  px(g, '#3a3640', cx - 4, b - 12, 3, 1);
  px(g, '#3a3640', cx + 1, b - 12, 3, 1);
  px(g, '#4a4650', cx - 1, b - 11, 1, 3);
  px(g, '#7fe0d6', cx - 6, b - 5, 12, 1, 0.35);
});

/** A fresh tunnel floor of black glass, still running orange where it hasn't set, and a few stray Cinderkin. */
const cinderBoreOpen = drawer((g, cx, b, width, height) => {
  const rng = new Rng(16);
  flatSpans(width, height).forEach(([x0, x1], y) => {
    if (y < 3 || y > height - 4) return;
    px(g, '#1a1214', x0 + 3, y, x1 - x0 - 6, 1, 0.9);
  });
  for (let i = 0; i < 3; i++) {
    let x = cx + rng.int(-8, 8);
    for (let y = b - height + 5; y < b - 4; y++) {
      x += rng.int(-1, 1);
      px(g, y % 2 === 0 ? '#e0782c' : '#ffb050', x, y, 1, 1, 0.9);
    }
  }
  for (let i = 0; i < 5; i++) px(g, '#ffd080', cx + rng.int(-10, 10), b - rng.int(5, height - 6), 1, 1);
});

/** Rubble pushed to both sides of a way dug through. */
const rubbleChokeOpen = drawer((g, cx, b, width, height) => {
  const rng = new Rng(12);
  flatSpans(width, height).forEach(([x0, x1], y) => {
    if (y < 4 || y > height - 5) return;
    for (const x of [x0 + 1 + rng.int(0, 2), x1 - 5 - rng.int(0, 2)]) if (rng.chance(0.45)) stone(g, x, y, rng.int(2, 4), 2, '#5a5046', '#7a6e60');
  });
  px(g, '#3a3028', cx - 2, b - 10, 4, 1, 0.6);
});

/** Gnawed root stumps at the sides, and chips on the floor. */
const rootWallOpen = drawer((g, cx, b, width, height) => {
  const rng = new Rng(13);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = cx + side * (9 + i * 2);
      const y = b - 6 - i * 4;
      px(g, '#1a120b', x - 2, y - 3, 4, 5);
      px(g, '#6b4a2a', x - 1, y - 2, 2, 3);
      px(g, '#c49a6a', x - 1, y - 3, 2, 1); // the bitten end
    }
  }
  for (let i = 0; i < 7; i++) px(g, '#a8845a', cx + rng.int(-6, 6), b - rng.int(3, height - 6), 2, 1);
  void width;
});

/** A crust of salt where the plug was, and a little brine. */
const saltPlugOpen = drawer((g, cx, b, width, height) => {
  const spans = flatSpans(width, height);
  spans.forEach(([x0, x1], y) => {
    if (y < 2 || y > height - 3) return;
    px(g, '#d8d0c8', x0 + 1, y, 3, 1, 0.9);
    px(g, '#d8d0c8', x1 - 4, y, 3, 1, 0.9);
  });
  ellipse(g, cx, b - 9, 6, 3, '#9ab8b8', 0.7);
  px(g, '#f4eee8', cx - 2, b - 10, 2, 1);
});

/** Ash and a few dull embers, smothered. */
const smoulderingSeamOpen = drawer((g, cx, b) => {
  const rng = new Rng(14);
  ellipse(g, cx, b - 10, 12, 6, '#2a2420', 0.85);
  for (let i = 0; i < 9; i++) px(g, rng.chance(0.3) ? '#7a2a14' : '#4a423c', cx + rng.int(-10, 10), b - 10 + rng.int(-4, 4), 2, 1);
});

/** A dark crack across the floor, with pale air coming out of it. */
const draughtCrackOpen = drawer((g, cx, b) => {
  let y = b - 14;
  for (let x = cx - 12; x <= cx + 12; x++) {
    y += x % 3 === 0 ? (x < cx ? 1 : -1) : 0;
    px(g, '#050403', x, y - 1, 1, 4);
    px(g, '#1a1612', x, y + 3, 1, 1);
  }
  for (const dx of [-6, 1, 7]) for (let i = 0; i < 4; i++) px(g, '#d8e4e8', cx + dx + Math.round(Math.sin(i) * 1.5), b - 16 - i, 1, 1, 0.5);
});

/** A floor of black glass, melted long ago, still faintly warm. */
const cinderScarOpen = drawer((g, cx, b, width, height) => {
  const rng = new Rng(15);
  flatSpans(width, height).forEach(([x0, x1], y) => {
    if (y < 3 || y > height - 4) return;
    px(g, '#141012', x0 + 3, y, x1 - x0 - 6, 1, 0.85);
  });
  for (let i = 0; i < 8; i++) px(g, rng.chance(0.4) ? '#e0782c' : '#3a3440', cx + rng.int(-9, 9), b - rng.int(5, height - 6), 2, 1);
  px(g, '#6a6070', cx - 6, b - 14, 5, 1); // a glassy shine
});

/** A timber frame and the beaten earth leading down into the shaft. */
const oldWorkingsOpen = drawer((g, cx, b) => {
  px(g, '#3a2a1a', cx - 12, b - 26, 3, 24);
  px(g, '#3a2a1a', cx + 9, b - 26, 3, 24);
  px(g, '#5a4028', cx - 12, b - 28, 24, 3);
  px(g, '#7a5a38', cx - 12, b - 28, 24, 1);
  for (let i = 0; i < 6; i++) px(g, i < 3 ? '#38271c' : '#65472c', cx - 3 - i, b - 12 + i * 2, 6 + 2 * i, 2);
  px(g, '#98714b', cx - 5, b - 4, 3, 1);
  px(g, '#4a3420', cx + 3, b - 2, 2, 1);
  px(g, '#d9a93b', cx + 6, b - 24, 2, 3); // a lantern of the Order, long out
});

// ---------------------------------------------------------------- landmarks

/** An oak upside down: roots up like a crown, branches dug into the floor. */
const sunkenOak = drawer((g, cx, b) => {
  for (let y = b - 44; y < b - 6; y++) {
    const half = 4 + Math.round((b - y) / 22);
    px(g, '#1a120b', cx - half - 1, y, half * 2 + 2, 1);
    px(g, '#5a4028', cx - half, y, half * 2, 1);
    px(g, '#7a5a38', cx - half, y, 2, 1);
  }
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i / 8) * Math.PI;
    for (let r = 0; r < 18; r++) px(g, r < 2 ? '#5a4028' : '#3a2a1a', cx + Math.cos(a) * r * 1.3, b - 44 + Math.sin(a) * r * 0.9, 2, 2);
  }
  for (const dx of [-14, -7, 6, 13]) for (let y = 0; y < 8; y++) px(g, '#3a2a1a', cx + dx * (y / 8) + Math.sign(dx) * 3, b - 8 + y, 2, 1);
  px(g, '#6b8a44', cx + 3, b - 36, 3, 2); // a green leaf, out of spite
});

/** A chapel's bell tower standing out of black water. */
const drownedChapel = drawer((g, cx, b) => {
  ellipse(g, cx, b - 4, 22, 4, '#0f3a3d');
  px(g, '#101414', cx - 9, b - 46, 18, 42);
  px(g, '#4a5050', cx - 8, b - 45, 16, 41);
  px(g, '#5a6262', cx - 8, b - 45, 4, 41);
  for (let y = 0; y < 12; y++) px(g, '#2a3030', cx - Math.round((12 - y) * 0.75), b - 58 + y, Math.round((12 - y) * 1.5) + 1, 1); // the spire
  px(g, '#101414', cx - 4, b - 40, 8, 10); // the arch
  px(g, '#d9a93b', cx - 2, b - 38, 4, 5); // the bell
  px(g, '#f0d070', cx - 1, b - 38, 1, 2);
  for (let x = -20; x <= 20; x += 5) px(g, '#7fd0e0', cx + x, b - 5 + (x % 2), 3, 1, 0.6);
});

/** A gothic front of bone: an arch, a rose window of skulls, chandeliers inside. */
const ossuaryCathedral = drawer((g, cx, b) => {
  px(g, '#151210', cx - 24, b - 44, 48, 44);
  px(g, '#6b6458', cx - 23, b - 43, 46, 43);
  px(g, '#8a8276', cx - 23, b - 43, 6, 43);
  for (let y = 0; y < 14; y++) px(g, '#4a443c', cx - (14 - y), b - 58 + y, (14 - y) * 2, 1); // the gable
  px(g, '#0a0806', cx - 7, b - 26, 14, 26); // the door
  for (let y = 0; y < 5; y++) px(g, '#0a0806', cx - 7 + y, b - 31 + y, 14 - y * 2, 1);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    px(g, '#e8e0d0', cx + Math.cos(a) * 5 - 1, b - 38 + Math.sin(a) * 4 - 1, 2, 2); // skulls round the window
  }
  px(g, '#e0b060', cx - 1, b - 20, 2, 2); // a candle inside
});

/** A tall salt statue of a miner with his pick, licked to a shine. */
const saltSaint = drawer((g, cx, b) => {
  px(g, '#3a3430', cx - 10, b - 6, 20, 6);
  px(g, '#a89e94', cx - 9, b - 6, 18, 4); // plinth
  px(g, '#3a3430', cx - 7, b - 50, 14, 45);
  px(g, '#e8e0d8', cx - 6, b - 49, 12, 43);
  px(g, '#ffffff', cx - 6, b - 49, 3, 43);
  px(g, '#c8bcb4', cx + 3, b - 49, 3, 43);
  px(g, '#3a3430', cx - 5, b - 60, 10, 11);
  px(g, '#f4eee8', cx - 4, b - 59, 8, 9); // head
  px(g, '#d8d0c8', cx - 5, b - 62, 10, 3); // helmet
  px(g, '#8a8078', cx + 7, b - 52, 2, 26); // pick handle
  px(g, '#c8c0b8', cx + 4, b - 54, 9, 2);
});

/** A mushroom whose cap is the ceiling: a wide purple cap, a pale stalk, light underneath. */
const motherCap = drawer((g, cx, b) => {
  for (let y = b - 34; y < b - 2; y++) px(g, '#d8cfe0', cx - 6 - Math.round((y - b + 34) / 10), y, 12 + Math.round((y - b + 34) / 5), 1);
  px(g, '#b8aec0', cx + 2, b - 34, 3, 32);
  ellipse(g, cx, b - 40, 31, 12, '#1a1020');
  ellipse(g, cx, b - 41, 30, 11, '#7a3a8a');
  ellipse(g, cx - 4, b - 45, 18, 5, '#a858b8');
  for (let x = -26; x <= 26; x += 4) px(g, '#f0c8f8', cx + x, b - 31, 2, 1, 0.8); // gills glowing
  for (const [x, y] of [[-14, -46], [9, -44], [-2, -49]] as const) px(g, '#f0c8f8', cx + x, b + y, 3, 2);
});

// ---------------------------------------------------------------- locations and rare places

/** Black water turning in a slow spiral. */
const undertow = drawer((g, cx, b) => {
  ellipse(g, cx, b - 11, 19, 10, '#06181a');
  ellipse(g, cx, b - 11, 17, 8, '#0f3a3d');
  for (let i = 0; i < 60; i++) {
    const a = i / 6;
    const r = 2 + i / 4.2;
    px(g, '#7fd0e0', cx + Math.cos(a) * r, b - 11 + Math.sin(a) * r * 0.5, 1, 1, 0.75);
  }
});

/** Roots grown down from a gallows tree, keeping the bones it dropped. */
const gallowsRoots = drawer((g, cx, b) => {
  px(g, '#1a120b', cx - 16, b - 38, 32, 4);
  px(g, '#5a4028', cx - 15, b - 37, 30, 2);
  for (const dx of [-11, -2, 8]) {
    for (let y = b - 34; y < b - 12 - Math.abs(dx); y++) px(g, '#3a2a1a', cx + dx + Math.round(Math.sin(y / 4)), y, 2, 1);
    const y = b - 12 - Math.abs(dx);
    px(g, '#e8e0d0', cx + dx - 1, y, 4, 3); // a skull
    px(g, '#1a1612', cx + dx, y + 1, 1, 1);
    px(g, '#d8d0c0', cx + dx, y + 3, 2, 5); // and the rest, filed neatly
  }
  for (let x = -14; x <= 14; x += 4) px(g, '#d8d0c0', cx + x, b - 2, 3, 1);
});

/** A still lake of brine, white at the edges. */
const brineLake = drawer((g, cx, b) => {
  ellipse(g, cx, b - 12, 21, 11, '#e8e0d8');
  ellipse(g, cx, b - 12, 18, 9, '#5a8a8a');
  ellipse(g, cx - 3, b - 14, 10, 4, '#7aa8a8');
  for (const [x, y] of [[-17, -6], [15, -16], [10, -4]] as const) px(g, '#ffffff', cx + x, b + y, 3, 1);
});

/** A tent, a fire, and a banner with nine heads, spelled creatively. */
const ninefoldCamp = drawer((g, cx, b) => {
  for (let y = 0; y < 22; y++) px(g, y % 4 === 0 ? '#5a4a30' : '#7a6440', cx - 18 + Math.round(y / 2), b - 4 - y, 22 - y, 1); // the tent
  px(g, '#1a1410', cx - 8, b - 12, 4, 8); // its opening
  px(g, '#6b4a2a', cx + 12, b - 36, 1, 32); // banner pole
  px(g, '#3f6a4a', cx + 13, b - 36, 10, 9);
  for (let i = 0; i < 9; i++) px(g, '#b7d13a', cx + 14 + (i % 3) * 3, b - 35 + Math.floor(i / 3) * 3, 1, 1); // nine heads
  px(g, '#3a2a1a', cx + 1, b - 3, 9, 2); // the fire
  px(g, '#e0782c', cx + 3, b - 7, 5, 4);
  px(g, '#f0c040', cx + 4, b - 6, 2, 2);
});

/** A web of mycelium glowing faintly on the floor. */
const myceliumWhisper = drawer((g, cx, b) => {
  const rng = new Rng(21);
  ellipse(g, cx, b - 12, 18, 10, '#2a2032', 0.9);
  for (let i = 0; i < 14; i++) {
    let x = cx;
    let y = b - 12;
    const a = (i / 14) * Math.PI * 2;
    for (let s = 0; s < 14; s++) {
      x += Math.cos(a) * 1.2 + rng.int(-1, 1) * 0.5;
      y += Math.sin(a) * 0.6;
      px(g, s % 4 === 0 ? '#f0c8f8' : '#c65bd6', x, y, 1, 1, 0.8);
    }
  }
  px(g, '#f0c8f8', cx - 1, b - 13, 3, 2);
});

/** A stone bell of the Hushed in a frame, grown over with fungus. */
const silentBell = drawer((g, cx, b) => {
  px(g, '#3a3036', cx - 13, b - 40, 3, 40);
  px(g, '#3a3036', cx + 10, b - 40, 3, 40);
  px(g, '#4a4046', cx - 13, b - 42, 26, 3);
  for (let y = 0; y < 22; y++) {
    const half = 4 + Math.round(y / 3);
    px(g, '#101014', cx - half - 1, b - 36 + y, half * 2 + 2, 1);
    px(g, '#5a5a62', cx - half, b - 36 + y, half * 2, 1);
  }
  px(g, '#7fe0d6', cx - 10, b - 15, 20, 1, 0.6); // the hum, seen and not heard
  for (const [x, y] of [[-8, -24], [5, -30], [3, -18], [-4, -33]] as const) px(g, '#c65bd6', cx + x, b + y, 3, 2);
});

/** A survey party of the Order, still holding its instruments: bones, a tripod, papers. */
const lostSurvey = drawer((g, cx, b) => {
  px(g, '#6b5530', cx + 6, b - 22, 1, 20);
  px(g, '#6b5530', cx + 3, b - 4, 4, 1);
  px(g, '#6b5530', cx + 7, b - 4, 4, 1);
  px(g, '#d9a93b', cx + 4, b - 24, 5, 3); // the instrument
  for (const dx of [-12, -3]) {
    px(g, '#e8e0d0', cx + dx, b - 6, 4, 3);
    px(g, '#d8d0c0', cx + dx + 4, b - 5, 6, 1);
    px(g, '#d8d0c0', cx + dx + 5, b - 4, 1, 3);
  }
  for (const [x, y] of [[-14, -10], [-8, -2], [10, -8]] as const) px(g, '#f0e8d0', cx + x, b + y, 4, 3);
});

/** Stairs going down to a door with no handle on this side. */
const hushedStair = drawer((g, cx, b) => {
  px(g, '#151218', cx - 15, b - 40, 30, 40);
  px(g, '#3a3440', cx - 14, b - 39, 28, 38);
  px(g, '#05040a', cx - 8, b - 30, 16, 26); // the doorway
  for (let y = 0; y < 6; y++) px(g, '#05040a', cx - 8 + y, b - 35 + y, 16 - y * 2, 1);
  px(g, '#2a3a3a', cx - 6, b - 26, 12, 20); // the door
  px(g, '#7fe0d6', cx - 6, b - 16, 12, 1, 0.7); // humming lines
  px(g, '#7fe0d6', cx - 4, b - 21, 8, 1, 0.5);
  for (let i = 0; i < 4; i++) px(g, '#4a4450', cx - 10 + i, b - 4 + i - 3, 20 - i * 2, 1);
});

/**
 * A Still Line (GAME_DESIGN.md §10.1): two dark channel mouths facing each other, and halfway between them one
 * straight pale ridge of dust where the song cancels itself. Lies low.
 */
const stillLine = drawer((g, cx, b, w) => {
  const half = Math.floor(w / 2);
  for (const side of [-1, 1] as const) {
    // A mouth in a lump of rock at each end, its dark hole turned to the middle.
    const x = side < 0 ? cx - half + 1 : cx + half - 12;
    stone(g, x, b - 15, 11, 13, '#3a3440', '#575060');
    ellipse(g, side < 0 ? x + 7 : x + 4, b - 8, 3, 4, '#05040a');
  }
  // The swept floor, with faint ripples parallel to the ridge, and the ridge itself.
  for (const dx of [-8, -5, 5, 8]) px(g, '#6a6470', cx + dx, b - 9, 1, 7, 0.35);
  px(g, '#151218', cx - 2, b - 11, 5, 10);
  px(g, '#e8e0d0', cx - 1, b - 11, 3, 10);
  px(g, '#fffaf0', cx - 1, b - 11, 1, 10, 0.8);
});

/** A Room With No Echo: a squat round building of the Hushed with very thick walls, no windows, a felt-sealed door. */
const feltRoom = drawer((g, cx, b) => {
  ellipse(g, cx, b - 14, 15, 12, '#151218');
  ellipse(g, cx, b - 14, 14, 11, '#4a4450');
  ellipse(g, cx, b - 18, 11, 6, '#5e5866');
  px(g, '#05040a', cx - 4, b - 15, 8, 13); // the doorway
  for (let y = 0; y < 13; y += 2) px(g, '#8a9a84', cx - 3, b - 14 + y, 6, 1); // grey-green felt wedges inside
  px(g, '#2a3a3a', cx + 4, b - 15, 2, 13); // the half-open stone door, its felt seal
  px(g, '#8a9a84', cx + 6, b - 15, 1, 13);
});

/**
 * The Counting Square on the map (GAME_DESIGN.md §5.1): a plaza of the Hushed city seen from the slant, its slabs in
 * a spiral from forty-one, a pinprick of light on every counted slab and the line of forty across the middle. The
 * lamps are counted for real (src/scenes/countingSquare.ts).
 */
const countingSquareLandmark = drawer((g, cx, b, w) => {
  const half = Math.floor(w / 2) - 3;
  const depth = Math.round(half / 2);
  const top = { x: cx, y: b - 2 * depth - 4 };
  // The plaza: a flat diamond of pale stone with a dark kerb, raised a little on its front edges.
  const shape = (fill: string, points: ReadonlyArray<readonly [number, number]>): void => {
    g.fillStyle(color(fill), 1).beginPath().moveTo(points[0]![0], points[0]![1]);
    for (const [x, y] of points.slice(1)) g.lineTo(x, y);
    g.closePath().fillPath();
  };
  shape('#100e10', [[cx, top.y - 2], [cx + half + 2, top.y + depth], [cx + half + 2, top.y + depth + 3], [cx, b], [cx - half - 2, top.y + depth + 3], [cx - half - 2, top.y + depth]]);
  shape('#3a3e3a', [[cx, top.y], [cx + half, top.y + depth], [cx, top.y + 2 * depth], [cx - half, top.y + depth]]);
  const side = 41;
  const slabs = countingSquare(side, 41);
  const line = new Set(longestLitLine(slabs, side).map((s) => s.order));
  // A slab at (column, row) lies along the diamond: columns towards the right corner, rows towards the left.
  const spot = (column: number, row: number) => ({
    x: top.x + ((column - row) * half) / side,
    y: top.y + ((column + row + 1) * depth) / side,
  });
  for (const slab of slabs) {
    if (!slab.lit) continue;
    const { x, y } = spot(slab.column + 0.5, slab.row + 0.5);
    px(g, line.has(slab.order) ? '#fff0b8' : '#d89a40', x, y, 1, 1, line.has(slab.order) ? 1 : 0.75);
  }
  // The middle slab, marked with the count's first number.
  const middle = spot(20.5, 20.5);
  px(g, '#c8c0b0', middle.x - 1, middle.y - 1, 2, 2, 0.8);
});

/**
 * The Counting Square seen straight down from a tower (event_countingSquare), until Astra's picture comes: dark roofs
 * on both sides, and between them the plaza's 41 by 41 slabs, left blank. The lamps are the scene's (eventScenes.json).
 * Drawn at the size of a real picture file (twice the layout), because the scene and the page read it that way.
 */
const countingSquareScene: PlaceholderDrawer = (scene, key, width, height, _palette, data) => {
  const w = width * 2;
  const h = height * 2;
  const g = scene.make.graphics({}, false);
  g.fillStyle(color('#06090a'), 1).fillRect(0, 0, w, h);
  // Roofs of the city round the square, flat and dark, a little paler at their edges.
  const rng = new Rng(41);
  for (const [from, to] of [[0, 236], [436, w]] as const) {
    for (let x = from; x < to; ) {
      const roof = 26 + rng.int(0, 30);
      const y = rng.int(0, 60) - 20;
      const tall = 40 + rng.int(0, 90);
      for (let row = y; row < h; row += tall + 8) {
        px(g, '#101618', x + 2, row, roof - 4, tall);
        px(g, '#1c2628', x + 2, row, roof - 4, 2);
      }
      x += roof;
    }
  }
  // The plaza where the scene draws its lamps (eventScenes.json): a stone kerb, then the slabs with dark seams, the
  // middle slab a shade paler.
  const lamps = data.eventScenes.scenes[key]?.find((e) => e.effect === 'countingSquare');
  const square = lamps?.effect === 'countingSquare' ? lamps : { x: 248, y: 6, size: 176, side: 41 };
  const cell = square.size / square.side;
  px(g, '#1a1d1c', square.x - 6, square.y - 6, square.size + 12, square.size + 12);
  px(g, '#2b302e', square.x, square.y, square.size, square.size);
  for (let i = 0; i <= square.side; i++) {
    px(g, '#1d2120', square.x + i * cell, square.y, 1, square.size);
    px(g, '#1d2120', square.x, square.y + i * cell, square.size, 1);
  }
  const middle = Math.floor(square.side / 2) * cell;
  px(g, '#3e4440', square.x + middle + 1, square.y + middle + 1, cell - 1, cell - 1);
  g.generateTexture(key, w, h);
  g.destroy();
};

// ---------------------------------------------------------------- finds and hints

/** Someone who died here: a skull, ribs, long bones. */
const remains = drawer((g, cx, b) => {
  px(g, '#1a1612', cx - 9, b - 6, 18, 6);
  px(g, '#e8e0d0', cx - 9, b - 6, 5, 4); // skull
  px(g, '#1a1612', cx - 8, b - 5, 1, 1);
  for (let i = 0; i < 4; i++) px(g, '#d8d0c0', cx - 3 + i * 2, b - 6, 1, 4); // ribs
  px(g, '#d8d0c0', cx - 3, b - 3, 8, 1);
  px(g, '#bfb7a8', cx + 5, b - 2, 5, 1); // a leg
  px(g, '#6b5530', cx + 3, b - 8, 4, 2); // what is left of a satchel
});

/** An event site: a leaning standing stone with the Serpent's spiral carved in it, faintly teal, moss at its foot. */
const serpentStone = drawer((g, cx, b, _w, h) => {
  const tall = h - 3;
  for (let row = 0; row < tall; row++) {
    // Narrower towards a rounded top, leaning a little to the left.
    const half = row < 2 ? 2 + row : Math.round(3 + (row / tall) * 2);
    const x = cx - half - Math.round(((tall - row) / tall) * 1.5);
    const y = b - tall + row;
    px(g, '#0b0d0e', x - 1, y, half * 2 + 2, 1);
    px(g, '#2c3335', x, y, half * 2, 1);
    px(g, '#46504f', x, y, Math.max(1, Math.round(half * 0.7)), 1);
  }
  // The spiral, from the outside in.
  const top = b - tall + 5;
  const spiral = [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 1], [2, 2], [2, 3], [1, 4], [0, 4], [-1, 4], [-2, 3], [-2, 2], [-1, 2], [0, 2]];
  for (const [dx, dy] of spiral) px(g, '#4fb8aa', cx + dx! - 1, top + dy!, 1, 1);
  px(g, '#bff5ea', cx - 1, top + 2, 1, 1);
  ellipse(g, cx, b - 1, 6, 1, '#2f4a24');
  px(g, '#4a6a30', cx - 5, b - 2, 3, 1);
  px(g, '#4a6a30', cx + 2, b - 3, 2, 1);
});

/** Supplies piled up by somebody: sacks, a chest, a few bones. */
const hoard = drawer((g, cx, b) => {
  px(g, '#1a1410', cx - 12, b - 12, 13, 12);
  px(g, '#6b4a2a', cx - 11, b - 11, 11, 10); // chest
  px(g, '#d9a93b', cx - 6, b - 8, 2, 2);
  px(g, '#3a2a1a', cx - 11, b - 8, 11, 1);
  ellipse(g, cx + 6, b - 6, 6, 5, '#7a6440');
  ellipse(g, cx + 6, b - 7, 5, 3, '#9a8458');
  px(g, '#3f9fb8', cx + 2, b - 14, 3, 4); // a flask
  px(g, '#e8e0d0', cx + 9, b - 2, 3, 2);
});

/** A big heap of Muck, with golden bits in it. */
const muckRich = drawer((g, cx, b) => {
  ellipse(g, cx, b - 6, 10, 6, '#1b140a');
  ellipse(g, cx, b - 7, 9, 5, '#5b3b1a');
  ellipse(g, cx - 2, b - 9, 5, 2, '#7a5228');
  for (const [x, y] of [[-4, -9], [3, -7], [0, -11], [6, -5]] as const) px(g, '#e0b860', cx + x, b + y, 2, 1);
});

/** A spring pouring from above into a wide pool. */
const moistureRich = drawer((g, cx, b) => {
  ellipse(g, cx, b - 4, 10, 4, '#0b2a33');
  ellipse(g, cx, b - 4, 9, 3, '#3f9fb8');
  px(g, '#7fd0e0', cx - 2, b - 24, 3, 19);
  px(g, '#e0f8ff', cx - 1, b - 24, 1, 12);
  px(g, '#e0f8ff', cx + 2, b - 5, 3, 1);
});

/** Wisps of moving air, pale, to be drawn over the floor: a bright line with a faint shadow under it, in gusts. */
const draught = drawer((g, cx, b, width) => {
  for (let line = 0; line < 3; line++) {
    const y0 = b - 3 - line * 5;
    for (let x = 1; x < width - 1; x++) {
      if ((x + line * 4) % 10 >= 7) continue; // a gap between gusts
      const y = y0 + Math.round(Math.sin(x / 3 + line * 2) * 1.5);
      const fade = 1 - Math.abs(x - cx) / (width * 0.8);
      px(g, '#f4fbfb', x, y, 1, 1, fade);
      px(g, '#8aa4aa', x, y + 1, 1, 1, fade * 0.6);
    }
  }
});

/** Where an echo was heard: rings spreading from a point. */
const echo = drawer((g, cx, b, width, height) => {
  const cy = b - Math.floor(height / 2) + 1;
  px(g, '#e8f4f8', cx - 1, cy - 1, 2, 2);
  for (const r of [4, 7]) {
    for (let a = -0.9; a <= 0.9; a += 0.15) {
      px(g, '#a8c8d8', cx + Math.cos(a) * r, cy + Math.sin(a) * r, 1, 1);
      px(g, '#a8c8d8', cx - Math.cos(a) * r - 1, cy + Math.sin(a) * r, 1, 1);
    }
  }
  void width;
});

/** One claw print pressed into soft ground, seen at the map's slant, claws pointing away: three thin claw marks
 * and the pad (# hollow, + its wet floor). The light from above catches the near wall under every hollow, so the
 * print reads on dark ground too. */
const PRINT_ROWS = ['#..#..#', '.#.#.#.', '.#####.', '###+###', '.#####.', '.......'];
const trackPrint = drawer((g, cx, b) => {
  const left = cx - 3;
  const top = b - PRINT_ROWS.length + 1;
  const hollow = (x: number, y: number) => PRINT_ROWS[y]?.[x] === '#' || PRINT_ROWS[y]?.[x] === '+';
  PRINT_ROWS.forEach((row, y) => {
    [...row].forEach((cell, x) => {
      if (cell === '#') px(g, '#0a0705', left + x, top + y);
      else if (cell === '+') px(g, '#3d4a3c', left + x, top + y);
      else if (hollow(x, y - 1)) px(g, '#7a6e50', left + x, top + y, 1, 1, 0.8);
    });
  });
});

/** A ring on dark water, spreading from where a foot came down. */
const trackRipple = drawer((g, cx, b, width, height) => {
  const cy = b - Math.floor(height / 2);
  const rx = Math.floor(width / 2) - 1;
  const ry = Math.floor(height / 2) - 1;
  for (let a = 0; a < Math.PI * 2; a += 0.12) {
    const front = Math.sin(a) > 0;
    px(g, front ? '#d8ece6' : '#9fb8b2', cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, 1, 1, front ? 0.9 : 0.6);
  }
});

/** A few hooded figures around a small fire: a group of the Discordant (cultist events on the deeper levels). */
const cultists = drawer((g, cx, b) => {
  ellipse(g, cx, b - 1, 10, 2, '#1a1412', 0.6);
  px(g, '#e0702a', cx - 1, b - 4, 3, 3); // the fire
  px(g, '#f0c060', cx, b - 5, 1, 2);
  for (const [dx, hood, robe] of [[-8, '#3a2e28', '#4a3a30'], [5, '#2e2a26', '#3e3630'], [-2, '#4a2a24', '#5a3a2e']] as const) {
    const back = dx === -2 ? 5 : 0;
    px(g, '#0b0908', cx + dx - 1, b - 15 - back, 7, 14);
    px(g, robe, cx + dx, b - 12 - back, 5, 11);
    px(g, hood, cx + dx, b - 14 - back, 5, 4);
    px(g, '#0b0908', cx + dx + 1, b - 13 - back, 3, 2); // face in the hood
    px(g, '#c8503a', cx + dx + 2, b - 9 - back, 1, 3); // a scale sewn on
  }
});

/** A lone Cinderkin: a long grub of hot rock with glowing seams. */
const cinderkin = drawer((g, cx, b) => {
  ellipse(g, cx, b - 1, 11, 2, '#140c08', 0.6);
  for (let k = 0; k < 5; k++) {
    const x = cx - 10 + k * 4;
    const y = b - 6 - (k === 3 ? 2 : k === 4 ? 3 : 0);
    px(g, '#140c08', x - 1, y - 1, 7, 7);
    px(g, '#3a2418', x, y, 5, 5);
    px(g, '#ff8a3a', x + 4, y + 1, 1, 3); // a glowing seam between segments
  }
  px(g, '#ffd080', cx + 7, b - 8, 1, 1); // an eye
});

/** A Cinderkin shaft: a round hole melted straight down, its lip glowing. */
const cinderShaft = drawer((g, cx, b) => {
  ellipse(g, cx, b - 6, 13, 6, '#1a0e08');
  ellipse(g, cx, b - 6, 11, 5, '#c85a20');
  ellipse(g, cx, b - 6, 9, 4, '#3a1a0c');
  ellipse(g, cx, b - 6, 7, 3, '#050302');
  px(g, '#ffb060', cx - 9, b - 7, 2, 1);
  px(g, '#ffb060', cx + 6, b - 4, 3, 1);
  px(g, '#e0702a', cx - 1, b - 14, 2, 2, 0.5); // heat rising
  px(g, '#e0702a', cx + 1, b - 18, 1, 2, 0.35);
});

export const worldPlaceholderDrawers: Readonly<Record<string, PlaceholderDrawer>> = {
  map_threshold_rubbleChoke: rubbleChoke,
  map_threshold_rootWall: rootWall,
  map_threshold_saltPlug: saltPlug,
  map_threshold_smoulderingSeam: smoulderingSeam,
  map_threshold_rubbleChoke_open: rubbleChokeOpen,
  map_threshold_rootWall_open: rootWallOpen,
  map_threshold_saltPlug_open: saltPlugOpen,
  map_threshold_smoulderingSeam_open: smoulderingSeamOpen,
  map_threshold_draughtCrack_open: draughtCrackOpen,
  map_threshold_cinderScar_open: cinderScarOpen,
  map_threshold_oldWorkings_open: oldWorkingsOpen,
  map_threshold_sealedDoor: sealedDoor,
  map_threshold_sealedDoor_open: sealedDoorOpen,
  map_threshold_cinderBore_open: cinderBoreOpen,
  map_place_sunkenOak: sunkenOak,
  map_place_drownedChapel: drownedChapel,
  map_place_ossuaryCathedral: ossuaryCathedral,
  map_place_saltSaint: saltSaint,
  map_place_motherCap: motherCap,
  map_place_undertow: undertow,
  map_place_gallowsRoots: gallowsRoots,
  map_place_brineLake: brineLake,
  map_place_ninefoldCamp: ninefoldCamp,
  map_place_myceliumWhisper: myceliumWhisper,
  map_place_silentBell: silentBell,
  map_place_lostSurvey: lostSurvey,
  map_place_hushedStair: hushedStair,
  // The physics of the song (pack 10): code stand-ins until Astra's pictures come.
  map_place_stillLine: stillLine,
  map_place_feltRoom: feltRoom,
  map_landmark_countingSquare: countingSquareLandmark,
  event_countingSquare: countingSquareScene,
  // Depths art uses the existing map silhouettes if a PNG fails to load.
  map_cultists_wakers: ninefoldCamp,
  map_cultists_ninefold: ninefoldCamp,
  map_cultists_oneCoil: ninefoldCamp,
  map_place_wakersPit: oldWorkingsOpen,
  map_place_oneCoilShrine: serpentStone,
  map_place_discordantChoir: echo,
  map_passage_cinderShaft: cinderScarOpen,
  map_passage_cinderShaft_cold: cinderBoreOpen,
  map_trace_cinderTunnel: cinderBoreOpen,
  map_trace_shedCarapace: remains,
  map_trace_cinderEggs: hoard,
  map_cinderkin_drone: smoulderingSeam,
  map_cinderkin_wanderer: smoulderingSeam,
  map_cinderkin_swarm: smoulderingSeam,
  map_place_hushedMask: sealedDoor,
  map_place_quietRoom: hushedStair,
  map_place_overlook: hushedStair,
  map_place_songMouth: cinderBoreOpen,
  map_place_humStone: serpentStone,
  map_remains: remains,
  map_event: serpentStone,
  map_cultists: cultists,
  map_cinderkin: cinderkin,
  map_cinder_shaft: cinderShaft,
  map_hoard: hoard,
  map_muck_rich: muckRich,
  map_moisture_rich: moistureRich,
  map_draught: draught,
  map_echo: echo,
  map_track_print: trackPrint,
  map_track_ripple: trackRipple,
};
