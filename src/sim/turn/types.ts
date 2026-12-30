// Shapes of a run on the strategic map: the rules it is played by (from the data files), its state, and its events.

import type { CityPlan } from '../map';
import type { HeadExperienceRules, HeadRecord } from '../battle';
import type { Hex } from '../hex';
import type { WorldEffectOnLevel, WorldEventLine, WorldEventsRules, WorldEventsState } from './worldEventTypes';
import type { QuestRules } from './questTypes';
import type { ChasmSettings, HexMap, Layer, Loot, MapObject, RaidMark, SurfaceGeneratorSettings, SurfaceMap, TerrainTable, TerrainType, UndergroundGeneratorSettings, Visibility } from '../map';


/** What a blessing of the Great Serpent changes (shrines.json). Missing = no change. */
export interface BlessingEffects {
  /** Movement points per turn. */
  movement?: number;
  /** Sight range in hexes. */
  sight?: number;
  bodyMaxHp?: number;
  /** Body HP healed at the end of every turn. */
  regeneration?: number;
  /** Paid at once: */
  alert?: number;
  muck?: number;
  moisture?: number;
}

/**
 * What a mutation changes (mutations.json, GAME_DESIGN.md §12). Missing = no change. A hydra born with it has it from
 * the start; one that gains it in her life feels the lasting part at once (all but startingHeads).
 */
export interface MutationEffects {
  movement?: number;
  sight?: number;
  bodyMaxHp?: number;
  regeneration?: number;
  /** Every head's max HP, in percent. */
  headMaxHpPercent?: number;
  /** Heads she hatches with (from the next generation on; never fewer than 1). */
  startingHeads?: number;
  /** The Alert rises this many percent faster (negative: slower). */
  alertPercent?: number;
  /** More Muck and Moisture from deposits and springs, in percent. */
  findsPercent?: number;
  /** Echoes are heard this many hexes further. */
  echoRange?: number;
  /** Burning a stump shut in battle takes this many percent longer. */
  cauterizePercent?: number;
  /** Exposed on the surface, she loses this many percent more body HP (negative: less). */
  exposedDamagePercent?: number;
  /** Movement more in a turn that starts with her in water (Eel-Spined). */
  movementInWater?: number;
  /** Change to what a step onto roots, or salt, costs (never below 1). */
  rootsCost?: number;
  saltCost?: number;
  /** The Alert rises this much at the end of every turn (Restless). */
  alertPerTurn?: number;
  // The Flesh (talents.json, GAME_DESIGN.md §12.1); the forms that use them say how in mutations.json.
  meditateCooldown?: number;
  lurkingSteps?: number;
  bonesPercent?: number;
  burrow?: number;
  movementCarry?: number;
  chrysalis?: number;
  regrowPercent?: number;
  scarDamagePercent?: number;
  adaptPercent?: number;
  grafting?: number;
}

/** What a hydra hatches with (GAME_DESIGN.md §12), given by her lineage (sim/lineage). */
export interface Heritage {
  /** 1 for the first hydra of a lineage. */
  generation: number;
  /** Her name, with its number (Morwenna II). */
  name: string;
  /** Her lineage is named after its first hydra. */
  lineageName: string;
  /** Mutations she is born with (mutations.json ids). */
  mutations: readonly string[];
  /** Story flags her lineage and the world remember, dialogues her lineage has heard, enemy types it has met. */
  flags: readonly string[];
  seen: readonly string[];
  enemyTypesMet: readonly string[];
  /** Places (world.json ids) the world remembers: the generator prefers the others. */
  placesSeen: readonly string[];
  /** Her mother, for the dialogues of a new generation (null for the first hydra of a lineage). */
  mother: { name: string; killedBy: string | null } | null;
  /** Old Mother Toad already keeps an egg of the lineage hidden (then no other can be hidden). */
  hiddenEgg?: boolean;
  /** Verses of the Song her lineage knows (GAME_DESIGN.md §12.1). */
  verses?: readonly string[];
}

/** How a kind of threshold opens (world.json thresholds). */
export interface ThresholdRules {
  /** Looks like rock until the hydra stands next to it; then it is open. */
  hidden: boolean;
  /** Opened by digging, one dig per turn (how many digs: the threshold's own `digsNeeded`). */
  dug: boolean;
  /** Opened at once by a head of this class. */
  headClass: string | null;
  /**
   * Opened by a step of a mini quest (the Sealed Door): any one of `ways`, each needing a story flag. Opening it
   * sets `setFlags` and says `dialogue` (an id from dialogues.json). Null: not sealed.
   */
  sealed: { ways: ReadonlyArray<{ flag: string }>; setFlags: readonly string[]; dialogue: string | null } | null;
}

/**
 * The Cinderkin melt a tunnel when an event's outcome says `bore` (GAME_DESIGN.md §9.3): through one of the thinnest
 * spots of a rock band near the hydra, no farther than `within` hexes, at most `longest` hexes of rock long. The tunnel
 * burns for `hotTurns` turns (the one it is made in included): every hot hex the hydra steps on costs `burn` body HP.
 * Its middle is a threshold of kind `thresholdId`.
 */
export interface BoreRules {
  thresholdId: string;
  within: number;
  longest: number;
  hotTurns: number;
  burn: number;
}

/** Something the hydra can do at a place (world.json places). */
export interface PlaceAction {
  id: string;
  movementCost: number;
  /** Needs a head of this class. */
  headClass: string | null;
  /** Once per run. */
  once: boolean;
  /** Turns to wait before doing it again (0 = no wait). */
  cooldownTurns: number;
  gain: Loot;
  /** A condition put on the hydra for a number of turns. */
  condition: { id: string; turns: number } | null;
  /** Carries the hydra along the place's current. */
  carry: boolean;
  /** Shows the nearest hidden threshold. */
  revealHiddenThreshold: boolean;
}

export interface PlaceRules {
  /** Landmarks are seen from afar, through rock (not those with seenThroughRock: false in world.json). */
  landmark: boolean;
  actions: readonly PlaceAction[];
  /** Battles this many hexes away or closer don't raise the Alert (null = no such effect). */
  silencesBattlesWithin: number | null;
  /** The event (events.json) that opens the first time the hydra comes here, instead of the place's panel (null: none). */
  visitEvent: string | null;
}

/** A condition on the hydra that lasts a few turns (world.json conditions). */
export interface ConditionRules {
  /** Change of movement points per turn. */
  movement: number;
  /** Every encounter on the map is shown. */
  revealsEncounters: boolean;
  /** The Order notices her only this close (null: no hiding). */
  seenWithin: number | null;
  /** Ends on her first step. */
  endsOnMove: boolean;
  /**
   * A place of silence (GAME_DESIGN.md §10.1): while it lasts the song adds no Fraying, the Serpent says nothing and
   * meditating gives no Resonance.
   */
  silence: boolean;
  /** Change of the Fraying at the end of each turn it lasts (negative: the bar falls). */
  frayingPerTurn: number;
}

/** Turns spent standing still: Wait and Meditate (balance.json stillness, stillness.ts). */
export interface StillnessRules {
  /** Both need a hydra that has not moved this turn. */
  needsFullMoves: boolean;
  wait: { condition: string };
  meditate: { cooldownTurns: number; extraHealingTurns: number };
}

// ---------------------------------------------------------------- story (GAME_DESIGN.md §10, §11)

/**
 * When a dialogue can start. eventOnly: only when an event's choice asks for it by id.
 * serpentInBattle: a short line of the Serpent over a battle, which goes on (no pause).
 */
export type StoryTrigger =
  | 'afterBattle'
  | 'newBiome'
  | 'enemyAhead'
  | 'restInLair'
  | 'serpentOnTheWay'
  | 'meditation'
  /** She lies down in a place of silence (GAME_DESIGN.md §10.1): the heads, with nothing else to hear, hear each other. */
  | 'silence'
  | 'serpentInBattle'
  | 'eventOnly'
  /** A new generation hatches (Old Mother Toad greets the heiress), and an ancestress may speak through her sleep. */
  | 'newGeneration'
  | 'ancestorInSleep'
  /** On the surface (GAME_DESIGN.md §5.6, §5.7): a Flame Shrine put out, one lit again, the hydra left without mist. */
  | 'shrineOut'
  | 'shrineRelit'
  | 'exposed'
  /** At the castle (M7): its gate opened, a part of it taken, the Eternal Flame put out (said before the ending). */
  | 'castleOpened'
  | 'castlePartWon'
  | 'eternalFlameOut';

/** What must be true for a dialogue or an event. Missing = anything goes. */
export interface StoryConditions {
  rings?: readonly number[];
  biomes?: readonly string[];
  /** All of these flags are set. */
  flags?: readonly string[];
  /** None of these flags are set. */
  notFlags?: readonly string[];
  minAlert?: number;
  maxAlert?: number;
  minTurn?: number;
  /** The hydra has a head of each of these classes. */
  headClasses?: readonly string[];
  minHeads?: number;
  maxHeads?: number;
  /** Facts of the moment, from what started it: */
  won?: boolean;
  severedAtLeast?: number;
  grownAtLeast?: number;
  cauterizedAtLeast?: number;
  /** One of these enemy types is met for the first time. */
  newEnemyTypes?: readonly string[];
  /** The hydra's generation (1 = the first of her lineage). */
  minGeneration?: number;
  maxGeneration?: number;
  /** The hydra carries all of these mutations. */
  mutations?: readonly string[];
  /** A new generation: she inherited at least this many mutations, and one of these enemy types killed her mother. */
  inheritedAtLeast?: number;
  motherKilledBy?: readonly string[];
  /**
   * The hydra is on one of these depth levels (1 = level -1 with the lair, 2 = -2...). An event without it comes by
   * chance only on level -1 (and on the surface).
   */
  levels?: readonly number[];
}

/**
 * Who says a line: toad (Old Mother Toad), serpent (the Great Serpent's voice), ancestor (the hydra's mother, through
 * her sleep), or a head: head:any (one of the heads), head:other (another one than head:any), head:new (one that just
 * grew), head:<class id>.
 */
export type SpeakerRef = string;

export interface DialogueLineRules {
  speaker: SpeakerRef;
  text: string;
}

export interface DialogueRules {
  id: string;
  trigger: StoryTrigger;
  /** The highest priority among the dialogues that fit is said. */
  priority: number;
  /** Said once per lineage (else it can come again). */
  once: boolean;
  conditions: StoryConditions;
  lines: readonly DialogueLineRules[];
  setFlags: readonly string[];
  choices: ReadonlyArray<{ text: string; setFlags: readonly string[]; reply: readonly DialogueLineRules[] }>;
}

/** What an event's choice does. */
export interface EventOutcome {
  text: string;
  /** Resources gained (or lost, when negative). */
  loot: { muck: number; moisture: number; bones: number };
  alert: number;
  /** Change of the body's HP, and of every head's HP. */
  bodyHp: number;
  headsHp: number;
  condition: { id: string; turns: number } | null;
  /** Hexes this far around the hydra become known. */
  reveal: number;
  /** A battle against this enemy group, right here. */
  battle: string | null;
  setFlags: readonly string[];
  /** A dialogue (by id) said after the event. */
  dialogue: string | null;
  /** A new head of this class grows. */
  newHead: string | null;
  /** The Cinderkin melt a tunnel through the rock nearby (RunRules.bore). */
  bore: boolean;
  /** A shaft down to the level below opens where the event is: stairs down that no seal stops. */
  shaft?: boolean;
  /** The mist source the event is on wakes up (surface.json mistSources). */
  wakeSource?: boolean;
  /** The settlement the event is on is raided so (deeds.json raids, GAME_DESIGN.md §5.6). */
  raid?: RaidMark | null;
  /** A deed remembered by a race (deeds.json races, GAME_DESIGN.md §10.3): harm done to it, or mercy shown. */
  harm?: string | null;
  mercy?: string | null;
  /** The hydra gains this mutation (mutations.json), for herself and her heiresses. */
  mutation: string | null;
  /** The Fraying rises by this much (negative: falls). */
  fraying?: number;
  /** The newest obsession leaves its head (a place of silence, GAME_DESIGN.md §10.1). */
  easeObsession?: boolean;
  /** A relic (relics.json id), or "any". */
  relic?: string | null;
  /** The nearest other waiting site of this event on the map becomes known, like a lead (none is made). */
  pointTo?: string | null;
  /**
   * Numbers rolled when the outcome happens (GAME_DESIGN.md §10, FTL-style rewards): each one, from min to max,
   * replaces the fixed number above. Absent: the fixed numbers.
   */
  ranges?: Partial<Record<RolledField, readonly [number, number]>>;
  /** The story goes on: a next scene of the same event, with its own choices (null: the event ends here). */
  then?: EventStage | null;
  /** A lead: an event site with this event appears on the map, this many hexes away, and is known at once. */
  lead?: { eventId: string; distance: readonly [number, number] } | null;
}

/** The numbers of an outcome that can be rolled from a range. */
export type RolledField = 'muck' | 'moisture' | 'bones' | 'alert' | 'bodyHp' | 'headsHp';

/** A scene of an event: its choices, and how many of them are shown (drawn at random; null: all). */
export interface EventStage {
  choices: readonly EventChoiceRules[];
  /** Show only so many choices, drawn at random each time (those marked `always` are always among them). */
  drawChoices: number | null;
}

export interface EventChoiceRules {
  text: string;
  /** Needs a head of this class. */
  needsHead: string | null;
  /** Needs this condition on the hydra (world.json conditions), e.g. Warm. */
  needsCondition: string | null;
  /** Needs at least this many living heads (0: any). */
  needsHeads?: number;
  /** Only for a hydra who knows this verse; hidden from the others. */
  needsVerse?: string | null;
  /** Only while one of her heads has this obsession (madness.json); hidden otherwise. */
  needsObsession?: string | null;
  /** Needs a thing found for a quest (a story flag, quests.json items): shown locked until she has it. */
  needsFlag?: string | null;
  /** Paid when chosen; can't be chosen without it. */
  cost: { muck: number; moisture: number; bones: number };
  /** A gamble: `success` with this chance, else `failure`. Null: always `success`. */
  chance: number | null;
  /** When the event draws only some of its choices, this one is always shown. */
  always?: boolean;
  success: EventOutcome;
  failure: EventOutcome | null;
}

export interface EventRules {
  id: string;
  title: string;
  /** The mini quest this event is a step of (its name), or null. */
  quest: string | null;
  text: string;
  priority: number;
  weight: number;
  once: boolean;
  conditions: StoryConditions;
  choices: readonly EventChoiceRules[];
  /** Show only so many of the first scene's choices, drawn at random (null: all). */
  drawChoices?: number | null;
  /** Never drawn for an event site: it happens only where a lead (an outcome's `lead`) put it. */
  byLeadOnly?: boolean;
  /** The picture of its site on the map (a manifest key) while it waits, when the event is put there by name. */
  mapFigure?: string | null;
  /** The kind of thing it is (events.json markers): a site left to chance shows it, and draws only events of its kind. */
  marker?: string | null;
}

export interface StoryRules {
  /** Names of the speakers who are not heads. */
  speakerNames: Readonly<Record<string, string>>;
  dialogues: readonly DialogueRules[];
  events: readonly EventRules[];
  /** For each marker (events.json markers): the event that opens on a site of that kind once nothing of its kind is left. */
  markerWhenEmpty: Readonly<Record<string, string>>;
  /** The Serpent speaks on the way at most every so many turns, with this chance at the end of a turn. */
  serpentVoice: { minTurnsBetween: number; chancePerTurn: number; battleChance: number };
  /** The chance that an ancestress speaks through sleep when a new generation hatches. */
  ancestorVoiceChance: number;
  /** Dialogues (by id): a lineage remembers which of them it has heard; events are once per life. */
  dialogueIds: ReadonlySet<string>;
  mutationNames: Readonly<Record<string, string>>;
  biomeNames: Readonly<Record<string, string>>;
  headClassNames: Readonly<Record<string, string>>;
}

/** A line as shown: who says it (name; class for heads) and what. */
export interface ShownLine {
  speaker: 'toad' | 'serpent' | 'ancestor' | 'grandMaster' | 'head';
  name: string;
  classId: string | null;
  text: string;
}

export interface ShownDialogue {
  id: string;
  lines: ShownLine[];
  choices: Array<{ text: string; reply: ShownLine[] }>;
}

export interface StoryState {
  flags: string[];
  /** The rampage under way: the turn of the last raid, and how many raids in a row (deeds.json raids.streak). */
  raidStreak?: { turn: number; count: number };
  /** Dialogues and events that happened (ids), for `once`: dialogues of the whole lineage, events of this life. */
  seen: string[];
  enemyTypesMet: string[];
  biomesEntered: string[];
  lastSerpentTurn: number;
  /** The turn she last meditated (stillness.ts); missing until she does. */
  lastMeditationTurn?: number;
  /** Dialogues waiting to be shown, first first. */
  dialogues: ShownDialogue[];
  rngState: number;
  /**
   * What the races remember of this hydra (deeds.ts, GAME_DESIGN.md §10.3): harm done and mercy shown to each race
   * (deeds.json races), counted over her life. Missing in saves from before it.
   */
  deeds?: Record<string, { harm: number; mercy: number }>;
  /** How many of `flags` she hatched with (her lineage's and the world's); the rest came in her life. Missing: none. */
  bornWith?: number;
  /** Quest chains (quests.ts): how far each was when the player was last told (to tell what is new), and the one the HUD follows. */
  questsTold?: Record<string, string>;
  questFollowed?: string | null;
}

// ---------------------------------------------------------------- the Order on the map (GAME_DESIGN.md §5.5, §8)

/** An encounter group the Order can send, by weight. */
export interface OrderGroupRules {
  groupId: string;
  weight: number;
  /** Only from an entrance in this ring or deeper (0: any). */
  minRing: number;
  /** Only once this Alert stage is reached, or in act 2 and later (null: always). */
  fromStage: string | null;
}

/** How the Order reacts to the Alert and walks the underground (order.json). */
export interface OrderRules {
  /** Alert stages, lowest first: from `at` on, the Order does more. */
  stages: ReadonlyArray<{ id: string; at: number }>;
  /** The Alert rises this much every world turn. */
  alertPerTurn: number;
  patrols: {
    firstOnTurn: number;
    /** By the number of stages reached (index 0: none yet). */
    maxByStage: readonly number[];
    everyTurnsByStage: readonly number[];
    actMaxBonus: number;
    movement: number;
    sight: number;
    chaseTurns: number;
    groups: readonly OrderGroupRules[];
  };
  messengers: { headStart: number; movement: number; alertOnArrival: number; alertWhenEaten: number; bones: number; eatenLines: number };
  expeditions: { fromStage: string; firstAfterTurns: number; everyTurns: number; movement: number; groups: readonly OrderGroupRules[] };
  /** mutations: what eating the beaten Master can give (one she doesn't carry, at random). */
  greatBurning: { atStage: string; movement: number; groupId: string; mutations: readonly string[] };
  /** A Tithe Collector who gets away takes this many percent of each resource. */
  tithePercent: number;
  siege: { perTurn: number };
}

/** relight: Torchbearers going to light a Flame Shrine again (GAME_DESIGN.md §5.7). bellows: Bellows Brothers going to dry a mist source (§5.6). */
export type OrderUnitKind = 'patrol' | 'messenger' | 'expedition' | 'greatBurning' | 'relight' | 'bellows';

/** People of the Order walking the underground or the surface. */
export interface OrderUnit {
  id: string;
  kind: OrderUnitKind;
  layer: Layer;
  at: Hex;
  /** Its people: an encounter group (enemies.json), and the group's tier (how it is drawn). Empty for a messenger. */
  groupId: string;
  tier: number;
  /** Where it is walking to (a chamber, a Passage, the lair), or null to pick somewhere new. */
  goal: Hex | null;
  /** World turns it keeps following the hydra after losing sight of her (0: not following her). */
  chase: number;
  /** Where it last saw the hydra. */
  trail: Hex | null;
}

/** Where the hydra last saw one of the Order's units, and on which turn (GAME_DESIGN.md §5.3). */
export interface OrderSighting {
  unitId: string;
  kind: OrderUnitKind;
  layer: Layer;
  tier: number;
  at: Hex;
  turn: number;
}

export interface OrderState {
  /** 1 until the first Great Burning is survived (GAME_DESIGN.md §4). */
  act: number;
  /** Alert stages (ids) reached in this act. They stay reached when the Alert falls. */
  stagesReached: string[];
  units: OrderUnit[];
  nextUnitId: number;
  /** The world turn on which the next patrol may come down. */
  nextPatrolTurn: number;
  /** The world turn on which the next expedition sets out for the lair (null: none planned). */
  nextExpeditionTurn: number | null;
  /** The Great Burning of this act has been declared. */
  greatBurningSent: boolean;
  /** Units the hydra has seen, where she saw them last (a unit in sight now is there too). */
  sightings: OrderSighting[];
  /** Random numbers for the Order's moves, apart from the hydra's. */
  rngState: number;
}

// ---------------------------------------------------------------- the lair: eggs and Broodlings (GAME_DESIGN.md §7)

export type BroodlingRole = 'defender' | 'scout';

/** An egg in the lair: a candidate for the next generation, with the mutations it carries. */
export interface Egg {
  id: string;
  mutations: string[];
  /** Told to hatch: as what, and the turn it hatches on (null: it waits). */
  hatching: { role: BroodlingRole; onTurn: number } | null;
}

/** A Broodling out scouting the underground. */
export interface Scout {
  id: string;
  at: Hex;
}

export interface LairState {
  eggs: Egg[];
  /** Broodlings guarding the lair. */
  defenders: number;
  scouts: Scout[];
  /** Next free number for ids of eggs and scouts. */
  nextId: number;
  /** Old Mother Toad keeps an egg of the lineage hidden: no other can be hidden. */
  eggHidden: boolean;
}

/** Eggs and Broodlings (brood.json). */
export interface BroodRules {
  startingEggs: number;
  maxEggs: number;
  eggCost: { bones: number; muck: number; moisture: number };
  hatchTurns: number;
  /** The share of the mother's mutations an egg carries (rounded up). */
  inheritedShare: number;
  scouts: { movement: number; sight: number };
  /** A lost battle for the lair breaks this share of the eggs (rounded up). */
  lostDefenseBreaksShare: number;
}

// ---------------------------------------------------------------- the surface (GAME_DESIGN.md §5.6, §5.7; M4)

/** Something lying on the surface (surface.json finds). */
export interface FindRules {
  loot: Loot;
  /** Shows the nearest hidden threshold of the underground (GAME_DESIGN.md §9.3). */
  revealsHiddenThreshold: boolean;
}

/** Mist, day and night, being Exposed, the Flame Shrines and the Order on the surface (surface.json). */
export interface SurfaceRules {
  generator: SurfaceGeneratorSettings;
  /** Movement points it takes to climb up or go down a Passage. */
  passageMovement: number;
  /** Alert for each surface hex seen for the first time. */
  alertPerHexDiscovered: number;
  /** Kinds of things up there she knows of from the start: their hexes are remembered before she sees them. */
  seenFromAfar: readonly MapObject['kind'][];
  mist: {
    /**
     * Exhale Mist: costs `moisture`, covers the hydra's hex and those within `radius` (more with a head of a class in
     * `radiusByClass`) with mist for `turns` turns of daylight.
     */
    exhale: { moisture: number; radius: number; radiusByClass: Readonly<Record<string, number>>; turns: number };
    /** A step onto a hex without mist breathes mist onto it first, for `moisture`; null: she can't step there. */
    breatheAhead: { moisture: number; turns: number } | null;
    /** A step onto a hex without mist costs this many times its movement; null: she can't step off the mist (or crawls). */
    offMistCost: number | null;
    /** On a windy day the loose mist drifts this many hexes downwind every world turn. */
    windDrift: number;
    /** At night every water hex gets this many turns of mist each world turn. */
    riverAtNight: number;
    /** Mist lasts at most this many turns of daylight. */
    maxTurns: number;
    /** How much mist fades every world turn, by day and by night; a windy day fades it `windExtra` more. */
    fade: { day: number; night: number; windExtra: number };
    /** The chance that a day is windy (rolled at dawn). */
    windChance: number;
    /** Over water, mist fades this many times as fast; in a year of Drought (world.json runModifiers), `droughtFade` times. */
    waterFade: number;
    droughtFade: number;
    /** A unit of the Order with a Censer Priest clears the mist this many hexes round it in the world turn (0: only its own hex). */
    censerClears: number;
    censerType: string;
    /** At the start, mist lies this far round every Passage, for this many turns; the Passage's own hex never loses it. */
    start: { radius: number; turns: number };
  };
  /** A day of `dayTurns` turns, then a night of `nightTurns`; at night sight is shorter by `nightSight`. */
  dayNight: { dayTurns: number; nightTurns: number; nightSight: number };
  /**
   * No mist under the hydra at the end of a world turn: she is Exposed. She loses `bodyHp` (never below 1), the Alert
   * rises by `alert`, she doesn't heal, and in battle her heads deal `battleDamagePercent` more (negative: less).
   * With `crawl`, an Exposed hydra may still crawl one step a turn onto bare ground.
   */
  exposed: { bodyHp: number; alert: number; crawl: boolean; battleDamagePercent: number };
  flameShrines: {
    /** Putting one out changes the Alert by this much, and leaves mist that never fades this far round it. */
    alertWhenPutOut: number;
    lastingMistRadius: number;
    /** The first shrine put out in a hydra's life gives one of `mutations` with `firstMutationChance`, every later one with `mutationChance`. */
    mutations: readonly string[];
    firstMutationChance: number;
    mutationChance: number;
    /** Flags set when one goes out (putOutFlame unlocks the Drought). */
    setFlags: readonly string[];
    /** Turns after a shrine goes out until Torchbearers set out to light it again; how fast they walk; who they are; the Alert when it burns again. */
    relight: { afterTurns: number; movement: number; groupId: string; alert: number };
  };
  /** Mist sources (GAME_DESIGN.md §5.6, surface.json mistSources): woken by an event, they hold and spread mist. */
  mistSources: {
    lastingRadius: number;
    reach: { start: number; max: number; growsEachNight: number };
    breathTurns: number;
    spreadsOver: readonly TerrainType[];
    alertWhenWoken: number;
    /** Held awake this many world turns, a source becomes a bog (a way down); null: never. */
    bogAfterTurns: number | null;
    kinds: Readonly<Record<string, { eventId: string }>>;
  };
  /** Bellows Brothers, who dry awake mist sources and blow mist away as they walk. */
  bellows: { afterTurns: number; movement: number; clears: number; alert: number; groupId: string };
  /** Spores planted on level -1 grow into fungal chimneys up to the surface. */
  chimneys: { moisture: number; turns: number; fasterIn: Readonly<Record<string, number>>; mistRadius: number; maxGrowing: number };
  order: {
    /** How far the Order sees the hydra: in mist, and Exposed (shorter at night). */
    sightInMist: number;
    sight: number;
    patrols: { firstOnTurn: number; maxByStage: readonly number[]; everyTurns: number; movement: number; chaseTurns: number; groups: readonly OrderGroupRules[] };
  };
  finds: Readonly<Record<string, FindRules>>;
}

/** The castle of the Eternal Flame and the last assault (castle.json; GAME_DESIGN.md §5.7, M7). */
export interface CastleRules {
  /** The gate opens when this many Flame Shrines are out at once; with `staysOpen` it stays open after that. */
  gate: { shrinesOut: number; staysOpen: boolean };
  /** The assault, part by part, in order: who fights there; the Eternal Flame burns in the last part's battle. */
  parts: ReadonlyArray<{ id: string; groupId: string; eternalFlame: boolean }>;
  /** Flags set when the Eternal Flame goes out. */
  victoryFlags: readonly string[];
}

/** How far the hydra has got with the castle. */
export interface CastleState {
  /** The gate has opened (it may have shut again, without castle.json gate.staysOpen). */
  opened: boolean;
  /** Parts of the assault won (castle.json parts, in order); all of them = the Eternal Flame is out. */
  partsWon: number;
}

/** The surface as this run has it: the map, what the hydra knows of it, the mist on it. */
export interface SurfaceState {
  map: SurfaceMap;
  visibility: Visibility;
  /** Mist on the surface: hex key → turns of daylight it has left (fractions too). Missing: none. */
  mist: Record<string, number>;
  /** Hexes whose mist never fades: hex key → what holds it there ('passage', or the hex key of a shrine put out). */
  lastingMist: Record<string, string>;
  /** The hydra was left without mist at the end of the last world turn (and hasn't found mist since). */
  exposed: boolean;
  /** Today is windy: mist fades faster (rolled at dawn). */
  windy: boolean;
  /** Which way the loose mist drifts today (an index of HEX_DIRECTIONS), or null on a calm day. Missing in old saves. */
  windDirection?: number | null;
  /** Awake mist sources (hex key) → the world turn Bellows Brothers set out to dry it. Missing in old saves. */
  dryings?: Record<string, number>;
  /** How far each awake mist source (hex key) breathes its mist now. Missing in old saves. */
  sourceReach?: Record<string, number>;
  /** Flame Shrines put out (hex key) → the world turn on which Torchbearers set out to light it again. */
  relights: Record<string, number>;
  /** The world turn on which the next patrol may set out on the surface; null until the hydra first climbs up. */
  nextPatrolTurn: number | null;
  /** Shrines this hydra has put out. */
  shrinesPutOut: number;
  castle: CastleState;
  /** Random numbers for the surface's weather and the flames' mutations, apart from the rest. */
  rngState: number;
}

/**
 * A biome's own rule on the map (GAME_DESIGN.md §9.2, the Big World). Each field is optional; a biome without a rule
 * has none. It applies where the hydra stands (or, for battles, where the battle is), on the underground only.
 */
export interface BiomeMapRule {
  /** What the player is told about it, on the new land's card. */
  text: string;
  /** The same in a few words, on the line under the top bar while the hydra is there. */
  short: string;
  /** The hydra sees this many hexes further while she stands here. */
  sight?: number;
  /** The Order sees her from this many hexes further while she stands here. */
  seenFrom?: number;
  /** Echoes are heard this many times as far while she stands here. */
  echoRangeTimes?: number;
  /** A battle fought here raises the Alert this many percent more. */
  battleAlertPercent?: number;
  /** On these grounds the Order notices her only from this close. */
  hiding?: { grounds: readonly string[]; seenWithin: number };
  /**
   * Clouds of spores drift over its open ground: nobody sees through them, and the Order notices the hydra under one
   * only from `seenWithin` hexes. Where they are comes from smooth noise over the hexes, moved `driftPerTurn` hexes
   * each turn the same way: noise above `thickerThan` (-1..1) is cloud, so a higher number makes fewer clouds;
   * `size` is about how many hexes across a cloud is.
   */
  sporeClouds?: { size: number; thickerThan: number; driftPerTurn: number; seenWithin: number };
}

/** A deeper level of the underground (depths.json, GAME_DESIGN.md §5.1). */
export interface DepthLevelRules {
  /** 2 to 6: the level -2 to -6. */
  level: number;
  name: string;
  /**
   * What opens the stairs down to this level: a survived Great Burning (a new act), a story flag (opensWithFlag,
   * a key from a quest on the level above), or nothing (always open). A Cinderkin shaft goes down regardless.
   */
  opensWith: 'greatBurning' | 'always' | 'flag';
  opensWithFlag: string | null;
  /** Events put on the level by name when it is made. */
  sites: readonly DepthSite[];
  /** At most this many event sites left for chance events (the rest of the generator's sites go), or null for all. */
  randomEventSites: number | null;
  /** The biome around the stairs where the hydra comes down (in place of the lair's swamp). */
  landingBiome: string;
  /** Each ring's own biomes and the biomes of its patches, from the first ring out. */
  rings: ReadonlyArray<{ mainBiomes: readonly string[]; patchBiomes: ReadonlyArray<{ id: string; weight: number }> }>;
  /** Added to every encounter's tier on this level (the deeper, the stranger). */
  encounterTierBonus: number;
  /** Share of the generator's Order groups that stay on this level (0: the Order does not come this far down). */
  orderEncounters: number;
  /** Plans for a city instead of caves (the Hushed city): one is picked by the run's seed. Empty: caves. */
  cityPlans: readonly CityPlan[];
}

/** An event put on a level by name: on `count` of its event sites in these rings (1 = the first). */
export interface DepthSite {
  eventId: string;
  rings: readonly number[];
  count: number;
  /** Share of the maps that get it at all (a rare one); 1 = every map. */
  chance: number;
}

export interface DepthRules {
  /** The levels below -1, from -2 down. */
  levels: readonly DepthLevelRules[];
  /** Events put on level -1 by name when the run's map is made. */
  levelOneSites: readonly DepthSite[];
  /** Which ring of a level the stairs down are in (1 = the first). */
  stairsDownRing: number;
  /** Movement points it takes to go down or up the stairs. */
  stairsMovement: number;
  /** The Cinderkin wandering the deep levels (sim/turn/worms.ts). */
  cinderkin: CinderkinRules;
  /** Hexes added to her sight while she stands at the edge of a chasm (GAME_DESIGN.md §5.1). */
  chasmRimSight: number;
  /** The chasms of each level (1 = level -1), as many as the data names. */
  chasms: readonly LevelChasmRules[];
  /** Cinderkin coming through the walls (sim/turn/breakthroughs.ts, depths.json cinderkinBreakthrough). */
  cinderkinBreakthrough: {
    chancePerTurn: number;
    minDistance: number;
    greatChancePerTurn: number;
    greatMinDistance: number;
    greatOncePerLevel: boolean;
    greatTunnelGround: 'mud' | 'salt' | 'roots';
  };
}

/** The Cinderkin wandering the deep levels (depths.json cinderkin). */
export interface CinderkinRules {
  /** Hexes a Cinderkin crawls in a world turn. */
  movement: number;
  /** How far from where it is it picks somewhere new to crawl to. */
  wanderRadius: number;
  /** A shy one goes into the floor when the hydra comes this near. */
  shyWithin: number;
  /** How many hexes behind it stay warm-lit (its trail). */
  trailLength: number;
  /** One that went down comes up again after this many turns: [fewest, most]. */
  returnAfterTurns: readonly [number, number];
  /** ...at least this many hexes from the hydra. */
  returnAwayFrom: number;
  /** Events (events.json) that walking onto one opens: the first that fits. */
  meetEvents: readonly string[];
  /** What is said when none fits. */
  letsYouBy: string;
  levels: ReadonlyArray<{ level: number; count: number; shy: boolean }>;
}

/** How a level's chasms are carved, what glows down in them, and what the heads say on first seeing one. */
export interface LevelChasmRules extends ChasmSettings {
  level: number;
  /** The light from below, as "#rrggbb". */
  glow: string;
  firstLook: string;
}

/** One curio (curios.json): where it can stand and the event it opens. */
export interface CurioRules {
  id: string;
  /** The biome whose chambers it stands in (its picture is one of that biome's). */
  biome: string;
  /** The event (events.json) the hydra finds there. */
  eventId: string;
  /** It stands in shallow water rather than on dry ground. */
  inWater: boolean;
}

/** How many curios a map gets, and where (curios.json placement). */
export interface CurioPlacement {
  /** Curios in the lair's swamp (ring 0). */
  inLair: number;
  /** Curios in each ring, from the first out. */
  perRing: readonly number[];
  /** Never closer to the lair (or to the stairs a level starts from) than this. */
  minFromLair: number;
  /** Two curios never closer than this. */
  spacing: number;
}

export interface CurioRulesSet {
  placement: CurioPlacement;
  curios: readonly CurioRules[];
}

/**
 * What a relic, a set of relics or a head's obsession changes while it lasts (relics.json, madness.json). The words
 * the mutations share with them count with the mutations' (mutationTotal); movement, sight, frayingPercent,
 * chasmRimSight and showChances are read on their own (carriedTotal).
 */
export interface CarriedEffects {
  movement?: number;
  sight?: number;
  echoRange?: number;
  findsPercent?: number;
  bonesPercent?: number;
  alertPercent?: number;
  alertPerTurn?: number;
  meditateCooldown?: number;
  exposedDamagePercent?: number;
  rootsCost?: number;
  saltCost?: number;
  /** The Fraying fills this many percent faster (negative: slower). */
  frayingPercent?: number;
  /** More sight from a chasm's edge. */
  chasmRimSight?: number;
  /** 1: an event's gamble shows its chance. */
  showChances?: number;
}

/** The song in the heads (madness.json, GAME_DESIGN.md §10.1). */
export interface MadnessRules {
  max: number;
  thresholds: readonly number[];
  calmPerLairRest: number;
  /** Lost in the Song: what a full bar changes while it stays full. */
  lostEffects: CarriedEffects;
  /** Turn ends she can spend with a full bar; at that one she follows the song (null = never). */
  lostTurnsBeforeDeath: number | null;
  serpentLine: number;
  perTurnInBiome: Readonly<Record<string, number>>;
  /** By level: index 0 = level -1. */
  perTurnOnLevel: readonly number[];
  obsessions: Readonly<Record<string, CarriedEffects>>;
}

/** Relics (relics.json, GAME_DESIGN.md §10.2). */
export interface RelicRules {
  carryAtOnce: number;
  relics: Readonly<Record<string, { fromLevel: number; effects: CarriedEffects }>>;
  sets: ReadonlyArray<{ id: string; relics: readonly string[]; effects: CarriedEffects }>;
}

/** What a prophecy asks (prophecies.json). */
export type ProphecyGoal = { enterBiome: string } | { reachLevel: number } | { eventSeen: string };

export interface ProphecyRules {
  id: string;
  goal: ProphecyGoal;
  mutation: string;
}

export interface RunRules {
  movementPointsPerTurn: number;
  sightRangeHexes: number;
  /** Landmarks this many hexes away or closer are seen, even through rock. */
  landmarkSightRange: number;
  /** An echo is heard when a place or patch not yet seen is this many hexes away or closer. */
  echoRange: number;
  /** Fast lanes (GAME_DESIGN.md §5.2): a step with a current costs this; a step onto an old corridor this share of its usual cost. */
  fastLanes: { currentCost: number; corridorCostShare: number };
  terrain: TerrainTable;
  alertMin: number;
  alertMax: number;
  alertPerHexDiscovered: number;
  alertPerBattle: number;
  /** Each biome's own rule on the map, by biome id (biomes.json mapRule). */
  biomeRules: Readonly<Record<string, BiomeMapRule>>;
  generator: UndergroundGeneratorSettings;
  bodyMaxHp: number;
  startingHeads: ReadonlyArray<{ classId: string; maxHp: number }>;
  /** Classes a new head can have, when a healed scar grows heads in the lair. */
  hatchlingClasses: ReadonlyArray<{ classId: string; maxHp: number }>;
  maxHeads: number;
  /** Max HP of a head of each class. */
  headMaxHp: Readonly<Record<string, number>>;
  headNames: readonly string[];
  healing: { bodyHpPerTurn: number; headHpPerTurn: number };
  /** Bones taken from every human of a group beaten in battle. */
  bonesPerEnemy: number;
  /** Enemy type ids for each encounter group id. */
  encounterGroupMembers: Readonly<Record<string, readonly string[]>>;
  /** How strong each encounter group is (1–3), by id. */
  encounterGroupTiers: Readonly<Record<string, number>>;
  /** What each blessing (by id) does. */
  blessings: Readonly<Record<string, BlessingEffects>>;
  thresholds: Readonly<Record<string, ThresholdRules>>;
  /** What each mutation (by id) does. */
  mutations: Readonly<Record<string, MutationEffects>>;
  /** Mutations only a boss eaten gives: marking shrines never offer them. */
  bossMutations: readonly string[];
  /** Marking shrines: with this chance a world has one, in one of these rings, offering a mutation instead of a blessing. */
  marks: { chance: number; rings: readonly number[] };
  /** How the Cinderkin melt a tunnel (null: no threshold in world.json can be bored). */
  bore: BoreRules | null;
  places: Readonly<Record<string, PlaceRules>>;
  conditions: Readonly<Record<string, ConditionRules>>;
  stillness: StillnessRules;
  story: StoryRules;
  order: OrderRules;
  brood: BroodRules;
  experience: HeadExperienceRules;
  surface: SurfaceRules;
  depths: DepthRules;
  castle: CastleRules;
  /** Curios: pictures on the map the hydra can look into (curios.json). */
  curios: CurioRulesSet;
  /** The two talent trees, The Flesh and The Song (talents.json, GAME_DESIGN.md §12.1). */
  talents: TalentRules;
  madness: MadnessRules;
  relics: RelicRules;
  prophecies: readonly ProphecyRules[];
  /** Raids on the surface's settlements and what the races remember (deeds.json). */
  deeds: DeedRules;
  /** What the world does by itself at the start of a turn, by level and biome (worldEvents.json, sim/turn/worldEvents.ts). */
  worldEvents: WorldEventsRules;
  /** Small chains of quests (quests.json, sim/turn/quests.ts, GAME_DESIGN.md §10). */
  quests: QuestRules;
}

/** Raids and the memory of the races (deeds.json, GAME_DESIGN.md §5.6, §10.3). */
export interface DeedRules {
  raids: {
    /** By settlement kind: the event its raid opens, or another one while a flag is set (the first that fits). */
    settlements: Readonly<Record<string, { eventId: string; variants: ReadonlyArray<{ eventId: string; chance: number }>; instead: ReadonlyArray<{ flag: string; eventId: string }> }>>;
    /**
     * A rampage (GAME_DESIGN.md §5.6): a raid within `withinTurns` turns of the last one adds to the streak (up to
     * `upTo`); from the second, each raid gives so many more Bones and Muck and this much more Fraying (negative) per
     * raid in the streak beyond the first, and movementBack moves back. From scorchFrom the fields round it burn.
     */
    streak: { withinTurns: number; upTo: number; bones: number; muck: number; fraying: number; movementBack: number; scorchFrom: number };
    /** A drowned settlement keeps mist that never fades this many hexes round it. */
    drownedMistRadius: number;
    /** After a raid that leaves one of these marks, a patrol of the Order sets out to the place from its nearest home. */
    patrolAfter: readonly RaidMark[];
    /** What a raided settlement says when the hydra looks closer, by settlement kind and mark (Codex). */
    ruins: Readonly<Record<string, Readonly<Partial<Record<RaidMark, { name: string; text: string }>>>>>;
  };
  /** By race: steps reached when the harm (or mercy) counted reaches `atLeast`: flags set, a dialogue said. */
  races: Readonly<Record<string, { steps: ReadonlyArray<{ deed: 'harm' | 'mercy'; atLeast: number; setFlags: readonly string[]; dialogue: string | null }> }>>;
}

export interface Hydra {
  /** With her number (Morwenna II). */
  name: string;
  /** Mutations she carries (mutations.json ids): those she was born with first, then those gained in her life. */
  mutations: string[];
  /** Of those, the ones she was born with. */
  inherited: string[];
  position: Hex;
  movementLeft: number;
  /** Movement points at the start of each turn (blessings can change it; conditions change it for a while). */
  movementPerTurn: number;
  /** How far the hydra sees, in hexes. */
  sightRange: number;
  bodyHp: number;
  bodyMaxHp: number;
  /** Body HP healed at the end of every turn. */
  regeneration: number;
  heads: HeadRecord[];
  /** Which map she is on: the underground or the surface. `position` is a hex of that map. */
  layer: Layer;
  /** Stumps burnt shut. Resting in the lair heals them, and they grow heads again. */
  scars: number;
  /** Blessings accepted so far (ids from shrines.json). */
  blessings: string[];
  /** Conditions for a few turns (world.json conditions), with the turns left. */
  conditions: Array<{ id: string; turnsLeft: number }>;
  /** Relics she carries (relics.json ids), first found first. Missing in saves from before them. */
  relics?: string[];
  /** Heads the song has settled on (madness.json obsessions), by head id. Missing in saves from before them. */
  obsessions?: Array<{ headId: string; id: string }>;
  /** Lost in the Song (the Fraying bar is full): turn ends spent so. Missing when the bar is not full. */
  lostInSong?: number;
}

export interface Resources {
  muck: number;
  moisture: number;
  bones: number;
}

/** An echo the hydra heard: from where, and the known hex where it is marked on the map. */
export interface HeardEcho {
  source: Hex;
  mark: Hex;
  placeId: string | null;
  biome: string;
}

/**
 * One level of the underground, with what the hydra knows of it. Level -1 is the RunState itself (map, visibility,
 * echoes, draughtsFelt, hotUntil); the deeper ones are in RunState.depths.
 */
export interface UndergroundLevel {
  map: HexMap;
  visibility: Visibility;
  echoes: HeardEcho[];
  draughtsFelt: string[];
  hotUntil: Record<string, number>;
  /** The heads have had their say about this level's chasms (depths.json chasms firstLook). */
  chasmSeen?: true;
  /** The Cinderkin wandering this level (sim/turn/worms.ts); made the first time the level has a world turn. */
  worms?: Worm[];
  /** Turns on which a Cinderkin that went down comes up again somewhere on this level. */
  wormReturns?: number[];
  /** Holes Cinderkin melted into its walls, by hex (sim/turn/breakthroughs.ts): small ones only show, a great one is a tunnel. */
  holes?: Record<string, 'small' | 'great'>;
  /** The great Cinderkin has come through a wall here (depths.json cinderkinBreakthrough greatOncePerLevel). */
  greatCinderkinCame?: true;
  /** What world events left here for a while: high water, a cloud of spores (sim/turn/worldEvents.ts). Missing when none. */
  worldEffects?: WorldEffectOnLevel[];
}

/**
 * A Cinderkin wandering a level of the deep (GAME_DESIGN.md §1, §5.1): grazing on the heat in the rock, from place to
 * place. Shy ones (-3) go into the floor when the hydra comes near; the others can be met by walking onto them.
 */
export interface Worm {
  id: string;
  at: Hex;
  /** Where it is crawling to, or null to pick somewhere new. */
  goal: Hex | null;
  /** The hexes it came through, newest first: its body lies along them, and they stay warm a little while. */
  trail: Hex[];
}

/** The deeper levels (GAME_DESIGN.md §5.1): made when the hydra first goes down to them. */
export interface DepthsState {
  /** The level the hydra is on while her layer is `deep` (2 = level -2); the last deep one she was on otherwise. */
  level: number;
  /** Levels made so far, by number ("2" to "5"). */
  levels: Record<string, UndergroundLevel>;
  /** The deepest level she has stood on (1 = only -1). */
  deepest: number;
}

export interface RunState {
  readonly seed: number;
  /** The hydra's generation in her lineage (1 = the first), and her lineage's name. */
  generation: number;
  lineageName: string;
  turn: number;
  map: HexMap;
  hydra: Hydra;
  visibility: Visibility;
  /** 0–100. Stored with fractions; show it rounded down. */
  alert: number;
  resources: Resources;
  /**
   * The encounter the hydra stepped on (or the Order's unit she met: `unitId`, or the guard of a Flame Shrine), on the
   * map she is on (`layer`), until its battle is resolved.
   */
  pendingBattle: { at: Hex; layer: Layer; groupId: string; unitId?: string; defense?: boolean; castlePart?: number } | null;
  /** The shrine the hydra stands at, until its blessing is accepted or refused. */
  pendingShrine: Hex | null;
  /** The place the hydra stands at, or the threshold it stands next to, while its panel is open. */
  pendingPlace: Hex | null;
  /** Echoes heard so far. */
  echoes: HeardEcho[];
  /** Hidden thresholds whose draught the hydra has felt (hex keys). */
  draughtsFelt: string[];
  battlesFought: number;
  /** The deepest ring the hydra has stood in (0 = only the lair's swamp). */
  deepestRing: number;
  /** Next free number for ids of heads grown in battles. */
  nextId: number;
  /** Random numbers for things that happen on the map (e.g. which heads grow from a healed scar). */
  rngState: number;
  /** The hydra died: this run is over. */
  over: boolean;
  /** She put out the Eternal Flame (GAME_DESIGN.md §4, §5.7): this run is won, and over too. */
  won: boolean;
  /** Where she fell and to whom (an encounter group and its enemy types), once she has died. */
  deathCause: { at: Hex; groupId: string; enemyTypes: string[] } | null;
  story: StoryState;
  /** The event the hydra stands at, until its panel is closed; `result` once a choice is made. */
  pendingEvent: PendingEvent | null;
  /** Hexes of a fresh Cinder Bore that still burn: hex key → the last turn they burn. */
  hotUntil: Record<string, number>;
  /** The Order of the Eternal Flame: how alarmed it is, and who it has sent down. */
  order: OrderState;
  lair: LairState;
  surface: SurfaceState;
  depths: DepthsState;
  /** The world events of this life (sim/turn/worldEvents.ts; missing in saves from before them, made at the next world turn). */
  worldEvents?: WorldEventsState;
  /** The Song and what the trees remember in this life (missing in saves from before them: talentsOf makes it). */
  talents?: TalentsState;
  /** The song in the heads (madness.ts; missing in saves from before it). */
  madness?: MadnessState;
  /** The Serpent's prophecy for this life (prophecy.ts; null when prophecies.json has none). */
  prophecy?: { id: string; fulfilled: boolean } | null;
}

/** The song in the heads in this life: how much each head has listened since its last obsession, and how many thresholds the Fraying has passed. */
export interface MadnessState {
  listened: Record<string, number>;
  passed: number;
  /** Not used any more (a full bar is Hydra.lostInSong); kept for old saves. */
  warned?: boolean;
  rngState: number;
}

/** The event the hydra stands at (GAME_DESIGN.md §10). */
export interface PendingEvent {
  at: Hex;
  eventId: string;
  /** The choices made so far in its earlier scenes (a choice's index in its scene, and whether its gamble won). */
  path: Array<{ choice: number; success: boolean }>;
  /** Which choices of the scene now open are shown (indices), when the scene draws only some. */
  shown: number[];
  /** What came of the last scene, as rolled (shown above the choices of the next one); null in the first scene. */
  previous: EventOutcome | null;
  /** For each scene opened so far (by depth): its choices shown but locked (a head, a cost...); the site waits for them. */
  locks?: number[][];
  /** The end of the event: what came of the last choice, as rolled. */
  result: { text: string; choice: number; success: boolean; outcome: EventOutcome } | null;
  /** What a quest's giver says to an heiress coming back to a step her mother began (quests.ts questGreeting). */
  greeting?: string;
}

export type RunEvent =
  | { type: 'moved'; path: Hex[] }
  /** The test panel changed the run (testTools.ts): only the screen redraws. */
  | { type: 'testChanged' }
  | { type: 'carried'; path: Hex[] }
  | { type: 'discovered'; count: number }
  | { type: 'collected'; resource: 'muck' | 'moisture'; amount: number; rich: boolean; at: Hex }
  | { type: 'remainsFound'; at: Hex; pool: string; line: number; loot: Loot }
  | { type: 'hoardTaken'; at: Hex; loot: Loot }
  | { type: 'battleStarted'; at: Hex }
  | { type: 'battleWon'; at: Hex; bones: number; silenced: boolean }
  | { type: 'shrineReached'; at: Hex; blessingId: string }
  | { type: 'blessingAccepted'; blessingId: string }
  | { type: 'blessingRefused'; blessingId: string }
  /** A marking shrine: its mark (a mutation) was taken. */
  | { type: 'markAccepted'; mutationId: string }
  | { type: 'placeReached'; at: Hex; placeId: string; firstVisit: boolean }
  | { type: 'placeAction'; at: Hex; placeId: string; actionId: string; gain: Loot }
  | { type: 'landmarkSighted'; at: Hex; placeId: string }
  /** The first chasm seen on a level: what the heads say about it (depths.json chasms firstLook). */
  | { type: 'chasmSeen'; level: number; line: string }
  /** A Cinderkin went down into the floor (shy of the hydra, or after meeting her), from `at`. */
  | { type: 'wormBurrowed'; wormId: string; at: Hex }
  /** A Cinderkin came up out of the floor at `at`. */
  | { type: 'wormSurfaced'; wormId: string; at: Hex }
  | { type: 'cinderBreakthrough'; at: Hex; size: 'small' | 'great' }
  /**
   * A world event (worldEvents.json): announced for a coming turn (where it will happen, if it is a spot), happening
   * now (hit: it came down where she stands), what it left wearing off, or one announced that came to nothing.
   */
  | { type: 'worldEventWarned'; id: string; at: Hex | null; hexes: Hex[]; turns: number; line: WorldEventLine | null }
  | { type: 'worldEventHappened'; id: string; at: Hex | null; hexes: Hex[]; hit: boolean; line: WorldEventLine | null }
  | { type: 'worldEventEnded'; id: string; hexes: Hex[] }
  | { type: 'worldEventFizzled'; id: string }
  /** The hydra walked onto a Cinderkin: its event opens (eventId), or it only lets her by (null). */
  | { type: 'wormMet'; wormId: string; at: Hex; eventId: string | null }
  | { type: 'echoHeard'; echo: HeardEcho }
  | { type: 'draughtFelt'; at: Hex; thresholdId: string }
  | { type: 'thresholdFound'; at: Hex; thresholdId: string }
  | { type: 'thresholdReached'; at: Hex; thresholdId: string }
  | { type: 'thresholdDug'; at: Hex; thresholdId: string; dug: number; needed: number }
  | { type: 'thresholdOpened'; at: Hex; thresholdId: string }
  | { type: 'thresholdRevealed'; at: Hex; thresholdId: string }
  /** The Cinderkin melted a tunnel: `path` from one ring to the other, its threshold at `at`. */
  | { type: 'tunnelBored'; at: Hex; path: Hex[] }
  /** The Cinderkin found no rock thin enough nearby, and wandered off. */
  | { type: 'boreFailed' }
  /** A Cinderkin shaft opened next to the hydra: stairs down that no seal stops. */
  | { type: 'shaftOpened'; at: Hex }
  | { type: 'burned'; at: Hex; amount: number }
  | { type: 'tunnelCooled' }
  | { type: 'mutationGained'; id: string }
  | { type: 'conditionStarted'; id: string; turns: number }
  | { type: 'conditionEnded'; id: string }
  | { type: 'rested'; healedScars: number; newHeadIds: string[] }
  | { type: 'waited' }
  /** silent: she meditated in a place of silence, so there was nothing to hear (no Resonance, no Serpent). */
  | { type: 'meditated'; heard: boolean; silent?: true }
  | { type: 'evolved'; formId: string }
  | { type: 'verseLearned'; verseId: string }
  | { type: 'resonanceGained'; amount: number }
  | { type: 'wrongSong' }
  | { type: 'blissFelt' }
  | { type: 'lullabySung'; at: Hex }
  | { type: 'serpentAnswered'; at: Hex | null }
  | { type: 'songLinesShown'; at: Hex | null }
  | { type: 'chrysalisWoke' }
  | { type: 'dug'; at: Hex }
  | { type: 'hydraDied' }
  | { type: 'eventReached'; at: Hex; eventId: string }
  | { type: 'eventResolved'; at: Hex; eventId: string; choice: number; success: boolean }
  /** An event led on: a new event site (with this event) lies at `at`, known on the map. */
  | { type: 'leadPlaced'; at: Hex; eventId: string }
  /** A lead found no free hex far enough away: nothing was placed. */
  | { type: 'leadLost'; eventId: string }
  /** A quest chain moved on (quests.ts): it began, a step was done, or it ended. */
  | { type: 'questAdvanced'; chainId: string; state: 'begun' | 'advanced' | 'ended' }
  /** An expedition of the Order turned back before setting out (quests.json expeditionTurnsBack). */
  | { type: 'expeditionTurnedBack' }
  | { type: 'dialogueQueued'; id: string }
  /** The Alert reached a stage (order.json alertStages): the Order does more from now on. */
  | { type: 'alertStage'; stageId: string }
  /** People of the Order came down a Passage (or the Old Workings shaft); `seen`: in the hydra's sight. */
  | { type: 'orderArrived'; unitId: string; kind: OrderUnitKind; at: Hex; seen: boolean }
  /** One of the Order's units walked `path` (its old hex not included) in the world turn. */
  | { type: 'orderMoved'; unitId: string; path: Hex[] }
  /** A patrol (or another unit) walked onto the hydra: a battle. */
  | { type: 'orderAttacked'; unitId: string; at: Hex }
  /** After a battle, a messenger runs for the nearest Passage. */
  | { type: 'messengerSent'; unitId: string; at: Hex }
  /** He got there: the Alert rises. */
  | { type: 'messengerEscaped'; unitId: string; alert: number }
  /** The hydra caught him: `line` is which of order.json messengers.eatenLines is said. */
  | { type: 'messengerEaten'; at: Hex; bones: number; alert: number; line: number }
  /** An expedition (or the Great Burning) sets out for the lair. */
  | { type: 'expeditionSent'; unitId: string; kind: OrderUnitKind; at: Hex }
  /** It found the lair empty and camps in it: it killed a Broodling guarding it, or broke an egg. */
  | { type: 'lairRaided'; unitId: string; killed: 'defender' | 'egg' }
  /** The Great Burning is beaten: a new act begins, the Alert starts again, and the Order is stronger. */
  | { type: 'actBegins'; act: number }
  /** The lair's panel opened (the hydra came home, or tapped the lair). */
  | { type: 'lairOpened' }
  | { type: 'eggLaid'; eggId: string }
  | { type: 'hatchingStarted'; eggId: string; role: BroodlingRole }
  /** Old Mother Toad hid an egg for the lineage (GAME_DESIGN.md §12), with the mutations it carries. */
  | { type: 'eggHidden'; eggId: string; mutations: string[] }
  /** A Tithe Collector got away from the battle with this much. */
  | { type: 'titheTaken'; muck: number; moisture: number; bones: number }
  | { type: 'headLevelled'; headId: string; name: string; level: number }
  | { type: 'hatched'; eggId: string; role: BroodlingRole; scoutId: string | null }
  /** A scout walked `path` in the world turn. */
  | { type: 'scoutMoved'; scoutId: string; path: Hex[] }
  | { type: 'scoutKilled'; scoutId: string; at: Hex }
  /** A lost battle for the lair: eggs the Order broke. */
  | { type: 'eggsBroken'; count: number }
  | { type: 'turnEnded'; turn: number }
  /** The song in the heads (GAME_DESIGN.md §10.1): the Fraying rose or fell by `amount` (an event, a verse, the Serpent). */
  | { type: 'frayingChanged'; amount: number }
  /** The song settled on a head. */
  | { type: 'obsessionCaught'; headId: string; headName: string; obsessionId: string }
  /** Resting in the lair took every obsession away. */
  | { type: 'obsessionsCalmed' }
  /** A place of silence let the newest obsession go (an event's easeObsession). */
  | { type: 'obsessionEased'; headId: string; headName: string; obsessionId: string }
  /** The bar is full: if it still is at the end of the turn, she follows the song. */
  | { type: 'frayingFull'; turnsLeft: number | null }
  | { type: 'songPulls'; turnsLeft: number }
  | { type: 'songLoosened' }
  | { type: 'relicFound'; relicId: string }
  | { type: 'relicLeft'; relicId: string }
  | { type: 'relicSetComplete'; setId: string }
  | { type: 'prophecyFulfilled'; prophecyId: string; mutationId: string }
  /** She stood on a Passage: its panel opened. */
  | { type: 'passageReached'; at: Hex; layer: Layer }
  /** She reached stairs to another depth level (their panel opens). */
  | { type: 'stairsReached'; at: Hex; down: boolean }
  /** She went up or down a Passage, or stairs (then `level` is the depth level she is on now, 1 for -1, and `down` says which way). */
  | { type: 'climbed'; layer: Layer; at: Hex; level?: number; down?: boolean }
  /** Exhale Mist: mist now lies on these hexes (or was breathed ahead of her on the way: in `moved`). */
  | { type: 'mistExhaled'; hexes: Hex[]; moisture: number }
  /** Mist breathed ahead of her, step by step, on the way she walked. */
  | { type: 'mistBreathed'; hexes: Hex[]; moisture: number }
  /** No mist under her: Exposed, losing `bodyHp`. */
  | { type: 'exposed'; bodyHp: number; alert: number }
  /** In mist again. */
  | { type: 'covered' }
  | { type: 'nightFalls' }
  /** Dawn of a new day; `windy`: mist fades faster today. */
  | { type: 'dayBreaks'; windy: boolean }
  /** Something picked up on the surface; `revealed`: the hidden threshold it showed, if any. */
  | { type: 'findTaken'; at: Hex; findId: string; loot: Loot; revealed: Hex | null }
  /** A Flame Shrine put out: the Alert changed by `alert`, and mist lies round it for good. */
  | { type: 'shrineOut'; at: Hex; alert: number; left: number }
  /** Torchbearers set out to light a Flame Shrine again. */
  | { type: 'relightSent'; unitId: string; at: Hex; shrine: Hex }
  /** A mist source woke (an event's choice), or Bellows Brothers dried one, or one held long enough became a bog. */
  | { type: 'sourceWoken'; at: Hex; sourceId: string }
  | { type: 'sourceDried'; at: Hex }
  /** A village, a mill or a watchtower raided (deeds.json raids): left a ruin, or empty. */
  | { type: 'settlementRaided'; at: Hex; settlementId: string; mark: RaidMark }
  /** A raid in a rampage (deeds.json raids.streak): the streak so far and what it added. */
  | { type: 'raidStreak'; at: Hex; count: number; bones: number; muck: number; movement: number }
  | { type: 'becameBog'; at: Hex }
  /** Bellows Brothers set out from `at` to dry the source at `source`. */
  | { type: 'bellowsSent'; unitId: string; at: Hex; source: Hex }
  /** Spores planted on level -1, a chimney in `turns` turns; they grew up into stone; a chimney has grown. */
  | { type: 'sporesPlanted'; at: Hex; turns: number }
  | { type: 'sporesFailed'; at: Hex }
  | { type: 'chimneyGrown'; at: Hex }
  /** They lit it: it burns again, guarded by them, and its mist fades from now on. */
  | { type: 'shrineRelit'; at: Hex; alert: number }
  /** At the castle's walls: its panel opened (`open`: the gate is open). */
  | { type: 'castleReached'; at: Hex; open: boolean }
  /** Enough Flame Shrines are out: the castle's gate opened; or, a shrine lit again, it shut (without gate.staysOpen). */
  | { type: 'castleOpened' }
  | { type: 'castleShut' }
  /** A part of the castle taken (castle.json parts): the next one waits (null: none, the Eternal Flame is out). */
  | { type: 'castlePartWon'; partId: string; nextPartId: string | null }
  /** The Eternal Flame is out: the run is won. */
  | { type: 'eternalFlameOut'; at: Hex };

export interface Reachable {
  cost: number;
  /** Steps from the hydra's position (excluded) to the target (included). */
  path: Hex[];
  /** On the surface: Moisture it takes to breathe mist ahead on the way. */
  moisture?: number;
}

/** A travel plan: the way to a hex further than one turn, and the turn each step is taken in (0 = this turn). */
export interface Journey extends Reachable {
  turns: number[];
}

/** What a verse of the Song does (talents.json). Missing = nothing. */
export interface VerseEffects {
  meditateCooldown?: number;
  meditateHealing?: number;
  waitTurns?: number;
  echoRange?: number;
  sight?: number;
  myceliumSight?: number;
  meditateResonance?: number;
  ignoresDepth?: number;
  bliss?: number;
  songLines?: number;
  lullaby?: number;
  serpentAnswers?: number;
}

export interface VerseRules {
  id: string;
  /** Its strand (stillness, hearing, voice), or null for Dissonance. */
  strand: string | null;
  /** 1 to 4 on the spiral; 0 for Dissonance. */
  ring: number;
  cost: number;
  fraying: number;
  effects: VerseEffects;
}

/** The talent trees (talents.json, GAME_DESIGN.md §12.1). */
export interface TalentRules {
  flesh: {
    /** Bones for a form of each tier (1 first). */
    tierCosts: readonly number[];
    burrowCost: number;
    burrowAlert: number;
    /** Each branch: its tiers, each two forms (mutation ids). */
    branches: ReadonlyArray<{ id: string; tiers: ReadonlyArray<readonly [string, string]> }>;
  };
  song: {
    verses: readonly VerseRules[];
    resonance: { meditate: number; resonantPlace: number; newLand: number; discovery: number };
    resonantBiomes: readonly string[];
    resonantFromLevel: number;
    myceliumBiomes: readonly string[];
    frayingMissChance: number;
    lullabyRange: number;
    discoveryEvents: readonly string[];
  };
}

/** The Song in this life, and the once-in-a-life things of both trees. */
export interface TalentsState {
  resonance: number;
  /** Verses she knows: her lineage's, then those she learned. */
  verses: string[];
  fraying: number;
  /** The deepest level (1 = -1) where she meditated at a resonant place; 0: nowhere yet. */
  resonantDepth: number;
  /** Once-in-a-life things done: bliss, lullaby, serpentAnswers, chrysalis. */
  used: string[];
  rngState: number;
}
