// The original discovery paintings fill the 1280 × 720 screen. The deeper lands
// have a shorter panoramic strip and draw their own effects within it.
import type * as Phaser from 'phaser';
import { HD_DENSITY } from './view';
import { depthVista } from './depthVista';
import { SCREEN } from '../scaling';

type Ink = Phaser.GameObjects.Graphics;
type Motion = (ink: Ink, seconds: number) => void;

function falling(g: Ink, t: number, x: number, y: number, bottom: number, water: boolean): void {
  const age = t % (water ? 2.45 : 3.2);
  const colour = water ? 0x94f8ff : 0xffc143;
  const fall = Math.sqrt((bottom - y) / 490);
  if (age < fall) {
    const at = Math.round(y + 490 * age * age);
    const length = 4 + Math.round(13 * age);
    g.fillStyle(colour, 0.9).fillRect(x - 2, at - length, 4, length);
    g.fillStyle(0xfff9d8, 0.95).fillRect(x - 1, at - 3, 2, 3);
  } else if (water && age - fall < 0.96) {
    const spread = age - fall;
    g.lineStyle(2, colour, 0.85 * (1 - spread)).strokeEllipse(x, bottom, 6 + spread * 62, 2 + spread * 10);
  }
}

const DETAILS: Readonly<Record<string, Motion>> = {
  floodedCaves(g, t) {
    falling(g, t, 459, 265, 388, true);
    falling(g, t + 0.8, 289, 185, 420, true);
    falling(g, t + 1.65, 611, 220, 378, true);
    // The drowned bell tower's gold reflection breaks up as it approaches the bank.
    for (let i = 0; i < 10; i++) {
      const wave = Math.sin(i * 7.3 + t * 4);
      g.fillStyle(0xffde77, 0.42 + 0.37 * wave).fillRect(800 + Math.round(9 * wave), 369 + i * 6, 14 + i, 2);
    }
  },
  rootTangle(g, t) {
    falling(g, t, 324, 188, 399, false);
    falling(g, t + 1.1, 934, 356, 420, false);
    falling(g, t + 2.15, 559, 298, 442, false);
  },
  fungalDeeps(g, t) {
    // Uneven release from the gills, with a slow cross-draught in the hollow.
    for (let i = 0; i < 31; i++) {
      const age = (t / (2.3 + i % 4 * 0.4) + i * 0.618) % 1;
      const x = (i % 3 === 0 ? 240 : 850) + Math.sin(i * 11) * 112 + Math.sin(t * 2 + i) * 9;
      const y = 201 + 16 * (i % 3) + age * 119;
      const size = i % 3 + 2;
      g.fillStyle(0xffb5fb, Math.sin(Math.PI * age)).fillRect(Math.round(x), Math.round(y), size, size);
    }
  },
  oldCrypts(g, t) {
    for (const [x, y] of [[195, 37], [217, 61], [238, 462], [275, 477], [533, 352], [550, 346], [643, 247], [1050, 459], [1075, 438], [1158, 336]] as const) {
      const flicker = Math.sin(t * 11 + x) + Math.sin(t * 17 + y);
      // Feather the pool of candlelight into the stone around each wick.
      g.fillStyle(0xffb343, 0.046 + 0.017 * flicker);
      for (let r = 5; r <= 30; r += 5) g.fillCircle(x, y - 6, r * (1 + flicker * 0.12));
      const tip = Math.round(x + flicker * 2);
      g.fillStyle(0xffed94, 0.9).fillRect(x - 3, y - 8, 6, 8).fillRect(tip - 2, y - 13, 4, 6);
      g.fillRect(tip - 1, y - 17 - Math.round(flicker * 2), 2, 8);
    }
  },
  saltMines(g, t) {
    for (const [x, y] of [[126, 48], [250, 294], [785, 241], [925, 251], [1092, 262], [510, 366]] as const) {
      const glint = Math.max(0, Math.cos(t * 2.1 + x)) ** 14;
      const r = Math.round(14 * glint);
      g.fillStyle(0xfff8ec, glint).fillRect(x - r, y - 1, r * 2, 2).fillRect(x - 1, y - r, 2, r * 2);
    }
  },
};

function vistaPainter(layer: Phaser.GameObjects.Container, biomeId: string, height: number) {
  const paint = DETAILS[biomeId];
  if (!paint) return depthVista(layer, biomeId, height);
  const ink = layer.scene.add.graphics().setX(-SCREEN.width / 2).setScale(1 / HD_DENSITY);
  layer.add(ink);
  return (seconds: number) => paint(ink.clear(), seconds);
}

export function animateVista(layer: Phaser.GameObjects.Container, biomeId: string, height: number): void {
  const render = vistaPainter(layer, biomeId, height);
  if (!render) return;
  const start = layer.scene.time.now;
  render(0);
  const timer = layer.scene.time.addEvent({
    delay: 1000 / 16, loop: true,
    callback: () => render((layer.scene.time.now - start) / 1000),
  });
  layer.once('destroy', () => timer.remove());
}
