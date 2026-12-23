import * as Phaser from 'phaser';
import { HEADS, pose, saliva, type Point } from './titleHeads';

type Ink = CanvasRenderingContext2D;

const ATLAS = 'title_hydra';
const BACKGROUND = 'title_under_necks';

/** Some painted threads continue far below the jaws, across the stationary
 * coils and even other heads. Sample adjacent brushwork along those fine
 * lines once, before cutting out the parts. The still cover stays untouched. */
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
  paintOutSecondNeck(scene, c);
  return canvas;
}

/** The painting gives the long-tongued head a second, spiny neck behind its
 * own, which reads as one head on two necks once the heads move. Fill that
 * neck with the clean sky plate and give the remaining neck a dark painted rim. */
const SECOND_NECK = `M500 236 L520 214 L545 196 L565 184 Q569 225 574 262 Q577 292 575 318
  L560 335 L520 350 L500 360 L497 320 L494 280 L493 250 Z`;
const REMAINING_NECK_EDGE = 'M563 182 Q569 225 574 262 Q577 292 575 322';

function paintOutSecondNeck(scene: Phaser.Scene, c: Ink): void {
  const patch = document.createElement('canvas');
  patch.width = c.canvas.width;
  patch.height = c.canvas.height;
  const p = patch.getContext('2d')!;
  p.filter = 'blur(1.5px)';
  p.fill(new Path2D(SECOND_NECK));
  p.filter = 'none';
  p.globalCompositeOperation = 'source-in';
  p.drawImage(scene.textures.get('title_sky').getSourceImage() as HTMLImageElement, 0, 0);
  // The plate is a touch brighter than the storm left around the heads.
  p.globalCompositeOperation = 'source-atop';
  p.fillStyle = 'rgba(8,13,13,0.22)';
  p.fillRect(0, 0, patch.width, patch.height);
  c.drawImage(patch, 0, 0);
  c.save();
  c.filter = 'blur(1px)';
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(14,12,8,0.85)';
  c.lineWidth = 3;
  c.stroke(new Path2D(REMAINING_NECK_EDGE));
  c.restore();
}

// A soft cut across the scales, perpendicular to the normal (slope, -1).
function fade(c: Ink, [x, y]: Point, slope: number, from: number, to: number): CanvasGradient {
  const gradient = c.createLinearGradient(x + slope * from, y - from, x + slope * to, y - to);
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
    for (const { outline, root } of HEADS) {
      const path = new Path2D(outline);
      c.fillStyle = c.strokeStyle = fade(c, root, 0, -5, 23);
      c.fill(path);
      c.stroke(path);
    }
    // These coils are part of the torso behind the heads. Keep the bronze
    // scales between the roots instead of allowing daylight through the body.
    c.globalCompositeOperation = 'destination-out';
    c.filter = 'blur(6px)';
    c.fillStyle = 'black';
    c.fill(new Path2D(`M187 481 Q242 429 301 438 L264 533 L180 550 Z
      M516 419 L604 399 L615 565 L490 557 L509 502 L524 463 Z
      M653 427 L703 407 L718 455 L790 440 L708 525 L669 549 Z
      M388 493 L452 515 L475 540 L435 597 L372 580 Z`));
    c.filter = 'none';
    c.globalCompositeOperation = 'source-in';
    c.drawImage(scene.textures.get('title_sky').getSourceImage() as HTMLImageElement, 0, 0);
    c.globalCompositeOperation = 'destination-over';
    c.drawImage(source, 0, 0);
    c.restore();
    texture.refresh();
    texture.setSmoothPixelArt(false);
  }
  return scene.add.image(0, 0, BACKGROUND).setOrigin(0);
}

/** Two rows of four necks with their heads directly below them. All sixteen
 * parts share one texture. Only the sprite transforms change per frame. */
function makeAtlas(scene: Phaser.Scene, source: HTMLCanvasElement): void {
  const columns = 4;
  const cellW = Math.max(...HEADS.map(h => h.bounds[2])) + 2;
  const cellH = Math.max(...HEADS.map(h => h.bounds[3])) + 2;
  const atlas = scene.textures.createCanvas(ATLAS, columns * cellW, Math.ceil(HEADS.length / columns) * 2 * cellH)!;
  const c = atlas.context;
  HEADS.forEach(({ bounds, root, joint, outline, slope, behind }, i) => {
    const [left, top, w, h] = bounds;
    const x = (i % columns) * cellW + 1;
    const path = new Path2D(outline);
    for (const upper of [false, true]) {
      const y = (2 * Math.floor(i / columns) + Number(upper)) * cellH + 1;
      c.save();
      c.translate(x - left, y - top);
      c.clip(path);
      c.drawImage(source, left, top, w, h, left, top, w, h);
      if (behind) {
        // Where a jaw crosses this neck, reveal neighbouring scales in shadow
        // as the two move apart. Otherwise the jaw would appear on both layers.
        const [dx, dy] = behind.sample;
        c.save();
        c.clip(new Path2D(behind.edge));
        c.drawImage(source, left + dx, top + dy, w, h, left, top, w, h);
        c.fillStyle = 'rgba(9,12,12,0.42)';
        c.fillRect(...bounds);
        c.restore();
      }
      c.globalCompositeOperation = 'destination-in';
      c.fillStyle = fade(c, root, 0, -19, 9);
      c.fillRect(...bounds);
      // Overlap the two pieces at the bend to avoid a gap when the head turns.
      c.fillStyle = upper ? fade(c, joint, slope, -8, 3) : fade(c, joint, slope, 13, 5);
      c.fillRect(...bounds);
      c.restore();
      atlas.add((upper ? 'skull' : 'neck') + i, 0, x, y, w, h);
    }
  });
  atlas.refresh();
  atlas.setSmoothPixelArt(false);
  atlas.setFilter(Phaser.Textures.FilterMode.LINEAR);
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

export function animateHydra(scene: Phaser.Scene, layer: Phaser.GameObjects.Container): (t: number) => void {
  layer.add(background(scene));
  const parts = HEADS.map((head, i) => {
    const [left, top, w, h] = head.bounds;
    const bone = (name: string, [x, y]: Point) =>
      scene.add.image(x, y, ATLAS, name + i).setOrigin((x - left) / w, (y - top) / h);
    const neck = bone('neck', head.root);
    const skull = bone('skull', head.joint);
    const drips = scene.add.graphics();
    // Let the nearer heads occlude droplets falling from the rear ones.
    layer.add([neck, skull, drips]);
    return { head, neck, skull, drips };
  });
  return t => {
    for (const part of parts) {
      const { neck, skull, bend } = pose(part.head, t);
      part.neck.setRotation(neck);
      part.skull.setPosition(...bend).setRotation(skull);
      drawSaliva(part.drips, saliva(part.head, t));
    }
  };
}
