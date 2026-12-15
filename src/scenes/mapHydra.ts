// The three necks pivot separately, with the skull turning a little later than the neck.
// Draw the poses once at the native pixel grid. The coil, feet, shadow and hex never move.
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
  // The cut lines follow the gaps between necks on the 64 × 70 sprite. Overlap the joints by two rows.
  const part = (x: number, y: number, w: number, h: number): void => c.drawImage(source, x, y, w, h, x, y, w, h);
  part(0, 42, 64, 28);

  c.save();
  pivot(c, 27, 42, 0.11 * Math.sin(2 * t) + 0.035 * Math.sin(5 * t));
  part(20, 38, 17, 6);
  part(23, 33, 16, 5);
  pivot(c, 32, 34, 0.1 * Math.sin(2 * t - 0.8));
  part(23, 24, 16, 11);
  part(21, 21, 17, 4);
  part(20, 18, 19, 5);
  pivot(c, 25, 19, 0.15 * Math.sin(3 * t + 0.9) - 0.1 * Math.sin(2 * t));
  part(17, 0, 30, 16);
  part(17, 16, 25, 3);
  part(20, 19, 18, 1);
  c.restore();

  c.save();
  pivot(c, 14, 42, -0.07 + 0.18 * Math.sin(3 * t + 1.8));
  part(8, 37, 12, 7);
  part(12, 32, 9, 5);
  pivot(c, 17, 33, 0.17 * Math.sin(3 * t + 0.7));
  part(0, 19, 20, 5);
  part(0, 24, 21, 1);
  part(0, 25, 23, 9);
  part(0, 34, 11, 3);
  tongue(c, (frame + 30) % 48, 2, 32, -1);
  c.restore();

  c.save();
  pivot(c, 45, 42, 0.07 + 0.18 * Math.sin(2 * t - 1.5));
  part(37, 38, 17, 6);
  part(40, 32, 12, 6);
  pivot(c, 45, 33, 0.19 * Math.sin(3 * t - 1));
  part(43, 16, 21, 3);
  part(39, 19, 25, 15);
  tongue(c, (frame + 4) % 48, 59, 29, 1);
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
    c.translate(x + 8, y + 10);
    pose(c, source, i);
    c.restore();
    atlas.add(i, 0, x, y, SIZE, SIZE)!.setTrim(32, 35, -4, -5, 40, 40);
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
