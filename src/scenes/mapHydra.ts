// One live pose, drawn at the density of the closest camera. A 96-frame atlas at
// this scale would cost 84 MiB. Keep a single canvas across scene changes instead.
import type * as Phaser from 'phaser';
import { artDensity } from '../assets/density';

const IDLE = 'map_hydra_idle';
const DENSITY = artDensity('map_hydra');
const SIDE = 40 * DENSITY;
const FPS = 20;
const TAU = Math.PI * 2;

type Context = CanvasRenderingContext2D;

function pivot(c: Context, x: number, y: number, angle: number): void {
  c.translate(x, y);
  c.rotate(angle);
  c.translate(-x, -y);
}

/** A tongue flick starts at the lower jaw and travels to the fork. */
function tongue(c: Context, age: number, x: number, y: number, direction: number): void {
  if (age > 0.53) return;
  const length = Math.sin(age * Math.PI / 0.53);
  c.save();
  c.translate(x, y);
  c.scale(direction * length, length);
  const tip = 10 + Math.sin(age * 21) * 4;
  c.beginPath();
  c.moveTo(-2, -2);
  c.bezierCurveTo(8, 17, 18, 19, 30, tip);
  c.moveTo(24, tip + 3);
  c.lineTo(32, tip + 5);
  c.strokeStyle = '#391223';
  c.lineWidth = 5;
  c.stroke();
  c.strokeStyle = '#e46941';
  c.lineWidth = 2.5;
  c.stroke();
  c.restore();
}

/** Cuts run down the gaps between horns and behind the overlapping chest scales.
 * Coordinates refer to the 384px imported drawing, with the feet at the bottom. */
function animator(c: Context, art: HTMLImageElement): (seconds: number) => void {
  const body = new Path2D('M0 228 L71 228 L83 203 L122 204 L168 198 L211 198 L259 204 L302 205 L311 230 L384 230 V384 H0 Z');
  const throat = new Path2D('M142 130 L164 119 L223 105 L229 126 L244 149 L256 175 L258 207 L240 238 L196 242 L172 197 Z');
  const crown = new Path2D('M127 0 H322 V108 L281 110 L281 129 L244 130 L230 115 L204 134 L162 139 L142 119 L132 104 Z');
  const leftNeck = new Path2D('M99 142 L144 139 L159 154 L177 190 L207 224 L176 229 L116 207 L89 182 Z');
  const left = new Path2D('M0 84 H122 L125 106 L145 110 L141 121 L154 141 L138 172 L112 194 L88 201 L69 219 H0 Z');
  const rightNeck = new Path2D('M237 211 L246 160 L273 149 L301 158 L306 192 L271 226 L252 233 Z');
  const right = new Path2D('M242 154 L253 134 L280 125 L282 108 L384 108 V227 H320 L317 198 L289 185 L265 201 Z');
  const draw = (path: Path2D) => {
    c.save();
    c.clip(path);
    c.drawImage(art, 0, 0, 384, 384);
    c.restore();
  };
  return seconds => {
    const t = TAU * seconds / 8;
    c.clearRect(0, 0, SIDE, SIDE);
    c.save();
    c.scale(DENSITY / 12, DENSITY / 12);
    c.translate(48, 96);
    draw(body);
    c.save();
    pivot(c, 218, 210, 0.076 * Math.sin(2 * t) + 0.028 * Math.sin(5 * t));
    draw(throat);
    pivot(c, 190, 110, -0.035 + 0.105 * Math.sin(3 * t + 0.9) - 0.06 * Math.sin(2 * t));
    draw(crown);
    c.restore();
    c.save();
    pivot(c, 158, 211, -0.02 + 0.105 * Math.sin(3 * t + 1.8));
    draw(leftNeck);
    pivot(c, 117, 168, 0.132 * Math.sin(3 * t + 0.7));
    draw(left);
    tongue(c, (seconds + 2.5) % 4, 43, 199, -1);
    c.restore();
    c.save();
    pivot(c, 259, 211, 0.025 + 0.106 * Math.sin(2 * t - 1.5));
    draw(rightNeck);
    pivot(c, 285, 168, 0.126 * Math.sin(3 * t - 1));
    draw(right);
    tongue(c, (seconds + 0.33) % 4, 349, 206, 1);
    c.restore();
    c.restore();
  };
}

export function idleHydra(token: Phaser.GameObjects.Image): (delta: number) => void {
  if (token.frame.cutWidth !== 32 * DENSITY) return () => {};
  const textures = token.scene.textures;
  const original = token.texture.key;
  const source = token.texture.getSourceImage() as HTMLImageElement;
  const canvas = (textures.exists(IDLE) ? textures.get(IDLE) : textures.createCanvas(IDLE, SIDE, SIDE)) as Phaser.Textures.CanvasTexture;
  canvas.source[0]!.resolution = DENSITY;
  canvas.get().setTrim(32, 32, -4, -8, 40, 40);
  canvas.setSmoothPixelArt(false);
  const pose = animator(canvas.context, source);
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let elapsed = 0;
  let previous = -1;
  return delta => {
    if (reduced.matches) {
      if (token.texture.key !== original) token.setTexture(original);
      previous = -1;
      return;
    }
    elapsed = (elapsed + delta) % 8000;
    const frame = Math.floor(elapsed * FPS / 1000);
    if (frame === previous) return;
    previous = frame;
    pose(frame / FPS);
    canvas.refresh();
    if (token.texture.key !== IDLE) token.setTexture(IDLE);
  };
}
