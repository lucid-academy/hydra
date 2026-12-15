// Small life on the underground map (GAME_DESIGN.md §13, "Mapa bliżej Songs of Conquest"): moving scenery, fireflies,
// drips and glints in the Flooded Caves, spores rising in the Fungal Deeps, dust in the crypts, sparkles on salt.
// Drawn in code, only on hexes in sight on the screen, a few at a time, so a big map costs no more than a small one.
// Purely for looks: nothing here touches the simulation, so it may use Math.random().

import * as Phaser from 'phaser';
import { pixelToHex } from '../sim/hex';
import type { Hex, HexLayout } from '../sim/hex';
import type { Tile } from '../sim/map';
import { LIGHT_TEXTURE, LIGHT_TEXTURE_SIZE } from './mapLight';
import { HD_DENSITY } from './view';

// Draw a few pixels over the art at 10 fps. Coordinates are in the source PNG, before mirroring and zoom.
type Ink = Phaser.GameObjects.Graphics;
type Detail = (g: Ink, frame: number) => void;

/** A cat-tail nods in the draught. The foot stays planted and the seed head follows the bending stem. */
function reed(g: Ink, frame: number, x: number, y: number): void {
  const lean = 4 * Math.sin(frame * 0.16) + 2 * Math.sin(frame * 0.29);
  for (let i = 0; i < 7; i++) {
    const stem = x + Math.round(lean * (i / 7) ** 2);
    const top = y - 4 * i;
    g.fillStyle(0x172b1c).fillRect(stem - 1, top, 3, 5);
    g.fillStyle(0x81963a).fillRect(stem, top, 1, 5);
  }
  const tip = x + Math.round(lean);
  g.fillStyle(0x261e10).fillRect(tip - 2, y - 35, 5, 11).fillRect(tip, y - 38, 1, 3);
  g.fillStyle(0x805124).fillRect(tip - 1, y - 34, 3, 8);
  g.fillStyle(0xc58a39).fillRect(tip - 1, y - 34, 1, 5).fillRect(tip, y - 33, 1, 2);
}

/** A broken ellipse catches the light as the ripple spreads, then the pool settles. */
function ripple(g: Ink, frame: number, x: number, y: number, tint: number): void {
  const age = frame % 28;
  if (age >= 13) return;
  const r = 2 + age;
  const h = Math.round(r / 3);
  g.fillStyle(tint, 0.8 * (1 - age / 13));
  g.fillRect(x - r, y, 2, 1).fillRect(x + r - 2, y, 2, 1);
  g.fillRect(x - h, y + h, 2 * h, 1).fillRect(x + 1, y - h, h + 1, 1);
  if (h > 1) g.fillRect(x - r + 2, y + h - 1, h, 1).fillRect(x + r - h - 2, y - h + 1, h, 1);
}

/** A line of white water accelerates down a spring and breaks into spray. */
function cascade(g: Ink, frame: number, x: number, y: number, height: number): void {
  const age = frame % 8;
  const drop = Math.round(height * (age / 8) ** 2);
  g.fillStyle(0xd2fbff, 0.86).fillRect(x, y + drop, 1, 1 + Math.floor(age / 2));
  if (age < 4) {
    const splash = y + height - (age === 1 ? 3 : 1);
    g.fillRect(x - age - 1, splash, 1, 1).fillRect(x + age + 1, splash + 1, 2, 1);
  }
}

/** A tongue of flame and the occasional loose ember, anchored to the wick or firewood. */
function flame(g: Ink, frame: number, x: number, y: number): void {
  const height = [5, 7, 6, 8, 5, 4, 6, 5, 7][frame % 9]!;
  const lean = Math.round(Math.sin(frame * 0.8) * 1.5);
  g.fillStyle(0xfd7723, 0.9).fillRect(x + lean, y - height, 2, 4);
  g.fillStyle(0xffbf39).fillRect(x, y - height + 2, 2, height - 2);
  g.fillStyle(0xfff1a4).fillRect(x, y - 2, 2, 2);
  const age = frame % 23;
  if (age < 9) g.fillStyle(0xffb03a, 1 - age / 9).fillRect(x + Math.round(2 * Math.sin(age * 0.6)), y - 8 - age, 1, 1);
}

/** A side head tests the air. Extend the painted tongue by a few pixels and draw the fork only at full reach. */
function tongue(g: Ink, frame: number, x: number, y: number, direction: number): void {
  const length = [2, 5, 8, 7, 8, 5, 2][frame];
  if (!length) return;
  for (let i = 1; i <= length; i++) {
    const dip = Math.round(Math.sin(i * 0.45) * 2 + i * 0.2);
    g.fillStyle(i < 4 ? 0xc6573e : 0xe27950).fillRect(x + i * direction, y + dip, 1, 1);
    if (i === length && length >= 7) {
      g.fillRect(x + (i + 1) * direction, y + dip - 1, 1, 1);
      g.fillRect(x + (i + 1) * direction, y + dip + 1, 1, 1);
    }
  }
}

const DETAILS: Readonly<Record<string, Detail>> = {
  map_hydra(g, frame) {
    tongue(g, frame % 51, 59, 29, 1);
    tongue(g, (frame + 27) % 51, 2, 32, -1);
  },
  map_event(g, frame) {
    // A spark follows the outside curl of the rune, then fades into the stone.
    const age = frame % 38;
    if (age >= 22) return;
    const angle = 1.5 + age * 0.26;
    const radius = 11 - age * 0.2;
    const x = Math.round(16 + radius * Math.cos(angle));
    const y = Math.round(27 + radius * Math.sin(angle));
    g.fillStyle(0xc9ffec, Math.sin(Math.PI * age / 22)).fillRect(x - 1, y, 3, 1).fillRect(x, y - 1, 1, 3);
  },
  map_clump_lairSwamp_reedbed(g, frame) {
    reed(g, frame, 19, 54);
    reed(g, frame + 5, 76, 49);
  },
  map_clump_floodedCaves_reedbed(g, frame) {
    reed(g, frame, 45, 46);
    reed(g, frame + 4, 112, 52);
  },
  map_landmark_lairSwamp(g, frame) {
    ripple(g, frame, 131, 157, 0xe7fc7c);
    ripple(g, frame + 15, 71, 151, 0xc3eb59);
  },
  map_landmark_floodedCaves(g, frame) {
    ripple(g, frame, 32, 169, 0x86eced);
    ripple(g, frame + 12, 87, 181, 0x86eced);
  },
  map_moisture(g, frame) {
    cascade(g, frame, 12, 13, 14);
    ripple(g, frame, 15, 30, 0xb5f5ff);
  },
  map_moisture_rich(g, frame) {
    cascade(g, frame, 14, 12, 19);
    cascade(g, frame + 3, 28, 17, 14);
    ripple(g, frame, 19, 35, 0xb5f5ff);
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
  private readonly details = new Map<string, { image: Phaser.GameObjects.Image; ink: Ink; draw: Detail; phase: number }>();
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
  showDetail(key: string, image: Phaser.GameObjects.Image | undefined): void {
    const old = this.details.get(key);
    if (old?.image === image) return;
    if (old) {
      old.ink.destroy();
      this.details.delete(key);
    }
    if (!image) return;
    const draw = DETAILS[image.texture.key];
    if (!draw) return;
    const ink = this.scene.add.graphics().setDepth(image.depth + 0.0001).setVisible(false);
    const phase = Math.abs(Math.round(image.x * 7 + image.y * 13)) % 113;
    this.details.set(key, { image, ink, draw, phase });
  }

  /** Keep each detail at its owner's depth and scale, even while the camera zooms. */
  private animateDetails(deltaMs: number): void {
    this.elapsed += deltaMs;
    const frame = Math.floor(this.elapsed / 100);
    for (const { image, ink, draw, phase } of this.details.values()) {
      const sx = image.flipX ? -image.scaleX : image.scaleX;
      ink.setPosition(image.x - sx * image.width / 2, image.y - image.displayHeight);
      ink.setScale(sx / HD_DENSITY, image.scaleY / HD_DENSITY).setAlpha(image.alpha);
      if (frame !== this.frame || !ink.visible) draw(ink.clear().setVisible(true), frame + phase);
    }
    this.frame = frame;
  }

  /** Called every frame: move the details, and now and then add a mote somewhere on the screen. */
  update(deltaMs: number): void {
    if (this.reduced?.matches) {
      for (const { ink } of this.details.values()) ink.setVisible(false);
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
