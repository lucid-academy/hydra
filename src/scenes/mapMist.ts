// Mist on the surface map (GAME_DESIGN.md §5.6), drawn so that it lives: a soft bank on the ground of every misty
// hex, thicker the longer it will last; wisps over it that sway, breathe, and on a windy day stream off downwind;
// wisps in front of the hydra's feet that half hide her when she stands in mist; new mist that flows in from the
// misty hex next to it instead of popping up; and wet, marshy ground under mist that never fades. Only drawing: what
// mist there is, and where the wind blows, comes from sim/turn (surface.ts, mistSources.ts).

import * as Phaser from 'phaser';
import { HEX_DIRECTIONS, hexKey, hexNeighbors, hexToPixel, parseHexKey } from '../sim/hex';
import type { HexLayout } from '../sim/hex';
import type { Tile, Visibility } from '../sim/map';
import { mistAt } from '../sim/turn';
import type { RunRules, RunState } from '../sim/turn';
import { color } from './context';
import { LIGHT_TEXTURE, LIGHT_TEXTURE_SIZE } from './mapLight';

/** The look of the mist (screen units, ms). Tune here. */
const LOOK = {
  tint: '#d3e2da',
  /** The bank on the ground: this many hex widths across, flattened; its alpha from thin (1 turn left) to thick. */
  bank: { size: 1.9, flat: 0.7, alpha: [0.14, 0.34] as const },
  /** Wisps over each hex: where they stand (offset from the hex's middle), how big, how see-through at their thickest. */
  // `feet`: the wisp is drawn as if standing with its feet this far below the hex's middle, so whatever stands further
  // forward hides it and whatever stands further back is hidden by it.
  wisps: [
    { dx: -8, dy: -6, scale: 0.55, alpha: 0.55, feet: -2 },
    { dx: 8, dy: -2, scale: 0.6, alpha: 0.5, feet: 2 },
    // In front of the hydra (her feet are 3 below the middle, and she is drawn as if 7 further forward): it hides her
    // lower body a little when she stands in mist, but not things on the next row down.
    { dx: -2, dy: 7, scale: 0.7, alpha: 0.6, feet: 12 },
  ],
  /** On a calm day a wisp sways this far, once every this many ms (each its own, a little apart). */
  sway: { distance: 4, periodMs: [5200, 8600] as const },
  /** On a windy day a wisp streams this far downwind and starts again, once every this many ms. */
  stream: { distance: 22, periodMs: [3800, 5600] as const },
  /** New mist flows in from a misty neighbour over this many ms; mist going away fades over this many. */
  flowInMs: 1100,
  fadeOutMs: 700,
  /** The veil over the hydra while she stands in mist: wisps across her body, in front of her, swaying. */
  veil: {
    /** Height above her feet (her map picture is 32 tall), sideways offset, size, see-through at most. */
    wisps: [
      { up: 4, dx: -3, scale: 0.85, alpha: 0.8 },
      { up: 13, dx: 4, scale: 0.75, alpha: 0.65 },
      { up: 23, dx: -2, scale: 0.6, alpha: 0.35 },
    ],
    fadeMs: 600,
  },
  /** Marshy ground under mist that never fades: how see-through, and how fast it comes. */
  marsh: { alpha: 0.85, fadeInMs: 1600 },
} as const;

export const MIST_WISP_TEXTURE = 'map_mist_wisp';
const WISP_SIZE = { width: 64, height: 26 } as const;
export const MARSH_TEXTURE = 'map_marsh_ground';
// Drawn at double density, like the rest of the map art (shown at half scale).
const MARSH_SIZE = { width: 68, height: 40 } as const;

interface Wisp {
  image: Phaser.GameObjects.Image;
  x0: number;
  y0: number;
  alpha: number;
  phase: number;
  swayMs: number;
  streamMs: number;
}

interface HexMist {
  bank: Phaser.GameObjects.Image;
  /** Where the bank rests once it has flowed in. */
  x: number;
  y: number;
  wisps: Wisp[];
  /** Where it flows in from (an offset that shrinks to nothing), and when it started. */
  from: { x: number; y: number };
  born: number;
  /** How thick it is now, 0 to 1 (by the turns it has left). */
  thickness: number;
  /** Going away: when it started to. */
  leaving: number | null;
}

export interface MistDepths {
  /** The bank and the marsh lie on the ground, under everything standing. */
  ground: number;
  /** Things standing are sorted by where their feet are; wisps take part in that, so the ones in front hide a little. */
  standing: (feetY: number) => number;
}

/** Soft pictures the mist is drawn with (made once, on first use). */
function makeTextures(scene: Phaser.Scene): void {
  if (!scene.textures.exists(MIST_WISP_TEXTURE)) {
    const { width, height } = WISP_SIZE;
    const texture = scene.textures.createCanvas(MIST_WISP_TEXTURE, width, height)!;
    const context = texture.context;
    // A long, low cloud: soft round puffs along a line, more in the middle, no edge anywhere.
    const puffs = [
      [0.22, 0.6, 0.26],
      [0.4, 0.45, 0.34],
      [0.58, 0.5, 0.36],
      [0.76, 0.62, 0.26],
      [0.5, 0.68, 0.3],
    ] as const;
    for (const [px, py, r] of puffs) {
      const radius = r * width * 0.62;
      const gradient = context.createRadialGradient(px * width, py * height, 0, px * width, py * height, radius);
      for (let i = 0; i <= 8; i++) gradient.addColorStop(i / 8, `rgba(255,255,255,${(0.5 * (1 - (i / 8) ** 2) ** 2).toFixed(3)})`);
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
    }
    texture.refresh();
    texture.setSmoothPixelArt(false);
  }
  if (!scene.textures.exists(MARSH_TEXTURE)) {
    const { width, height } = MARSH_SIZE;
    const texture = scene.textures.createCanvas(MARSH_TEXTURE, width, height)!;
    const context = texture.context;
    // Wet ground: a dark soak, puddles shining grey-blue, a few tufts of sedge. Pixel by pixel, like the rest of the map.
    const soak = context.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width / 2);
    soak.addColorStop(0, 'rgba(26,38,26,0.6)');
    soak.addColorStop(0.65, 'rgba(26,38,26,0.35)');
    soak.addColorStop(1, 'rgba(28,40,26,0)');
    context.save();
    context.scale(1, height / width);
    context.fillStyle = soak;
    context.fillRect(0, 0, width, width);
    context.restore();
    const px = (fill: string, x: number, y: number, w: number, h = 1) => {
      context.fillStyle = fill;
      context.fillRect(x, y, w, h);
    };
    // Puddles: flat ovals, pixel rows, a dark rim, dull water, a short glint along the far edge.
    const puddle = (cx: number, cy: number, rx: number, ry: number) => {
      for (let dy = -ry; dy <= ry; dy++) {
        const half = Math.round(rx * Math.sqrt(1 - (dy / (ry + 0.5)) ** 2));
        px('rgba(18,28,24,0.75)', cx - half - 1, cy + dy, half * 2 + 2);
        if (half > 1) px('rgba(52,74,70,0.9)', cx - half + 1, cy + dy, half * 2 - 2);
      }
      px('rgba(120,150,146,0.7)', cx - Math.round(rx * 0.5), cy - ry + 1, Math.max(2, Math.round(rx * 0.6)));
    };
    for (const [x, y, rx, ry] of [[22, 15, 7, 2], [44, 22, 9, 3], [27, 29, 5, 2], [52, 12, 4, 1]] as const) puddle(x, y, rx, ry);
    // Sedge: thin dark-green blades in small tufts by the water.
    for (const [x, y] of [[12, 22], [34, 13], [58, 25], [18, 33], [38, 32]] as const) {
      px('#3c4a24', x, y - 4, 1, 4);
      px('#55622e', x + 1, y - 6, 1, 6);
      px('#3c4a24', x + 2, y - 3, 1, 3);
    }
    texture.refresh();
    texture.setSmoothPixelArt(false);
  }
}

/** A number from 0 to 1 that is always the same for a hex and a salt (so the mist doesn't flicker between redraws). */
function hashed(q: number, r: number, salt: number): number {
  const n = Math.sin(q * 127.1 + r * 311.7 + salt * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

export class MapMist {
  private readonly hexes = new Map<string, HexMist>();
  private readonly marsh = new Map<string, Phaser.GameObjects.Image>();
  /** Which way the wind pushes the mist now (screen units, length 1), or null when calm. */
  private wind: { x: number; y: number } | null = null;
  private drawnOnce = false;
  private veilWisps: Phaser.GameObjects.Image[] = [];
  /** How much the veil shows now (0 to 1), and whether she stands in mist. */
  private veilShown = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly layout: HexLayout,
    private readonly depths: MistDepths,
  ) {
    makeTextures(scene);
  }

  /** Brings the drawing up to date with the mist on the known surface hexes. */
  sync(state: RunState, rules: RunRules, known: Visibility, tiles: Iterable<Tile>): void {
    const now = this.scene.time.now;
    const direction = state.surface.windy ? (state.surface.windDirection ?? null) : null;
    if (direction === null) this.wind = null;
    else {
      const step = HEX_DIRECTIONS[direction]!;
      const to = { x: this.layout.columnWidth * (step.q + step.r / 2), y: this.layout.rowHeight * step.r };
      const length = Math.hypot(to.x, to.y) || 1;
      this.wind = { x: to.x / length, y: to.y / length };
    }
    const most = rules.surface.mist.maxTurns;
    const wanted = new Set<string>();
    const wet = new Set<string>();
    const before = new Set([...this.hexes].filter(([, m]) => m.leaving === null).map(([k]) => k));
    for (const tile of tiles) {
      const key = hexKey(tile.hex);
      if (!known.has(key)) continue;
      const turns = mistAt(state, tile.hex, rules);
      if (turns <= 0) continue;
      wanted.add(key);
      if (state.surface.lastingMist[key] !== undefined && tile.terrain !== 'water' && tile.object === null) wet.add(key);
      const thickness = Math.min(1, turns / most);
      const shown = this.hexes.get(key);
      if (shown && shown.leaving === null) {
        shown.thickness = thickness;
        continue;
      }
      shown?.bank.destroy();
      shown?.wisps.forEach((w) => w.image.destroy());
      // Flowing in from a misty neighbour (spreading, or carried by the wind); at the first drawing it is simply there.
      const source = this.drawnOnce ? hexNeighbors(tile.hex).find((n) => before.has(hexKey(n))) : undefined;
      const here = hexToPixel(this.layout, tile.hex);
      const from = source ? hexToPixel(this.layout, source) : here;
      this.hexes.set(key, this.make(tile, thickness, { x: from.x - here.x, y: from.y - here.y }, this.drawnOnce ? now : now - LOOK.flowInMs));
    }
    for (const [key, mist] of this.hexes) if (!wanted.has(key) && mist.leaving === null) mist.leaving = now;
    this.syncMarsh(wet);
    this.drawnOnce = true;
  }

  private make(tile: Tile, thickness: number, from: { x: number; y: number }, born: number): HexMist {
    const { x, y } = hexToPixel(this.layout, tile.hex);
    const width = this.layout.columnWidth;
    const bank = this.scene.add
      .image(x, y, LIGHT_TEXTURE)
      .setTint(color(LOOK.tint))
      .setScale((LOOK.bank.size * width) / LIGHT_TEXTURE_SIZE, (LOOK.bank.size * width * LOOK.bank.flat) / LIGHT_TEXTURE_SIZE)
      .setDepth(this.depths.ground)
      .setAlpha(0);
    const { q, r } = tile.hex;
    const wisps = LOOK.wisps.map((spot, i) => {
      const x0 = x + spot.dx + (hashed(q, r, i) - 0.5) * 4;
      const y0 = y + spot.dy + (hashed(q, r, i + 7) - 0.5) * 2;
      const image = this.scene.add
        .image(x0, y0, MIST_WISP_TEXTURE)
        .setTint(color(LOOK.tint))
        .setScale(spot.scale * (0.9 + hashed(q, r, i + 3) * 0.25))
        .setFlipX(hashed(q, r, i + 11) > 0.5)
        .setDepth(this.depths.standing(y + spot.feet))
        .setAlpha(0);
      const between = (range: readonly [number, number], salt: number) => range[0] + (range[1] - range[0]) * hashed(q, r, salt);
      return { image, x0, y0, alpha: spot.alpha, phase: hashed(q, r, i + 19), swayMs: between(LOOK.sway.periodMs, i + 23), streamMs: between(LOOK.stream.periodMs, i + 29) };
    });
    return { bank, x, y, wisps, from, born, thickness, leaving: null };
  }

  /** Wet ground under mist that never fades (a held source, a cold shrine): it comes slowly, and goes with the mist. */
  private syncMarsh(wet: Set<string>): void {
    for (const key of wet) {
      if (this.marsh.has(key)) continue;
      const { q, r } = parseHexKey(key);
      const { x, y } = hexToPixel(this.layout, { q, r });
      const image = this.scene.add
        .image(x, y + 1, MARSH_TEXTURE)
        .setScale(0.5)
        .setFlipX(hashed(q, r, 41) > 0.5)
        .setDepth(this.depths.ground - 0.05)
        .setAlpha(0);
      this.scene.tweens.add({ targets: image, alpha: LOOK.marsh.alpha, duration: LOOK.marsh.fadeInMs });
      this.marsh.set(key, image);
    }
    for (const [key, image] of this.marsh) {
      if (wet.has(key)) continue;
      this.marsh.delete(key);
      this.scene.tweens.add({ targets: image, alpha: 0, duration: LOOK.fadeOutMs * 2, onComplete: () => image.destroy() });
    }
  }

  /** Every frame: the wisps sway or stream, new mist flows in, old mist fades. Off-screen mist is skipped. */
  update(time: number): void {
    const view = this.scene.cameras.main.worldView;
    const margin = 60;
    const wind = this.wind;
    for (const [key, mist] of this.hexes) {
      const flow = Math.min(1, (time - mist.born) / LOOK.flowInMs);
      const eased = 1 - (1 - flow) ** 3;
      const leave = mist.leaving === null ? 1 : 1 - (time - mist.leaving) / LOOK.fadeOutMs;
      if (leave <= 0) {
        mist.bank.destroy();
        mist.wisps.forEach((w) => w.image.destroy());
        this.hexes.delete(key);
        continue;
      }
      const shift = { x: mist.from.x * (1 - eased), y: mist.from.y * (1 - eased) };
      const onScreen = mist.x > view.x - margin && mist.x < view.right + margin && mist.y > view.y - margin && mist.y < view.bottom + margin;
      mist.bank.setVisible(onScreen);
      const fade = eased * leave;
      const bankAlpha = LOOK.bank.alpha[0] + (LOOK.bank.alpha[1] - LOOK.bank.alpha[0]) * mist.thickness;
      if (onScreen) mist.bank.setAlpha(bankAlpha * fade);
      for (const wisp of mist.wisps) {
        wisp.image.setVisible(onScreen);
        if (!onScreen) continue;
        let dx: number;
        let dy: number;
        let breath: number;
        if (wind) {
          // Streaming: drifts downwind from a little upwind, fading in and out, then starts again.
          const t = (time / wisp.streamMs + wisp.phase) % 1;
          const along = (t - 0.5) * LOOK.stream.distance;
          dx = wind.x * along;
          dy = wind.y * along * 0.6;
          breath = Math.sin(Math.PI * t);
        } else {
          const t = time / wisp.swayMs + wisp.phase;
          dx = Math.sin(t * Math.PI * 2) * LOOK.sway.distance;
          dy = Math.sin(t * Math.PI * 2 * 0.7 + 1.3) * LOOK.sway.distance * 0.3;
          breath = 0.75 + 0.25 * Math.sin(t * Math.PI * 2 * 1.3 + 0.4);
        }
        // Thin mist has thin wisps; a hex going away blows off downwind as it fades.
        const away = mist.leaving !== null && wind ? (1 - leave) * 10 : 0;
        wisp.image.setPosition(wisp.x0 + shift.x + dx + (wind?.x ?? 0) * away, wisp.y0 + shift.y + dy + (wind?.y ?? 0) * away * 0.6);
        wisp.image.setAlpha(wisp.alpha * (0.45 + 0.55 * mist.thickness) * breath * fade);
      }
      mist.bank.setPosition(mist.x + shift.x, mist.y + shift.y);
    }
  }

  /**
   * Every frame: the veil follows the hydra (`feet`: where her feet are, `depth`: hers), and shows while she stands in
   * mist. The mist's own wisps lie low on the ground, so without this she would stand clear above them.
   */
  updateVeil(feet: { x: number; y: number }, depth: number, inMist: boolean, time: number, delta: number): void {
    if (this.veilWisps.length === 0) {
      this.veilWisps = LOOK.veil.wisps.map((spot, i) =>
        this.scene.add.image(feet.x, feet.y, MIST_WISP_TEXTURE).setTint(color(LOOK.tint)).setScale(spot.scale).setFlipX(i % 2 === 1).setAlpha(0),
      );
    }
    const step = delta / LOOK.veil.fadeMs;
    this.veilShown = inMist ? Math.min(1, this.veilShown + step) : Math.max(0, this.veilShown - step);
    const wind = this.wind;
    LOOK.veil.wisps.forEach((spot, i) => {
      const image = this.veilWisps[i]!;
      image.setVisible(this.veilShown > 0);
      if (this.veilShown <= 0) return;
      const t = time / (LOOK.sway.periodMs[0] + i * 900) + i * 0.37;
      // With wind the veil leans and ripples downwind; without, it sways round her.
      const sway = wind ? wind.x * 3 + Math.sin(t * Math.PI * 4) * 1.5 : Math.sin(t * Math.PI * 2) * LOOK.sway.distance;
      const breath = 0.8 + 0.2 * Math.sin(t * Math.PI * 2 * 1.3 + i);
      image
        .setPosition(feet.x + spot.dx + sway, feet.y - spot.up)
        .setDepth(depth + 0.0001 * (i + 1))
        .setAlpha(spot.alpha * breath * this.veilShown);
    });
  }

  /** Takes all the mist away at once (the hydra went below). */
  clear(): void {
    for (const mist of this.hexes.values()) {
      mist.bank.destroy();
      mist.wisps.forEach((w) => w.image.destroy());
    }
    this.hexes.clear();
    for (const image of this.marsh.values()) image.destroy();
    this.marsh.clear();
    this.veilWisps.forEach((image) => image.destroy());
    this.veilWisps = [];
    this.veilShown = 0;
    this.drawnOnce = false;
  }

  /** How many misty hexes are drawn, and how many wisps (for tests and the debug overlay). */
  count(): { hexes: number; wisps: number; marsh: number } {
    let wisps = 0;
    for (const m of this.hexes.values()) wisps += m.wisps.length;
    return { hexes: this.hexes.size, wisps, marsh: this.marsh.size };
  }
}
