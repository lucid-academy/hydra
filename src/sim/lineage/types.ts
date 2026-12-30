// Shapes of a lineage (GAME_DESIGN.md §12): hydras one after another, each the heiress of the one before, and what the
// whole account keeps whatever happens to them (world knowledge, unlocks, the Book of Lineages).

/** How long a story flag is remembered (flags.json): her life, her lineage, or for good (world knowledge). */
export type FlagScope = 'life' | 'lineage' | 'world';

/** A challenge that unlocks something for the account (world.json runModifiers unlock). Exactly one field is set. */
export interface Challenge {
  /** A hydra stands in this ring. */
  reachRing?: number;
  /** One hydra wins this many battles. */
  battlesWon?: number;
  /** A lineage gets this far. */
  generation?: number;
  /** This story flag is known. */
  flag?: string;
  /** One hydra lives this many turns. */
  turns?: number;
}

export interface LineageRules {
  names: readonly string[];
  /** The chance that an heiress is named after one of her ancestresses. */
  takeAncestorName: number;
  /** song: a hydra who followed the song in her heads (GAME_DESIGN.md §10.1). */
  epitaphs: { byEnemy: Readonly<Record<string, readonly string[]>>; any: readonly string[]; ended: readonly string[]; won: readonly string[]; song: readonly string[] };
  flagScopes: Readonly<Record<string, FlagScope>>;
  /** For {biome} in epitaphs. */
  biomeNames: Readonly<Record<string, string>>;
  /** Dialogues (by id): a lineage remembers which of them it has heard (events are once per life). */
  dialogueIds: ReadonlySet<string>;
  /** Run modifiers the account can unlock, and how. */
  unlocks: ReadonlyArray<{ id: string; challenge: Challenge }>;
  /** How often a generation gets a normal year, against weight 1 for each unlocked run modifier (world.json modifierDraw). */
  normalYearWeight: number;
  /** Bynames from what she did most to the races (deeds.json bynames, GAME_DESIGN.md §10.3). Missing: none. */
  bynames?: { minDeeds: number; byDeed: ReadonlyArray<{ race: string; deed: 'harm' | 'mercy'; lines: readonly string[] }> };
}

/** One hydra in the Book of Lineages. */
export interface ChronicleEntry {
  generation: number;
  /** With her number (Morwenna II). */
  name: string;
  turns: number;
  /** The mutations she carried at the end. */
  mutations: string[];
  /** Slain, the last of a lineage the player ended, or the one who put out the Eternal Flame (M7). */
  end: 'slain' | 'ended' | 'won';
  /** The kind of enemy credited with her death (enemies.json), or null. */
  killedBy: string | null;
  epitaph: string;
  /** From what she did most to the races (deeds.json bynames): "the Unhoused". Missing: none. */
  byname?: string;
}

export interface Lineage {
  /** 1 for the account's first lineage, and so on. */
  number: number;
  seed: number;
  /** Its first hydra's name: the Line of Morwenna. */
  name: string;
  /** The living hydra (or the heiress about to hatch): her generation (1 = the first) and name with its number. */
  generation: number;
  hydraName: string;
  /** Names of every hydra so far without numbers, the living one last. */
  names: string[];
  /** Mutations the living hydra was born with. */
  inherited: string[];
  /** Verses of the Song the lineage knows (GAME_DESIGN.md §12.1): every one any of its hydras learned. Older saves have none. */
  verses?: string[];
  /** Her mother (null for the first hydra). */
  mother: { name: string; killedBy: string | null } | null;
  /** Flags of scope 'lineage' the lineage knows; dialogues it has heard; enemy types it has met. */
  flags: string[];
  seen: string[];
  enemyTypesMet: string[];
  /** The hydras that came before, first first. */
  chronicle: ChronicleEntry[];
  /**
   * The eggs her mother left (the mutations each one carries), while the player chooses which one the heiress hatches
   * from; empty when none survived (then the lineage ends, or Old Mother Toad brings out the hidden egg). Null when
   * there is nothing to choose.
   */
  eggs: string[][] | null;
  /** The egg Old Mother Toad keeps hidden for the lineage (GAME_DESIGN.md §12): what it carries, and whose it was. */
  hiddenEgg: { mutations: string[]; generation: number; mother: string } | null;
  /** The player ended it (New Lineage, or no egg survived): nobody hatches any more. */
  ended: boolean;
  /** Random numbers for names, inheritance and epitaphs. */
  rngState: number;
}

/** A biome in the Book of Lineages: the first hydra who entered it. */
/** A relic some hydra found (GAME_DESIGN.md §10.2): she loses it with her life, the Book remembers it. */
export interface RelicFound {
  relic: string;
  hydra: string;
  lineage: string;
  generation: number;
}

export interface LandFound {
  biome: string;
  /** Her name with its number, her lineage's name, her generation. */
  hydra: string;
  lineage: string;
  generation: number;
}

/** What the account keeps whatever happens to its lineages. */
export interface Profile {
  /** Every lineage, first first; the last one is played unless it has ended. */
  lineages: Lineage[];
  /**
   * World knowledge: flags of scope 'world', and places (world.json ids) any hydra has seen. landsFound (the Big World,
   * GAME_DESIGN.md §9.2): each biome any hydra has entered, and who entered it first (older saves have none yet).
   */
  knowledge: { flags: string[]; placesSeen: string[]; landsFound?: LandFound[]; relicsFound?: RelicFound[] };
  /** Run modifiers unlocked (world.json runModifiers). */
  unlocked: string[];
}
