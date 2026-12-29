// The buildings of the Hushed city (GAME_DESIGN.md §5.1, depths.json levels[].city.buildings): in the city the rock
// between the streets is not rock but blocks of houses, so each block gets a building standing on its front edge,
// as wide as the block. The biggest blocks get the grand buildings (organs, towers), seen from afar even before
// the hydra has been there (`far`). Plain TypeScript, no Phaser, so it can be tested.

import { hexKey, hexNeighbors } from '../sim/hex';
import type { Hex } from '../sim/hex';
import type { Tile } from '../sim/map';
import { Rng } from '../sim/rng';

export interface CityBuildingImages {
  /** Pictures for blocks of at least `minHexes` hexes, by size class: the first class a block fits wins. */
  classes: ReadonlyArray<{ minHexes: number; images: readonly string[]; far: boolean; spacing: number; scale: number; maxScale: number }>;
}

export interface CityBuilding {
  /** The front hex of its block, where it stands. */
  hex: Hex;
  /** Every hex of its block. */
  block: Hex[];
  image: string;
  /** Feet offset from the front hex's middle, and size against the picture's own. */
  dx: number;
  scale: number;
  flip: boolean;
  /** Seen from afar: drawn as a dark outline even where the hydra has not been. */
  far: boolean;
}

/**
 * One building per block of the city's rock (rock tiles inside the rings, not the walls between them).
 * `pixel` places a hex on the map; `widthOf` is a picture's own width in the same units.
 */
export function planCityBuildings(
  tiles: ReadonlyMap<string, Tile>,
  seed: number,
  images: CityBuildingImages,
  pixel: (h: Hex) => { x: number; y: number },
  widthOf: (image: string) => number,
): CityBuilding[] {
  const rng = new Rng((seed ^ 0xc17b10c) >>> 0);
  const isBlock = (t: Tile | undefined): t is Tile => t !== undefined && t.terrain === 'rock' && t.region === 'ring';
  const seen = new Set<string>();
  const blocks: Hex[][] = [];
  for (const tile of tiles.values()) {
    const key = hexKey(tile.hex);
    if (!isBlock(tile) || seen.has(key)) continue;
    const block = [tile.hex];
    seen.add(key);
    for (let head = 0; head < block.length; head++) {
      for (const n of hexNeighbors(block[head]!)) {
        const k = hexKey(n);
        if (!seen.has(k) && isBlock(tiles.get(k))) {
          seen.add(k);
          block.push(n);
        }
      }
    }
    blocks.push(block);
  }
  // Biggest first, so the grand buildings get the room they need.
  blocks.sort((a, b) => b.length - a.length || hexKey(a[0]!).localeCompare(hexKey(b[0]!)));
  const placed: CityBuilding[] = [];
  for (const block of blocks) {
    const points = block.map(pixel);
    const left = Math.min(...points.map((p) => p.x));
    const right = Math.max(...points.map((p) => p.x));
    const middle = (left + right) / 2;
    // It stands on the block's front row, at the hex nearest the middle.
    const frontY = Math.max(...points.map((p) => p.y));
    const front = block.map((h, i) => ({ h, p: points[i]! })).filter(({ p }) => p.y === frontY).sort((a, b) => Math.abs(a.p.x - middle) - Math.abs(b.p.x - middle))[0]!;
    for (const kind of images.classes) {
      if (block.length < kind.minHexes || kind.images.length === 0) continue;
      const near = placed.some((b) => b.far === kind.far && kind.far && Math.hypot(pixel(b.hex).x - front.p.x, pixel(b.hex).y - front.p.y) < kind.spacing);
      if (near) continue;
      const image = rng.pick(kind.images);
      // As wide as the block (one hex column more than its centres span), never wider.
      const width = right - left + (pixel({ q: 1, r: 0 }).x - pixel({ q: 0, r: 0 }).x);
      placed.push({ hex: front.h, block, image, dx: middle - front.p.x, scale: Math.min(kind.maxScale, (width / widthOf(image)) * kind.scale), flip: rng.chance(0.5), far: kind.far });
      break;
    }
  }
  return placed;
}
