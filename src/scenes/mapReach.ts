// A single antialiased path on the ground. Stroking short translucent segments separately
// leaves bright seams at the joins, especially when zoomed in. The faint upper copy keeps
// the boundary legible behind a tall object without outlining each individual hex.
import type * as Phaser from 'phaser';
import type { Hex, HexLayout } from '../sim/hex';
import { hexOutlines, roundCorners } from './hexOutline';

const TEXTURE = 'map_reach';
const PAD = 6;
const MAX_SIZE = 1536;

export class MapReach {
  private readonly texture: Phaser.Textures.CanvasTexture;
  private readonly line: Phaser.GameObjects.Image;
  private readonly over: Phaser.GameObjects.Image;
  private path: Path2D | null = null;
  private weight = 1;
  private density = 1;
  private x = 0;
  private y = 0;

  constructor(scene: Phaser.Scene, groundDepth: number, overDepth: number, private readonly colour: string) {
    this.texture = scene.textures.createCanvas(TEXTURE, 1, 1)!;
    this.texture.setSmoothPixelArt(false);
    this.line = scene.add.image(0, 0, this.texture).setOrigin(0).setDepth(groundDepth).setVisible(false);
    this.over = scene.add.image(0, 0, this.texture).setOrigin(0).setDepth(overDepth).setAlpha(0.23).setVisible(false);
  }

  destroy(): void {
    this.line.destroy();
    this.over.destroy();
    this.texture.manager.remove(TEXTURE);
  }

  hide(): void {
    this.path = null;
    this.line.setVisible(false);
    this.over.setVisible(false);
  }

  draw(hexes: Hex[], layout: HexLayout): void {
    const path = new Path2D();
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const outline of hexOutlines(hexes, layout)) {
      const curve = roundCorners(outline, 3);
      path.moveTo(curve[0]!.x, curve[0]!.y);
      for (const { x, y } of curve) {
        path.lineTo(x, y);
        left = Math.min(left, x);
        right = Math.max(right, x);
        top = Math.min(top, y);
        bottom = Math.max(bottom, y);
      }
      path.closePath();
    }
    this.path = path;
    this.x = Math.floor(left) - PAD;
    this.y = Math.floor(top) - PAD;
    const w = Math.ceil(right) + PAD - this.x;
    const h = Math.ceil(bottom) + PAD - this.y;
    this.density = Math.min(3, MAX_SIZE / Math.max(w, h));
    this.texture.setSize(Math.ceil(w * this.density), Math.ceil(h * this.density));
    for (const image of [this.line, this.over]) {
      image.setSizeToFrame().setPosition(this.x, this.y).setScale(1 / this.density).setVisible(true);
    }
    this.paint();
  }

  /** Reuse the same curve as the camera moves. Only restroke when the line weight changes appreciably. */
  zoom(zoom: number): void {
    const weight = Math.round(8 / Math.max(0.66, Math.pow(zoom, 0.72))) / 8;
    if (weight === this.weight) return;
    this.weight = weight;
    if (this.path) this.paint();
  }

  private paint(): void {
    const c = this.texture.context;
    c.clearRect(0, 0, this.texture.width, this.texture.height);
    c.save();
    c.scale(this.density, this.density);
    c.translate(-this.x, -this.y);
    c.lineJoin = 'round';
    c.strokeStyle = this.colour;
    for (const [width, alpha] of [[5, 0.065], [2.6, 0.12], [0.96, 0.78]] as const) {
      c.lineWidth = width * this.weight;
      c.globalAlpha = alpha;
      c.stroke(this.path!);
    }
    c.restore();
    this.texture.refresh();
  }
}
