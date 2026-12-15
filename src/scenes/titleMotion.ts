// Positions in Piotr's 1672 × 941 painting. The camera, figures, lettering and controls all stay still.
import * as Phaser from 'phaser';
import { LIGHT_TEXTURE } from './mapLight';

const EYES = [[235, 314], [376, 193], [516, 81], [469, 449], [729, 351], [773, 158], [909, 484], [934, 341]] as const;
const DRIPS = [[245, 390], [378, 272], [509, 173], [759, 287], [718, 450], [922, 419], [483, 552], [929, 551]] as const;
const MIST = [
  // Faster air in the foreground, a slow bank of mist in the valley.
  { x: 1130, y: 585, width: 265, height: 52, drift: 65 },
  { x: 810, y: 652, width: 390, height: 95, drift: 132 },
  { x: 1140, y: 690, width: 485, height: 99, drift: 145 },
  { x: 416, y: 637, width: 368, height: 84, drift: 179 },
  { x: 565, y: 746, width: 475, height: 89, drift: 212 },
  { x: 157, y: 876, width: 450, height: 111, drift: 235 },
];

const BREATHS = [
  // Start at the lips. The air first follows the jaw, then cools and curls upwards.
  { x: 950, y: 384, reach: 201, drop: 52 },
  { x: 495, y: 494, reach: 169, drop: 102 },
  { x: 938, y: 519, reach: 192, drop: 68 },
  { x: 260, y: 354, reach: 137, drop: 76 },
];

/** A soft, broken edge at several scales so the passing banks read against the painted fog. */
function makeMist(scene: Phaser.Scene): void {
  if (scene.textures.exists('title_mist')) return;
  const texture = scene.textures.createCanvas('title_mist', 320, 128)!;
  const c = texture.context;
  for (let i = 0; i < 145; i++) {
    const x = 43 + (i * 73) % 234;
    const y = 64 + Math.sin(x * 0.044) * 13 + Math.cos(i * 3.7) * 14;
    const radius = 8 + (i * 13) % 29;
    const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(230,239,229,0.44)');
    gradient.addColorStop(1, 'rgba(177,201,200,0)');
    c.fillStyle = gradient;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  texture.refresh();
  texture.setSmoothPixelArt(false);
}

/** Two small streams of vapour overlap as one head exhales and another starts. */
function breathing(scene: Phaser.Scene, layer: Phaser.GameObjects.Container): (t: number) => void {
  const trails = BREATHS.map(() => Array.from({ length: 8 }, (_, j) => {
    const wisp = scene.add.image(0, 0, 'title_mist').setFlipX(j % 2 === 0);
    layer.add(wisp);
    return wisp;
  }));
  return t => BREATHS.forEach(({ x, y, reach, drop }, i) => {
    const age = (t + 0.55 + (BREATHS.length - i) * 1.85) % (1.85 * BREATHS.length);
    trails[i]!.forEach((wisp, j) => {
      const p = (age - j * 0.105) / 1.65;
      wisp.setVisible(p > 0 && p < 1);
      if (!wisp.visible) return;
      const distance = 1 - (1 - p) ** 2;
      const width = 48 + 169 * p;
      wisp.setPosition(x + reach * distance, y + drop * distance - 69 * p * p + 15 * p * Math.sin(j * 2 + p * 5));
      wisp.setDisplaySize(width, width * (0.33 + 0.54 * p)).setRotation(0.35 - p * 0.54 + 0.22 * Math.sin(j * 4 + p * 7));
      wisp.setAlpha(0.5 * Math.min(1, p * 14) * (1 - p) ** 1.3);
    });
  });
}

/** Tapered wings fold back between the downstroke and the glide. */
function birds(g: Phaser.GameObjects.Graphics, t: number): void {
  for (let i = 0; i < 6; i++) {
    const p = ((t + 4.5 - i * 0.63) % 13) / 9.5;
    if (p < 0 || p > 1) continue;
    const x = 1104 + p * 309;
    const y = 456 - p * 123 + 9 * Math.sin(p * 7 + i) - (i % 3) * 17;
    const span = 15 - (i % 3) * 2;
    const beat = t * 11.6 + i * 2.4;
    const glide = Math.min(1, Math.max(0, Math.sin(t * 1.8 + i) * 2 + 0.45));
    const elbow = y + span * (0.32 * Math.sin(beat) * glide - 0.31);
    const tip = y + span * (0.68 * Math.sin(beat - 0.65) * glide - 0.24);
    g.fillStyle(0x261d1a, 0.95 * Math.min(1, p * 8, (1 - p) * 8));
    g.fillEllipse(x, y, span * 0.42, 3.7, 8);
    for (const sign of [-1, 1]) {
      const mid = x + sign * span * 0.48;
      g.fillTriangle(x, y + 1, mid, elbow - 1, mid, elbow + 2.5);
      g.fillTriangle(mid, elbow - 1, mid, elbow + 2.5, x + sign * span, tip);
    }
  }
}

/** Wind carries a few ochre leaves down from the tree. Each turns edge-on and catches the light again. */
function leaves(g: Phaser.GameObjects.Graphics, t: number): void {
  for (let i = 0; i < 13; i++) {
    const p = (t / (6 + i % 4) + i * 0.618) % 1;
    const wind = t * 2.45 + i * 5;
    const x = 1480 + i % 5 * 48 - (295 + i % 3 * 150) * p + 35 * Math.sin(wind);
    const y = 180 + p * 643 + 39 * Math.sin(wind + 1.3);
    const angle = 0.83 * Math.sin(wind) + p * 4;
    const length = 6 + i % 4 * 2;
    const dx = Math.cos(angle) * length;
    const dy = Math.sin(angle) * length;
    const tilt = 0.4 * Math.sin(t * 5.3 + i * 2.7);
    const alpha = Math.min(1, p * 9, (1 - p) * 6);
    g.fillStyle(tilt > 0 ? 0x8c4719 : 0x482510, alpha);
    g.fillTriangle(x - dx, y - dy, x + dx, y + dy, x - dy * tilt, y + dx * tilt);
    g.fillStyle(tilt > 0 ? 0xffc458 : 0xcd7926, alpha);
    g.fillTriangle(x - dx, y - dy, x + dx, y + dy, x + dy * tilt, y - dx * tilt);
  }
}

function water(g: Phaser.GameObjects.Graphics, t: number): void {
  DRIPS.forEach(([x, y], i) => {
    const age = (t + i * 1.1) % (2.1 + i * 0.16);
    if (age < 0.68) {
      // The drop stretches as it accelerates away from the jaw.
      g.fillStyle(0xffefd4, Math.sin(age * Math.PI / 0.68) * 0.87);
      g.fillEllipse(x + age * 3, y + age * age * 178, 2.7, 3 + age * 14, 8);
    }
  });
  // Broken glints on two narrow strips of open water, between the branches.
  for (let i = 0; i < 36; i++) {
    const phase = (t * (0.37 + 0.04 * (i % 5)) + i * 0.79) % 1;
    const x = i < 21 ? 482 + (i * 73) % 315 : 303 + (i * 87) % 328;
    const y = (i < 21 ? 769 : 896) + (i * 17) % 27;
    const shine = Math.sin(phase * Math.PI) ** 3;
    g.fillStyle(i % 3 ? 0xe9ce87 : 0xd7f0e2, 0.92 * shine);
    g.fillEllipse(x + phase * 28, y + phase * 3, (11 + i % 23) * shine, 2.4, 8);
  }
}

export function animateCover(scene: Phaser.Scene, cover: Phaser.GameObjects.Image): void {
  const scale = cover.displayWidth / 1672;
  const layer = scene.add.container(cover.x - cover.displayWidth / 2, cover.y - cover.displayHeight / 2).setScale(scale);
  makeMist(scene);
  const veils = MIST.map(({ x, y, width, height }, i) => {
    const mist = scene.add.image(x, y, 'title_mist').setDisplaySize(width, height).setFlipX(i % 2 === 0);
    layer.add(mist);
    return mist;
  });
  const exhale = breathing(scene, layer);
  const eyes = EYES.map(([x, y]) => {
    const light = scene.add.image(x, y, LIGHT_TEXTURE).setDisplaySize(43, 31).setTint(0xff910a).setBlendMode(Phaser.BlendModes.ADD);
    layer.add(light);
    return light;
  });
  const ink = scene.add.graphics();
  layer.add(ink);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let t = 0;
  const update = (_now: number, delta: number): void => {
    layer.setVisible(!reduced.matches);
    if (reduced.matches) return;
    t += Math.min(delta, 100) / 1000;
    MIST.forEach(({ x, y, drift }, i) => {
      const p = (t / (8.6 - i * 0.35) + i * 0.39 + 0.12) % 1;
      veils[i]!.setPosition(x + (2 * p - 1) * drift, y + 12 * Math.sin(p * 6 + i)).setAlpha(0.54 * Math.sin(Math.PI * p));
    });
    exhale(t);
    eyes.forEach((eye, i) => eye.setAlpha(0.065 + 0.57 * Math.max(0, Math.sin(t * 1.3 + i * 2.4)) ** 6));
    ink.clear();
    water(ink, t);
    birds(ink, t);
    leaves(ink, t);
  };
  update(0, 0);
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, update));
}
