// Cinderkin at the edge of sight. A separate seed keeps the scenery independent
// of simulation rolls. Only the existing tunnelBored event opens a real passage.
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
const marks = new WeakMap<LayerMap, Map<string, Size>>();

interface Breach {
  size: Size;
  key: string;
  ms: number;
  picture: Phaser.GameObjects.Image;
  shook: boolean;
  existingTunnel: boolean;
}

export class WallMotion {
  private readonly holes: Map<string, Size>;
  private readonly pictures = new Map<string, Phaser.GameObjects.Image>();
  private readonly reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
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
    this.holes = marks.get(map) ?? new Map();
    marks.set(map, this.holes);
    const near = getContext(scene).params.near;
    if (near === 'greatCinderkin' || near === 'cinderBreakthrough') this.preview = near === 'greatCinderkin' ? 'great' : 'small';
    for (const [key, size] of this.holes) {
      const tile = map.tiles.get(key);
      if (tile && this.ready(size)) this.put(tile.hex, size);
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

  sync(turn: number, seed: number, depth: number, hydra: Hex): void {
    for (const [key, image] of this.pictures) {
      const seen = this.sight.get(key);
      image.setVisible(!!seen).setAlpha(seen === 'visible' ? 1 : 0.53);
    }
    if (turn === this.turn) return;
    this.turn = turn;
    const { cinderkin, cinderkinBreakthrough: rule } = getContext(this.scene).data.depths;
    if (!cinderkin.levels.some(l => l.level === depth) || this.active) return;
    const rng = new Rng((seed ^ Math.imul(turn, 0x7d47259b) ^ Math.imul(depth, 0x112dc79b)) >>> 0);
    if (!this.preview && !rng.chance(rule.chancePerTurn)) return;
    const at = wallSpot(this.map, this.sight, hydra, this.holes, rule.minDistance, rng)
      ?? (this.preview && wallSpot(this.map, this.sight, hydra, this.holes, 1, rng));
    if (at) {
      this.play(at, this.preview ?? 'small');
      this.preview = undefined;
    }
  }

  play(at: Hex, size: Size, existingTunnel = false): void {
    const key = hexKey(at);
    if (!this.sight.has(key) || !this.ready(size)) return;
    this.finish();
    const first = !Array.from(this.holes.values()).includes(size);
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
    if (b.existingTunnel) {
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
