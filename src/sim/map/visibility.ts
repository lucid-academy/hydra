// Visibility = what the player knows about the map (fog of war). Not to be confused with mist.
// A hex missing from the Visibility map is Unexplored.

import { hasLineOfSight, hexKey, hexesInRange } from '../hex';
import type { Hex } from '../hex';
import { tileBlocksSight } from './types';
import type { LayerMap, TerrainTable } from './types';

export type VisibilityState = 'visible' | 'remembered';
export type Visibility = Map<string, VisibilityState>;

/** Keys of hexes seen from `from` within `range`, with rock (but not chasms; and whatever `alsoBlocks` says, e.g. spore clouds) blocking sight. */
export function hexesSeenFrom(map: LayerMap, from: Hex, range: number, terrain: TerrainTable, alsoBlocks?: (h: Hex) => boolean): Set<string> {
  const blocksSight = (h: Hex): boolean => {
    return tileBlocksSight(map.tiles.get(hexKey(h)), terrain) || (alsoBlocks?.(h) ?? false);
  };
  const seen = new Set<string>();
  for (const h of hexesInRange(from, range)) {
    if (map.tiles.has(hexKey(h)) && hasLineOfSight(from, h, blocksSight)) seen.add(hexKey(h));
  }
  return seen;
}

/**
 * Replaces what is currently visible: previously visible hexes become remembered.
 * Returns how many hexes were seen for the first time.
 */
export function updateVisibility(visibility: Visibility, nowVisible: Set<string>): number {
  let discovered = 0;
  for (const [key, state] of visibility) {
    if (state === 'visible' && !nowVisible.has(key)) visibility.set(key, 'remembered');
  }
  for (const key of nowVisible) {
    if (!visibility.has(key)) discovered++;
    visibility.set(key, 'visible');
  }
  return discovered;
}
