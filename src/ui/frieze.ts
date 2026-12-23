// Pieces of the seal style for flat parts of the UI (Piotr 2026-12-23: the menu, the top bar and the minimap in the
// style of Astra's seals): a band of gold stepped frets (greca) cut from Astra's style sheet (ui_band_greca), and a
// panel of dark teal enamel with a gilt edge. Drawn in code where there is no art yet (docs/ART_PROMPTS_UI.md).

import * as Phaser from 'phaser';
import { gilt, plate } from './metalwork';

type Ink = CanvasRenderingContext2D;

const BAND_KEY = 'ui_band_greca';

/** A horizontal band of gold frets, `height` screen units tall, its top left at (x, y). */
export function grecaBand(scene: Phaser.Scene, x: number, y: number, width: number, height: number): Phaser.GameObjects.GameObject {
  if (!scene.textures.exists(BAND_KEY)) {
    return scene.add.rectangle(x, y, width, height, 0xa6804c, 0.8).setOrigin(0);
  }
  const frame = scene.textures.getFrame(BAND_KEY);
  const scale = height / frame.height;
  return scene.add.tileSprite(x, y, width / scale, frame.height, BAND_KEY).setOrigin(0).setScale(scale);
}

/** A panel of dark teal enamel with a gilt edge, cut corners and small frets in them; `key`: its own plate. */
export function enamelPanel(scene: Phaser.Scene, key: string, width: number, height: number, strong = true): Phaser.GameObjects.Image {
  return plate(scene, key, width, height, (c) => {
    const x = width / 2 - 1;
    const y = height / 2 - 1;
    const cut = Math.min(8, y * 0.3);
    const edge = new Path2D(`M${cut - x} ${-y} H${x - cut} L${x} ${cut - y} V${y - cut} L${x - cut} ${y} H${cut - x} L${-x} ${y - cut} V${cut - y} Z`);
    c.strokeStyle = '#050403';
    c.lineWidth = 3;
    c.stroke(edge);
    const enamel = c.createRadialGradient(0, -y * 0.4, 4, 0, 0, Math.max(x, y) * 1.2);
    enamel.addColorStop(0, '#1d4a44');
    enamel.addColorStop(0.6, '#0d2624');
    enamel.addColorStop(1, '#050d0e');
    c.fillStyle = enamel;
    c.fill(edge);
    c.strokeStyle = gilt(c, -y, y);
    c.lineWidth = strong ? 1.6 : 1;
    c.stroke(edge);
    c.save();
    c.scale((x - 3.5) / x, (y - 3.5) / y);
    c.strokeStyle = 'rgba(214,170,92,0.55)';
    c.lineWidth = 0.5;
    c.stroke(edge);
    c.restore();
    cornerFrets(c, x, y);
  });
}

/** The top bar: dark enamel, a little lighter at the top, as if lit from above. */
export function barEnamel(scene: Phaser.Scene, width: number, height: number): Phaser.GameObjects.Image {
  return plate(scene, `ui_bar_${width}_${height}`, width, height, (c) => {
    const face = c.createLinearGradient(0, -height / 2, 0, height / 2);
    face.addColorStop(0, '#1c4540');
    face.addColorStop(0.5, '#0c2422');
    face.addColorStop(1, '#040b0c');
    c.fillStyle = face;
    c.fillRect(-width / 2, -height / 2, width, height);
    c.strokeStyle = 'rgba(255,230,170,0.18)';
    c.lineWidth = 0.4;
    c.beginPath();
    c.moveTo(-width / 2, -height / 2 + 0.6);
    c.lineTo(width / 2, -height / 2 + 0.6);
    c.stroke();
  });
}

/** Small gilt stepped frets in the four corners of a panel whose half sizes are x and y. */
export function cornerFrets(c: Ink, x: number, y: number, color = 'rgba(232,190,110,0.9)'): void {
  c.strokeStyle = color;
  c.lineWidth = 0.7;
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ] as const) {
    c.save();
    c.translate(sx * (x - 11), sy * (y - 11));
    c.scale(sx, sy);
    c.beginPath();
    c.moveTo(-4, 4);
    c.lineTo(-4, -4);
    c.lineTo(4, -4);
    c.lineTo(4, 0);
    c.lineTo(0, 0);
    c.stroke();
    c.restore();
  }
}
