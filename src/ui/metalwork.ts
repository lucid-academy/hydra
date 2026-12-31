import type * as Phaser from 'phaser';
import { paintIcon, paintSeal } from './seal';

type Ink = CanvasRenderingContext2D;

/** Plates drawn here (the rest under a plate's key is art from the manifest). */
const drawn = new Set<string>();

/**
 * A small, smooth picture drawn in code, reused on returning from the Book of Lineages. When the manifest has art
 * under the same key (e.g. ui_seal_endTurn from Astra), that art is shown instead, at the same size.
 */
/** True when the manifest's art for this key is loaded (not a picture plate() painted in its place). */
export function hasArt(scene: Phaser.Scene, key: string): boolean {
  return scene.textures.exists(key) && !drawn.has(key);
}

export function plate(scene: Phaser.Scene, key: string, width: number, height: number, paint: (c: Ink) => void): Phaser.GameObjects.Image {
  const scale = 4;
  if (scene.textures.exists(key) && !drawn.has(key)) return scene.add.image(0, 0, key).setDisplaySize(width, height);
  if (!scene.textures.exists(key)) {
    drawn.add(key);
    const texture = scene.textures.createCanvas(key, width * scale, height * scale)!;
    const c = texture.context;
    c.save();
    c.scale(scale, scale);
    c.translate(width / 2, height / 2);
    paint(c);
    c.restore();
    texture.refresh();
    texture.setSmoothPixelArt(false);
  }
  return scene.add.image(0, 0, key).setScale(1 / scale);
}

export function gilt(c: Ink, top: number, bottom: number): CanvasGradient {
  const gold = c.createLinearGradient(0, top, 0, bottom);
  gold.addColorStop(0, '#fff3bf');
  gold.addColorStop(0.35, '#f3c477');
  gold.addColorStop(0.58, '#ae6528');
  gold.addColorStop(0.84, '#efbc67');
  gold.addColorStop(1, '#ffe4a3');
  return gold;
}


/** Small brass fittings share the bevel and enamel colours of the cover. */
export function bezel(scene: Phaser.Scene, width: number, height: number, primary: boolean): Phaser.GameObjects.Image {
  return plate(scene, `hud_bezel_${width}_${height}_${primary}`, width, height, c => {
    const x = width / 2 - 1;
    const y = height / 2 - 1;
    const cut = Math.min(5, y * 0.43);
    const edge = new Path2D(`M${cut-x} ${-y} H${x-cut} L${x} ${cut-y} V${y-cut} L${x-cut} ${y} H${cut-x} L${-x} ${y-cut} V${cut-y} Z`);
    const face = c.createLinearGradient(0, -y, 0, y);
    face.addColorStop(0, primary ? '#28635b' : '#203332');
    face.addColorStop(0.5, primary ? '#123937' : '#101b1c');
    face.addColorStop(1, '#050e10');
    c.strokeStyle = '#090804';
    c.lineWidth = 2;
    c.stroke(edge);
    c.fillStyle = face;
    c.fill(edge);
    c.strokeStyle = primary ? gilt(c, -y, y) : '#af925e';
    c.lineWidth = primary ? 0.95 : 0.58;
    c.stroke(edge);
    if (!primary) return;
    c.scale((x - 1.65) / x, (y - 1.65) / y);
    c.lineWidth = 0.34;
    c.stroke(edge);
  });
}

/** How wide a primary button's gilt fitting is (the Button puts one either side of its label). */
export const FITTING_WIDTH = 12;

/**
 * A primary button's gilt fitting: a small and a big diamond pointing away from the label, its inner tip at the
 * picture's left edge. The Button places one each side of the label (the left one flipped) and hides both when a
 * long label leaves no room, so the fittings never sit on the letters, whatever the font.
 */
export function bezelFitting(scene: Phaser.Scene): Phaser.GameObjects.Image {
  return plate(scene, 'hud_bezel_fitting', FITTING_WIDTH, 6, c => {
    c.fillStyle = gilt(c, -10, 10);
    c.fill(new Path2D('M-2 0 L1 -2.1 L5 0 L1 2.1 Z M-6 0 L-4 -0.55 L-2 0 L-4 0.55 Z'));
  });
}

/**
 * The resource counters' icons in the seal style (Piotr 2026-12-23): a small teal seal in a gilt rim with a glowing
 * gold sign, like the action seals. Muck: a heap of swamp mud; moisture: a drop over ripples; bones: a bone.
 */
/** A resource's small seal, as on the top bar; `r` bigger draws a bigger copy of its own (the tutorial's guide). */
export function resourceIcon(scene: Phaser.Scene, resource: 'muck' | 'moisture' | 'bones', r = 6.6): Phaser.GameObjects.Image {
  const size = r * 2 + 4;
  const key = 'ui_res_' + resource;
  // Art under the top bar's key is shown at any size; a bigger drawn copy needs its own plate to stay sharp.
  if (r !== 6.6 && hasArt(scene, key)) return scene.add.image(0, 0, key).setDisplaySize(size, size);
  return plate(scene, r === 6.6 ? key : `${key}_${r}`, size, size, (c) => {
    paintSeal(c, r, false);
    paintIcon(c, r, RESOURCE_SIGNS[resource]);
  });
}

/** The signs, drawn for a 13-unit seal (paintIcon scales them). */
const RESOURCE_SIGNS: Record<'muck' | 'moisture' | 'bones', (c: Ink) => void> = {
  muck: (c) => {
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-7, 4.5);
    c.quadraticCurveTo(-5.5, -0.5, -2.5, 0.5);
    c.quadraticCurveTo(0, -5.5, 3, -0.5);
    c.quadraticCurveTo(6, -1, 7, 4.5);
    c.closePath();
    c.fill();
    c.fillStyle = '#123937';
    c.beginPath();
    c.arc(-1.5, 2.2, 1.1, 0, Math.PI * 2);
    c.arc(2.8, 2.6, 0.9, 0, Math.PI * 2);
    c.fill();
  },
  moisture: (c) => {
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(0, -7);
    c.bezierCurveTo(-1, -4, -4.2, -1.2, -4.2, 0.6);
    c.arc(0, 0.6, 4.2, Math.PI, 0, true);
    c.bezierCurveTo(4.2, -1.2, 1, -4, 0, -7);
    c.closePath();
    c.stroke();
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-6.5, 7);
    c.quadraticCurveTo(-3.3, 5.5, 0, 7);
    c.quadraticCurveTo(3.3, 8.5, 6.5, 7);
    c.stroke();
  },
  bones: (c) => {
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-4, 4);
    c.lineTo(4, -4);
    c.stroke();
    // Two knobs at each end, either side of the shaft.
    const k = 1.3;
    for (const [x, y] of [
      [-4.6, 4.6],
      [4.6, -4.6],
    ] as const) {
      c.beginPath();
      c.arc(x - k, y - k, 1.8, 0, Math.PI * 2);
      c.arc(x + k, y + k, 1.8, 0, Math.PI * 2);
      c.fill();
    }
  },
};

/** The Alert bar's track: dark enamel sunk into a gilt frame (the fill and the stage marks lie on it). */
export function alertTrack(scene: Phaser.Scene, width: number, height: number): Phaser.GameObjects.Image {
  return plate(scene, `ui_alert_track_${width}_${height}`, width + 4, height + 4, (c) => {
    const x = width / 2 + 1;
    const y = height / 2 + 1;
    c.fillStyle = '#050403';
    c.fillRect(-x - 1, -y - 1, x * 2 + 2, y * 2 + 2);
    const sunk = c.createLinearGradient(0, -y, 0, y);
    sunk.addColorStop(0, '#030707');
    sunk.addColorStop(1, '#0f2523');
    c.fillStyle = sunk;
    c.fillRect(-x, -y, x * 2, y * 2);
    c.strokeStyle = gilt(c, -y, y);
    c.lineWidth = 1;
    c.strokeRect(-x, -y, x * 2, y * 2);
  });
}
