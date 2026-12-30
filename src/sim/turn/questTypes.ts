// Small chains of quests (quests.json, GAME_DESIGN.md §10): the rules the simulation reads, and what the journal
// shows. Kept apart from types.ts so the data side can build them without the rest of the turn.

/** Where a step's event waits (quests.json sites). level 0 is the surface, 1 The Upper Dark, 2 one below... */
export interface QuestSite {
  eventId: string;
  level: number;
  rings: readonly number[] | null;
  biomes: readonly string[] | null;
  /** Next to a site of one of these events, or on the surface of one of these settlements. */
  near: readonly string[];
  /** On the hex of a site of one of these events (the first found, in this order), replacing it. */
  instead: readonly string[];
  /** Shown on the map at once (with a seal); otherwise the journal only hints where. */
  known: boolean;
  /** For a chain's start: the share of maps that get it. */
  chance: number;
  when: { flags: readonly string[]; notFlags: readonly string[] };
  /** Said above the event when an heiress comes to it first, the step begun before her. */
  mother: string | null;
  /** A flag set as soon as she comes to the event: meeting the giver begins the chain. */
  begins: string | null;
}

export interface QuestStep {
  id: string;
  /** Open once this step is done (null: as soon as the chain has begun). */
  after: string | null;
  /** Done when any of these flags is set. */
  done: readonly string[];
  todo: string;
  did: string;
  didIf: ReadonlyArray<{ flag: string; text: string }>;
  where: string | null;
  sites: readonly QuestSite[];
}

export interface QuestEnding {
  flag: string;
  text: string;
  /** What stays on the map after this ending, once in every life. */
  leaves: QuestSite | null;
}

export interface QuestChain {
  id: string;
  title: string;
  giver: string;
  picture: string | null;
  start: readonly QuestSite[];
  steps: readonly QuestStep[];
  endings: readonly QuestEnding[];
}

export interface QuestRules {
  chains: readonly QuestChain[];
  /** Things on Old Mother Toad's shelf, by flag. */
  items: Readonly<Record<string, { name: string; until: readonly string[] }>>;
  /** Events that belong to the chains (quests.json scenes): placed and taken away by them only. */
  owned: ReadonlySet<string>;
  /** Once in each life with `flag` set, an expedition of the Order turns back (usedFlag remembers it did). */
  expeditionTurnsBack: { flag: string; usedFlag: string } | null;
  /** Names of the levels for the journal's hints (0: the surface). */
  levelNames: Readonly<Record<number, string>>;
  texts: QuestTexts;
}

export interface QuestTexts {
  tab: string;
  giver: string;
  ended: string;
  known: string;
  somewhereOn: string;
  somewhereIn: string;
  surface: string;
  shelf: string;
  shelfEmpty: string;
  needsItem: string;
  follow: string;
  following: string;
  hudLine: string;
  begun: string;
  advanced: string;
  finished: string;
  turnedBack: string;
  keyHint: string;
  none: string;
}

/** Where a chain stands: not begun (hidden in the journal), under way, or ended (and how). */
export type QuestState = 'hidden' | 'active' | 'ended';

/** A chain as the journal shows it. */
export interface QuestEntry {
  id: string;
  title: string;
  giver: string;
  picture: string | null;
  state: QuestState;
  /** Done steps (one sentence each), then the open ones with where to look, then the ending. */
  lines: QuestLine[];
  /** The one the HUD follows. */
  followed: boolean;
}

export interface QuestLine {
  kind: 'did' | 'todo' | 'ending';
  text: string;
  /** For an open step: where to look (a level, a biome, marked on the map). */
  where: string | null;
}
