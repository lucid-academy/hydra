// The three necks pivot separately, with the skull turning a little later than the neck.
// Draw the poses once at the native pixel grid. The chest, claws, shadow and hex never move.
import type * as Phaser from 'phaser';
import { HD_DENSITY } from './view';

const ART = 'map_hydra';
const IDLE = 'map_hydra_idle';
const COLUMNS = 12;
const FRAMES = COLUMNS * 8;
const SIZE = 80;
const FPS = 12;
const TAU = Math.PI * 2;

function pivot(c: CanvasRenderingContext2D, x: number, y: number, angle: number): void {
  c.translate(x, y);
  c.rotate(angle);
  c.translate(-x, -y);
}

/** Draw the tongue in the local coordinates of the jaw so the fork follows the snout. */
function tongue(c: CanvasRenderingContext2D, frame: number, x: number, y: number, direction: number): void {
  const length = [2, 4, 6, 5, 6, 4, 2][frame];
  if (!length) return;
  for (let i = 1; i <= length; i++) {
    const dip = Math.round(Math.sin(i * 0.6) * 2 + i * 0.2);
    c.fillStyle = i < 4 ? '#c6573e' : '#e27950';
    c.fillRect(x + i * direction, y + dip, 1, 1);
    if (i === length && length >= 5) {
      c.fillRect(x + (i + 1) * direction, y + dip - 1, 1, 1);
      c.fillRect(x + (i + 1) * direction, y + dip + 1, 1, 1);
    }
  }
}

function pose(c: CanvasRenderingContext2D, source: HTMLImageElement, frame: number): void {
  const t = TAU * frame / FRAMES;
  // Follow the gaps between horns and jaws on the 64 × 64 sprite. The necks
  // overlap the breastplate by several rows so the shoulders stay connected.
  const part = (x: number, y: number, w: number, h: number): void => c.drawImage(source, x, y, w, h, x, y, w, h);
  part(0, 37, 64, 27);
  part(13, 35, 38, 2);
  part(18, 32, 31, 3);

  c.save();
  pivot(c, 35, 36, -0.024 + 0.108 * Math.sin(2 * t) + 0.036 * Math.sin(5 * t));
  part(29, 29, 13, 9);
  part(27, 24, 14, 6);
  part(25, 20, 15, 5);
  pivot(c, 32, 19, -0.1 + 0.14 * Math.sin(3 * t + 0.9) - 0.08 * Math.sin(2 * t));
  part(21, 0, 32, 16);
  part(23, 16, 29, 3);
  part(23, 19, 25, 2);
  part(25, 21, 14, 1);
  c.restore();

  c.save();
  pivot(c, 26, 36, -0.02 + 0.135 * Math.sin(3 * t + 1.8));
  part(18, 33, 12, 4);
  part(15, 29, 14, 5);
  pivot(c, 19, 28, 0.17 * Math.sin(3 * t + 0.7));
  part(0, 14, 23, 6);
  part(0, 20, 25, 5);
  part(0, 25, 27, 4);
  part(0, 29, 25, 3);
  part(0, 32, 13, 4);
  tongue(c, (frame + 30) % 48, 7, 31, -1);
  c.restore();

  c.save();
  pivot(c, 43, 36, 0.025 + 0.14 * Math.sin(2 * t - 1.5));
  part(40, 31, 9, 6);
  part(41, 27, 11, 5);
  pivot(c, 49, 28, 0.15 * Math.sin(3 * t - 1));
  part(48, 18, 16, 4);
  part(42, 22, 22, 4);
  part(41, 26, 23, 5);
  part(46, 31, 18, 2);
  part(51, 33, 13, 4);
  tongue(c, (frame + 4) % 48, 58, 31, 1);
  c.restore();
}

/** The padding gives the snouts room without changing the icon's logical footprint for occlusion or zoom. */
function poses(scene: Phaser.Scene): Phaser.Textures.Texture {
  if (scene.textures.exists(IDLE)) return scene.textures.get(IDLE);
  const source = scene.textures.get(ART).getSourceImage() as HTMLImageElement;
  const atlas = scene.textures.createCanvas(IDLE, SIZE * COLUMNS, SIZE * FRAMES / COLUMNS)!;
  const c = atlas.context;
  c.imageSmoothingEnabled = false;
  atlas.source[0]!.resolution = HD_DENSITY;
  for (let i = 0; i < FRAMES; i++) {
    const x = (i % COLUMNS) * SIZE;
    const y = Math.floor(i / COLUMNS) * SIZE;
    c.save();
    c.beginPath();
    c.rect(x, y, SIZE, SIZE);
    c.clip();
    c.translate(x + 8, y + 16);
    pose(c, source, i);
    c.restore();
    atlas.add(i, 0, x, y, SIZE, SIZE)!.setTrim(32, 32, -4, -8, 40, 40);
  }
  atlas.refresh();
  return atlas;
}

export function idleHydra(token: Phaser.GameObjects.Image): (delta: number) => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const original = token.frame;
  const atlas = poses(token.scene);
  let elapsed = 0;
  return delta => {
    elapsed += delta;
    const frame = reduced.matches ? original : atlas.get(Math.floor(elapsed * FPS / 1000) % FRAMES);
    if (token.frame !== frame) token.setFrame(frame, false, false);
  };
}
