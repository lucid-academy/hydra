// Positions in Piotr's 1672 × 941 painting. The camera, figures, lettering and controls all stay still.
import * as Phaser from 'phaser';
import { LIGHT_TEXTURE } from './mapLight';

const EYES = [[235, 314], [376, 193], [516, 81], [469, 449], [729, 351], [773, 158], [909, 484], [934, 341]] as const;
const DRIPS = [[245, 390], [378, 272], [509, 173], [759, 287], [718, 450], [922, 419], [483, 552], [929, 551]] as const;
const MIST = [
  // The far bank moves more slowly than the water at the foot of the hydra.
  { x: 1130, y: 585, width: 240, height: 35, drift: 22 },
  { x: 820, y: 652, width: 320, height: 68, drift: 42 },
  { x: 1135, y: 690, width: 420, height: 72, drift: 58 },
  { x: 425, y: 637, width: 300, height: 56, drift: 68 },
  { x: 566, y: 746, width: 410, height: 58, drift: 82 },
  { x: 133, y: 876, width: 340, height: 84, drift: 95 },
];

/** Overlapping wisps with feathered edges. Reuse this texture rather than repainting the fog every frame. */
function makeMist(scene: Phaser.Scene): void {
  if (scene.textures.exists('title_mist')) return;
  const texture = scene.textures.createCanvas('title_mist', 400, 84)!;
  const c = texture.context;
  c.scale(1, 0.32);
  for (let i = 0; i < 38; i++) {
    const x = 70 + i * 7;
    const y = 130 + Math.sin(i * 0.5) * 29 + Math.cos(i * 3.7) * 38;
    const radius = 44 + 19 * Math.sin(i * 1.7);
    const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, 'rgba(221,231,219,0.42)');
    gradient.addColorStop(1, 'rgba(184,200,197,0)');
    c.fillStyle = gradient;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  texture.refresh();
  texture.setSmoothPixelArt(false);
}

/** A small flock crossing the lit clouds, alternating short wingbeats with glides. */
function birds(g: Phaser.GameObjects.Graphics, t: number): void {
  for (let i = 0; i < 5; i++) {
    const p = ((t + 3 - i * 0.76) % 25) / 15;
    if (p < 0 || p > 1) continue;
    const x = 1010 + p * 355;
    const y = 407 - p * 45 + 7 * Math.sin(p * 8 + i) - (i % 3) * 10;
    const span = 6 - i * 0.5;
    const flap = Math.sin(t * 13 + i * 2) * Math.max(0, Math.sin(t * 2 + i));
    g.lineStyle(1.7, 0x301f19, 0.8 * Math.min(1, p * 6, (1 - p) * 6));
    g.beginPath();
    g.moveTo(x - span, y - 2 + flap * 4);
    g.lineTo(x - span * 0.55, y - 2 + flap * 1.6);
    g.lineTo(x, y);
    g.lineTo(x + span * 0.55, y - 2 + flap * 1.6);
    g.lineTo(x + span, y - 2 + flap * 4);
    g.strokePath();
  }
}

function water(g: Phaser.GameObjects.Graphics, t: number): void {
  DRIPS.forEach(([x, y], i) => {
    const age = (t + i * 1.1) % (2.1 + i * 0.16);
    if (age < 0.68) {
      // The drop stretches as it accelerates away from the jaw.
      g.fillStyle(0xffefd4, Math.sin(age * Math.PI / 0.68) * 0.87);
      g.fillEllipse(x + age * 3, y + age * age * 178, 1.7, 2 + age * 9, 8);
    }
  });
  // Broken glints on two narrow strips of open water, between the branches.
  for (let i = 0; i < 36; i++) {
    const phase = (t * (0.25 + 0.03 * (i % 5)) + i * 0.79) % 1;
    const x = i < 21 ? 482 + (i * 73) % 315 : 303 + (i * 87) % 328;
    const y = (i < 21 ? 769 : 896) + (i * 17) % 27;
    const shine = Math.sin(phase * Math.PI) ** 3;
    g.fillStyle(i % 3 ? 0xe9ce87 : 0xd7f0e2, 0.68 * shine);
    g.fillEllipse(x + phase * 14, y + phase * 2, (6 + i % 16) * shine, 1.7, 8);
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
  const eyes = EYES.map(([x, y]) => {
    const light = scene.add.image(x, y, LIGHT_TEXTURE).setDisplaySize(27, 21).setTint(0xff910a).setBlendMode(Phaser.BlendModes.ADD);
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
      const p = (t / (11 + i * 0.7) + i * 0.39 + 0.12) % 1;
      veils[i]!.setPosition(x + (2 * p - 1) * drift, y + 6 * Math.sin(p * 6 + i)).setAlpha(0.39 * Math.sin(Math.PI * p));
    });
    eyes.forEach((eye, i) => eye.setAlpha(0.09 + 0.42 * Math.max(0, Math.sin(t * 1.3 + i * 2.4)) ** 6));
    ink.clear();
    water(ink, t);
    birds(ink, t);
  };
  update(0, 0);
  scene.events.on(Phaser.Scenes.Events.UPDATE, update);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.events.off(Phaser.Scenes.Events.UPDATE, update));
}
