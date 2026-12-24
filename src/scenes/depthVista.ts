// Positions are in source pixels on the 1280-wide discovery paintings.
// Each overlay follows the painting beneath the title gradient.
import type * as Phaser from 'phaser';
import { SCREEN } from '../scaling';
import { HD_DENSITY } from './view';

type Ink = CanvasRenderingContext2D;
type Painter = (c: Ink, seconds: number) => void;
const HOT = '#ff7021';
const GOLD = '#ffe95e';
const COLD = '#41f9e1';
const TAU = Math.PI * 2;

function glow(c: Ink, x: number, y: number, radius: number, colour: string, light: number): void {
  const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, colour + '00');
  c.globalAlpha = light;
  c.fillStyle = gradient;
  c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function spark(c: Ink, x: number, y: number, size: number, colour: string, alpha: number): void {
  c.globalAlpha = alpha;
  c.fillStyle = colour;
  c.fillRect(2 * Math.round(x / 2), 2 * Math.round(y / 2), size, size);
}

/** A hot front and its cooling wake run along the actual bends of a seam or a pipe. */
function flow(c: Ink, t: number, path: string, speed: number, width: number, colour = HOT): void {
  const line = new Path2D(path);
  const length = width * 21;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  for (const [radius, tail, alpha] of [[4, 0.6, 0.13], [2, 0.46, 0.45], [1, 0.28, 0.88], [0.55, 0.09, 1]] as const) {
    c.globalAlpha = alpha;
    c.lineWidth = width * radius;
    c.strokeStyle = radius > 1 ? colour : colour === HOT ? (radius === 1 ? '#ffb733' : '#fff3a1') : '#d4fff2';
    // Keep the leading edges together across the four layers, but break up
    // the current with a long surge, a small glint and a trailing rivulet.
    const wake = tail * length;
    c.setLineDash([wake, length * 0.72 - wake * 0.35, wake * 0.35, length * 1.17 - wake * 0.68, wake * 0.68, length - wake]);
    c.lineDashOffset = wake - t * speed;
    c.stroke(line);
  }
  c.restore();
}

/** Fresh vapour jets sideways from the mouth, then rises and curls as it cools.
 * Build each billow in short horizontal runs to retain the stepped pixel edges. */
function steam(c: Ink, t: number, x: number, y: number, dx: number, rise: number, colour: string): void {
  for (let i = 12; i >= 0; i--) {
    const age = (t / 1.65 + i / 13) % 1;
    const pulse = 0.58 + 0.42 * Math.sin((t - age * 1.65) * 4.2 + x);
    const u = x + dx * (1 - (1 - age) ** 3) + rise * age * Math.sin(i * 7.3 + t * 1.7) * 0.17;
    const v = y - rise * age ** 1.35;
    const radius = 4 + rise * (0.32 + pulse * 0.14) * age;
    c.fillStyle = colour;
    for (let k = -4; k <= 4; k++) {
      const w = radius * (1 - k * k * 0.045) * (1 + Math.sin(i + k * 2.8) * 0.17);
      c.globalAlpha = (1 - age) * (0.08 + pulse * 0.38) * (1 - Math.abs(k) / 5);
      c.fillRect(2 * Math.round((u - w) / 2), 2 * Math.round((v + k * radius / 5) / 2), 2 * Math.ceil(w), 2 * Math.ceil(radius / 10));
    }
  }
}

function embers(c: Ink, t: number, x: number, y: number, width: number, height: number, count: number): void {
  for (let i = 0; i < count; i++) {
    const age = (i * 0.615 + t / (1.45 + (i % 5) * 0.28)) % 1;
    const u = x + Math.sin(i * 14.5) * width + (18 * Math.sin(i + age * 7) - 25) * age;
    const v = y - height * age * (0.7 + 0.3 * Math.cos(i * 1.4));
    const alpha = Math.sin(Math.PI * age);
    const size = height < 100 ? 2 : i % 4 === 0 ? 5 : 3;
    if (i % 4 === 0) glow(c, u, v, size * 2.4, HOT, alpha * 0.65);
    spark(c, u, v, size, age > 0.65 ? HOT : '#ffbd4f', alpha);
  }
}

const LAMPS = [
  [251, 218, 23], [1058, 629, 20], [306, 296, 9], [329, 276, 10], [462, 283, 5], [552, 260, 7],
  [1154, 289, 10], [1061, 308, 9], [977, 286, 6], [931, 323, 6], [872, 307, 5], [820, 299, 5],
  [392, 437, 9], [482, 532, 9], [633, 526, 9], [773, 499, 9], [895, 461, 8], [993, 402, 10],
  [498, 464, 6], [460, 401, 6], [509, 362, 6], [610, 317, 5], [929, 382, 6], [864, 432, 5],
  [832, 403, 5], [553, 417, 5], [593, 477, 6],
] as const;

function cultMines(c: Ink, t: number): void {
  for (const [x, y, size] of LAMPS) {
    const flicker = 0.52 + 0.26 * Math.sin(9 * t + x) + 0.14 * Math.sin(16 * t + y) + 0.08 * Math.cos(25 * t + x);
    glow(c, x, y, size * 4.8, '#d7fa2d', flicker * 0.64);
    c.globalAlpha = (1 - flicker) * 0.68;
    c.fillStyle = '#6f5103';
    c.fillRect(x - size / 2, y - size * 0.62, size, size * 1.2);
    const tip = y - flicker * size * 0.64;
    c.globalAlpha = 0.9;
    c.fillStyle = '#ffffb4';
    c.fillRect(x - size * 0.17, tip, size * 0.4, y - tip + size * 0.38);
    spark(c, x + Math.sin(t * 11) * 2, tip - 2, size > 10 ? 5 : 2, '#fffde6', 0.93);
  }
  // Dust catches the light as a draught winds up the open shaft.
  for (let i = 0; i < 30; i++) {
    const age = (t / (2.5 + i % 4 * 0.4) + i * 0.618) % 1;
    const angle = i * 2.4 + age * TAU;
    const x = 693 + (57 + 94 * age) * Math.sin(angle);
    const y = 476 - age * 218 + 20 * Math.cos(angle);
    const alpha = Math.sin(age * Math.PI) * (0.7 + 0.3 * Math.cos(angle));
    if (i % 3 === 0) glow(c, x, y, 11, '#d7fa2d', alpha * 0.55);
    spark(c, x, y, i % 3 === 0 ? 4 : 2, '#fff8ae', alpha);
  }
}

function ashVeins(c: Ink, t: number): void {
  // Follow the exposed bends between the dunes. The near outcrop hides the river in two places.
  flow(c, t, 'M877 316 L804 319 L834 329 L766 337 L719 348 L686 359 L701 365 L743 370', 76, 3);
  flow(c, t, 'M820 386 L815 393 L870 399 L906 411 L884 417 L814 422 L749 434 L701 444', 84, 5);
  flow(c, t + 0.5, 'M1179 276 L1178 323 L1174 366 M1099 376 L1096 462 L1054 484 L988 499', 56, 4);
  for (const [x, y, radius] of [[944, 282, 98], [590, 303, 48], [1072, 205, 28], [722, 190, 21], [334, 477, 61]] as const) {
    glow(c, x, y, radius, HOT, 0.22 + 0.18 * Math.sin(t * 3.2 + x));
    embers(c, t + x, x, y, radius * 0.62, radius * 1.55, Math.round(radius / 4));
  }
  steam(c, t, 289, 466, 40, 101, '#a27969');
  steam(c, t + 0.8, 1093, 464, -36, 124, '#deb7a3');
}

function hiveCathedrals(c: Ink, t: number): void {
  for (const [x, y] of [[230, 107], [46, 424], [77, 427], [109, 478]] as const) {
    const age = (t * 0.86 + x * 0.163) % 1;
    const bottom = y + Math.max(0, age - 0.28) ** 2 * 142;
    const size = 4 + 3 * Math.sin(Math.PI * age);
    glow(c, x, bottom, size * 2, HOT, 0.76);
    spark(c, x - size / 2, bottom, size, GOLD, 1 - age ** 4);
  }
  flow(c, t, 'M851 308 L839 319 L821 350 L777 358 L759 387 L815 400 L860 416', 98, 6);
  flow(c, t + 0.35, 'M861 420 L942 435 L854 447 M796 483 Q530 503 725 526 L892 554', 129, 5);
  flow(c, t, 'M1254 233 V343 L1237 376 L1176 405 L1163 443 V617 M1123 453 V548', 113, 6);
  flow(c, t + 0.48, 'M1167 42 V173 M1049 493 V619 M1205 389 L1168 412 L1160 432 L1104 458', 78, 4);
  embers(c, t, 811, 335, 235, 271, 57);
  embers(c, t, 1184, 388, 78, 224, 29);
  for (const [x, y] of [[871, 148], [353, 241], [849, 290], [1154, 447]] as const) {
    glow(c, x, y, 65, GOLD, 0.28 * (1 + Math.sin(t * 4 + x + y)));
  }
  for (let i = 0; i < 9; i++) {
    const wave = Math.sin(t * 5 + i * 7);
    spark(c, 842 + 14 * wave, 454 + 5 * i, 3, GOLD, 0.72 + 0.27 * wave);
    c.fillRect(840 + 7 * wave, 454 + 5 * i, 17 + 10 * wave, 2);
  }
}

function hushedRuins(c: Ink, t: number): void {
  // Small leaks of residual pressure. The glow travels through the inlay on the drum.
  steam(c, t, 510, 478, -54, 100, '#c2fff5');
  steam(c, t + 0.8, 1060, 569, -55, 119, '#c2fff5');
  steam(c, t + 0.4, 727, 195, -26, 72, '#c2fff5');
  flow(c, t, 'M863 230 V208 C844 208 843 185 860 185 C879 182 875 203 864 201 C857 200 857 192 863 193', 61, 3, COLD);
  flow(c, t, 'M916 336 V388 M929 336 V371 M478 451 V487 M1032 448 V488', 47, 2, COLD);
  glow(c, 862, 197, 86, COLD, 0.3 + 0.24 * Math.cos(t * 3.6));
  for (const [x, y] of [[826, 272], [849, 272], [259, 149], [355, 224], [1255, 177], [944, 252], [633, 146], [805, 60]] as const) {
    glow(c, x, y, 38, COLD, 0.53 * Math.max(0, Math.cos(t * 3.1 - x / 79)));
  }
}

function songChannels(c: Ink, t: number): void {
  // The pulse climbs from the Throat to the three ducts. It catches the
  // carved flutes on each inner wall, then reaches the runes on the cliff.
  for (const [x, y, delay] of [[782, 222, 0], [624, 224, 0.53], [1012, 235, 0.87]] as const) {
    glow(c, x, y, 86, COLD, 0.19 + 0.17 * Math.sin((t - delay) * 3.8));
  }
  flow(c, t, 'M773 233 Q829 174 808 109 M814 230 Q866 162 849 102', 73, 6, COLD);
  flow(c, t + 0.6, 'M614 239 Q665 192 639 155 M1003 247 Q1049 201 1024 160', 64, 4, COLD);
  for (const [x, y] of [[205, 61], [1008, 84], [1063, 62], [1072, 405]] as const) {
    const pulse = Math.max(0, Math.sin(t * 3.8 - x / 43)) ** 2;
    glow(c, x, y, 38, COLD, 0.7 * pulse);
    spark(c, x - 2, y - 2, 5, '#d6fffc', pulse);
  }
  for (let i = 0; i < 39; i++) {
    const age = (i * 0.618 + t / (2 + (i % 5) * 0.38)) % 1;
    const x = 706 + 173 * Math.sin(17 * i) + 10 * Math.sin(i + age * 8);
    const y = 472 - 210 * age;
    spark(c, x, y, i % 3 + 2, '#c6fff7', Math.sin(age * Math.PI) * 0.91);
  }
}

const PAINTERS: Readonly<Record<string, Painter>> = { cultMines, ashVeins, songChannels, hiveCathedrals, hushedRuins };

/** One reusable canvas per aspect ratio. The painting stays at full resolution. */
export function depthVista(layer: Phaser.GameObjects.Container, biomeId: string, height: number): ((seconds: number) => void) | undefined {
  const paint = PAINTERS[biomeId];
  if (!paint) return;
  const { textures } = layer.scene;
  const key = 'depth_vista_motion_' + height;
  const surface = (textures.exists(key) ? textures.get(key) : textures.createCanvas(key, SCREEN.width, height)) as Phaser.Textures.CanvasTexture;
  surface.setSmoothPixelArt(true);
  layer.add(layer.scene.add.image(0, 0, key).setOrigin(0.5, 0));
  const c = surface.context;
  return seconds => {
    c.save();
    c.clearRect(0, 0, SCREEN.width, height);
    c.scale(1 / HD_DENSITY, 1 / HD_DENSITY);
    paint(c, seconds);
    c.restore();
    surface.refresh();
  };
}
