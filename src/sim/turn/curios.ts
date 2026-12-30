// Curios (curios.json): pictures of a biome on the underground map that are more than scenery. Each opens its own
// event the first time the hydra steps on it, then stays on the map marked as visited. Also: which things on the map
// the hydra can still get something from (a soft glow around them) and which she has used up (a mark of her visit).

import { hexDistance, hexKey } from '../hex';
import type { Hex } from '../hex';
import type { HexMap, MapObject, Tile } from '../map';
import { Rng } from '../rng';
import type { RunRules, RunState, UndergroundLevel } from './types';

/** Curios that already stand on a level of this run: a curio is in the run only once. */
export function curiosMade(state: RunState): Set<string> {
  const ids = new Set<string>();
  for (const level of [state as UndergroundLevel, ...Object.values(state.depths.levels)]) {
    for (const tile of level.map.tiles.values()) if (tile.object?.kind === 'curio') ids.add(tile.object.curioId);
  }
  return ids;
}

/**
 * Puts the curios on a map, ring by ring (curios.json placement.perRing): each in a chamber of its own biome, on a free
 * hex (in shallow water or on dry ground, as the curio wants), away from the lair or the stairs the level starts from,
 * and from the other curios. Curios in `skip` (already in the run) and those whose event the hydra has already had
 * stay out. Its own stream of numbers, so nothing else on the map changes.
 */
export function placeCurios(map: HexMap, seed: number, rules: RunRules, skip: ReadonlySet<string>, seenEvents: readonly string[]): Hex[] {
  const rng = new Rng(seed);
  const { placement } = rules.curios;
  const left = rules.curios.curios.filter((c) => !skip.has(c.id) && !seenEvents.includes(c.eventId));
  const placed: Hex[] = [];
  const passable = (t: Tile) => (rules.terrain[t.terrain].moveCost ?? null) !== null;
  const tiles = [...map.tiles.values()];
  // Ring 0 is the lair's swamp; the rings' curios stand in their chambers.
  for (let ring = 0; ring <= map.layout.rings; ring++) {
    const wanted = ring === 0 ? placement.inLair : (placement.perRing[ring - 1] ?? 0);
    const inRing = ring === 0 ? tiles.filter((t) => t.region === 'lair') : map.layout.chambers.filter((c) => c.ring === ring).flatMap((c) => c.hexes.map((h) => map.tiles.get(hexKey(h))));
    const chamberHexes = inRing.filter((t): t is Tile => t !== undefined && t.object === null && (t.region === 'ring' || t.region === 'lair') && t.lane === undefined && passable(t));
    let count = 0;
    // Try the curios in a random order; each one that finds a spot takes it.
    const order = [...left];
    while (count < wanted && order.length > 0) {
      const curio = order.splice(rng.int(0, order.length - 1), 1)[0]!;
      const spots = chamberHexes.filter(
        (t) =>
          t.object === null &&
          t.biome === curio.biome &&
          (t.terrain === 'water') === curio.inWater &&
          hexDistance(t.hex, map.lair) >= placement.minFromLair &&
          placed.every((p) => hexDistance(p, t.hex) >= placement.spacing),
      );
      if (spots.length === 0) continue;
      const tile = rng.pick(spots);
      tile.object = { kind: 'curio', curioId: curio.id, done: false };
      placed.push(tile.hex);
      left.splice(left.indexOf(curio), 1);
      count++;
    }
  }
  return placed;
}

/** How many sites of one map an event that can come again (once: false) is promised to, at most. */
const REPEATS_PER_MAP = 2;

/**
 * Gives every event site left to chance on a map of depth `level` its marker (events.json markers): the kind of event
 * waiting there, drawn by weight among the events that could come on that level and biome and are not yet promised to
 * another site; a site with nothing left to promise is taken off the map. Its own stream of numbers.
 */
export function markEventSites(map: HexMap, level: number, seed: number, rules: RunRules): void {
  const rng = new Rng(seed);
  const random = rules.story.events.filter((e) => !e.byLeadOnly && e.marker && (e.conditions.levels ?? [1]).includes(level));
  const sites = [...map.tiles.values()].filter((t) => t.object?.kind === 'event' && t.object.eventId === null && !t.object.done);
  // Sites in a shuffled order, and each once-only event promised to one site at most (one that can come again, to a
  // few): a kind is shown no more often than it has events to give, so a picture is not left with nothing behind it,
  // and one repeatable event does not fill a whole level.
  for (let i = sites.length - 1; i > 0; i--) {
    const j = rng.int(0, i);
    [sites[i], sites[j]] = [sites[j]!, sites[i]!];
  }
  const promised = new Map<string, number>();
  for (const tile of sites) {
    const could = random.filter((e) => (promised.get(e.id) ?? 0) < (e.once ? 1 : REPEATS_PER_MAP) && (!e.conditions.biomes || e.conditions.biomes.includes(tile.biome)));
    // Nothing left to promise here: no site, rather than a picture with nothing behind it.
    if (could.length === 0) {
      tile.object = null;
      continue;
    }
    const picked = rng.weightedPick(could);
    promised.set(picked.id, (promised.get(picked.id) ?? 0) + 1);
    if (tile.object?.kind === 'event') tile.object.marker = picked.marker!;
  }
}

/**
 * What the hydra can still do with a thing on the map: `open` = it gives something (a soft glow marks it), `spent` =
 * she has used it up (it stays, marked as visited), null = nothing to get (scenery, the Order, ways between maps).
 */
export type Interest = 'open' | 'spent' | null;

export function interestOf(object: MapObject | null, rules: RunRules): Interest {
  if (!object) return null;
  switch (object.kind) {
    case 'curio':
      return object.done ? 'spent' : 'open';
    case 'event':
      return object.done ? null : 'open';
    case 'shrine':
      return object.used ? 'spent' : 'open';
    case 'remains':
      return object.looted ? 'spent' : 'open';
    case 'muck':
    case 'moisture':
    case 'hoard':
      return 'open';
    case 'find':
      return object.looted ? null : 'open';
    case 'settlement':
      // A village, a mill or a watchtower to raid (deeds.json raids); a ruin gives nothing more.
      return object.raided ? null : rules.deeds.raids.settlements[object.settlementId] ? 'open' : null;
    case 'place': {
      if (!object.visited) return 'open';
      // Visited: open while one of its actions can still be done (now or after its wait), else used up.
      const actions = rules.places[object.placeId]?.actions ?? [];
      return actions.some((a) => !(a.once && object.used.includes(a.id))) ? 'open' : 'spent';
    }
    default:
      return null;
  }
}
