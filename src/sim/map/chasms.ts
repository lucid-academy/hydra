// Chasms (GAME_DESIGN.md §5.1, "Kanały pieśni"): the song had to get out somehow, so the underground is cut by
// channels. On the upper levels their mouths are canyons, rifts and cliffs, mostly only to be looked at; on -4 they are
// the land itself. A chasm is carved out of rock that already stands between chambers, so it never changes where one
// can walk (the generator's rules hold as they were); it only lets sight across, and shows what lies below.

import { hexDistance, hexKey, hexNeighbors, HEX_DIRECTIONS, hexAdd } from '../hex';
import type { Hex } from '../hex';
import { Rng } from '../rng';
import { shuffled } from './generator/grid';
import type { HexMap, TerrainTable, Tile } from './types';

export interface ChasmSettings {
  /** How many chasms to carve (fewer when the rock has no room). */
  count: number;
  /** How long each is, in hexes along its line: [shortest, longest]. A shorter one than `shortest` is not kept. */
  length: readonly [number, number];
  /** Chance (0–1) that a hex of a chasm takes a neighbour with it, so the chasm comes out wider. */
  widen: number;
  /** No chasm starts nearer than this to another one. */
  spacing: number;
  /** No chasm hex nearer than this to the middle of the map (the lair, or the stairs one came down by). */
  clearOfMiddle: number;
}

/**
 * Carves chasms into the rock of the rings: each a line wandering through rock that touches open ground, starting
 * from a wall of a chamber. Rock that holds something (a threshold), touches something (stairs leaning on it, a place),
 * or lies in a band or outside the world stays rock. Returns the chasms' hexes. Its own stream of numbers.
 */
export function carveChasms(map: HexMap, seed: number, settings: ChasmSettings, terrain: TerrainTable): Hex[][] {
  if (settings.count <= 0) return [];
  const rng = new Rng(seed);
  const tileAt = (h: Hex): Tile | undefined => map.tiles.get(hexKey(h));
  const open = (t: Tile | undefined): boolean => t !== undefined && terrain[t.terrain].moveCost !== null;
  const carvable = (h: Hex): boolean => {
    const t = tileAt(h);
    if (!t || t.terrain !== 'rock' || t.chasm || t.object !== null || t.region !== 'ring') return false;
    if (hexDistance(h, map.lair) < settings.clearOfMiddle) return false;
    return hexNeighbors(h).every((n) => (tileAt(n)?.object ?? null) === null);
  };

  const starts = shuffled(rng, [...map.tiles.values()]
    .filter((t) => carvable(t.hex) && hexNeighbors(t.hex).some((n) => open(tileAt(n))))
    .map((t) => t.hex)
    .sort((a, b) => hexKey(a).localeCompare(hexKey(b))));

  const chasms: Hex[][] = [];
  const [shortest, longest] = settings.length;
  for (const start of starts) {
    if (chasms.length >= settings.count) break;
    if (!carvable(start)) continue;
    if (chasms.some((c) => c.some((h) => hexDistance(h, start) < settings.spacing))) continue;
    const want = rng.int(shortest, longest);
    const line: Hex[] = [start];
    const taken = new Set([hexKey(start)]);
    let dir = rng.int(0, 5);
    while (line.length < want) {
      const here = line[line.length - 1]!;
      // Mostly straight on, sometimes bending one way or the other.
      const ways = [dir, dir, dir, (dir + 1) % 6, (dir + 5) % 6]
        .map((d) => ({ d, h: hexAdd(here, HEX_DIRECTIONS[d]!) }))
        .filter(({ h }) => !taken.has(hexKey(h)) && carvable(h));
      if (ways.length === 0) break;
      const next = rng.pick(ways);
      dir = next.d;
      line.push(next.h);
      taken.add(hexKey(next.h));
    }
    if (line.length < shortest) continue;
    const hexes = [...line];
    for (const h of line) {
      if (!rng.chance(settings.widen)) continue;
      const side = hexNeighbors(h).filter((n) => !taken.has(hexKey(n)) && carvable(n));
      if (side.length === 0) continue;
      const extra = rng.pick(side);
      hexes.push(extra);
      taken.add(hexKey(extra));
    }
    for (const h of hexes) tileAt(h)!.chasm = true;
    chasms.push(hexes);
  }
  return chasms;
}

/** Does any chasm lie next to this hex? (Its rim.) */
export function onChasmRim(map: HexMap, at: Hex): boolean {
  return hexNeighbors(at).some((n) => map.tiles.get(hexKey(n))?.chasm === true);
}
