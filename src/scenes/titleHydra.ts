import * as Phaser from 'phaser';
import { HEADS, pose, type Point } from './titleHeads';

type Ink = CanvasRenderingContext2D;

// A soft cut across the scales, perpendicular to the normal (slope, -1).
function fade(c: Ink, [x, y]: Point, slope: number, from: number, to: number): CanvasGradient {
  const gradient = c.createLinearGradient(x + slope * from, y - from, x + slope * to, y - to);
  gradient.addColorStop(0, 'transparent');
  gradient.addColorStop(1, 'black');
  return gradient;
}

function background(scene: Phaser.Scene): Phaser.GameObjects.Image {
  const key = 'title_under_necks';
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, 1000, 650)!;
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
    c.restore();
    texture.refresh();
    texture.setSmoothPixelArt(false);
  }
  return scene.add.image(0, 0, key).setOrigin(0);
}

const ATLAS = 'title_hydra';

/** Two rows of four necks with their heads directly below them. All sixteen
 * parts share one texture. Only the sprite transforms change per frame. */
function makeAtlas(scene: Phaser.Scene): void {
  if (scene.textures.exists(ATLAS)) return;
  const source = scene.textures.get('title_illustration').getSourceImage() as HTMLImageElement;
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

export function animateHydra(scene: Phaser.Scene, layer: Phaser.GameObjects.Container): (t: number) => void {
  layer.add(background(scene));
  makeAtlas(scene);
  const parts = HEADS.map((head, i) => {
    const [left, top, w, h] = head.bounds;
    const bone = (name: string, [x, y]: Point) =>
      scene.add.image(x, y, ATLAS, name + i).setOrigin((x - left) / w, (y - top) / h);
    const neck = bone('neck', head.root);
    const skull = bone('skull', head.joint);
    layer.add([neck, skull]);
    return { head, neck, skull };
  });
  return t => {
    for (const part of parts) {
      const { neck, skull, bend } = pose(part.head, t);
      part.neck.setRotation(neck);
      part.skull.setPosition(...bend).setRotation(skull);
    }
  };
}
