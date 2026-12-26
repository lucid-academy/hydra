// One live pose, drawn at the density of the closest camera. A 96-frame atlas at
// this scale would cost 84 MiB. Keep a single canvas across scene changes instead.
import type * as Phaser from 'phaser';
import { artDensity } from '../assets/density';
import { STANDING } from './hydraGait';
import type { GaitPose } from './hydraGait';

const IDLE = 'map_hydra_idle';
const WALK = 'map_hydra_walk';
const DENSITY = artDensity('map_hydra');
const SIDE = 40 * DENSITY;
const FPS = 20;
const TAU = Math.PI * 2;

type Context = CanvasRenderingContext2D;
type Look = { x: number; y: number };

/** How high a swinging foot rises and how far the heads nod, from src/data/hydraWalk.json. */
export interface WalkReach {
  legLiftPixels: number;
  headNodDegrees: number;
}

/** Drawing units (the 384px imported picture) per map pixel. */
const UNITS_PER_PIXEL = 12;
const DEGREE = Math.PI / 180;

/**
 * The four feet, in the 384px drawing: each a cut round the lower leg and claws, the top it bends from, and the pair
 * it steps with (0: front left and the hind foot under the chest; 1: front right and hind left). Map pixels from the
 * middle of the bottom edge (`print`) say where its print goes on the ground.
 */
const LEGS: readonly { cut: Path2D; top: number; pair: 0 | 1; lift: number; print: { x: number; y: number } }[] = [
  { cut: new Path2D('M80 300 L158 300 L168 335 L182 352 L182 384 L84 384 L80 350 Z'), top: 300, pair: 0, lift: 1, print: { x: -5, y: 0 } },
  { cut: new Path2D('M182 342 L248 342 L250 375 L182 375 Z'), top: 342, pair: 0, lift: 0.6, print: { x: 2, y: -2 } },
  { cut: new Path2D('M258 296 L330 296 L368 328 L378 384 L272 384 L266 340 L258 320 Z'), top: 296, pair: 1, lift: 1, print: { x: 11, y: 0 } },
  { cut: new Path2D('M24 308 L100 308 L102 336 L86 380 L12 380 L12 340 Z'), top: 308, pair: 1, lift: 0.75, print: { x: -12, y: -1 } },
];

/** Where each foot of a pair leaves its print, in map pixels from the hydra's feet point (unscaled). */
export function printOffsets(pair: 0 | 1): { x: number; y: number }[] {
  return LEGS.filter((leg) => leg.pair === pair).map((leg) => leg.print);
}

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
function animator(c: Context, art: HTMLImageElement, reach: WalkReach, strip?: HTMLImageElement) {
  // Both sources meet the same three moving necks at the shoulders. Cut the feet out only for the procedural gait.
  const body = new Path2D('M0 228 L71 228 L83 203 L122 204 L168 198 L211 198 L259 204 L302 205 L311 230 L384 230 V384 H0 Z');
  const torso = new Path2D(body);
  for (const leg of LEGS) torso.addPath(leg.cut);
  const throat = new Path2D('M142 130 L164 119 L223 105 L229 126 L244 149 L256 175 L258 207 L240 238 L196 242 L172 197 Z');
  const crown = new Path2D('M127 0 H322 V108 L281 110 L281 129 L244 130 L230 115 L204 134 L162 139 L142 119 L132 104 Z');
  const leftNeck = new Path2D('M99 142 L144 139 L159 154 L177 190 L207 224 L176 229 L116 207 L89 182 Z');
  const left = new Path2D('M0 84 H122 L125 106 L145 110 L141 121 L154 141 L138 172 L112 194 L88 201 L69 219 H0 Z');
  const rightNeck = new Path2D('M237 211 L246 160 L273 149 L301 158 L306 192 L271 226 L252 233 Z');
  const right = new Path2D('M242 154 L253 134 L280 125 L282 108 L384 108 V227 H320 L317 198 L289 185 L265 201 Z');
  const draw = (path: Path2D, rule: CanvasFillRule = 'nonzero') => {
    c.save();
    c.clip(path, rule);
    c.drawImage(art, 0, 0, 384, 384);
    c.restore();
  };
  const drawBody = (gait: GaitPose) => {
    if (strip && gait.walkFrame !== null && (gait.walkFrame + 1) * 384 <= strip.width) {
      c.save();
      c.clip(body);
      c.drawImage(strip, gait.walkFrame * 384, 0, 384, 384, 0, 0, 384, 384);
      c.restore();
      return;
    }
    draw(torso, 'evenodd');
    // A swinging leg bends up from its top: the cut is squashed toward it, and the foot leaves the ground.
    for (const leg of LEGS) {
      const lift = gait.swinging?.pair === leg.pair ? gait.swinging.lift * leg.lift * reach.legLiftPixels * UNITS_PER_PIXEL : 0;
      c.save();
      if (lift > 0) {
        const height = 384 - leg.top;
        c.translate(0, leg.top);
        c.scale(1, Math.max(0.5, 1 - lift / height));
        c.translate(0, -leg.top);
      }
      draw(leg.cut);
      c.restore();
    }
  };
  return (seconds: number, gait: GaitPose, look: Look) => {
    const t = TAU * seconds / 8;
    c.clearRect(0, 0, SIDE, SIDE);
    c.save();
    c.scale(DENSITY / 12, DENSITY / 12);
    c.translate(48, 96);
    drawBody(gait);
    // At a disturbance all three lean the same way. The outward-facing jaws tilt in opposite directions.
    const lean = 0.19 * look.x;
    const tilt = 0.23 * look.y;
    const sway = 1 - 0.75 * Math.min(1, Math.hypot(look.x, look.y));
    // After each footfall the weight comes down and the heads dip with it, a moment late.
    const nod = gait.nod * reach.headNodDegrees * DEGREE;
    c.save();
    pivot(c, 218, 210, lean + sway * (0.076 * Math.sin(2 * t) + 0.028 * Math.sin(5 * t)) + nod * 0.4);
    draw(throat);
    pivot(c, 190, 110, tilt - 0.035 + sway * (0.105 * Math.sin(3 * t + 0.9) - 0.06 * Math.sin(2 * t)) + nod);
    draw(crown);
    c.restore();
    c.save();
    pivot(c, 158, 211, lean - 0.02 + sway * 0.105 * Math.sin(3 * t + 1.8));
    draw(leftNeck);
    pivot(c, 117, 168, -tilt + sway * 0.132 * Math.sin(3 * t + 0.7) - nod);
    draw(left);
    tongue(c, (seconds + 2.5) % 4, 43, 199, -1);
    c.restore();
    c.save();
    pivot(c, 259, 211, lean + 0.025 + sway * 0.106 * Math.sin(2 * t - 1.5));
    draw(rightNeck);
    pivot(c, 285, 168, tilt + sway * 0.126 * Math.sin(3 * t - 1) + nod);
    draw(right);
    tongue(c, (seconds + 0.33) % 4, 349, 206, 1);
    c.restore();
    c.restore();
  };
}

/**
 * Keeps the map hydra alive: heads sway and flick their tongues, and while she walks (`gait`) her legs swing and the
 * heads nod after each footfall. The optional look is a unit vector towards a disturbance in screen space.
 */
export function idleHydra(token: Phaser.GameObjects.Image, reach: WalkReach): (delta: number, gait?: GaitPose, look?: Look) => void {
  if (token.frame.cutWidth !== 32 * DENSITY) return () => {};
  const textures = token.scene.textures;
  const original = token.texture.key;
  const source = token.texture.getSourceImage() as HTMLImageElement;
  const canvas = (textures.exists(IDLE) ? textures.get(IDLE) : textures.createCanvas(IDLE, SIDE, SIDE)) as Phaser.Textures.CanvasTexture;
  canvas.source[0]!.resolution = DENSITY;
  canvas.get().setTrim(32, 32, -4, -8, 40, 40);
  canvas.setSmoothPixelArt(false);
  const strip = textures.exists(WALK) ? textures.get(WALK).getSourceImage() as HTMLImageElement : undefined;
  const pose = animator(canvas.context, source, reach, strip);
  const look = { x: 0, y: 0 };
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  let elapsed = 0;
  let previous = -1;
  let previousGait = '';
  return (delta, gait = STANDING, target) => {
    if (reduced.matches) {
      if (token.texture.key !== original) token.setTexture(original);
      look.x = look.y = 0;
      previous = -1;
      return;
    }
    const follow = 1 - Math.exp(-delta / 95);
    look.x += ((target?.x ?? 0) * (token.flipX ? -1 : 1) - look.x) * follow;
    look.y += ((target?.y ?? 0) - look.y) * follow;
    elapsed = (elapsed + delta) % 8000;
    const frame = Math.floor(elapsed * FPS / 1000);
    // A walking pose is drawn as often as the step changes it, not only at the idle sway's frame rate.
    const gaitKey = `${gait.walkFrame ?? '-'}:${Math.round((gait.swinging?.lift ?? 0) * 8)}:${Math.round(gait.nod * 8)}`;
    if (frame === previous && gaitKey === previousGait) return;
    previous = frame;
    previousGait = gaitKey;
    pose(frame / FPS, gait, look);
    canvas.refresh();
    if (token.texture.key !== IDLE) token.setTexture(IDLE);
  };
}
