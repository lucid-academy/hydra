// Shapes of the world events (worldEvents.ts, src/data/worldEvents.json): things the world does by itself at the start
// of a turn, by depth level and biome (Piotr 2026-12-30). Kept apart from types.ts so the data files and the scenes
// can name them without pulling in the rest of the run.

import type { Hex } from '../hex';
import type { GroundType, TerrainType } from '../map';
import type { StoryConditions } from './types';

/**
 * What a world event does on the map, at most one per event (it decides where the event happens):
 * rubble: a narrow tunnel in sight fills with rubble (a threshold that is dug through), and Muck is shaken loose;
 * breach: a thin wall in sight gives way, joining two places;
 * flood: low ground by the water goes under for a few turns, and leaves Moisture when it falls back;
 * spores: a puffball bursts, and a cloud of spores hides the ground round it for a few turns;
 * find: something comes to light near her (Muck, Moisture, or remains with Bones);
 * lead: a place to visit appears further off, known at once (an event with choices, events.json shape);
 * echo: the sound of a place she has not found carries to her;
 * reveal: a hall further off becomes known (its sound, or its light);
 * cinderkin: a Cinderkin comes up out of the floor near her;
 * patrol: the Order sends a patrol her way (on the surface and the level with the lair only);
 * mist: on the surface, mist comes up (off the water, or all round her);
 * clearMist: on the surface, the mist round a spot near her is blown away.
 */
export const WORLD_EFFECTS = ['rubble', 'breach', 'flood', 'spores', 'find', 'lead', 'echo', 'reveal', 'cinderkin', 'patrol', 'mist', 'clearMist'] as const;
export type WorldEffectKind = (typeof WORLD_EFFECTS)[number];

/** Things that can come to light (find). */
export const WORLD_FINDS = ['muck', 'moisture', 'remains'] as const;
export type WorldFindKind = (typeof WORLD_FINDS)[number];

export type Span = readonly [number, number];

/** What one world event does: one thing on the map (or none), and small changes to the hydra. */
export interface WorldEventDoes {
  rubble?: { thresholdId: string; within: Span; digs: Span; hurt: number; muck: Span };
  breach?: { within: Span; ground: GroundType };
  flood?: { within: number; turns: number; atLeast: number; most: number; moistureLeft: { count: number; amount: Span } };
  spores?: { within: Span; radius: number; turns: number; seenWithin: number };
  find?: { kind: WorldFindKind; amount: Span; count: Span; within: Span; pool: string | null };
  lead?: { eventId: string; distance: Span };
  echo?: { range: number };
  reveal?: { distance: Span; radius: number };
  cinderkin?: { within: Span };
  patrol?: true;
  mist?: { radius: number; turns: number; fromWater: boolean };
  clearMist?: { within: Span; radius: number };
  /** A condition on the hydra (world.json conditions), for so many turns. */
  condition: { id: string; turns: number } | null;
  fraying: number;
  resonance: number;
  alert: number;
  bodyHp: number;
  loot: { muck: number; moisture: number; bones: number };
}

export interface WorldEventRules {
  id: string;
  name: string;
  /** Where it can happen: depth levels (0 = the surface, 1 = the level with the lair, 2 = the one below...). */
  levels: readonly number[];
  /** Only where she stands in one of these biomes (null: any). */
  biomes: readonly string[] | null;
  weight: number;
  /** Once in a hydra's life. */
  once: boolean;
  /** Not again for this many turns (null: the rhythm's own). */
  cooldownTurns: number | null;
  /** Story conditions (flags, the Alert, heads...). */
  conditions: StoryConditions;
  /** Announced this many turns before it happens, with this line (null: it happens at once). */
  warning: { text: string; turns: number; sound: string | null } | null;
  text: string;
  /** Said instead when it comes down on her (rubble where she stands). */
  hitText: string | null;
  /** Said when what it left wears off (high water falls back, spores settle). */
  endText: string | null;
  /** Said when, by the time it was due, it could no longer happen. */
  fizzleText: string | null;
  /** One of these is said by a head (of that class, or any head). */
  heads: ReadonlyArray<{ classId: string | null; text: string }>;
  sound: string | null;
  /** Its picture (a manifest key), shown full screen when it happens, once the file exists. Only the look. */
  picture: string;
  does: WorldEventDoes;
  /** Which of WORLD_EFFECTS it has, if any (worked out from `does`). */
  effect: WorldEffectKind | null;
}

export interface WorldEventsRules {
  /** The chance at the start of each turn, once at least minTurnsBetween turns have passed since the last one. */
  chancePerTurn: number;
  minTurnsBetween: number;
  /** Nothing in the first turns after she comes onto a level or the surface (and the first turns of a life). */
  quietTurnsOnArrival: number;
  /** The same event not again for this many turns (an event can say its own). */
  cooldownTurns: number;
  events: readonly WorldEventRules[];
}

/** A world event announced and waiting for its turn, with where it will happen (hexes it will touch, or one spot). */
export interface PendingWorldEvent {
  id: string;
  /** The turn it happens on. */
  on: number;
  /** The level it was announced on (whereNow). */
  where: string;
  at: Hex | null;
  hexes: Hex[];
}

/** The world events of a hydra's life: their rhythm so far, and the one announced. Missing in saves from before them. */
export interface WorldEventsState {
  /** Where she was at the last world turn ('0' = the surface, '1', '2'...), and the turn she came there. */
  where: string;
  since: number;
  /** The turn the last world event happened or was announced, and which it was. */
  lastTurn: number;
  lastId: string | null;
  /** The last turn each event happened or was announced. */
  happened: Record<string, number>;
  /** Draws so far: mixed into the random numbers, so two in one turn (the test panel) are not the same. */
  draws: number;
  pending: PendingWorldEvent | null;
}

/** What a world event left on a level for a while: water over low ground, a cloud of spores. Missing when none. */
export type WorldEffectOnLevel =
  | { kind: 'flood'; id: string; until: number; hexes: Array<{ key: string; was: TerrainType }> }
  | { kind: 'spores'; id: string; until: number; at: Hex; radius: number; seenWithin: number };

/** A head's line said with a world event. */
export interface WorldEventLine {
  name: string;
  classId: string;
  text: string;
}
