// What on the map is more than scenery (Piotr, 2026-12-23): a thing the hydra can still get something from has a soft
// glow round its outline, slowly breathing; a thing she has used up keeps a small claw mark of her visit. Which is
// which comes from the simulation (interestOf in sim/turn/curios.ts); this only draws it.

import * as Phaser from 'phaser';
import type { Interest } from '../sim/turn';
import { HD_DENSITY } from '../assets/density';
import { useDensity } from './view';
import { LIGHT_TEXTURE, LIGHT_TEXTURE_SIZE, makeSoftTextures } from './mapLight';

/** How the glow and the mark look. TODO(design): working values. */
export const INTEREST_LOOK = {
  /** Colour of the glow round things that give something: pale, between mist and the swamp's light. */
  glowTint: 0xc8f4de,
  /** The glow breathes between these strengths, once every breathMs. */
  glowAlpha: [0.12, 0.26] as const,
  breathMs: 2800,
  /**
   * How far the glow reaches past the picture's outline, in screen units. Wide and fading from the edge out, so it
   * reads as light round the thing, not a pale cut-out line that makes it look pasted on (Piotr, 2026-12-23).
   */
  glowReach: 2,
  /** The claw mark left on a used-up thing: its colour, strength, and where it sits against the picture's feet. */
  markTint: 0xe6dcc0,
  markAlpha: 0.85,
  markOffset: { x: 0.32, y: 1 },
  /**
   * A picture taller than this (screen units: a chapel, an oak) glows as a soft pool of light on the ground round its
   * feet instead of a rim round its outline: a rim round branches and spires fills the gaps and looks cut out. The pool
   * is this share of its width across and `poolFlat` as deep, at this strength against the rim's.
   */
  rimUpTo: 30,
  poolWidth: 1.3,
  poolFlat: 0.42,
  poolStrength: 1.6,
} as const;

const MARK_TEXTURE = 'map_visit_mark';

interface Marked {
  /** The picture the glow or mark belongs to (pictures are remade when what's on a hex changes). */
  of: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Image | null;
  /** The halo is a pool of light at the feet (big pictures), not a rim round the outline. */
  pool: boolean;
  mark: Phaser.GameObjects.Image | null;
}

export class MapInterest {
  private readonly marked = new Map<string, Marked>();
  private time = 0;

  constructor(private readonly scene: Phaser.Scene) {
    makeMarkTexture(scene);
    makeSoftTextures(scene);
  }

  /**
   * Brings the glow and the mark of the hex `key` in line with its object's picture and what it still gives. `shown`:
   * the picture is visible (known) right now.
   */
  sync(key: string, image: Phaser.GameObjects.Image | null, interest: Interest, shown: boolean): void {
    let entry = this.marked.get(key);
    if (entry && entry.of !== image) {
      entry.halo?.destroy();
      entry.mark?.destroy();
      this.marked.delete(key);
      entry = undefined;
    }
    if (!image || interest === null) return;
    if (!entry) {
      entry = { of: image, halo: null, pool: false, mark: null };
      this.marked.set(key, entry);
    }
    if (interest === 'open' && !entry.halo) {
      entry.pool = image.frame.cutHeight / pictureDensity(image) > INTEREST_LOOK.rimUpTo;
      const texture = entry.pool ? LIGHT_TEXTURE : haloTexture(this.scene, image);
      entry.halo = this.scene.add.image(image.x, image.y, texture).setBlendMode(Phaser.BlendModes.ADD).setTint(INTEREST_LOOK.glowTint);
    }
    if (interest === 'spent' && !entry.mark) {
      entry.mark = this.scene.add.image(image.x, image.y, MARK_TEXTURE).setOrigin(0.5, 1).setTint(INTEREST_LOOK.markTint).setAlpha(INTEREST_LOOK.markAlpha);
    }
    entry.halo?.setVisible(shown && interest === 'open');
    entry.mark?.setVisible(shown && interest === 'spent');
    this.follow(key);
  }

  /** Keeps the glow and the mark on their picture after it moved or changed size (zoom). */
  follow(key: string): void {
    const entry = this.marked.get(key);
    if (!entry) return;
    const image = entry.of;
    if (entry.halo && entry.pool) {
      const across = (image.displayWidth * INTEREST_LOOK.poolWidth) / LIGHT_TEXTURE_SIZE;
      entry.halo
        .setOrigin(0.5, 0.5)
        .setPosition(image.x, image.y - 1)
        .setScale(across, across * INTEREST_LOOK.poolFlat)
        .setDepth(image.depth - 0.00001);
    } else if (entry.halo) {
      const frame = image.frame;
      const pad = haloPad(image);
      // The glow's picture is the object's, padded on every side; its feet stay where the object's are.
      entry.halo
        .setOrigin(0.5, (frame.cutHeight + pad) / (frame.cutHeight + 2 * pad))
        .setPosition(image.x, image.y)
        .setScale(image.scaleX, image.scaleY)
        .setFlipX(image.flipX)
        .setDepth(image.depth - 0.00001);
    }
    if (entry.mark) {
      entry.mark.setPosition(image.x + image.displayWidth * INTEREST_LOOK.markOffset.x, image.y + INTEREST_LOOK.markOffset.y).setDepth(image.depth + 0.00001);
    }
  }

  /** The camera skips the glow and mark of a hex well off the screen, like everything else on it. */
  cull(key: string, filter: number): void {
    const entry = this.marked.get(key);
    if (!entry) return;
    if (entry.halo) entry.halo.cameraFilter = filter;
    if (entry.mark) entry.mark.cameraFilter = filter;
  }

  /** The glow breathes. */
  update(delta: number): void {
    this.time += delta;
    const [low, high] = INTEREST_LOOK.glowAlpha;
    const alpha = low + ((high - low) * (1 - Math.cos((this.time / INTEREST_LOOK.breathMs) * Math.PI * 2))) / 2;
    for (const entry of this.marked.values()) if (entry.halo?.visible) entry.halo.setAlpha(entry.pool ? Math.min(1, alpha * INTEREST_LOOK.poolStrength) : alpha);
  }
}

/**
 * A soft rim round the picture's outline (made once per picture): its shape stamped all round in white, a little way
 * out, with the picture itself cut away so the glow never lies over it.
 */
function haloTexture(scene: Phaser.Scene, image: Phaser.GameObjects.Image): string {
  const frame = image.frame;
  const key = `halo:${image.texture.key}:${frame.name}`;
  if (scene.textures.exists(key)) return key;
  const density = pictureDensity(image);
  const pad = haloPad(image);
  const width = frame.cutWidth + 2 * pad;
  const height = frame.cutHeight + 2 * pad;
  const source = frame.source.image as CanvasImageSource;

  const shape = document.createElement('canvas');
  shape.width = width;
  shape.height = height;
  const s = shape.getContext('2d')!;
  s.drawImage(source, frame.cutX, frame.cutY, frame.cutWidth, frame.cutHeight, pad, pad, frame.cutWidth, frame.cutHeight);
  s.globalCompositeOperation = 'source-in';
  s.fillStyle = '#ffffff';
  s.fillRect(0, 0, width, height);

  const texture = scene.textures.createCanvas(key, width, height)!;
  const c = texture.context;
  // Rings of stamps, fainter the further out: a soft edge without a blur filter (which not every browser has).
  const rings = 10;
  for (let k = rings; k >= 1; k--) {
    const r = (pad * k) / rings;
    c.globalAlpha = 0.04 + 0.16 * (1 - k / rings) ** 2;
    const steps = 12 + k * 3;
    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      c.drawImage(shape, Math.round(Math.cos(angle) * r), Math.round(Math.sin(angle) * r));
    }
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'destination-out';
  c.drawImage(shape, 0, 0);
  c.globalCompositeOperation = 'source-over';
  texture.refresh();
  useDensity(texture, density);
  return key;
}

/** Picture pixels to a screen unit in the object's picture (map art comes at several densities). */
function pictureDensity(image: Phaser.GameObjects.Image): number {
  return image.frame.source.resolution || 1;
}

/** The glow's reach in the picture's own pixels. */
function haloPad(image: Phaser.GameObjects.Image): number {
  return Math.round(INTEREST_LOOK.glowReach * pictureDensity(image));
}

/** Three short claw scratches, dark-edged so they read on any ground (in HD pixels, two to a screen unit). */
function makeMarkTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(MARK_TEXTURE)) return;
  const texture = scene.textures.createCanvas(MARK_TEXTURE, 18, 14)!;
  const c = texture.context;
  c.lineCap = 'round';
  const scratch = (stroke: string, width: number) => {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.moveTo(3 + i * 5, 12 - (i === 1 ? 0 : 1));
      c.lineTo(7 + i * 5, 2 + (i === 1 ? 0 : 1));
      c.stroke();
    }
  };
  scratch('rgba(10,12,10,0.75)', 3.4);
  scratch('#ffffff', 1.6);
  texture.refresh();
  useDensity(texture, HD_DENSITY);
}
