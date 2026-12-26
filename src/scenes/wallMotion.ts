// Cinderkin coming through the walls at the edge of sight. The simulation decides when and where
// (sim/turn/breakthroughs.ts) and keeps the holes on the level; this only plays the scene and shows the holes.
// The test URLs ?near=cinderBreakthrough / greatCinderkin play a scene on the next turn that changes nothing.
import type * as Phaser from 'phaser';
import { MAP_FEET_BELOW_HEX_CENTER, MAP_TILE } from '../assets/mapArt';
import { hexKey } from '../sim/hex';
import type { Hex } from '../sim/hex';
import type { LayerMap, Visibility } from '../sim/map';
import { Rng } from '../sim/rng';
import { getContext } from './context';
import { framesOf } from './mapScenery';
import type { Light } from './mapLight';
import { aperture, parts, stem, wallFrame, wallSpot, type Size } from './wallSequence';

type Point = { x: number; y: number };

interface Breach {
  size: Size;
  key: string;
  ms: number;
  picture: Phaser.GameObjects.Image;
  shook: boolean;
  existingTunnel: boolean;
}

export class WallMotion {
  /** Holes shown: the simulation's, and a test preview's. */
  private readonly holes = new Map<string, Size>();
  private readonly pictures = new Map<string, Phaser.GameObjects.Image>();
  private readonly reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  /** Sizes whose line the map toast has said in this scene. */
  private readonly told = new Set<Size>();
  private active?: Breach;
  private preview?: Size;
  private turn: number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly map: LayerMap,
    private readonly sight: Visibility,
    private readonly feet: (h: Hex) => Point,
    private readonly standing: (y: number) => number,
    turn: number,
  ) {
    this.turn = turn;
    const near = getContext(scene).params.near;
    if (near === 'greatCinderkin' || near === 'cinderBreakthrough') this.preview = near === 'greatCinderkin' ? 'great' : 'small';
  }

  /** Shows the holes the simulation keeps on this level (those made before, or while the scene was away). */
  showHoles(holes: Readonly<Record<string, Size>>): void {
    for (const [key, size] of Object.entries(holes)) {
      if (this.holes.has(key) || this.active?.key === key) continue;
      const tile = this.map.tiles.get(key);
      // A great Cinderkin's tunnel is open floor now: the floor itself shows the way through.
      if (!tile || tile.terrain !== 'rock' || !this.ready(size)) continue;
      this.holes.set(key, size);
      this.put(tile.hex, size);
    }
  }

  private ready(size: Size): boolean {
    const { data } = getContext(this.scene);
    return framesOf(this.scene, data, aperture[size]) === 2 &&
      parts.every(part => framesOf(this.scene, data, stem[size] + part) === 6);
  }

  private put(at: Hex, size: Size): Phaser.GameObjects.Image {
    const { x, y } = this.feet(at);
    // The wall block is sorted by the front edge of the hex (mapGround.showBlock).
    const front = y - MAP_FEET_BELOW_HEX_CENTER + MAP_TILE.faceHeight / 2;
    const image = this.scene.add.image(x, front - 1, aperture[size], 1)
      .setOrigin(0.5, 1).setDepth(this.standing(front) + 0.0001);
    this.pictures.set(hexKey(at), image);
    return image;
  }

  sync(turn: number, seed: number, hydra: Hex): void {
    for (const [key, image] of this.pictures) {
      const seen = this.sight.get(key);
      image.setVisible(!!seen).setAlpha(seen === 'visible' ? 1 : 0.53);
    }
    if (turn === this.turn) return;
    this.turn = turn;
    // A test preview only: the scene on a visible wall, the rock stays as it is.
    if (!this.preview || this.active) return;
    const rng = new Rng((seed ^ Math.imul(turn, 0x7d47259b)) >>> 0);
    const at = wallSpot(this.map, this.sight, hydra, this.holes, 1, rng);
    if (at) {
      this.play(at, this.preview);
      this.preview = undefined;
    }
  }

  play(at: Hex, size: Size, existingTunnel = false): void {
    const key = hexKey(at);
    if (!this.sight.has(key) || !this.ready(size)) return;
    this.finish();
    const first = !this.told.has(size);
    this.told.add(size);
    const image = this.pictures.get(key) ?? this.put(at, size);
    this.holes.set(key, size);
    // An actual tunnel already has its own message and map threshold.
    if (!existingTunnel && (first || size === 'great')) {
      this.scene.events.emit('cinderBreakthrough', getContext(this.scene).data.depths.cinderkinBreakthrough[size]);
    }
    this.active = { key, size, picture: image, ms: 0, shook: false, existingTunnel };
    if (this.reduced?.matches) this.finish();
    else image.setTexture(...wallFrame(size, 0));
  }

  private finish(): void {
    const b = this.active;
    if (!b) return;
    if (b.existingTunnel || this.map.tiles.get(b.key)?.terrain !== 'rock') {
      // The threshold has its own persistent open-state art once the visit ends.
      b.picture.destroy();
      this.pictures.delete(b.key);
      this.holes.delete(b.key);
    } else b.picture.setTexture(aperture[b.size], 1);
    this.active = undefined;
  }

  light(): Light | undefined {
    const b = this.active;
    if (!b || !b.picture.visible) return;
    const big = b.size === 'great';
    return { x: b.picture.x, y: b.picture.y - (big ? 16 : 9), radius: big ? 54 : 31, strength: 0.75, color: 0xff691c };
  }

  update(delta: number, token: Point, relight: () => void): Point | undefined {
    const b = this.active;
    if (!b) return;
    b.ms += delta;
    const [key, frame] = wallFrame(b.size, b.ms);
    if (this.reduced?.matches || (key === aperture[b.size] && frame === 1) || (!b.existingTunnel && this.sight.get(b.key) !== 'visible')) {
      this.finish();
      relight();
      return;
    }
    if (b.size === 'great' && !b.shook && b.ms >= 330) {
      this.scene.cameras.main.shake(310, 0.003);
      b.shook = true;
    }
    if (key !== b.picture.texture.key) b.picture.setTexture(key, frame);
    else if (frame !== Number(b.picture.frame.name)) b.picture.setFrame(frame);
    if (key === aperture[b.size]) return;
    const x = b.picture.x - token.x;
    const y = b.picture.y - token.y;
    const length = Math.max(1, Math.hypot(x, y));
    return { x: x / length, y: y / length };
  }
}
