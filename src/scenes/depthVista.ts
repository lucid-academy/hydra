// Coordinates are measured on the 1280 × 480 discovery paintings. The effects
// sit behind the title gradient and cannot spill into the map above or below.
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
  [125, 146, 19], [144, 241, 11], [180, 256, 9], [222, 262, 7], [252, 268, 5], [277, 270, 4], [294, 273, 4],
  [1124, 20, 11], [1160, 159, 7], [1248, 151, 7], [1056, 213, 7], [1097, 215, 6], [1181, 242, 7], [1255, 236, 7],
  [1152, 308, 7], [1196, 311, 7], [1235, 310, 7], [1038, 346, 8], [1098, 350, 8],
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
  // The rock answers in widening rings rising out of the lit chasm.
  for (let i = 0; i < 3; i++) {
    const age = (t / 2.6 + i / 3) % 1;
    const r = 18 + 144 * age ** 1.55;
    c.beginPath();
    c.ellipse(655 - age * 38, 413 - 206 * age, r, r / 6, 0, 0, TAU);
    for (const width of [11, 3]) {
      c.lineWidth = width;
      c.strokeStyle = width === 3 ? '#f5ff99' : '#d7fa2d';
      c.globalAlpha = Math.sin(age * Math.PI) * (width === 3 ? 0.95 : 0.2);
      c.stroke();
    }
  }
}

function ashVeins(c: Ink, t: number): void {
  // The distant thread broadens as it winds closer. The near outcrop hides one bend.
  flow(c, t, 'M752 266 L695 282 L761 310 L671 325 L708 335 L648 345', 62, 3);
  flow(c, t, 'M623 348 L548 360 L472 378 L515 395 L303 455', 94, 7);
  flow(c, t, 'M427 46 L427 93 M464 166 L464 203', 48, 3);
  for (const [x, y, r] of [[249, 184, 110], [651, 207, 42], [910, 211, 24]] as const) {
    const breathing = (1 + Math.sin(t * 3.2 + x)) / 2;
    glow(c, x, y + r * 0.62, r * 1.1, HOT, 0.06 + breathing * 0.27);
    embers(c, t + x, x, y + r, r * 0.68, r * 1.65, Math.round(r / 4));
  }
  flow(c, t, 'M177 133 L194 113 L203 110 Q238 58 303 81 L324 92 L328 98 L347 104', 53, 3.5);
  flow(c, t + 0.65, 'M160 199 L164 216 L174 236 L186 249 L201 273 L227 286', 39, 2.6);
  flow(c, t + 1.4, 'M319 296 L342 282 L345 275 L362 259 L373 223', 46, 3);
  steam(c, t, 122, 310, 18, 106, '#aa9588');
  steam(c, t + 0.8, 550, 358, -22, 98, '#deb7a3');
  steam(c, t + 0.3, 1106, 259, -102, 159, '#d4b8aa');
}

function hiveCathedrals(c: Ink, t: number): void {
  for (const [x, y] of [[129, 98], [298, 135], [1064, 139], [1221, 98]] as const) {
    // Surface tension, then a drop accelerates from the pointed end.
    const age = (t * 0.86 + x * 0.163) % 1;
    const bottom = y + Math.max(0, age - 0.28) ** 2 * 306;
    const size = 4 + 3 * Math.sin(Math.PI * age);
    glow(c, x, bottom, size * 2, HOT, 0.76);
    spark(c, x - size / 2, bottom, size, GOLD, 1 - age ** 4);
  }
  flow(c, t, 'M230 175 V216 L248 230 V297 L269 305 V313', 102, 5);
  flow(c, t + 0.38, 'M1015 198 L1045 207 V247 L1066 256 V303 L1081 307', 98, 5);
  flow(c, t, 'M357 255 L379 258 V305 M90 266 V301', 80, 3);
  for (const x of [248, 1063]) {
    const light = 0.5 + 0.22 * Math.sin(t * 10 + x);
    glow(c, x, 300, 58, HOT, light);
    embers(c, t + x, x, 302, 26, 90, 14);
    for (let i = 0; i < 7; i++) {
      const wave = Math.sin(t * 5 + i * 7 + x);
      c.fillStyle = GOLD;
      c.globalAlpha = 0.55 + 0.4 * wave;
      c.fillRect(x + 13 * wave - 9, 315 + 7 * i, 23 + 9 * wave, 3);
    }
  }
  embers(c, t, 685, 228, 490, 260, 68);
  for (const [x, y] of [[667, 94], [703, 108], [706, 141], [662, 139]] as const) {
    glow(c, x, y, 57, GOLD, 0.27 * (1 + Math.sin(t * 5 + x + y)));
  }
}

function hushedRuins(c: Ink, t: number): void {
  steam(c, t, 451, 94, 91, 94, '#c2fff5');
  steam(c, t + 0.8, 508, 165, 84, 107, '#c2fff5');
  steam(c, t + 0.3, 566, 215, 56, 71, '#c2fff5');
  // Follow the inlaid serpent from its tail to the head, underneath the horns.
  flow(c, t, 'M184 209 C170 210 184 187 196 203 C209 231 157 226 159 205 C159 173 216 172 217 206 C220 250 161 258 140 226 C112 182 148 147 195 146', 155, 6, COLD);
  glow(c, 177, 191, 118, COLD, 0.17 + 0.14 * Math.cos(t * 3.6));
  for (const [x, y] of [[607, 174], [775, 149], [910, 205], [1019, 197], [1118, 243], [1167, 153], [1266, 101]] as const) {
    const phase = Math.max(0, Math.cos(t * 4.1 - x / 79));
    glow(c, x, y, 56, COLD, 0.56 * phase);
  }
}

const PAINTERS: Readonly<Record<string, Painter>> = { cultMines, ashVeins, hiveCathedrals, hushedRuins };

/** One reusable canvas for the single active card. The scenery, title and
 * parchment stay at full resolution while particles use two-pixel steps. */
export function depthVista(layer: Phaser.GameObjects.Container, biomeId: string): ((seconds: number) => void) | undefined {
  const paint = PAINTERS[biomeId];
  if (!paint) return;
  const { textures } = layer.scene;
  const key = 'depth_vista_motion';
  const surface = (textures.exists(key) ? textures.get(key) : textures.createCanvas(key, 640, 240)) as Phaser.Textures.CanvasTexture;
  surface.setSmoothPixelArt(true);
  layer.add(layer.scene.add.image(SCREEN.width / 2, SCREEN.height / 2, key));
  const c = surface.context;
  return seconds => {
    c.save();
    c.clearRect(0, 0, 640, 240);
    c.scale(1 / HD_DENSITY, 1 / HD_DENSITY);
    paint(c, seconds);
    c.restore();
    surface.refresh();
  };
}
