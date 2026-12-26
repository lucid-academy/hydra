// The wall animation uses its own random stream, independent of world turns.
import { hexDistance, hexKey, hexNeighbors } from '../sim/hex';
import type { Hex } from '../sim/hex';
import type { LayerMap, Visibility } from '../sim/map';
import type { Rng } from '../sim/rng';

export type Size = 'small' | 'great';
export const parts = ['surface', 'melt', 'dive'] as const;
export const stem = { small: 'map_cinderkin_', great: 'map_cinderkin_great_' };
export const aperture = { small: 'map_cinder_hole_small', great: 'map_cinder_hole_large' };
const speed = { small: 8, great: 6 };

export function wallFrame(size: Size, ms: number): [string, number] {
  const index = Math.floor(ms * speed[size] / 1000);
  if (index >= 18) return [aperture[size], ms >= 18000 / speed[size] + 1300 ? 1 : 0];
  return [stem[size] + parts[Math.floor(index / 6)], index % 6];
}

/** No thresholds or chasms. Prefer a wall with a visible floor below it. */
export function wallSpot(map: LayerMap, sight: Visibility, hydra: Hex, holes: ReadonlyMap<string, Size>, distance: number, rng: Rng): Hex | undefined {
  const walls: Hex[] = [];
  const facing: Hex[] = [];
  for (const [key, state] of sight) {
    if (state !== 'visible' || holes.has(key)) continue;
    const t = map.tiles.get(key);
    if (!t || t.terrain !== 'rock' || t.chasm || t.object || t.region === 'outside' || hexDistance(hydra, t.hex) < distance) continue;
    const open = hexNeighbors(t.hex).filter(n => {
      const tile = map.tiles.get(hexKey(n));
      return tile && tile.terrain !== 'rock' && sight.has(hexKey(n));
    });
    if (open.length) walls.push(t.hex);
    if (open.some(n => n.r > t.hex.r)) facing.push(t.hex);
  }
  return walls.length ? rng.pick(facing.length ? facing : walls) : undefined;
}
