// Small life on the underground map (GAME_DESIGN.md §13, "Mapa bliżej Songs of Conquest"): moving scenery, fireflies,
// drips and glints in the Flooded Caves, spores rising in the Fungal Deeps, dust in the crypts, sparkles on salt.
// Drawn in code, only on hexes in sight on the screen, a few at a time, so a big map costs no more than a small one.
// Purely for looks: nothing here touches the simulation, so it may use Math.random().

import * as Phaser from 'phaser';
import { pixelToHex } from '../sim/hex';
import type { Hex, HexLayout } from '../sim/hex';
import type { Tile } from '../sim/map';
import { LIGHT_TEXTURE, LIGHT_TEXTURE_SIZE } from './mapLight';
import { HD_DENSITY, useDensity } from './view';
import { artDensity } from '../assets/density';
import { depthMotion } from './depthMotion';
import { hornCount, type HornCount } from './theCount';
import type { TheCountData } from '../data/countSchemas';
import { getContext } from './context';

// Animate in the original PNG coordinates, before mirroring and zoom.
type Ink = Phaser.GameObjects.Graphics;
type Detail = (g: Ink, frame: number, clock?: number) => void;

// Cuts through the transparent gaps between the groups of seed heads in each 128 × 112 picture.
const REEDS: Readonly<Record<string, { splitY: number; cuts: number[] }>> = {
  map_clump_lairSwamp_reedbed: { splitY: 42, cuts: [0, 42, 61, 90, 128] },
  map_clump_floodedCaves_reedbed: { splitY: 30, cuts: [0, 44, 94, 128] },
};
const REED_FRAMES = 32;

// When the Hushed horns ring (theCount.json): worked out once for the game's data.
const hornsMade = new WeakMap<TheCountData, HornCount>();
function hornsOf(count: TheCountData): HornCount {
  let horns = hornsMade.get(count);
  if (!horns) hornsMade.set(count, horns = hornCount(count));
  return horns;
}

/** Once per picture, make a shared sheet. Roots and lilies stay still. The stems bend in pixel steps
 * and carry intact crowns, each catching the breeze a little later than the one before. */
function reedSheet(scene: Phaser.Scene, key: string): string {
  const name = key + '_breeze';
  if (scene.textures.exists(name)) return name;
  const source = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  // The cut lines and the movement are authored in the original 128 × 112 grid.
  const factor = source.width / 128;
  const { splitY, cuts } = REEDS[key]!;
  const { width, height } = source;
  const sheet = scene.textures.createCanvas(name, width * 8, height * (REED_FRAMES / 8))!;
  const ctx = sheet.context;
  ctx.imageSmoothingEnabled = false;
  for (let i = 0; i < REED_FRAMES; i++) {
    const x = (i % 8) * width;
    const y = Math.floor(i / 8) * height;
    const t = (i / REED_FRAMES) * Math.PI * 2;
    const bend = factor * (4 * Math.sin(t) + Math.sin(2 * t));
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    const base = 64 * factor;
    const split = splitY * factor;
    ctx.drawImage(source, 0, base, width, height - base, x, y + base, width, height - base);
    for (let row = split; row < base; row += 2) {
      const shift = Math.round(bend * (base - row) / (base - split));
      ctx.drawImage(source, 0, row, width, 2, x + shift, y + row, width, 2);
    }
    for (let j = 0; j < cuts.length - 1; j++) {
      const left = cuts[j]! * factor;
      const w = cuts[j + 1]! * factor - left;
      const top = split - 14 * factor;
      const lean = factor * (5 * Math.sin(t - j * 0.45) + 1.5 * Math.sin(2 * t + j));
      ctx.drawImage(source, left, 0, w, top, x + left + Math.round(bend + lean), y, w, top);
      for (let row = top; row < split; row += 2) {
        const shift = Math.round(bend + lean * (split - row) / (split - top));
        ctx.drawImage(source, left, row, w, 2, x + left + shift, y + row, w, 2);
      }
    }
    ctx.restore();
    sheet.add(i, 0, x, y, width, height);
  }
  sheet.refresh();
  useDensity(sheet, HD_DENSITY * factor);
  sheet.setSmoothPixelArt(false);
  return name;
}

/** Two staggered wave fronts. The near lip catches the light, with a dark trough beneath. */
function ripple(g: Ink, frame: number, x: number, y: number, tint: number, radius = 17): void {
  for (const delay of [0, 6]) {
    const age = (frame % 20) - delay;
    if (age < 0 || age > 13) continue;
    const r = 3 + (radius - 3) * Math.sin(age * 0.115);
    const h = r / 3;
    const alpha = (delay ? 0.67 : 1) * (1 - (age / 14) ** 2);
    // The outer wave is strongest at its near lip. Leave gaps where it catches no light.
    g.lineStyle(0.9, 0x102e33, 0.52 * alpha).strokeEllipse(x, y + 0.8, 2 * r, 2 * h);
    for (const [start, end, strength] of [[0.35, 2.45, 0.92], [3.4, 5.85, 0.55]] as const) {
      g.lineStyle(0.9, tint, alpha * strength).beginPath();
      g.moveTo(x + r * Math.cos(start), y + h * Math.sin(start));
      for (let a = start + 0.2; a < end; a += 0.2) g.lineTo(x + r * Math.cos(a), y + h * Math.sin(a));
      g.strokePath();
    }
  }
}

/** Several fireflies stay close to the warm pool, bobbing and brightening out of step. */
function firefly(g: Ink, frame: number, x: number, y: number): void {
  const u = x + 13 * Math.sin(frame * 0.13) + 4 * Math.sin(frame * 0.31);
  const v = y + 9 * Math.sin(frame * 0.17) + 3 * Math.cos(frame * 0.43);
  const light = 0.64 + 0.36 * Math.sin(frame * 0.36);
  for (let r = 7; r >= 2; r--) g.fillStyle(0xc9f244, light * (0.46 / r)).fillCircle(u, v, r);
  g.fillStyle(0xfffba6, light).fillCircle(u, v, 1.15);
}

/** A small gas bubble in the wet clay. Its highlight splits as the bubble bursts. */
function bubble(g: Ink, frame: number, x: number, y: number): void {
  const age = frame % 36;
  if (age >= 10) return;
  if (age < 7) {
    const radius = 1 + Math.floor(age / 3);
    g.fillStyle(0x592620).fillRect(x - radius, y - radius, 2 * radius, radius + 1);
    g.fillStyle(0xc16a38).fillRect(x - radius, y - radius, 2 * radius - 1, 1);
    g.fillStyle(0xffcf81).fillRect(x - 1, y - radius, 1, 1);
  } else {
    const offset = age - 5;
    g.fillStyle(0xe59158, (10 - age) / 3).fillRect(x - offset, y, 2, 1).fillRect(x + offset, y, 2, 1);
  }
}

/** A tongue of flame and the occasional loose ember, anchored to the wick or firewood. */
function flame(g: Ink, frame: number, x: number, y: number): void {
  const height = [9, 12, 14, 11, 8, 10, 13, 9, 7][frame % 9]!;
  const lean = Math.round(Math.sin(frame * 0.8) * 3);
  g.fillStyle(0xff6a18, 0.9).fillRect(x - 3, y - 5, 8, 5).fillRect(x + lean, y - height, 2, 5);
  g.fillRect(x - 1 + Math.round(lean / 2), y - height + 3, 4, height - 5);
  g.fillStyle(0xffba39).fillRect(x - 1, y - 5, 4, 6).fillRect(x + lean, y - height + 3, 2, 3);
  g.fillStyle(0xfff1a4).fillRect(x, y - Math.round(height / 2), 2, Math.round(height / 2));
  for (const offset of [0, 7]) {
    const age = (frame + offset) % 15;
    const drift = Math.round(4 * Math.sin(0.45 * age + offset * 0.5) + age * 0.55);
    g.fillStyle(0xffbd43, 1 - age / 15).fillRect(x + drift, y - 9 - age * 2, 2, 2);
  }
}

const DETAILS: Readonly<Record<string, Detail>> = {
  map_event(g, frame) {
    // A bright bead winds into the rune, leaving a short trail along the carving.
    for (let i = 5; i >= 0; i--) {
      const age = (frame % 32) - i;
      if (age < 0 || age > 26) continue;
      const angle = 1.5 + age * 0.4;
      const radius = 11 - age * 0.4;
      const x = Math.round(16 + radius * Math.cos(angle));
      const y = Math.round(27 + radius * Math.sin(angle));
      g.fillStyle(0x71ffea, 0.8 - i * 0.14).fillRect(x - 2, y - 2, 5, 5);
      if (i === 0) g.fillStyle(0xecfff5).fillRect(x - 3, y, 7, 1).fillRect(x, y - 3, 1, 7).fillRect(x - 1, y - 1, 3, 3);
    }
  },
  map_clump_lairSwamp_reedbed(g, frame) {
    ripple(g, frame, 43, 97, 0xaace68, 13);
  },
  map_clump_floodedCaves_reedbed(g, frame) {
    ripple(g, frame, 59, 101, 0x6bbdca, 14);
  },
  map_landmark_lairSwamp(g, frame) {
    ripple(g, frame, 131, 157, 0xe7fc7c, 20);
    ripple(g, frame + 10, 65, 151, 0xc3eb59, 13);
    firefly(g, frame, 28, 121);
    firefly(g, frame + 13, 57, 91);
    firefly(g, frame + 23, 117, 103);
    firefly(g, frame + 32, 148, 127);
  },
  map_landmark_floodedCaves(g, frame) {
    ripple(g, frame, 32, 169, 0x86eced);
    ripple(g, frame + 12, 87, 181, 0x86eced);
  },
  // Rings stay on the flat water between the stones, even at maximum zoom.
  map_moisture: (g, frame) => ripple(g, frame, 18, 9, 0xabffff, 8),
  map_moisture_rich(g, frame) {
    ripple(g, frame, 21, 11, 0xabffff, 10);
    ripple(g, frame + 10, 39, 9, 0x92edef, 4);
  },
  map_muck: (g, frame) => bubble(g, frame, 20, 10),
  map_muck_rich(g, frame) {
    bubble(g, frame, 17, 15);
    bubble(g, frame + 18, 24, 11);
  },
  map_encounter_3: (g, frame) => flame(g, frame, 69, 35),
  map_place_ninefoldCamp: (g, frame) => flame(g, frame, 36, 56),
};

/** How a mote moves: floats up swaying, drops and splashes, flickers where it is, or drifts slowly sideways. */
type Motion = 'rise' | 'fall' | 'twinkle' | 'drift';

interface Mote {
  motion: Motion;
  color: number;
  /** Across, in screen units. */
  size: number;
  /** Streaks of light in the Song Channels stretch upwards in the draught. */
  height?: number;
  /** How bright at most (0–1). */
  alpha: number;
  /** How long one lives, in ms. */
  life: number;
  /** A soft glow drawn over the light (else a pixel of dust, dimmed by the light like the ground). */
  glows: boolean;
  /** Only over water, or only off it. */
  on?: 'water' | 'dry';
}

/** The life of each biome; one is picked at random for each new mote. Biomes not listed have none. */
const LIFE: Readonly<Record<string, readonly Mote[]>> = {
  lairSwamp: [
    { motion: 'drift', color: 0xc6e04a, size: 5, alpha: 0.85, life: 4200, glows: true },
    { motion: 'rise', color: 0xc6e04a, size: 4, alpha: 0.7, life: 3600, glows: true },
    { motion: 'twinkle', color: 0xa8c890, size: 6, alpha: 0.45, life: 900, glows: true, on: 'water' },
  ],
  floodedCaves: [
    { motion: 'fall', color: 0xa8e0e8, size: 1, alpha: 0.9, life: 900, glows: false },
    { motion: 'twinkle', color: 0x7fd0e0, size: 5, alpha: 0.6, life: 1100, glows: true, on: 'water' },
    { motion: 'drift', color: 0x7fd0e0, size: 4, alpha: 0.5, life: 3800, glows: true },
  ],
  rootTangle: [
    { motion: 'fall', color: 0x8a6a40, size: 1, alpha: 0.8, life: 1400, glows: false },
    { motion: 'drift', color: 0xd9a93b, size: 4, alpha: 0.55, life: 4000, glows: true },
  ],
  oldCrypts: [
    { motion: 'drift', color: 0xc8c0b0, size: 1, alpha: 0.6, life: 5000, glows: false },
    { motion: 'twinkle', color: 0xe0b060, size: 5, alpha: 0.45, life: 1300, glows: true },
  ],
  saltMines: [
    { motion: 'twinkle', color: 0xfff4f0, size: 4, alpha: 0.75, life: 700, glows: true, on: 'dry' },
    { motion: 'drift', color: 0xe8d8d0, size: 1, alpha: 0.55, life: 4500, glows: false },
  ],
  fungalDeeps: [
    { motion: 'rise', color: 0xc65bd6, size: 5, alpha: 0.75, life: 4400, glows: true },
    { motion: 'rise', color: 0xe0a0f0, size: 3, alpha: 0.6, life: 3800, glows: true },
    { motion: 'drift', color: 0x9070c0, size: 1, alpha: 0.6, life: 4200, glows: false },
  ],
  cultMines: [
    { motion: 'drift', color: 0xe6cf85, size: 1, alpha: 0.7, life: 3800, glows: false, on: 'dry' },
    { motion: 'fall', color: 0xffe6af, size: 1.4, alpha: 0.8, life: 1150, glows: false, on: 'water' },
  ],
  ashVeins: [
    { motion: 'drift', color: 0xe7d2c2, size: 1.2, alpha: 0.72, life: 2800, glows: false },
    { motion: 'rise', color: 0xff8c46, size: 1.2, alpha: 0.8, life: 1700, glows: false, on: 'dry' },
  ],
  songChannels: [
    { motion: 'rise', color: 0xaafaf3, size: 1, alpha: 0.91, life: 2200, glows: false },
    { motion: 'rise', color: 0x57cabe, size: 4, height: 21, alpha: 0.55, life: 3350, glows: true },
  ],
  hiveCathedrals: [
    { motion: 'rise', color: 0xff8331, size: 1.3, alpha: 0.92, life: 1300, glows: false, on: 'dry' },
    { motion: 'rise', color: 0xffc15e, size: 1.4, alpha: 0.94, life: 1700, glows: false },
  ],
  hushedRuins: [
    { motion: 'fall', color: 0xaaf1eb, size: 1.3, alpha: 0.9, life: 1250, glows: false, on: 'water' },
    { motion: 'drift', color: 0x86d2cc, size: 1, alpha: 0.55, life: 4700, glows: false },
  ],
};

/** A new mote every this many ms, at most this many at once; tries this many spots for each. */
const PACE = { everyMs: 140, most: 36, tries: 6 } as const;
/** The dust pixel. */
const DOT_TEXTURE = 'map_life_dot';

export interface LifeDepths {
  /** Under the light (dust is dimmed like the ground). */
  dust: number;
  /** Over the light (glows shine). */
  glow: number;
}

export class MapLife {
  private count = 0;
  private wait = 0;
  private readonly reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  // Standing objects can be replaced on a hex. Decorations are permanent, keyed by their own image.
  private readonly details = new Map<string | Phaser.GameObjects.Image, {
    image: Phaser.GameObjects.Image; ink: Ink; draw: Detail; phase: number; density: number; reeds?: string;
  }>();
  private elapsed = 0;
  private frame = -1;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: HexLayout,
    private readonly depths: LifeDepths,
    /** The tile at a hex when the hydra sees it now (life is only where she looks), else null. */
    private readonly seenTile: (h: Hex) => Tile | null,
  ) {
    if (!scene.textures.exists(DOT_TEXTURE)) {
      const texture = scene.textures.createCanvas(DOT_TEXTURE, 2, 2)!;
      texture.context.fillStyle = '#ffffff';
      texture.context.fillRect(0, 0, 2, 2);
      texture.refresh();
    }
  }

  /** The scene passes only the objects in sight, dropping them on pickup, fog or camera cull. */
  showDetail(key: string | Phaser.GameObjects.Image, image: Phaser.GameObjects.Image | undefined): void {
    const old = this.details.get(key);
    if (old?.image === image) return;
    if (old) {
      if (old.reeds && old.image.active) old.image.setTexture(old.reeds);
      old.ink.destroy();
      this.details.delete(key);
    }
    if (!image) return;
    const name = image.texture.key;
    const data = getContext(this.scene).data;
    const depth = depthMotion(data.mapEffects, name, Number(image.frame.name), hornsOf(data.theCount));
    const draw = depth ?? DETAILS[name];
    if (!draw) return;
    // Older drawings use a fixed 2× grid. Depths anchors are measured on the shipped PNGs.
    const density = depth ? artDensity(name) : HD_DENSITY;
    const ink = this.scene.add.graphics().setDepth(image.depth + 0.0001).setVisible(false);
    const phase = depth
      ? Math.abs(Math.round(image.x * 0.21 + image.y * 0.39)) % 113
      : Math.abs(Math.round(image.x * 7 + image.y * 13)) % 113;
    const reeds = REEDS[image.texture.key] ? image.texture.key : undefined;
    this.details.set(key, { image, ink, draw, phase, density, reeds });
  }

  /** Keep each detail at its owner's depth and scale, even while the camera zooms. */
  private animateDetails(deltaMs: number): void {
    this.elapsed += deltaMs;
    const frame = Math.floor(this.elapsed / 100);
    for (const { image, ink, draw, phase, density, reeds } of this.details.values()) {
      const sx = image.flipX ? -image.scaleX : image.scaleX;
      ink.setPosition(image.x - sx * image.displayOriginX, image.y - image.scaleY * image.displayOriginY);
      ink.setScale(sx / density, image.scaleY / density).setAlpha(image.alpha);
      if (frame !== this.frame || !ink.visible) {
        if (reeds) image.setTexture(reedSheet(this.scene, reeds), (frame + phase) % REED_FRAMES);
        draw(ink.clear().setVisible(true), frame + phase, frame);
      }
    }
    this.frame = frame;
  }

  /** Called every frame: move the details, and now and then add a mote somewhere on the screen. */
  update(deltaMs: number): void {
    if (this.reduced?.matches) {
      for (const { image, ink, reeds } of this.details.values()) {
        if (reeds && image.texture.key !== reeds) image.setTexture(reeds);
        ink.setVisible(false);
      }
      return;
    }
    this.animateDetails(deltaMs);
    this.wait -= deltaMs;
    if (this.wait > 0) return;
    this.wait = PACE.everyMs * (0.5 + Math.random());
    if (this.count >= PACE.most) return;
    const view = this.scene.cameras.main.worldView;
    for (let i = 0; i < PACE.tries; i++) {
      const x = view.x + Math.random() * view.width;
      const y = view.y + Math.random() * view.height;
      const tile = this.seenTile(pixelToHex(this.layout, x, y));
      if (!tile || tile.terrain === 'rock') continue;
      const kinds = (LIFE[tile.biome] ?? []).filter((m) => !m.on || (m.on === 'water') === (tile.terrain === 'water'));
      if (kinds.length === 0) continue;
      this.spawn(kinds[Math.floor(Math.random() * kinds.length)]!, x, y);
      return;
    }
  }

  private spawn(mote: Mote, x: number, y: number): void {
    const image = mote.glows
      ? this.scene.add.image(x, y, LIGHT_TEXTURE).setScale(mote.size / LIGHT_TEXTURE_SIZE).setBlendMode(Phaser.BlendModes.ADD).setDepth(this.depths.glow)
      : this.scene.add.image(x, y, DOT_TEXTURE).setScale(mote.size / 2).setDepth(this.depths.dust);
    if (mote.height) image.setDisplaySize(mote.size, mote.height);
    image.setTint(mote.color).setAlpha(0);
    this.count++;
    const done = () => {
      image.destroy();
      this.count--;
    };
    const life = mote.life * (0.75 + Math.random() * 0.5);
    const side = Math.random() < 0.5 ? -1 : 1;
    switch (mote.motion) {
      case 'rise':
        this.scene.tweens.add({ targets: image, y: y - 26 - Math.random() * 14, duration: life, ease: 'Sine.easeOut', onComplete: done });
        this.scene.tweens.add({ targets: image, x: x + side * 5, duration: life / 3, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
        this.fade(image, mote.alpha, life);
        break;
      case 'drift':
        this.scene.tweens.add({ targets: image, x: x + side * (14 + Math.random() * 10), y: y - 6 + Math.random() * 8, duration: life, ease: 'Sine.easeInOut', onComplete: done });
        this.fade(image, mote.alpha, life);
        break;
      case 'twinkle':
        this.scene.tweens.add({ targets: image, alpha: mote.alpha, duration: life / 2, yoyo: true, ease: 'Sine.easeInOut', onComplete: done });
        break;
      case 'fall': {
        // A drop from above (or a crumb of earth), and a small splash where it lands.
        image.setPosition(x, y - 34).setAlpha(mote.alpha);
        this.scene.tweens.add({
          targets: image,
          y,
          duration: life * 0.6,
          ease: 'Quad.easeIn',
          onComplete: () => {
            image.setTexture(LIGHT_TEXTURE).setBlendMode(Phaser.BlendModes.ADD).setDepth(this.depths.glow).setScale(4 / LIGHT_TEXTURE_SIZE, 2 / LIGHT_TEXTURE_SIZE).setAlpha(mote.alpha * 0.6);
            this.scene.tweens.add({ targets: image, scaleX: 14 / LIGHT_TEXTURE_SIZE, scaleY: 6 / LIGHT_TEXTURE_SIZE, alpha: 0, duration: life * 0.4, ease: 'Sine.easeOut', onComplete: done });
          },
        });
        break;
      }
    }
  }

  /** Fades in, stays, fades out over its life. */
  private fade(image: Phaser.GameObjects.Image, alpha: number, life: number): void {
    this.scene.tweens.chain({
      targets: image,
      tweens: [
        { alpha, duration: life * 0.25, ease: 'Sine.easeOut' },
        { alpha, duration: life * 0.45 },
        { alpha: 0, duration: life * 0.3, ease: 'Sine.easeIn' },
      ],
    });
  }
}
