import * as Phaser from 'phaser';
import { HEADS, bind, flex, saliva, type Head } from './titleHeads';

type Ink = CanvasRenderingContext2D;

const ATLAS = 'title_hydra';
const BACKGROUND = 'title_under_necks';

/** Some painted threads continue far below the jaws, across the stationary
 * coils and even other heads. Sample adjacent brushwork along those fine
 * lines once, before cutting out the parts. */
function dryPainting(scene: Phaser.Scene): HTMLCanvasElement {
  const original = scene.textures.get('title_illustration').getSourceImage() as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 666;
  const c = canvas.getContext('2d')!;
  c.drawImage(original, 0, 0);
  const mend = (dx: number, marks: string, dy = 0): void => {
    c.save();
    c.clip(new Path2D(marks));
    c.drawImage(original, dx, dy);
    c.restore();
  };
  // Follow the angle of the spines and tree silhouettes where the drops cross them.
  mend(-19, `M500 165 L519 165 L516 202 L505 203 L500 182 Z
    M749 263 L769 263 L763 291 L761 311 L748 311 Z`);
  mend(-14, 'M505 202 L515 202 L511 238 L505 238 Z', 8);
  mend(11, 'M369 261 L385 260 L379 318 L371 318 Z');
  mend(23, 'M237 375 L256 374 L250 393 L248 439 L244 439 L244 426 L237 425 Z');
  mend(-8, `M756 311 L761 311 L761 344 L755 344 Z
    M918 407 L930 406 L927 432 L924 431 L923 471 L918 471 Z
    M924 540 L932 539 L930 622 L922 641 L920 639 L923 608 Z`);
  mend(7, `M914 408 L920 405 L919 446 L914 446 Z
    M917 542 L924 542 L924 623 L919 623 Z`);
  // The central strand crosses two necks. The closest three reach the torso.
  mend(7, `M714 429 L720 429 L718 514 L721 603 L715 603 L713 508 Z
    M469 532 L476 532 L475 650 L469 650 Z`);
  mend(-12, `M720 430 L729 430 L725 455 L723 489 L718 489 Z
    M477 529 L488 529 L488 576 L476 576 Z`);
  mend(-12, 'M482 573 L488 573 L493 616 L492 661 L485 661 L485 611 Z', 3);
  mend(16, 'M476 570 L483 570 L485 623 L484 659 L477 659 Z');
  // Continue the dark ridge of the long-tongued neck into the gap left by
  // the extra neck removed from the painting. The silhouette cuts its spines.
  shadowScales(c, original, 'M534 174 L586 180 Q567 214 581 294 L552 303 Z', 30, -18);
  return canvas;
}

function shadowScales(c: Ink, source: CanvasImageSource, outline: string, dx: number, dy: number): void {
  c.save();
  c.clip(new Path2D(outline));
  c.drawImage(source, -dx, -dy);
  c.fillStyle = 'rgba(9,12,12,0.42)';
  c.fillRect(0, 0, 1000, 666);
  c.restore();
}

// Feather across the root of each neck, including the two that grow sideways.
function fade(c: Ink, { root: [x, y], joint: [jx, jy] }: Head, from: number, to: number): CanvasGradient {
  const length = Math.hypot(jx - x, jy - y);
  const u = (jx - x) / length, v = (jy - y) / length;
  const gradient = c.createLinearGradient(x + u * from, y + v * from, x + u * to, y + v * to);
  gradient.addColorStop(0, 'transparent');
  gradient.addColorStop(1, 'black');
  return gradient;
}

function background(scene: Phaser.Scene): Phaser.GameObjects.Image {
  if (!scene.textures.exists(BACKGROUND)) {
    const source = dryPainting(scene);
    makeAtlas(scene, source);
    const texture = scene.textures.createCanvas(BACKGROUND, source.width, source.height)!;
    const c = texture.context;
    c.save();
    // Replace just the stationary silhouettes, feathering back into the original at the roots.
    c.lineJoin = 'round';
    c.lineWidth = 9;
    c.filter = 'blur(3px)';
    for (const head of HEADS) {
      const path = new Path2D(head.outline);
      c.fillStyle = c.strokeStyle = fade(c, head, -2, 20);
      c.fill(path);
      c.stroke(path);
    }
    // The title painting has a straight-edged patch behind the long tongue
    // and a loose fragment under its chin. Continue the sky behind both.
    c.fillStyle = 'black';
    c.filter = 'blur(6px)';
    c.fill(new Path2D(`M473 177 L552 154 L624 174 L701 192 L721 307 L531 340 L472 300 Z`));
    // These coils are part of the torso behind the heads. Keep the bronze
    // scales between the roots instead of allowing daylight through the body.
    c.globalCompositeOperation = 'destination-out';
    c.filter = 'blur(6px)';
    c.fillStyle = 'black';
    c.fill(new Path2D(`M187 481 Q242 429 301 438 L264 533 L180 550 Z
      M481 393 L530 349 L581 377 L615 565 L490 557 L495 444 Z
      M653 427 L703 407 L718 455 L790 440 L708 525 L669 549 Z
      M388 493 L452 515 L475 540 L435 597 L372 580 Z`));
    c.filter = 'none';
    c.globalCompositeOperation = 'source-in';
    c.drawImage(scene.textures.get('title_sky').getSourceImage() as HTMLImageElement, 0, 0);
    c.globalCompositeOperation = 'destination-over';
    c.drawImage(source, 0, 0);
    c.globalCompositeOperation = 'source-over';
    // The foreground jaw passes across a coil. Restore the scales beneath
    // the muzzle even when the head moves far to the left.
    shadowScales(c, source, 'M447 419 Q492 402 523 434 L530 486 L496 534 L441 520 Z', 83, -16);
    c.restore();
    texture.refresh();
    texture.setSmoothPixelArt(false);
    texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
  }
  return scene.add.image(0, 0, BACKGROUND).setOrigin(0);
}

/** Eight unbroken silhouettes, each sampled once from the original painting. */
function makeAtlas(scene: Phaser.Scene, source: HTMLCanvasElement): void {
  const columns = 4;
  const cellW = Math.max(...HEADS.map(h => h.bounds[2])) + 2;
  const cellH = Math.max(...HEADS.map(h => h.bounds[3])) + 2;
  const atlas = scene.textures.createCanvas(ATLAS, columns * cellW, Math.ceil(HEADS.length / columns) * cellH)!;
  const c = atlas.context;
  HEADS.forEach((head, i) => {
    const { bounds, outline, behind } = head;
    const [left, top, w, h] = bounds;
    const x = (i % columns) * cellW + 1;
    const y = Math.floor(i / columns) * cellH + 1;
    c.save();
    c.translate(x - left, y - top);
    c.clip(new Path2D(outline));
    c.drawImage(source, left, top, w, h, left, top, w, h);
    if (behind) {
      // Fill the portion hidden behind a nearer jaw with shadowed scales.
      const [dx, dy] = behind.sample;
      shadowScales(c, source, behind.edge, dx, dy);
    }
    c.globalCompositeOperation = 'destination-in';
    c.fillStyle = fade(c, head, -19, 0);
    c.fillRect(...bounds);
    c.restore();
    atlas.add('head' + i, 0, x, y, w, h);
  });
  atlas.refresh();
  atlas.setSmoothPixelArt(false);
  atlas.setFilter(Phaser.Textures.FilterMode.LINEAR);
}

function rig(scene: Phaser.Scene, head: Head, index: number) {
  const [left, top, width, height] = head.bounds;
  const frame = scene.textures.getFrame(ATLAS, 'head' + index)!;
  const cols = Math.ceil(width / 18), rows = Math.ceil(height / 18);
  const vertices: number[] = [], indices: number[] = [], skin: ReturnType<typeof bind>[] = [];
  for (let row = 0; row <= rows; row++) {
    for (let col = 0; col <= cols; col++) {
      const x = left + width * col / cols, y = top + height * row / rows;
      const u = frame.u0 + (frame.u1 - frame.u0) * col / cols;
      const v = frame.v0 + (frame.v1 - frame.v0) * row / rows;
      const a = skin.length;
      skin.push(bind(head, x, y));
      vertices.push(x, y, u, v);
      if (row === rows || col === cols) continue;
      const b = a + cols + 1;
      indices.push(a, b, a + 1, 0, b, a + 1, b + 1, 0);
    }
  }
  const mesh = scene.add.mesh2d(0, 0, ATLAS, vertices, indices).buildOrderedIndices(0, true);
  return { mesh, move: (t: number | null) => flex(head, t, skin, vertices) };
}

function drawSaliva(g: Phaser.GameObjects.Graphics, { jaw: [x, y], tip: [tx, ty], age, drop }: ReturnType<typeof saliva>): void {
  g.clear();
  // Two fine, uneven strands. Catch a little warm light at the rim and bead.
  const mx = x + (tx - x) * 0.32;
  const my = y + (ty - y) * 0.45;
  g.lineStyle(1.3, 0xd7e3df, 0.62).lineBetween(x, y, mx, my);
  g.lineStyle(1, 0xe9f2ee, 0.5).lineBetween(mx, my, tx, ty);
  g.lineStyle(1, 0xe9f2ee, 0.43).lineBetween(x - 7, y - 2, mx - 7, my + 2);
  g.fillStyle(0xffefd4, 0.88);
  g.fillTriangle(x - 1.8, y, x + 1.6, y, x, y + 7);
  g.fillEllipse(mx - 7, my + 2, 1.8, 3.5, 6);
  g.fillEllipse(tx, ty, 2.4, 5, 8);
  if (drop) {
    g.fillStyle(0xffefd4, 0.88 * Math.min(1, (0.68 - age) * 4));
    g.fillEllipse(...drop, 2.6, 5 + age * 10, 8);
  }
}

export function animateHydra(scene: Phaser.Scene, layer: Phaser.GameObjects.Container): (t: number | null) => void {
  layer.add(background(scene));
  const parts = HEADS.map((head, i) => {
    const { mesh, move } = rig(scene, head, i);
    const drips = scene.add.graphics();
    // Let the nearer heads occlude droplets falling from the rear ones.
    layer.add([mesh, drips]);
    return { head, move, drips };
  });
  return t => {
    for (const part of parts) {
      part.move(t);
      if (t === null) part.drips.clear();
      else drawSaliva(part.drips, saliva(part.head, t));
    }
  };
}
