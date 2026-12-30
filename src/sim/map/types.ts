import type { Hex } from '../hex';

/** Underground ground (water, mud, roots, salt), rock, and the surface's own ground (field, forest, hill). Water is both. */
export const TERRAIN_TYPES = ['water', 'mud', 'roots', 'salt', 'rock', 'field', 'forest', 'hill'] as const;
export type TerrainType = (typeof TERRAIN_TYPES)[number];
export type GroundType = Exclude<TerrainType, 'rock'>;

export interface TerrainRules {
  /** Movement points to enter this hex; null = impassable. */
  moveCost: number | null;
  blocksSight: boolean;
}

export type TerrainTable = Readonly<Record<TerrainType, TerrainRules>>;

/** Resources a find gives. */
export type Loot = Readonly<Partial<Record<'muck' | 'moisture' | 'bones', number>>>;

/** A Threshold is hidden (looks like rock), closed (seen, but rock until opened) or open (a way through). */
export type ThresholdState = 'hidden' | 'closed' | 'open';

export type MapObject =
  | { kind: 'lair' }
  | { kind: 'encounter'; groupId: string; tier: number }
  /** A Muck deposit; rich = a Rich Deposit at the end of a dead end. */
  | { kind: 'muck'; amount: number; rich: boolean }
  /** A Moisture source; rich = a Rich Deposit at the end of a dead end. */
  | { kind: 'moisture'; amount: number; rich: boolean }
  /**
   * A shrine of the Great Serpent, offering one blessing (shrines.json) until it is accepted. A marking shrine offers a
   * mark instead: `mark`, a mutation (mutations.json) for the hydra and her heiresses.
   */
  | { kind: 'shrine'; blessingId: string; used: boolean; mark?: string }
  /** A way between the underground and the surface: on both maps, at the same hex (GAME_DESIGN.md §5.1). */
  | {
      kind: 'passage';
      /** Not there from the start: a bog that a mist source held long enough became, or a fungal chimney grown from spores. */
      made?: 'bog' | 'chimney';
    }
  /**
   * A crossing between two rings, on a hex of the rock band between them (thresholds in world.json).
   * The hex is rock until the threshold opens; then its ground is `floor`.
   * border: 1 = between rings 1 and 2, 2 = between rings 2 and 3.
   */
  | { kind: 'threshold'; thresholdId: string; state: ThresholdState; border: number; floor: GroundType; dug: number; digsNeeded: number }
  /** Remains at the end of a dead end: a little loot, and one line (world.json remains, `pool` and `line`) about who died here. */
  | { kind: 'remains'; pool: string; line: number; loot: Loot; looted: boolean }
  /** Resources piled at the end of a dead end, with an encounter guarding the way in. */
  | { kind: 'hoard'; loot: Loot }
  /**
   * A landmark, a location or a rare place (world.json).
   * visited: the hydra has been here. used: actions done that can be done only once.
   * readyOnTurn: turn when an action with a wait between uses can be done again.
   * carryPath: for a current, the hexes it carries the hydra along (the last one is where it lets go).
   */
  | { kind: 'place'; placeId: string; visited: boolean; used: string[]; readyOnTurn: Record<string, number>; carryPath: Hex[] | null }
  /** Something happens here (an event, GAME_DESIGN.md §10): which one is decided when the hydra arrives. */
  | {
      kind: 'event';
      eventId: string | null;
      done: boolean;
      /** For a site left to chance: the kind of event waiting there (events.json markers), shown on the map. */
      marker?: string;
      /** Unfinished: choices she could not take yet (a head, a cost...) in the scene at waitingPath. Coming back offers them. */
      waiting?: number[];
      /** Unfinished in a later scene: the choices that led there (coming back opens that scene, nothing paid twice). */
      waitingPath?: Array<{ choice: number; success: boolean }>;
    }
  /**
   * A curio (curios.json): one of a biome's pictures that is more than scenery, a helmet or an urn the hydra can look
   * into. Stepping on it opens its event; done = she has, and it stays on the map, marked as visited.
   */
  | { kind: 'curio'; curioId: string; done: boolean; /** Unfinished, as an event site's. */ waiting?: number[]; waitingPath?: Array<{ choice: number; success: boolean }> }
  /**
   * A Flame Shrine on the surface (GAME_DESIGN.md §5.7): while it burns, its guard (an encounter group, and the group's
   * tier) stands on it, and walking onto it is a battle. Put out, it holds nothing.
   */
  | { kind: 'flameShrine'; burning: boolean; groupId: string; tier: number }
  /** The castle with the cathedral of the Eternal Flame (shut until the last assault, M7). */
  | { kind: 'castle' }
  /**
   * A village, a mill, a watchtower or a camp of the Order (surface.json settlements). Camps send the Order out.
   * raided (GAME_DESIGN.md §5.6, deeds.json raids): what the hydra did to it; missing while it stands untouched.
   * scorched: it fell in a rampage, and the fields round it burned (deeds.json raids.streak scorchFrom).
   */
  | { kind: 'settlement'; settlementId: string; raided?: RaidMark; scorched?: true }
  /**
   * A mist source on the surface (surface.json mistSources): a pond, a mill dam, a well... Stepping on one asleep opens
   * its event; a choice there wakes it, and from then on mist lies round it for good and spreads at night, until the
   * Order dries it. awakeSince: the world turn it woke (held long enough, it becomes a bog), or null while asleep.
   */
  | { kind: 'mistSource'; sourceId: string; awake: boolean; awakeSince: number | null }
  /** Spores planted on level -1 (surface.json chimneys): on `readyOnTurn` a fungal chimney grows up to the surface here. */
  | { kind: 'sporeBed'; readyOnTurn: number }
  /** Something lying on the surface (surface.json finds): picked up by walking over it. */
  | { kind: 'find'; findId: string; looted: boolean }
  /**
   * Stairs between two depth levels of the underground (GAME_DESIGN.md §5.1, depths.json): `down` leads one level
   * deeper, otherwise one level up (where the hydra came down).
   */
  | { kind: 'stairs'; down: boolean; /** A Cinderkin shaft: goes down even where the stairs are sealed. */ shaft?: boolean };

export type ObjectKind = MapObject['kind'];

/**
 * What a raid left of a settlement (deeds.json raids): trampled and drowned are ruins for good (drowned with mist that
 * never fades round it), emptied = the people ran and the houses stand empty, spared = she let it be, for good.
 */
export const RAID_MARKS = ['trampled', 'drowned', 'emptied', 'spared'] as const;
export type RaidMark = (typeof RAID_MARKS)[number];

/** Which part of the underground a hex lies in, or the surface. */
export type Region = 'lair' | 'ring' | 'band' | 'outside' | 'surface';

/**
 * The maps of the world (GAME_DESIGN.md §5.1): the underground (depth level -1, with the lair), the surface above it,
 * joined by the Passages, and the deeper levels (-2 to -5) below, joined by stairs. `deep` is whichever deeper level
 * the hydra is on (RunState.depths.level).
 */
export type Layer = 'underground' | 'surface' | 'deep';

export interface Tile {
  readonly hex: Hex;
  /** Which biome (from biomes.json) this hex belongs to. */
  readonly biome: string;
  /**
   * 0 = the lair's swamp, 1–3 = the rings. A band of rock counts to the ring inside it, the rock outside the world to the
   * last ring. 0 on the surface.
   */
  readonly ring: number;
  readonly region: Region;
  terrain: TerrainType;
  object: MapObject | null;
  /**
   * A fast lane on this hex (GAME_DESIGN.md §5.2): a current flowing towards neighbour `flow<d>` (d indexes
   * HEX_DIRECTIONS), or an old corridor. Most hexes have none.
   */
  lane?: Lane;
  /**
   * A chasm (GAME_DESIGN.md §5.1, the song channels' mouths): rock that is not there. Nothing walks over it, but sight
   * goes across it, and from its rim one sees something of the level below. Only rock hexes are chasms.
   */
  chasm?: true;
}

/** Can sight pass this tile? Rock blocks it, but not a chasm, which is rock that is not there. */
export function tileBlocksSight(tile: Tile | undefined, terrain: TerrainTable): boolean {
  return !tile || (terrain[tile.terrain].blocksSight && tile.chasm !== true);
}

export type Lane = 'corridor' | `flow${0 | 1 | 2 | 3 | 4 | 5}`;

/** The direction a current flows on a hex (index into HEX_DIRECTIONS), or null when it has none. */
export function laneFlow(tile: Tile | undefined): number | null {
  const lane = tile?.lane;
  return lane !== undefined && lane.startsWith('flow') ? Number(lane.slice(4)) : null;
}

/** A cave chamber, as the generator made it. */
export interface Chamber {
  readonly ring: number;
  readonly biome: string;
  /** In another ring's biome: a patch, which always holds one thing from its biome. */
  readonly patch: boolean;
  readonly hexes: readonly Hex[];
  /** Corridors leading out. A chamber with one way out is a dead end too, so it always holds something. */
  readonly exits: number;
}

/** A dead end: a side passage (spur) ending in a small pocket, where exactly one thing lies (`content`). */
export interface DeadEnd {
  readonly ring: number;
  readonly spur: readonly Hex[];
  readonly pocket: readonly Hex[];
  /** Where its one thing is: in the pocket, or for a Draught Crack the crack itself, next to the pocket. */
  readonly content: Hex;
}

/** Something the hydra can hear before it sees it (an echo): a place, or a chamber of another biome. */
export interface EchoSource {
  readonly at: Hex;
  readonly placeId: string | null;
  readonly biome: string;
}

/** How this world was built: for the rules that check it, and for hints on the map. */
export interface WorldLayout {
  readonly rings: number;
  /** Run modifiers that shaped this world (world.json runModifiers). */
  readonly modifiers: readonly string[];
  /** Rare places this world has (world.json places). */
  readonly rarePlaces: readonly string[];
  /** Middle of the rings, which can sit off the lair (flat coordinates: neighbouring hexes 1 apart, the lair at 0, 0). */
  readonly ringCenter: { readonly x: number; readonly y: number };
  readonly chambers: readonly Chamber[];
  readonly deadEnds: readonly DeadEnd[];
  readonly echoSources: readonly EchoSource[];
  /** The top of the Old Workings shaft, where the Order comes down besides the Passages (null: no shaft). */
  readonly orderShaft: Hex | null;
}

/** What the maps of both layers have: every hex, and what is on it. */
export interface LayerMap {
  readonly radius: number;
  /** Every hex of the map, keyed by hexKey(). */
  readonly tiles: Map<string, Tile>;
}

/** The underground. */
export interface HexMap extends LayerMap {
  readonly lair: Hex;
  readonly layout: WorldLayout;
}

/** The surface (GAME_DESIGN.md §5.6, §9), on the same hexes as the underground below it. */
export interface SurfaceMap extends LayerMap {
  readonly castle: Hex;
  /** The Passages, where they come out (the same hexes as below). */
  readonly passages: readonly Hex[];
  /** Camps of the Order, where it sets out from besides the castle. */
  readonly camps: readonly Hex[];
  readonly shrines: readonly Hex[];
}

/** A layout with nothing in it, for maps made by hand (tests). */
export function emptyLayout(): WorldLayout {
  return { rings: 0, modifiers: [], rarePlaces: [], ringCenter: { x: 0, y: 0 }, chambers: [], deadEnds: [], echoSources: [], orderShaft: null };
}
