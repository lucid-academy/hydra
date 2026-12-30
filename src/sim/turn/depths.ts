// The deeper levels of the underground (GAME_DESIGN.md §5.1, depths.json): -2 to -6, each its own map, reached by
// stairs during a run. A level is made from the run's seed the first time the hydra goes down to it, laid out by the
// same generator as level -1 with that level's biomes; the stairs she came down by stand against the rock near where
// the lair would be.

import { hex, hexDistance, hexKey, hexNeighbors } from '../hex';
import type { Hex } from '../hex';
import { carveChasms, generateUnderground, updateVisibility } from '../map';
import type { HexMap, MapObject, Tile } from '../map';
import { Rng } from '../rng';
import { curiosMade, markEventSites, placeCurios } from './curios';
import { depthNow, levelOf } from './levels';
import { placeQuestSitesOnNewMap } from './quests';
import type { LevelChasmRules, DepthLevelRules, DepthSite, DepthsState, RunEvent, RunRules, RunState, UndergroundLevel } from './types';
import { tileHere, visibilityOf } from './world';
import { wormsArrive } from './worms';

/** The deepest level (-7). */
export const DEEPEST_LEVEL = 7;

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
      ...(depth.cityPlans.length > 0 ? { city: new Rng(levelSeed(state.seed, level) ^ 0xc17).pick(depth.cityPlans) } : {}),
    },
    rules.terrain,
  );
  // The Passages lead to the surface, which lies only over level -1. The Order comes only as far down as the
  // cultists' workings (Piotr, 2026-12-30): there a share of its groups stays (orderEncounters), deeper none, and a
  // hoard keeps no guard. Deeper still, only its lost patrols and refuges, as events (depths.json sites).
  const keep = new Rng(levelSeed(state.seed, level) ^ 0x0d3e);
  for (const tile of map.tiles.values()) {
    if (tile.object?.kind === 'passage') tile.object = null;
    else if (tile.object?.kind === 'encounter' && !keep.chance(depth.orderEncounters)) tile.object = null;
  }
  // The stairs up stand against the rock by the landing, not in the middle of it (Piotr, 2026-12-23).
  const landing = map.tiles.get(hexKey(map.lair))!;
  if (landing.object?.kind === 'lair') landing.object = null;
  map.tiles.get(hexKey(stairsUpSpot(map, rules)))!.object = { kind: 'stairs', down: false };
  if (level < lowestLevel(rules)) layStairsDown(map, levelSeed(state.seed, level) ^ 0x57a125, rules);
  placeSites(map, depth.sites, levelSeed(state.seed, level) ^ 0x5173, rules);
  // The quest chains' sites on this level (GAME_DESIGN.md §10, §9.4): an open step's always, where chains begin.
  const visibility: UndergroundLevel['visibility'] = new Map();
  placeQuestSitesOnNewMap(state, rules, level, map, visibility);
  if (depth.randomEventSites !== null) thinEventSites(map, depth.randomEventSites, levelSeed(state.seed, level) ^ 0x7e1);
  placeCurios(map, levelSeed(state.seed, level) ^ 0xc0710, rules, curiosMade(state), state.story.seen);
  markEventSites(map, level, levelSeed(state.seed, level) ^ 0x3a7c, rules);
  carveLevelChasms(map, level, levelSeed(state.seed, level) ^ 0xc4a5, rules);
  return { map, visibility, echoes: [], draughtsFelt: [], hotUntil: {} };
}

/** The chasm rules of a level (1 = level -1), or null when it has none. */
export function chasmRules(level: number, rules: RunRules): LevelChasmRules | null {
  return rules.depths.chasms.find((c) => c.level === level) ?? null;
}

/** Carves a level's chasms (depths.json chasms) into its map, last of all: rock that something leans on stays rock. */
export function carveLevelChasms(map: HexMap, level: number, seed: number, rules: RunRules): void {
  const settings = chasmRules(level, rules);
  if (settings) carveChasms(map, seed >>> 0, settings, rules.terrain);
}

/** Rock right behind a hex (up the screen), for things that should lean on a wall. */
function rockBehind(map: HexMap, h: Hex): boolean {
  return [hex(h.q, h.r - 1), hex(h.q + 1, h.r - 1)].some((b) => (map.tiles.get(hexKey(b))?.terrain ?? 'rock') === 'rock');
}

/** How far from the landing the stairs up may stand, to reach a wall. */
const STAIRS_UP_REACH = 4;

/**
 * Where the stairs up stand on a deeper level: the free dry hex nearest the landing (the generator's lair) with rock
 * behind it, else the landing itself.
 */
function stairsUpSpot(map: HexMap, rules: RunRules): Hex {
  const spots = [...map.tiles.values()]
    .filter((t) => hexDistance(t.hex, map.lair) <= STAIRS_UP_REACH && t.object === null && t.terrain !== 'water' && (rules.terrain[t.terrain].moveCost ?? null) !== null)
    .filter((t) => rockBehind(map, t.hex))
    .sort((a, b) => hexDistance(a.hex, map.lair) - hexDistance(b.hex, map.lair) || hexKey(a.hex).localeCompare(hexKey(b.hex)));
  return spots[0]?.hex ?? map.lair;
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
  // Against the back wall of the chamber where it can, so the stairs lean on rock instead of hanging in the open.
  const byWall = spots.filter((t) => rockBehind(map, t.hex));
  if (byWall.length > 0) {
    const tile = rng.pick(byWall.slice(0, Math.max(1, Math.ceil(byWall.length / 2))));
    tile.object = { kind: 'stairs', down: true };
    return tile.hex;
  }
  const tile = rng.pick(spots.slice(0, Math.max(1, Math.ceil(spots.length / 2))));
  tile.object = { kind: 'stairs', down: true };
  return tile.hex;
}

/**
 * Events put on a map by name (depths.json sites): each on `count` of the waiting event sites of its rings, or, when
 * those run out, on a free hex of the rings. A rare one (chance below 1) comes on that share of the maps only.
 * Its own stream of numbers.
 */
export function placeSites(map: HexMap, sites: readonly DepthSite[], seed: number, rules: RunRules): void {
  const rng = new Rng(seed);
  const passable = (t: Tile) => t.region === 'ring' && (rules.terrain[t.terrain].moveCost ?? null) !== null && t.terrain !== 'water';
  for (const site of sites) {
    if (site.chance < 1 && !rng.chance(site.chance)) continue;
    for (let n = 0; n < site.count; n++) {
      const inRings = [...map.tiles.values()].filter((t) => site.rings.includes(t.ring) && passable(t));
      const waiting = inRings.filter((t) => t.object?.kind === 'event' && t.object.eventId === null && !t.object.done);
      const free = inRings.filter((t) => t.object === null && hexDistance(t.hex, map.lair) > 3);
      const pool = waiting.length > 0 ? waiting : free;
      if (pool.length === 0) break;
      rng.pick(pool).object = { kind: 'event', eventId: site.eventId, done: false };
    }
  }
}

/** Keeps only `keep` of the event sites left to chance, picked at random; the others go. */
function thinEventSites(map: HexMap, keep: number, seed: number): void {
  const rng = new Rng(seed);
  const open = [...map.tiles.values()].filter((t) => t.object?.kind === 'event' && t.object.eventId === null);
  while (open.length > keep) open.splice(rng.int(0, open.length - 1), 1)[0]!.object = null;
}

/**
 * A Cinderkin shaft next to `at` (or on it, when no neighbour is free): stairs down that no seal stops. Null on the
 * deepest level, or when there is nowhere to open it.
 */
export function openShaft(state: RunState, rules: RunRules, at: Hex): Hex | null {
  if (depthNow(state) >= lowestLevel(rules) || state.hydra.layer === 'surface') return null;
  const map = levelOf(state).map;
  const spots = [...hexNeighbors(at), at].map((h) => map.tiles.get(hexKey(h))).filter((t): t is Tile => t !== undefined && (rules.terrain[t.terrain].moveCost ?? null) !== null);
  const spot = spots.find((t) => t.object === null) ?? spots.find((t) => t.object?.kind === 'event' && t.object.done) ?? map.tiles.get(hexKey(at));
  if (!spot) return null;
  spot.object = { kind: 'stairs', down: true, shaft: true };
  const visibility = visibilityOf(state);
  if (!visibility.has(hexKey(spot.hex))) visibility.set(hexKey(spot.hex), 'remembered');
  return spot.hex;
}

/** Where the stairs of one kind stand on a map (the real stairs before a Cinderkin shaft). */
function stairsOn(map: HexMap, down: boolean): Hex | null {
  let shaft: Hex | null = null;
  for (const tile of map.tiles.values()) {
    if (tile.object?.kind !== 'stairs' || tile.object.down !== down) continue;
    if (!tile.object.shaft) return tile.hex;
    shaft ??= tile.hex;
  }
  return shaft;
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
 * Is the way down to `level` open? By what depths.json says: always, once a Great Burning is survived (a new act),
 * or once a story flag is set (a key from a quest on the level above).
 */
export function levelOpen(state: RunState, level: number, rules: RunRules): boolean {
  const depth = depthLevelRules(level, rules);
  if (!depth) return false;
  if (depth.opensWith === 'always') return true;
  if (depth.opensWith === 'flag') return depth.opensWithFlag !== null && state.story.flags.includes(depth.opensWithFlag);
  return state.order.act >= 2;
}

/** Can she go up or down the stairs she stands on? */
export function canUseStairs(state: RunState, rules: RunRules): StairsCheck {
  const stairs = stairsHere(state);
  if (state.over || !stairs) return { can: false, why: 'notOnStairs' };
  if (stairs.down && !stairs.shaft && !levelOpen(state, depthNow(state) + 1, rules)) return { can: false, why: 'sealed' };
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
  hydra.position = stairsOn(map, !down) ?? map.lair;
  wormsArrive(state, rules);
  return [{ type: 'climbed', layer: hydra.layer, at: hydra.position, level: to, down }];
}

/**
 * Testing only (the menu's test row and ?depth=N): the hydra is put on depth level `level` (0 = the surface, 1 = level -1 with the
 * lair), at its landing (the lair on -1, the stairs up below), with every level above made on the way. Returns a
 * `climbed` event so the map redraws as after real stairs, or nothing while a battle, a shrine or an event waits.
 */
export function jumpToLevelForTest(state: RunState, level: number, rules: RunRules): RunEvent[] {
  if (state.over || state.pendingBattle !== null || state.pendingShrine !== null || state.pendingEvent !== null) return [];
  const to = Math.max(0, Math.min(level, lowestLevel(rules)));
  const from = state.hydra.layer === 'surface' ? 0 : depthNow(state);
  state.pendingPlace = null;
  updateVisibility(visibilityOf(state), new Set());
  const { hydra, depths } = state;
  // Level 0 is the surface (Piotr 2026-12-29): she comes up on the first Passage, as if she had climbed it.
  if (to === 0) {
    const passage = state.surface.map.passages[0];
    if (!passage) return [];
    hydra.layer = 'surface';
    hydra.position = passage;
    state.surface.nextPatrolTurn ??= state.turn + rules.surface.order.patrols.firstOnTurn;
    return [{ type: 'climbed', layer: 'surface', at: passage, level: 0, down: false }];
  }
  if (to <= 1) {
    hydra.layer = 'underground';
  } else {
    for (let l = 2; l <= to; l++) depths.levels[String(l)] ??= makeLevel(state, l, rules);
    hydra.layer = 'deep';
    depths.level = to;
    depths.deepest = Math.max(depths.deepest, to);
  }
  const landing = levelOf(state).map;
  hydra.position = to <= 1 ? landing.lair : (stairsOn(landing, false) ?? landing.lair);
  wormsArrive(state, rules);
  return [{ type: 'climbed', layer: hydra.layer, at: hydra.position, level: to, down: to >= from }];
}

