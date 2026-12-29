// Mist on the surface as a living thing (GAME_DESIGN.md §5.6, Piotr's decision of 2026-12-29): mist sources the hydra
// wakes up there, which hold mist for good, breathe it further every night and, held long enough, sink into a bog (a
// way down); the wind, which pushes loose mist across the land; mist rising off the river at night; and spores
// planted on level -1 that grow into fungal chimneys up to the sky. The Bellows Brothers who dry the sources walk in
// order.ts. Numbers in surface.json (mistSources, bellows, chimneys, mist).

import { HEX_DIRECTIONS, hexAdd, hexKey, hexesInRange, parseHexKey } from '../hex';
import type { Hex } from '../hex';
import type { MapObject, Tile } from '../map';
import { Rng } from '../rng';
import { coverIfMisty, putMist } from './surface';
import type { RunEvent, RunRules, RunState } from './types';
import { isNight, raiseAlert, tileOn } from './world';

type SourceObject = Extract<MapObject, { kind: 'mistSource' }>;

/** The mist source on a surface hex, or null. */
export function sourceAt(state: RunState, at: Hex): SourceObject | null {
  const object = tileOn(state, 'surface', at)?.object;
  return object?.kind === 'mistSource' ? object : null;
}

/** Awake mist sources and bogs (hex key) → how far each breathes its mist now. */
function reaches(state: RunState): Record<string, number> {
  return (state.surface.sourceReach ??= {});
}

function dryings(state: RunState): Record<string, number> {
  return (state.surface.dryings ??= {});
}

/** Can mist from a source lie on this tile (surface.json mistSources.spreadsOver)? */
function spreadsOnto(tile: Tile | undefined, rules: RunRules): boolean {
  return tile !== undefined && rules.surface.mistSources.spreadsOver.includes(tile.terrain);
}

// ---------------------------------------------------------------- waking and drying

/**
 * A mist source wakes (an event's choice, wakeSource): mist lies round it for good, it starts to breathe, the Order
 * hears of it, and after a while sends Bellows Brothers to dry it.
 */
export function wakeSource(state: RunState, at: Hex, rules: RunRules, events: RunEvent[]): void {
  const source = sourceAt(state, at);
  if (!source || source.awake) return;
  const { mistSources, bellows } = rules.surface;
  const key = hexKey(at);
  source.awake = true;
  source.awakeSince = state.turn;
  holdMist(state, at, mistSources.lastingRadius, rules);
  reaches(state)[key] = mistSources.reach.start;
  dryings(state)[key] = state.turn + bellows.afterTurns;
  raiseAlert(state, mistSources.alertWhenWoken, rules);
  breathe(state, at, rules);
  events.push({ type: 'sourceWoken', at, sourceId: source.sourceId });
  coverIfMisty(state, events);
}

/** Mist for good within `radius` of `at` (on ground mist spreads over, and on `at` itself), held by `at`. */
function holdMist(state: RunState, at: Hex, radius: number, rules: RunRules): void {
  const { surface } = state;
  const holder = hexKey(at);
  for (const h of hexesInRange(at, radius)) {
    const k = hexKey(h);
    const tile = surface.map.tiles.get(k);
    if (!tile || surface.lastingMist[k] !== undefined) continue;
    if (k === holder || spreadsOnto(tile, rules)) surface.lastingMist[k] = holder;
  }
}

/**
 * Bellows Brothers have reached an awake source: it sleeps again, and the mist it held fades from now on. Nothing
 * happens to a bog (or anything that is no longer an awake source).
 */
export function drySource(state: RunState, at: Hex, rules: RunRules, events: RunEvent[]): void {
  const source = sourceAt(state, at);
  if (!source?.awake) return;
  const { surface } = state;
  const key = hexKey(at);
  source.awake = false;
  source.awakeSince = null;
  for (const [k, holder] of Object.entries(surface.lastingMist)) {
    if (holder !== key) continue;
    delete surface.lastingMist[k];
    surface.mist[k] = rules.surface.mistSources.breathTurns;
  }
  delete reaches(state)[key];
  delete dryings(state)[key];
  raiseAlert(state, rules.surface.bellows.alert, rules);
  events.push({ type: 'sourceDried', at });
}

// ---------------------------------------------------------------- the world turn

/**
 * The living mist's part of the surface's world turn, after the old mist has faded: the wind drifts what is left,
 * the river breathes at night, awake sources breathe (further after every nightfall), a source held long enough
 * becomes a bog, and spores on level -1 grow into chimneys.
 */
export function livingMistTurn(state: RunState, rules: RunRules, events: RunEvent[], nightfall: boolean): void {
  drift(state, rules);
  riverMist(state, rules);
  const { mistSources } = rules.surface;
  for (const [key, reach] of Object.entries(reaches(state))) {
    const at = parseHexKey(key);
    if (nightfall) reaches(state)[key] = Math.min(mistSources.reach.max, reach + mistSources.reach.growsEachNight);
    breathe(state, at, rules);
    const source = sourceAt(state, at);
    if (source?.awake && source.awakeSince !== null && mistSources.bogAfterTurns !== null && state.turn - source.awakeSince >= mistSources.bogAfterTurns) {
      sinkIntoBog(state, at, events);
    }
  }
  growChimneys(state, rules, events);
}

/** An awake source (or a bog) breathes: mist on the hexes within its reach that mist spreads over. */
function breathe(state: RunState, at: Hex, rules: RunRules): void {
  const reach = reaches(state)[hexKey(at)] ?? 0;
  const hexes = hexesInRange(at, reach).filter((h) => spreadsOnto(state.surface.map.tiles.get(hexKey(h)), rules));
  putMist(state, hexes, rules.surface.mistSources.breathTurns, rules);
}

/** On a windy day the loose mist drifts downwind (mist that never fades stays where it is). */
function drift(state: RunState, rules: RunRules): void {
  const { surface } = state;
  const direction = surface.windDirection ?? null;
  const steps = rules.surface.mist.windDrift;
  if (!surface.windy || direction === null || steps <= 0) return;
  const way = HEX_DIRECTIONS[direction]!;
  const moved: Record<string, number> = {};
  for (const [key, left] of Object.entries(surface.mist)) {
    let to = parseHexKey(key);
    for (let i = 0; i < steps; i++) to = hexAdd(to, way);
    const k = hexKey(to);
    // Blown off the edge of the land, it is gone.
    if (surface.map.tiles.has(k)) moved[k] = Math.max(moved[k] ?? 0, left);
  }
  surface.mist = moved;
}

/** At night mist rises off the river. */
function riverMist(state: RunState, rules: RunRules): void {
  const turns = rules.surface.mist.riverAtNight;
  if (turns <= 0 || !isNight(state.turn, rules)) return;
  const water = [...state.surface.map.tiles.values()].filter((t) => t.terrain === 'water').map((t) => t.hex);
  putMist(state, water, turns, rules);
}

/** Held awake long enough, a source soaks the ground through: a bog, a way down and up that nobody can dry. */
function sinkIntoBog(state: RunState, at: Hex, events: RunEvent[]): void {
  const key = hexKey(at);
  const below = state.map.tiles.get(key);
  // Something already stands below, or there is nothing there: the ground holds (it may give way later).
  if (!below || below.chasm || !(below.object === null || (below.object.kind === 'event' && below.object.done))) return;
  if (below.terrain === 'rock') below.terrain = 'mud';
  below.object = { kind: 'passage', made: 'bog' };
  state.surface.map.tiles.get(key)!.object = { kind: 'passage', made: 'bog' };
  delete dryings(state)[key];
  events.push({ type: 'becameBog', at });
}

// ---------------------------------------------------------------- the wind

/** At dawn: a windy day or a calm one, and which way the wind blows the mist. */
export function rollWind(state: RunState, rules: RunRules, rng: Rng): void {
  const { surface } = state;
  surface.windy = rng.chance(rules.surface.mist.windChance);
  surface.windDirection = surface.windy ? rng.int(0, HEX_DIRECTIONS.length - 1) : null;
}

// ---------------------------------------------------------------- spores and fungal chimneys

export type SporesCheck = { can: true } | { can: false; why: 'notBelow' | 'busy' | 'noRoom' | 'tooMany' | 'moisture' };

function sporeBeds(state: RunState): Tile[] {
  return [...state.map.tiles.values()].filter((t) => t.object?.kind === 'sporeBed');
}

/** Can she plant spores where she stands (on level -1, on open ground with nothing on it)? */
export function canPlantSpores(state: RunState, rules: RunRules, busy: boolean): SporesCheck {
  if (state.hydra.layer !== 'underground') return { can: false, why: 'notBelow' };
  if (busy) return { can: false, why: 'busy' };
  const tile = state.map.tiles.get(hexKey(state.hydra.position));
  if (!tile || tile.object !== null || tile.chasm || rules.terrain[tile.terrain].moveCost === null || tile.region === 'lair') return { can: false, why: 'noRoom' };
  if (sporeBeds(state).length >= rules.surface.chimneys.maxGrowing) return { can: false, why: 'tooMany' };
  if (state.resources.moisture < rules.surface.chimneys.moisture) return { can: false, why: 'moisture' };
  return { can: true };
}

/** Spores into the ground where she stands: in a while a fungal chimney grows up from here. Takes the rest of the turn. */
export function plantSpores(state: RunState, rules: RunRules, busy: boolean): RunEvent[] {
  if (!canPlantSpores(state, rules, busy).can) return [];
  const { chimneys } = rules.surface;
  const tile = state.map.tiles.get(hexKey(state.hydra.position))!;
  state.resources.moisture -= chimneys.moisture;
  state.hydra.movementLeft = 0;
  const turns = chimneys.fasterIn[tile.biome] ?? chimneys.turns;
  tile.object = { kind: 'sporeBed', readyOnTurn: state.turn + turns };
  return [{ type: 'sporesPlanted', at: tile.hex, turns }];
}

/** Spores whose time has come grow up to the surface: a chimney on both maps, with mist round its mouth for good. */
function growChimneys(state: RunState, rules: RunRules, events: RunEvent[]): void {
  for (const bed of sporeBeds(state)) {
    const object = bed.object as Extract<MapObject, { kind: 'sporeBed' }>;
    if (object.readyOnTurn > state.turn) continue;
    const above = state.surface.map.tiles.get(hexKey(bed.hex));
    if (!above || above.object !== null || above.terrain === 'rock') {
      bed.object = null;
      events.push({ type: 'sporesFailed', at: bed.hex });
      continue;
    }
    if (above.terrain === 'water') above.terrain = 'field';
    bed.object = { kind: 'passage', made: 'chimney' };
    above.object = { kind: 'passage', made: 'chimney' };
    state.surface.lastingMist[hexKey(bed.hex)] = 'passage';
    holdMist(state, bed.hex, rules.surface.chimneys.mistRadius, rules);
    // She knows where her chimney comes out, before she has climbed it.
    if (!state.surface.visibility.has(hexKey(bed.hex))) state.surface.visibility.set(hexKey(bed.hex), 'remembered');
    events.push({ type: 'chimneyGrown', at: bed.hex });
  }
}

