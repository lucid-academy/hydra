// What the hydra's feet leave on the map: claw prints sunk in soft ground, paler ones on hard, rings on water.
// They stay a while and fade (src/data/hydraWalk.json "tracks"). Only the look: the simulation knows nothing of them.

import type * as Phaser from 'phaser';
import type { HydraWalkData } from '../data/schemas';

export type TrackKind = 'print' | 'faint' | 'ripple' | 'none';
type Tracks = HydraWalkData['tracks'];

/** A ring on water spreads from this share of its size to this much, over this long, and is gone. */
const RIPPLE = { from: 0.35, to: 1.25, ms: 1600 } as const;

interface Mark {
  hex: string;
  image: Phaser.GameObjects.Image;
  kind: TrackKind;
  age: number;
  alpha: number;
  scale: number;
}

export class TrackMarks {
  private readonly marks: Mark[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly depth: number,
    private readonly feel: Tracks,
    /** Whether the hex (by its key) is in sight now: marks elsewhere are hidden. */
    private readonly inSight: (hex: string) => boolean,
  ) {}

  /**
   * A foot came down at (x, y) on the hex `hex`, on ground that leaves this kind of mark; `scale` is the hydra's own.
   * A print's claws point away, or toward the viewer (`towardViewer`) when she walked down the map.
   */
  add(hex: string, x: number, y: number, kind: TrackKind, scale: number, mirrored: boolean, towardViewer: boolean): void {
    if (kind === 'none' || this.feel.maxMarks === 0) return;
    const key = kind === 'ripple' ? 'map_track_ripple' : 'map_track_print';
    if (!this.scene.textures.exists(key)) return;
    const alpha = kind === 'print' ? this.feel.printAlpha : kind === 'faint' ? this.feel.faintAlpha : this.feel.rippleAlpha;
    const image = this.scene.add
      .image(Math.round(x), Math.round(y), key)
      .setOrigin(0.5, 0.5)
      .setDepth(this.depth)
      .setAlpha(alpha)
      .setScale(kind === 'ripple' ? RIPPLE.from * scale : scale)
      .setFlipX(mirrored)
      .setFlipY(kind !== 'ripple' && towardViewer);
    this.marks.push({ hex, image, kind, age: 0, alpha, scale });
    while (this.marks.length > this.feel.maxMarks) this.marks.shift()!.image.destroy();
  }

  /** Ages the marks: prints wait, then fade; rings spread and fade. */
  update(delta: number): void {
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const mark = this.marks[i]!;
      mark.age += delta;
      mark.image.setVisible(this.inSight(mark.hex));
      if (mark.kind === 'ripple') {
        const t = mark.age / RIPPLE.ms;
        if (t >= 1) {
          this.remove(i);
          continue;
        }
        mark.image.setScale((RIPPLE.from + (RIPPLE.to - RIPPLE.from) * t) * mark.scale).setAlpha(mark.alpha * (1 - t) * (1 - t));
        continue;
      }
      const fading = (mark.age - this.feel.stayMs) / this.feel.fadeMs;
      if (fading >= 1) this.remove(i);
      else if (fading > 0) mark.image.setAlpha(mark.alpha * (1 - fading));
    }
  }

  /** Gone at once (a new map, a new generation). */
  clear(): void {
    for (const mark of this.marks) mark.image.destroy();
    this.marks.length = 0;
  }

  private remove(index: number): void {
    this.marks[index]!.image.destroy();
    this.marks.splice(index, 1);
  }
}
