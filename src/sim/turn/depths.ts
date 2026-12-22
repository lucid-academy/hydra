// The deeper levels of the underground (GAME_DESIGN.md §5.1, depths.json): -2 to -5, each its own map, reached by
// stairs during a run. A level is made from the run's seed the first time the hydra goes down to it, laid out by the
// same generator as level -1 with that level's biomes; the stairs she came down by stand where the lair would be.

import { hexDistance, hexKey } from '../hex';
import type { Hex } from '../hex';
import { generateUnderground, updateVisibility } from '../map';
import type { HexMap, MapObject, Tile } from '../map';
import { Rng } from '../rng';
import { depthNow, levelOf } from './levels';
import type { DepthLevelRules, DepthsState, RunEvent, RunRules, RunState, UndergroundLevel } from './types';
import { tileHere, visibilityOf } from './world';

/** The deepest level (-5). */
export const DEEPEST_LEVEL = 5;

export function newDepths(): DepthsState {
  return { level: 1, levels: {}, deepest: 1 };
}

export function depthLevelRules(level: number, rules: RunRules): DepthLevelRules | null {
  return rules.depths.levels.find((l) => l.level === level) ?? null;
}

/** The deepest level the run's data describes (stairs down are laid on every level above it). */
export function lowestLevel(rules: RunRules): number {
  return Math.max(1, ...rules.depths.levels.map((l) => l.level));
}

/** A different stream of numbers for every level, so a level never changes the one above it. */
function levelSeed(seed: number, level: number): number {
  return (seed ^ Math.imul(level, 0x9e3779b1)) >>> 0;
}

/** Places (world.json) that already stand on a level of this run: a place is in the world only once. */
function placesMade(state: RunState): Set<string> {
  const ids = new Set<string>();
  for (const level of [state as UndergroundLevel, ...Object.values(state.depths.levels)]) {
    for (const tile of level.map.tiles.values()) if (tile.object?.kind === 'place') ids.add(tile.object.placeId);
  }
  return ids;
}

/** Makes a deeper level: the generator with this level's biomes, then the stairs up (at the landing) and down. */
export function makeLevel(state: RunState, level: number, rules: RunRules): UndergroundLevel {
  const depth = depthLevelRules(level, rules);
  if (!depth) throw new Error(`depths.json has no level -${level}`);
  const gen = rules.generator;
  const made = placesMade(state);
  const map = generateUnderground(
    levelSeed(state.seed, level),
    {
      ...gen,
      lairBiome: gen.biomes[depth.landingBiome]!,
      rings: gen.rings.map((ring, k) => ({
        ...ring,
        mainBiomes: depth.rings[k]!.mainBiomes,
        patchBiomes: depth.rings[k]!.patchBiomes,
        encounterTier: ring.encounterTier + depth.encounterTierBonus,
      })),
      // No rare places down here yet, and no place twice in one world (TODO(design): places of the deep).
      places: gen.places.filter((p) => p.type !== 'rare' && !made.has(p.id)),
      maxRarePlaces: 0,
      modifiers: [],
      placesSeen: [],
    },
    rules.terrain,
  );
  // The Passages lead to the surface, which lies only over level -1.
  for (const tile of map.tiles.values()) if (tile.object?.kind === 'passage') tile.object = null;
  map.tiles.get(hexKey(map.lair))!.object = { kind: 'stairs', down: false };
  if (level < lowestLevel(rules)) layStairsDown(map, levelSeed(state.seed, level) ^ 0x57a125, rules);
  return { map, visibility: new Map(), echoes: [], draughtsFelt: [], hotUntil: {} };
}

/**
 * The stairs down on a level: in an empty chamber of ring `stairsDownRing`, as far from the level's middle as the
 * chambers allow (among the farther half, picked at random). Its own stream of numbers.
 */
export function layStairsDown(map: HexMap, seed: number, rules: RunRules): Hex | null {
  const rng = new Rng(seed);
  const ring = Math.min(rules.depths.stairsDownRing, map.layout.rings);
  const open = (t: Tile | undefined): t is Tile => t !== undefined && t.object === null && t.region === 'ring' && (rules.terrain[t.terrain].moveCost ?? null) !== null && t.terrain !== 'water';
  const spots = map.layout.chambers
    .filter((c) => c.ring === ring && !c.patch)
    .flatMap((c) => c.hexes.map((h) => map.tiles.get(hexKey(h))).filter(open))
    .sort((a, b) => hexDistance(b.hex, map.lair) - hexDistance(a.hex, map.lair));
  if (spots.length === 0) return null;
  const tile = rng.pick(spots.slice(0, Math.max(1, Math.ceil(spots.length / 2))));
  tile.object = { kind: 'stairs', down: true };
  return tile.hex;
}

/** Where the stairs of one kind stand on a map. */
function stairsOn(map: HexMap, down: boolean): Hex | null {
  for (const tile of map.tiles.values()) if (tile.object?.kind === 'stairs' && tile.object.down === down) return tile.hex;
  return null;
}

type StairsObject = Extract<MapObject, { kind: 'stairs' }>;

export type StairsCheck = { can: true } | { can: false; why: 'notOnStairs' | 'noMovement' | 'sealed' };

/** The stairs the hydra stands on, or null. */
function stairsHere(state: RunState): StairsObject | null {
  if (state.hydra.layer === 'surface') return null;
  const object = tileHere(state, state.hydra.position)?.object;
  return object?.kind === 'stairs' ? object : null;
}

/**
 * Is the way down to `level` open? Down to -2 only once a Great Burning is survived (a new act); deeper, by what
 * depths.json says (TODO(design): keys from quests on the level above).
 */
export function levelOpen(state: RunState, level: number, rules: RunRules): boolean {
  const depth = depthLevelRules(level, rules);
  if (!depth) return false;
  return depth.opensWith === 'always' || state.order.act >= 2;
}

/** Can she go up or down the stairs she stands on? */
export function canUseStairs(state: RunState, rules: RunRules): StairsCheck {
  const stairs = stairsHere(state);
  if (state.over || !stairs) return { can: false, why: 'notOnStairs' };
  if (stairs.down && !levelOpen(state, depthNow(state) + 1, rules)) return { can: false, why: 'sealed' };
  if (state.hydra.movementLeft < rules.depths.stairsMovement) return { can: false, why: 'noMovement' };
  return { can: true };
}

/**
 * Down (or up) the stairs she stands on. Going down, she comes out at the stairs up of the level below, which is made
 * now if she has never been there; going up, at the stairs down of the level above. Returns the events; the caller
 * (run.ts) then lets her look around.
 */
export function takeStairs(state: RunState, rules: RunRules): RunEvent[] {
  if (!canUseStairs(state, rules).can) return [];
  const { hydra, depths } = state;
  const down = stairsHere(state)!.down;
  const to = depthNow(state) + (down ? 1 : -1);
  state.pendingPlace = null;
  hydra.movementLeft -= rules.depths.stairsMovement;
  // What she saw on the level she leaves, she now only remembers.
  updateVisibility(visibilityOf(state), new Set());
  if (to <= 1) {
    hydra.layer = 'underground';
  } else {
    depths.levels[String(to)] ??= makeLevel(state, to, rules);
    hydra.layer = 'deep';
    depths.level = to;
    depths.deepest = Math.max(depths.deepest, to);
  }
  const map = levelOf(state).map;
  hydra.position = (down ? map.lair : stairsOn(map, true)) ?? map.lair;
  return [{ type: 'climbed', layer: hydra.layer, at: hydra.position, level: to, down }];
}
