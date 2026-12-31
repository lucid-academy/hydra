// Shapes of the data files in src/data/. If a JSON file doesn't match,
// the game stops at startup with a readable message instead of failing silently.
// `.strict()` means unknown fields are errors too, so typos in field names get caught.

import { z } from 'zod';
import { DECORATION_KINDS } from '../assets/mapArt';
import { DEAD_END_CONTENTS, PATCH_FINDS, RAID_MARKS } from '../sim/map';
import { effectSchema, rummageFindSchema, skillSchema, statusesIn } from './battleSchemas';

const hexColor = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'expected a color like "#1a2b3c"');

/**
 * A strict object that may also hold a `"//"` note. JSON has no comments,
 * so `"//": "TODO(design): ..."` is how data files carry them.
 */
function section<T extends z.ZodRawShape>(shape: T) {
  return z.object({ ...shape, '//': z.string().optional() }).strict();
}

/**
 * Entries by id (`{ "rubbleChoke": {...}, "rootWall": {...} }`), which may also hold a `"//"` note.
 * The note is dropped before checking, so it never counts as an entry.
 */
function entries<T extends z.ZodType>(value: T) {
  return z.preprocess(
    (raw) => (raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw).filter(([key]) => key !== '//')) : raw),
    z.record(z.string(), value),
  );
}

const share = z.number().min(0).max(1);
/** A range [from, to]: each world (or each thing) gets a whole number from `from` to `to`. */
const intRange = (min = 0) =>
  z.tuple([z.number().int().min(min), z.number().int().min(min)]).refine(([from, to]) => from <= to, 'the first number must not be bigger than the second');
/** A range [from, to] of shares (0–1). */
const shareRange = z.tuple([share, share]).refine(([from, to]) => from <= to, 'the first number must not be bigger than the second');
/** Weights by id, e.g. { "remains": 40, "shrine": 20 }: bigger comes up more often. */
const weights = z.record(z.string(), z.number().min(0)).refine((w) => Object.values(w).some((v) => v > 0), 'needs at least one weight above 0');
/** Resources a find gives. */
const lootSchema = section({ muck: z.number().int().min(0).optional(), moisture: z.number().int().min(0).optional(), bones: z.number().int().min(0).optional() });
/** Board sizes must be odd, so the board has a middle hex for the hydra's body. */
const oddBoardSize = z.number().int().min(5).refine((n) => n % 2 === 1, 'must be an odd number (5, 7, 9, …) so the board has a middle hex');
/** Distances on the battle board, in hexes. */
const hexes = z.number().int().min(1);

const terrainRulesSchema = section({
  // null = impassable
  moveCost: z.number().int().positive().nullable(),
  blocksSight: z.boolean(),
});

export const balanceSchema = section({
  map: section({
    movementPointsPerTurn: z.number().int().positive(),
    sightRangeHexes: z.number().int().positive(),
    undergroundRadius: z.number().int().min(8),
    landmarkSightRange: z.number().int().min(0),
    echoRange: z.number().int().min(0),
    // The Near / Far views of the map (GAME_DESIGN.md §5.9): its zoom, 1 = the usual size on a computer.
    view: section({ near: z.number().positive(), far: z.number().positive() }),
    // Fast lanes (GAME_DESIGN.md §5.2): what a step costs with a current, and a corridor's share of the usual cost.
    fastLanes: section({ currentCost: z.number().min(0), corridorCostShare: z.number().positive().max(1) }),
  }),
  terrain: section({
    water: terrainRulesSchema,
    mud: terrainRulesSchema,
    roots: terrainRulesSchema,
    salt: terrainRulesSchema,
    rock: terrainRulesSchema,
    // The surface's ground (M4).
    field: terrainRulesSchema,
    forest: terrainRulesSchema,
    hill: terrainRulesSchema,
  }),
  undergroundGenerator: section({
    lairRadius: z.number().int().min(1),
    swampReach: z.number().int().min(0),
    lairExits: intRange(1),
    ringCenterOffset: z.number().min(0),
    edgeWobble: z.number().min(0),
    minRingWidth: z.number().int().min(2),
    bandThickness: z.tuple([z.number().min(1), z.number().min(1)]).refine(([from, to]) => from <= to, 'the first number must not be bigger than the second'),
    chamberSpacing: z.number().int().min(2),
    corridors: section({ narrowShare: share, extraLinkShare: z.number().min(0), winding: z.number().min(0) }),
    deadEndSpur: intRange(1),
    deadEndPocket: intRange(1),
    thresholdSpacing: z.number().min(0).max(0.5),
    encounterSpacing: z.number().int().min(1),
    encounterMinDistanceFromLair: z.number().int().min(1),
    passages: section({ firstRing: z.number().int().min(1), secondRings: z.array(z.number().int().min(1)).min(1) }),
    locationsPerBiome: intRange(0),
    maxRarePlaces: z.number().int().min(0),
    seenRarePlaceChance: share,
    undertowLength: intRange(2),
    // Fast lanes (GAME_DESIGN.md §5.2): currents laid along the water of these biomes, old corridors in these.
    fastLanes: section({
      currentBiomes: z.array(z.string().min(1)),
      currents: intRange(0),
      currentLength: intRange(2),
      corridorBiomes: z.array(z.string().min(1)),
    }),
    rings: z
      .array(
        section({
          outerEdge: z.number().positive(),
          mainBiomes: z.array(z.string().min(1)).min(1),
          mainBiomeShare: shareRange,
          patches: intRange(0),
          patchBiomes: weights,
          chambers: intRange(1),
          chamberSize: intRange(1),
          deadEnds: intRange(0),
          deadEndContents: z.partialRecord(z.enum(DEAD_END_CONTENTS), z.number().min(0)).refine((w) => Object.values(w).some((v) => (v ?? 0) > 0), 'needs at least one weight above 0'),
          minShrines: z.number().int().min(0),
          encounters: z.number().int().min(0),
          encounterTier: z.number().int().min(1),
          muckDeposits: z.number().int().min(0),
          moistureSources: z.number().int().min(0),
          eventSites: z.number().int().min(0),
          thresholds: section({ count: intRange(1), kinds: weights }).nullable(),
        }),
      )
      .min(1)
      .superRefine((rings, ctx) => {
        rings.forEach((ring, k) => {
          const last = k === rings.length - 1;
          if (last && ring.thresholds !== null) ctx.addIssue({ code: 'custom', path: [k, 'thresholds'], message: 'the last ring has nothing further out, so its thresholds must be null' });
          if (!last && ring.thresholds === null) ctx.addIssue({ code: 'custom', path: [k, 'thresholds'], message: 'every ring but the last needs thresholds to the next ring' });
          // One dead end of a ring with thresholds holds its Draught Crack.
          const freeDeadEnds = ring.deadEnds[0] - (last ? 0 : 1);
          if (ring.minShrines > freeDeadEnds) ctx.addIssue({ code: 'custom', path: [k, 'minShrines'], message: `more than the dead ends can hold (at least ${freeDeadEnds} besides the Draught Crack's)` });
          if (k > 0 && ring.outerEdge <= rings[k - 1]!.outerEdge) ctx.addIssue({ code: 'custom', path: [k, 'outerEdge'], message: 'must be further out than the ring before' });
        });
      }),
  }),
  resources: section({
    muckPerDeposit: z.number().int().positive(),
    moisturePerSource: z.number().int().positive(),
    // A Rich Deposit holds this many times a normal one.
    richDepositMultiplier: z.number().int().min(1),
    bonesPerEnemy: z.number().int().min(0),
  }),
  alert: section({
    min: z.number(),
    max: z.number(),
    perHexDiscovered: z.number().min(0),
    perBattle: z.number().min(0),
  }),
  battle: section({
    ticksPerSecond: z.number().int().positive(),
    boardColumns: oddBoardSize,
    boardRows: oddBoardSize,
    bodyMaxHp: z.number().positive(),
    bodyStepSeconds: z.number().positive(),
  }),
  healing: section({
    bodyHpPerTurn: z.number().min(0),
    headHpPerTurn: z.number().min(0),
  }),
  // Tools for testing in the game itself; turn them off for a real release.
  testTools: section({
    panel: z.boolean(),
    unlimitedMoves: z.number().int().positive(),
    biomeColors: z.array(z.string().regex(/^#[0-9a-fA-F]{6}$/)).min(1),
    autoResolveButton: z.boolean(),
    autoResolveMaxSeconds: z.number().positive(),
    autoResolveNeverLoses: z.boolean(),
  }),
  stillness: section({
    needsFullMoves: z.boolean(),
    wait: section({ condition: z.string().min(1) }),
    meditate: section({ cooldownTurns: z.number().int().min(0), extraHealingTurns: z.number().min(0) }),
  }),
});

const attackSchema = section({
  damage: z.number().min(0),
  cooldownSeconds: z.number().positive(),
  // For heads: hexes from the body. For humans: hexes from where they stand (1 = next hex).
  range: hexes,
});

export const headsSchema = section({
  maxHeads: z.number().int().min(1),
  regrowSeconds: z.number().positive(),
  startingHeads: z.array(z.string()).min(1),
  hatchlingClassPool: z.array(z.string()).min(1),
  experience: section({
    perBattleWon: z.number().min(0),
    perKill: z.number().min(0),
    // Experience needed for level 2, 3, 4…, counted from the start: each more than the one before.
    experienceForLevel: z
      .array(z.number().positive())
      .min(1)
      .refine((list) => list.every((n, i) => i === 0 || n > list[i - 1]!), 'each level must need more experience than the one before'),
    maxHpPercentPerLevel: z.number().min(0),
    damagePercentPerLevel: z.number().min(0),
  }),
  classes: z.record(
    z.string(),
    section({
      displayName: z.string().min(1),
      color: hexColor,
      maxHp: z.number().positive(),
      attack: attackSchema.extend({
        // The attack's name, shown on the head card.
        name: z.string().min(1).optional(),
        // true = the head goes out to bite its target, and can be hit back there.
        melee: z.boolean().optional(),
        tags: z.array(z.string()),
        // Status (from combos.json) put on the enemy this attack hits, and for how long (leave out for the status's own duration).
        appliesStatus: z.string().min(1).optional(),
        statusSeconds: z.number().positive().optional(),
        // The attack leaves a Mist cloud where it lands.
        createsMistCloud: z.boolean().optional(),
        // Killing a human with this attack eats it and heals the body by this much (Glutton).
        devourHeal: z.number().min(0).optional(),
        // The head licks the most wounded head first and heals it by this much (Tender).
        healsHeads: z.number().min(0).optional(),
        // Chance that a hit also does one of randomEffects (The Spare).
        randomEffectChance: z.number().min(0).max(1).optional(),
        randomEffects: z.array(effectSchema).optional(),
      }),
      // Three skill ids from "skills" below: a head takes two of them into battle (keys Q and W).
      skills: z.array(z.string().min(1)).length(3),
      // The ultimate skill (key E).
      ultimate: z.string().min(1).optional(),
      // Once per battle the head takes over for a while (The Spare's Bad Idea).
      badIdea: section({ seconds: z.number().positive(), earliestSecond: z.number().min(0), latestSecond: z.number().min(0) }).optional(),
    }),
  ),
  skills: z.record(z.string(), skillSchema),
  rummage: z.array(rummageFindSchema),
  names: z.array(z.string().min(1)).min(9),
}).superRefine((data, ctx) => {
  // Class names used in lists must exist in "classes".
  for (const listName of ['startingHeads', 'hatchlingClassPool'] as const) {
    data[listName].forEach((id, i) => {
      if (!(id in data.classes)) {
        ctx.addIssue({ code: 'custom', path: [listName, i], message: `unknown head class "${id}"; known: ${Object.keys(data.classes).join(', ')}` });
      }
    });
  }
  for (const [classId, cls] of Object.entries(data.classes)) {
    const used = [...cls.skills, ...(cls.ultimate ? [cls.ultimate] : [])];
    used.forEach((skillId, i) => {
      if (!(skillId in data.skills)) {
        const path = i < cls.skills.length ? ['classes', classId, 'skills', i] : ['classes', classId, 'ultimate'];
        ctx.addIssue({ code: 'custom', path, message: `unknown skill "${skillId}"; known: ${Object.keys(data.skills).join(', ')}` });
      }
    });
    if (new Set(cls.skills).size !== cls.skills.length) ctx.addIssue({ code: 'custom', path: ['classes', classId, 'skills'], message: 'the same skill is listed twice' });
    if (cls.badIdea && cls.badIdea.earliestSecond > cls.badIdea.latestSecond) {
      ctx.addIssue({ code: 'custom', path: ['classes', classId, 'badIdea'], message: 'earliestSecond must not be after latestSecond' });
    }
  }
  for (const [skillId, skill] of Object.entries(data.skills)) {
    const aimed = skill.target === 'enemy' || skill.target === 'hex';
    if (aimed && skill.range === undefined) ctx.addIssue({ code: 'custom', path: ['skills', skillId, 'range'], message: `a skill aimed at a${skill.target === 'enemy' ? 'n enemy' : ' hex'} needs a range` });
    if (skill.hitMultiplier && skill.target !== 'enemy') ctx.addIssue({ code: 'custom', path: ['skills', skillId, 'hitMultiplier'], message: 'only skills aimed at an enemy can hit' });
    const area = skill.area?.shape ?? 'single';
    if ((area === 'single' || area === 'nearest') && skill.target !== 'enemy' && (skill.effects ?? []).length > 0) {
      ctx.addIssue({ code: 'custom', path: ['skills', skillId, 'area'], message: `area "${area}" needs a skill aimed at an enemy` });
    }
  }
  data.rummage.forEach((find, i) => {
    if (find.type === 'healClass' && !(find.classId in data.classes)) {
      ctx.addIssue({ code: 'custom', path: ['rummage', i, 'classId'], message: `unknown head class "${find.classId}"` });
    }
  });
});

export const ENEMY_BEHAVIORS = ['fighter', 'headhunter', 'torchbearer', 'collector'] as const;

export const enemiesSchema = section({
  types: z.record(
    z.string(),
    section({
      displayName: z.string().min(1),
      maxHp: z.number().positive(),
      armor: z.number().min(0),
      // Seconds one step from a hex to the next takes.
      stepSeconds: z.number().positive(),
      attack: attackSchema,
      bonusDamageVsHeads: z.number().positive().optional(),
      cauterizeSeconds: z.number().positive().optional(),
      behavior: z.enum(ENEMY_BEHAVIORS),
      // Statuses (combos.json) that never take hold on this type, e.g. knights and "terrified".
      immuneTo: z.array(z.string().min(1)).optional(),
      // A ranged attacker that sees nothing through Mist but what is right next to it (crossbowmen).
      blindInMist: z.boolean().optional(),
      // Attacks from afar before it runs out (crossbow bolts); after that it fights up close, at range 1.
      shots: z.number().int().min(0).optional(),
      // Walks faster (step time multiplied by stepMultiplier) until its first blow, which hits firstHitMultiplier times harder.
      charge: section({ stepMultiplier: z.number().positive(), firstHitMultiplier: z.number().positive() }).optional(),
      // collector behavior: seconds it spends counting next to the body before it runs for the edge.
      collectSeconds: z.number().positive().optional(),
      // A boss: named over the board with a big HP bar.
      boss: z.boolean().optional(),
      // Censer Priest: every everySeconds he stops and swings his censer for swingSeconds (Screamer, Miracle and anything
      // that stops channelling stop it). Then, within radius of him: Mist clouds lying wholly inside are gone and the rest
      // has a hole for smokeSeconds; his brothers lose their statuses (but keepsStatuses) and hit damageBoostPercent more for boostSeconds.
      censer: section({
        everySeconds: z.number().positive(),
        swingSeconds: z.number().positive(),
        radius: z.number().int().min(0),
        smokeSeconds: z.number().positive(),
        damageBoostPercent: z.number(),
        boostSeconds: z.number().positive(),
        keepsStatuses: z.array(z.string().min(1)).optional(),
      }).optional(),
      // Brazier Bearer: carries count braziers. Within fromBody hexes of the body's edge he sets one down where he stands
      // (setDownSeconds, a channel), then waits everySeconds. A lit brazier dries the ground within dryRadius (the body steps
      // bodySlowMultiplier times slower there) and keeps Mist off within mistRadius.
      braziers: section({
        count: z.number().int().min(0),
        fromBody: z.number().int().min(0),
        setDownSeconds: z.number().positive(),
        everySeconds: z.number().positive(),
        dryRadius: z.number().int().min(0),
        mistRadius: z.number().int().min(0),
        bodySlowMultiplier: z.number().min(1),
      }).optional(),
    }),
  ),
  encounterGroups: z
    .array(
      section({
        id: z.string().min(1),
        // 1 = met near the lair; higher tiers further out (undergroundGenerator.encounters in balance.json).
        tier: z.number().int().min(1),
        weight: z.number().positive(),
        members: z.array(z.string()).min(1),
        // Only the Order brings this group (order.json): it never waits on the map as an encounter.
        orderOnly: z.boolean().optional(),
        // Only an event's battle brings this group (events.json "battle"): it never waits on the map either.
        eventOnly: z.boolean().optional(),
      }),
    )
    .min(1),
}).superRefine((data, ctx) => {
  data.encounterGroups.forEach((group, g) => {
    group.members.forEach((id, m) => {
      if (!(id in data.types)) {
        ctx.addIssue({ code: 'custom', path: ['encounterGroups', g, 'members', m], message: `unknown enemy type "${id}"; known: ${Object.keys(data.types).join(', ')}` });
      }
    });
  });
  for (const [id, type] of Object.entries(data.types)) {
    if (type.behavior === 'torchbearer' && type.cauterizeSeconds === undefined) {
      ctx.addIssue({ code: 'custom', path: ['types', id, 'cauterizeSeconds'], message: 'torchbearer behavior needs cauterizeSeconds' });
    }
    if (type.behavior === 'collector' && type.collectSeconds === undefined) {
      ctx.addIssue({ code: 'custom', path: ['types', id, 'collectSeconds'], message: 'collector behavior needs collectSeconds' });
    }
  }
});

/** Kinds of open ground a biome can have (rock is wherever the caves are not). Field, forest and hill are the surface's. */
export const GROUND_TYPES = ['water', 'mud', 'roots', 'salt', 'field', 'forest', 'hill'] as const;
const SURFACE_GROUND: readonly string[] = ['field', 'forest', 'hill'];

/** A range of scales, from smaller to bigger (1 = the picture's own size). */
const range01 = z.tuple([z.number().positive(), z.number().positive()]);

const biomeSchema = section({
  displayName: z.string().min(1),
  // Under its name when a hydra first finds it (the Big World, GAME_DESIGN.md §9.2).
  discoveryLine: z.string().min(1).optional(),
  decorations: z.array(z.enum(DECORATION_KINDS)),
  ground: z.partialRecord(z.enum(GROUND_TYPES), share),
  // How likely encounters are here compared with other biomes (1 = normal, 1.5 = half as many again).
  encounterDensity: z.number().positive().optional(),
  // How its Big World pictures are used once they exist (map_props_, map_clump_; GAME_DESIGN.md §13).
  scenery: section({
    clumps: z.array(z.string().min(1)),
    clumpsInWater: z.array(z.string().min(1)),
    // Prop numbers as in the prompt: 1 is the sheet's first.
    propsInWater: z.array(z.number().int().min(1).max(12)),
    glowingProps: z.array(z.number().int().min(1).max(12)),
    // Man-made or odd props (a helmet, a cart): never a clump's favourite, at most one in a clump.
    rareProps: z.array(z.number().int().min(1).max(12)).optional(),
    // Tall props (a spire, a reed, a column): they lead a group, stand against walls, and are drawn smallest.
    tallProps: z.array(z.number().int().min(1).max(12)).optional(),
    // Small fillers (pebbles, a crumb of salt): scattered round a group's edge. The rest of the props are bushes.
    smallProps: z.array(z.number().int().min(1).max(12)).optional(),
    // Patches (numbers as in the prompt) that may lie on water, and on dry ground (default: none on water, all on land).
    patchesInWater: z.array(z.number().int().min(1).max(12)).optional(),
    patchesOnLand: z.array(z.number().int().min(1).max(12)).optional(),
    // Patches that tell something (footprints, a spilled sack): at most one in a chamber, never near a copy.
    storyPatches: z.array(z.number().int().min(1).max(12)).optional(),
    // Props and patches never laid out (2026-12-29, Piotr: no rail tracks, the world is roughly medieval).
    unusedProps: z.array(z.number().int().min(1).max(12)).optional(),
    unusedPatches: z.array(z.number().int().min(1).max(12)).optional(),
    // Size of each prop against its role's usual size, by prop number ("6": 0.45 draws the helmet at under half).
    propScales: z.record(z.string().regex(/^\d+$/, 'a prop number, like "6"'), z.number().positive()).optional(),
    // Size of each big clump against the usual, by its name.
    clumpScales: z.record(z.string(), z.number().positive()).optional(),
    // Props that look good together: a group takes one of these, the first prop leads it.
    propCombos: z.array(z.array(z.number().int().min(1).max(12)).min(2)).optional(),
    // The light its glowing props give (size and strength override the usual 0.55 / 0.5): tighter and dimmer in a biome that drowned in light.
    propGlow: section({ scale: z.number().positive(), alpha: z.number().min(0).max(1) }).optional(),
    // The chamber light of this biome, against BIOME_LIGHT.strength (1 = as other biomes).
    chamberLight: z.number().min(0).max(2).optional(),
    // Hexes in one of its groups (from, to), instead of sceneryLayout.groupSize: smaller for loose finds.
    groupSize: z.tuple([z.number().int().min(1), z.number().int().min(1)]).optional(),
    // Its leading prop stands once in a group, not in every core hex (things that were made, not things that grow).
    leaderOnce: z.boolean().optional(),
  }).optional(),
  // Its ground textures made darker or greyer on the map, by kind (mud, salt, water, roots, rock): brightness 1 and
  // saturation 1 = as drawn. For art brighter or more colourful than the rest of the underground.
  textureTone: z.partialRecord(z.enum([...GROUND_TYPES, 'rock']), section({ brightness: z.number().positive().max(2), saturation: z.number().min(0).max(2).optional() })).optional(),
  // grounds: a colour for each kind of ground, for its placeholder until its texture exists (else ground or water).
  colors: section({ ground: hexColor, detail: hexColor, water: hexColor, rock: hexColor, glow: hexColor, grounds: z.partialRecord(z.enum(GROUND_TYPES), hexColor).optional() }),
  // Its own rule on the map (GAME_DESIGN.md §9.2): what the player is told, and the numbers (all optional).
  mapRule: section({
    text: z.string().min(1),
    short: z.string().min(1),
    sight: z.number().int().optional(),
    seenFrom: z.number().int().optional(),
    echoRangeTimes: z.number().positive().optional(),
    battleAlertPercent: z.number().optional(),
    hiding: section({ grounds: z.array(z.enum(GROUND_TYPES)).min(1), seenWithin: z.number().int().min(0) }).optional(),
    sporeClouds: section({
      size: z.number().positive(),
      thickerThan: z.number().min(-1).max(1),
      driftPerTurn: z.number().min(0),
      seenWithin: z.number().int().min(0),
    }).optional(),
  }).optional(),
});

export const biomesSchema = section({
  lairBiome: z.string().min(1),
  // The land above (M4): laid out by surface.json, not by the rings.
  surfaceBiome: z.string().min(1),
  // How the scenery is laid out on the underground map (src/scenes/sceneryPlan.ts).
  sceneryLayout: section({
    bareShare: z.number().min(0).max(1),
    groupSpacing: z.number().int().min(1),
    groupSize: z.tuple([z.number().int().min(1), z.number().int().min(1)]),
    storyChance: z.number().min(0).max(1),
    storySpacing: z.number().int().min(0),
    sameImageSpacing: z.number().int().min(0),
    looseSmallChance: z.number().min(0).max(1),
    patchChance: section({ lush: z.number().min(0).max(1), bare: z.number().min(0).max(1) }),
    patchAlpha: z.number().min(0).max(1),
    patchSoftEdge: z.number().min(0).max(0.5),
    scale: section({ tall: range01, bush: range01, small: range01, story: range01, patch: range01, clump: range01 }),
    clumps: section({ oneFrom: z.number().int().min(1), twoFrom: z.number().int().min(1), awayFromLair: z.number().int().min(0), spacing: z.number().int().min(0) }),
  }),
  // A visual layer for city streets. Keep it out of the generator and the list of discoverable lands.
  cityBiome: biomeSchema,
  biomes: z.record(z.string(), biomeSchema),
}).superRefine((data, ctx) => {
  if (!(data.lairBiome in data.biomes)) {
    ctx.addIssue({ code: 'custom', path: ['lairBiome'], message: `unknown biome "${data.lairBiome}"; known: ${Object.keys(data.biomes).join(', ')}` });
  }
  if (!(data.surfaceBiome in data.biomes)) {
    ctx.addIssue({ code: 'custom', path: ['surfaceBiome'], message: `unknown biome "${data.surfaceBiome}"; known: ${Object.keys(data.biomes).join(', ')}` });
  }
  if (Object.keys(data.biomes).length < 3) ctx.addIssue({ code: 'custom', path: ['biomes'], message: 'needs the lair biome, the surface and at least one other' });
  for (const [id, biome] of Object.entries(data.biomes)) {
    const sum = Object.values(biome.ground).reduce((a, b) => a + (b ?? 0), 0);
    if (Math.abs(sum - 1) > 0.001) ctx.addIssue({ code: 'custom', path: ['biomes', id, 'ground'], message: `shares must add up to 1 (now ${sum})` });
    for (const name of biome.scenery?.clumpsInWater ?? []) {
      if (!biome.scenery?.clumps.includes(name)) ctx.addIssue({ code: 'custom', path: ['biomes', id, 'scenery', 'clumpsInWater'], message: `"${name}" is not one of its clumps` });
    }
    const above = Object.keys(biome.ground).filter((g) => SURFACE_GROUND.includes(g));
    if (id !== data.surfaceBiome && above.length > 0) ctx.addIssue({ code: 'custom', path: ['biomes', id, 'ground'], message: `${above.join(', ')}: only the surface has this ground` });
  }
});

/** What a blessing can change (see shrines.json). */
export const BLESSING_EFFECTS = ['movement', 'sight', 'bodyMaxHp', 'regeneration', 'alert', 'muck', 'moisture'] as const;
/** What a mutation can change (see mutations.json). */
export const MUTATION_EFFECTS = [
  'movement',
  'sight',
  'bodyMaxHp',
  'regeneration',
  'headMaxHpPercent',
  'startingHeads',
  'alertPercent',
  'findsPercent',
  'echoRange',
  'cauterizePercent',
  'exposedDamagePercent',
  'movementInWater',
  'rootsCost',
  'saltCost',
  'alertPerTurn',
  // The Flesh (talents.json, GAME_DESIGN.md §12.1).
  'meditateCooldown',
  'lurkingSteps',
  'bonesPercent',
  'burrow',
  'movementCarry',
  'chrysalis',
  'regrowPercent',
  'scarDamagePercent',
  'adaptPercent',
  'grafting',
] as const;

export const shrinesSchema = section({
  blessings: z
    .array(
      section({
        id: z.string().min(1),
        name: z.string().min(1),
        text: z.string().min(1),
        effects: z.partialRecord(z.enum(BLESSING_EFFECTS), z.number().int()),
      }),
    )
    .min(1),
  // A marking shrine (GAME_DESIGN.md §12): with this chance a world has one, in one of these rings. It offers a mutation
  // (mutations.json) the hydra doesn't carry yet, for her and her heiresses, instead of a blessing.
  marks: section({ chance: share, rings: z.array(z.number().int().min(1)).min(1) }),
}).superRefine((data, ctx) => {
  const ids = new Set<string>();
  data.blessings.forEach((b, i) => {
    if (ids.has(b.id)) ctx.addIssue({ code: 'custom', path: ['blessings', i, 'id'], message: `blessing id "${b.id}" is used twice` });
    ids.add(b.id);
  });
});

export const COMBO_TRIGGERS = ['headHitsEnemy', 'enemyInMist', 'enemyDevoured', 'beaconLit'] as const;

export const combosSchema = section({
  statuses: z.record(
    z.string(),
    section({
      displayName: z.string().min(1),
      color: hexColor,
      durationSeconds: z.number().positive(),
      // Added to the enemy's armor while the status lasts (negative = weaker armor).
      armorChange: z.number(),
      damagePerSecond: z.number().min(0),
      // 1 = normal speed, 0.5 = half speed.
      speedMultiplier: z.number().positive(),
      // false = the enemy can't (leave out for true).
      canWalk: z.boolean().optional(),
      canAttack: z.boolean().optional(),
      // Cauterizing stumps, praying.
      canChannel: z.boolean().optional(),
      // The enemy runs away from the body.
      flees: z.boolean().optional(),
      // 1.25 = the enemy takes 25% more damage.
      damageTakenMultiplier: z.number().positive().optional(),
      // Any damage ends the status.
      endsOnDamage: z.boolean().optional(),
      // For holds: the hold breaks when the holding head takes this much damage.
      breaksWhenHolderTakes: z.number().positive().optional(),
    }),
  ),
  mistCloud: section({
    // In hexes: 1 = the hex where the breath lands and its six neighbours.
    radius: z.number().int().min(0),
    durationSeconds: z.number().positive(),
    appliesStatus: z.string().min(1).optional(),
  }),
  // How long a head's hit is remembered on a human, for combos that need several heads.
  hitMemorySeconds: z.number().positive(),
  twinLoss: section({ seconds: z.number().positive(), rageAttackSpeed: z.number().positive(), griefAttackSpeed: z.number().positive() }),
  spareMischief: section({ classId: z.string().min(1), chance: share, effects: z.array(effectSchema) }),
  combos: z.array(
    section({
      id: z.string().min(1),
      displayName: z.string().min(1),
      // How to set it off and what it does, in one or two short sentences (shown in the codex once discovered).
      description: z.string().min(1),
      // What sets the combo off: a head's attack landing, an enemy standing in a Mist cloud, a head eating someone, or a Beacon being lit.
      when: z.enum(COMBO_TRIGGERS),
      // All listed conditions must hold. Leave one out to not care about it.
      conditions: section({
        attackTag: z.string().min(1).optional(),
        // The class of the head that hit.
        headClass: z.string().min(1).optional(),
        enemyHasStatus: z.string().min(1).optional(),
        enemyInMist: z.boolean().optional(),
        enemyCarriesFire: z.boolean().optional(),
        // false = only while the enemy's armor is still whole (so an armor-breaking combo lands once per enemy).
        enemyArmorBroken: z.boolean().optional(),
        // The enemy has less than this share of its HP left (0.5 = under half).
        enemyHpBelow: z.number().positive().max(1).optional(),
        // Other heads that hit the same enemy shortly before: how many, how shortly, and which ones count.
        otherHeads: section({
          count: z.number().int().min(1),
          withinSeconds: z.number().positive(),
          sameClass: z.boolean().optional(),
          sameStump: z.boolean().optional(),
          oppositeSide: z.boolean().optional(),
          tag: z.string().min(1).optional(),
        }).optional(),
        // beaconLit only.
        beaconInMist: z.boolean().optional(),
        terrifiedOnBoard: z.boolean().optional(),
      }),
      effects: z.array(effectSchema).optional(),
      // beaconLit only: how the beacon changes.
      beacon: section({ extraRadius: z.number().int().min(0).optional(), takesTorches: z.boolean().optional(), callsTerrified: z.boolean().optional() }).optional(),
      // The same combo can't go off on the same human again for this long.
      cooldownSeconds: z.number().positive().optional(),
      // What the heads say when it goes off, in order. speaker: a head class id, "any" (any head) or "enemy" (the human).
      lines: z.array(section({ speaker: z.string().min(1), text: z.string().min(1) })).optional(),
    }),
  ),
}).superRefine((data, ctx) => {
  const known = Object.keys(data.statuses);
  const check = (id: string | undefined, path: Array<string | number>) => {
    if (id !== undefined && !known.includes(id)) ctx.addIssue({ code: 'custom', path, message: `unknown status "${id}"; known: ${known.join(', ')}` });
  };
  check(data.mistCloud.appliesStatus, ['mistCloud', 'appliesStatus']);
  statusesIn(data.spareMischief.effects).forEach((id) => check(id, ['spareMischief', 'effects']));
  const ids = new Set<string>();
  data.combos.forEach((combo, c) => {
    if (ids.has(combo.id)) ctx.addIssue({ code: 'custom', path: ['combos', c, 'id'], message: `combo id "${combo.id}" is used twice` });
    ids.add(combo.id);
    check(combo.conditions.enemyHasStatus, ['combos', c, 'conditions', 'enemyHasStatus']);
    if (combo.when !== 'headHitsEnemy' && (combo.conditions.attackTag !== undefined || combo.conditions.otherHeads !== undefined)) {
      ctx.addIssue({ code: 'custom', path: ['combos', c, 'conditions'], message: 'attackTag and otherHeads only work with "when": "headHitsEnemy"' });
    }
    if ((combo.when === 'beaconLit') !== (combo.beacon !== undefined)) {
      ctx.addIssue({ code: 'custom', path: ['combos', c, 'beacon'], message: '"beacon" goes with "when": "beaconLit", and only there' });
    }
    if (combo.when !== 'beaconLit' && (combo.effects ?? []).length === 0) ctx.addIssue({ code: 'custom', path: ['combos', c, 'effects'], message: 'needs at least one effect' });
    statusesIn(combo.effects).forEach((id) => check(id, ['combos', c, 'effects']));
  });
});

/** A thing the hydra can do at a place (world.json places). */
const placeActionSchema = section({
  id: z.string().min(1),
  label: z.string().min(1),
  // Said after the action.
  result: z.string().min(1).optional(),
  // Only a hydra with a head of this class (heads.json) can do it.
  headClass: z.string().min(1).optional(),
  movementCost: z.number().int().min(0).optional(),
  // Once per run.
  once: z.boolean().optional(),
  // Can be done again after this many turns.
  cooldownTurns: z.number().int().min(1).optional(),
  gain: lootSchema.optional(),
  // A condition (world.json conditions) put on the hydra for a number of turns.
  condition: section({ id: z.string().min(1), turns: z.number().int().min(1) }).optional(),
  // The hydra is carried along the place's current.
  carry: z.boolean().optional(),
  // One hidden threshold is shown on the map.
  revealHiddenThreshold: z.boolean().optional(),
});

const PLACE_TYPES = ['landmark', 'location', 'rare'] as const;

const placeSchema = section({
  type: z.enum(PLACE_TYPES),
  // Landmarks and locations: the biome they belong to.
  biome: z.string().min(1).optional(),
  // Rare places: the chance (0–1) a world has it, and where it goes (a chamber of ring `ring`, or any; or a dead end).
  chance: share.optional(),
  where: z.enum(['chamber', 'deadEnd']).optional(),
  ring: z.number().int().min(1).optional(),
  name: z.string().min(1),
  text: z.string().min(1),
  // Heard before the place is seen.
  echo: z.string().min(1).optional(),
  actions: z.array(placeActionSchema).optional(),
  // Battles this many hexes away or closer don't raise the Alert.
  silencesBattlesWithin: z.number().int().min(0).optional(),
  // The event (events.json) that opens the first time the hydra comes here, instead of the place's panel.
  visitEvent: z.string().min(1).optional(),
  // A landmark is seen from afar through rock (map.landmarkSightRange) unless this is false (a low one, like the Sunken Oak).
  seenThroughRock: z.boolean().optional(),
}).superRefine((place, ctx) => {
  if (place.type !== 'rare' && place.biome === undefined) ctx.addIssue({ code: 'custom', path: ['biome'], message: `a ${place.type} needs the biome it belongs to` });
  if (place.type === 'rare' && (place.chance === undefined || place.where === undefined)) {
    ctx.addIssue({ code: 'custom', path: ['type'], message: 'a rare place needs "chance" and "where"' });
  }
  const ids = new Set<string>();
  (place.actions ?? []).forEach((action, a) => {
    if (ids.has(action.id)) ctx.addIssue({ code: 'custom', path: ['actions', a, 'id'], message: `action id "${action.id}" is used twice` });
    ids.add(action.id);
  });
});

const thresholdSchema = section({
  name: z.string().min(1),
  text: z.string().min(1),
  // Looks like rock until the hydra stands next to it; `hint` is what gives it away.
  hidden: z.boolean().optional(),
  hint: z.string().min(1).optional(),
  // Opened by digging: one dig per turn, `turns` digs (each threshold gets its own number from the range).
  dig: section({ label: z.string().min(1), turns: intRange(1), progress: z.string().min(1) }).optional(),
  // Opened at once by a head of this class (heads.json).
  open: section({ headClass: z.string().min(1), label: z.string().min(1) }).optional(),
  // Opened by a step of a mini quest: any one of `ways`, each needing a story flag (set by events or dialogues).
  // `missing`: what the panel says while the flag isn't set. Opening it sets `setFlags` and says `dialogue` (dialogues.json).
  sealed: section({
    ways: z.array(section({ flag: z.string().min(1), label: z.string().min(1), missing: z.string().min(1) })).min(1),
    setFlags: z.array(z.string().min(1)).optional(),
    dialogue: z.string().min(1).optional(),
  }).optional(),
  // Melted open by the Cinderkin when an event's outcome says "bore": true (one such threshold at most).
  bore: section({
    // Through one of the thinnest spots of a rock band no farther than this from the hydra (hexes),
    within: z.number().int().min(1),
    // at most this many hexes of rock long.
    longest: z.number().int().min(1),
    // It burns for this many turns (the one it is made in included), and every hot hex stepped on costs `burn` body HP.
    hotTurns: z.number().int().min(1),
    burn: z.number().int().min(0),
  }).optional(),
  alwaysOpen: z.boolean().optional(),
  // A rare place: a world has it with this chance (0–1).
  rareChance: share.optional(),
  // An extra threshold, on top of a border's own: one on this border (1 = between rings 1 and 2) in a world, with `chance` (0–1).
  oneOnBorder: z.number().int().min(1).optional(),
  chance: share.optional(),
}).superRefine((t, ctx) => {
  const ways = [t.hidden === true, t.dig !== undefined, t.open !== undefined, t.sealed !== undefined, t.bore !== undefined, t.alwaysOpen === true].filter(Boolean).length;
  if (ways !== 1) ctx.addIssue({ code: 'custom', path: [], message: 'a threshold needs exactly one of: "hidden": true, "dig", "open", "sealed", "bore", "alwaysOpen": true' });
  if (t.hidden && t.hint === undefined) ctx.addIssue({ code: 'custom', path: ['hint'], message: 'a hidden threshold needs a hint (what gives it away)' });
  if (t.oneOnBorder !== undefined && !(t.dig || t.open || t.sealed)) ctx.addIssue({ code: 'custom', path: ['oneOnBorder'], message: 'only a threshold that is dug or opened ("dig", "open", "sealed") can be added to a border' });
  if (t.chance !== undefined && t.oneOnBorder === undefined) ctx.addIssue({ code: 'custom', path: ['chance'], message: '"chance" goes with "oneOnBorder"' });
});

const named = { name: z.string().min(1), text: z.string().min(1) };

/**
 * How the account unlocks a run modifier (M6, GAME_DESIGN.md §9.6, §12): one simple challenge, and how it is told.
 * reachRing: a hydra stands in this ring; battlesWon: one hydra wins this many battles; generation: a lineage gets this
 * far; flag: a story flag (flags.json) is known; turns: one hydra lives this many turns.
 */
const unlockSchema = section({
  text: z.string().min(1),
  reachRing: z.number().int().min(1).optional(),
  battlesWon: z.number().int().min(1).optional(),
  generation: z.number().int().min(2).optional(),
  flag: z.string().min(1).optional(),
  turns: z.number().int().min(1).optional(),
}).refine(
  (u) => [u.reachRing, u.battlesWon, u.generation, u.flag, u.turns].filter((v) => v !== undefined).length === 1,
  'needs exactly one challenge: reachRing, battlesWon, generation, flag or turns',
);

export const worldSchema = section({
  thresholds: entries(thresholdSchema),
  places: entries(placeSchema),
  remains: section({
    loot: section({ muck: intRange(0), moisture: intRange(0), bones: intRange(0) }),
    // "any", or a biome id.
    lines: entries(z.array(z.string().min(1)).min(1)),
  }),
  guardedHoard: section({ ...named, loot: lootSchema }),
  patchFinds: entries(z.enum(PATCH_FINDS)),
  echoes: entries(z.string().min(1)),
  conditions: entries(
    section({
      ...named,
      movement: z.number().int().optional(),
      revealsEncounters: z.boolean().optional(),
      seenWithin: z.number().int().min(0).optional(),
      endsOnMove: z.boolean().optional(),
      silence: z.boolean().optional(),
      frayingPerTurn: z.number().optional(),
    }),
  ),
  runModifiers: section({
    wetYear: section({ ...named, unlock: unlockSchema, waterShareBonus: share, moistureMultiplier: z.number().positive() }),
    myceliumBloom: section({ ...named, unlock: unlockSchema, extraFungalPatches: intRange(0), fungalBiome: z.string().min(1) }),
    oldWorkings: section({ ...named, unlock: unlockSchema, extraEncounters: z.number().int().min(0) }),
    drought: section({ ...named, unlock: unlockSchema, mistFadeMultiplier: z.number().positive() }),
  }),
  modifierDraw: section({ normalYearWeight: z.number().min(0) }),
}).superRefine((world, ctx) => {
  // The generator relies on these.
  const needed = { draughtCrack: 'hidden', cinderScar: 'alwaysOpen', oldWorkings: 'alwaysOpen' } as const;
  for (const [id, way] of Object.entries(needed)) {
    const t = world.thresholds[id];
    if (!t) ctx.addIssue({ code: 'custom', path: ['thresholds'], message: `needs the threshold "${id}" (the generator places it)` });
    else if (t[way] !== true) ctx.addIssue({ code: 'custom', path: ['thresholds', id], message: `must have "${way}": true` });
  }
  const bored = Object.keys(world.thresholds).filter((id) => world.thresholds[id]!.bore !== undefined);
  if (bored.length > 1) ctx.addIssue({ code: 'custom', path: ['thresholds'], message: `only one threshold can have "bore" (now: ${bored.join(', ')})` });
  if (!world.remains.lines['any']) ctx.addIssue({ code: 'custom', path: ['remains', 'lines'], message: 'needs the pool "any"' });
  for (const [id, place] of Object.entries(world.places)) {
    for (const [a, action] of (place.actions ?? []).entries()) {
      if (action.condition && !world.conditions[action.condition.id]) {
        ctx.addIssue({ code: 'custom', path: ['places', id, 'actions', a, 'condition', 'id'], message: `unknown condition "${action.condition.id}"; known: ${Object.keys(world.conditions).join(', ')}` });
      }
    }
  }
});

export const paletteSchema = z
  .object({
    underground: z
      .object({
        black: hexColor,
        deepTeal: hexColor,
        swampGreen: hexColor,
        bioluminescence: hexColor,
      })
      .strict(),
    order: z
      .object({
        gold: hexColor,
        orange: hexColor,
        bannerRed: hexColor,
        fire: hexColor,
      })
      .strict(),
    mist: hexColor,
    /** Multiplies the map hydra's colours. White leaves the art as drawn; darker pulls it toward the cover's dim bronze (§13). */
    hydraMapTint: hexColor,
  })
  .strict();

const actionText = section({ label: z.string().min(1), hint: z.string().min(1) });

export const textSchema = z
  .object({
    title: z
      .object({
        gameTitle: z.string().min(1),
        subtitle: z.string(),
      })
      .strict(),
    hud: section({
      turn: z.string().min(1),
      moves: z.string().min(1),
      muck: z.string().min(1),
      alert: z.string().min(1),
      endTurn: z.string().min(1),
      // The Big World: the button that switches the map between its Near and Far views.
      zoomIn: z.string().min(1),
      zoomOut: z.string().min(1),
      moisture: z.string().min(1),
      bones: z.string().min(1),
      rested: z.string().min(1),
      outOfReach: z.string().min(1),
      noWayThere: z.string().min(1),
      journeyWaits: z.string().min(1),
      // Underground, under the top bar: where the hydra stands is hidden (roots, a spore cloud); {n}: hexes.
      hiddenNextTo: z.string().min(1),
      hiddenWithin: z.string().min(1),
      // {name}: the landmark's name.
      landmarkSighted: z.string().min(1),
      richDeposit: z.string().min(1),
      silenced: z.string().min(1),
      // {name}: the threshold's name.
      thresholdOpened: z.string().min(1),
      // {name}: the condition's name.
      conditionEnded: z.string().min(1),
      // {direction}: one of `directions`.
      tunnelBored: z.string().min(1),
      boreFailed: z.string().min(1),
      leadPlaced: z.string().min(1),
      leadLost: z.string().min(1),
      // {n}: body HP lost, e.g. "-8".
      burned: z.string().min(1),
      tunnelCooled: z.string().min(1),
      // Under the Order's people out of sight, where they were last seen: {n} turns ago (lastSeenOne: one, lastSeenNow: this turn).
      lastSeen: z.string().min(1),
      lastSeenOne: z.string().min(1),
      lastSeenNow: z.string().min(1),
      // After a messenger is eaten (order.json eatenLines): {bones} gained, {alert} the change, e.g. "-3".
      messengerEaten: z.string().min(1),
      raidStreak: z.string().min(1),
      // After a messenger got away (order.json escaped): {n} the Alert gained.
      messengerEscaped: z.string().min(1),
      // A head went up a level: {name}, {level}.
      headLevelled: z.string().min(1),
      // Which way something lies from the hydra, as on the screen (north is up).
      directions: section({
        north: z.string().min(1),
        northEast: z.string().min(1),
        east: z.string().min(1),
        southEast: z.string().min(1),
        south: z.string().min(1),
        southWest: z.string().min(1),
        west: z.string().min(1),
        northWest: z.string().min(1),
      }),
    }),
    place: section({
      kinds: section({ landmark: z.string().min(1), location: z.string().min(1), rare: z.string().min(1), threshold: z.string().min(1) }),
      leaveButton: z.string().min(1),
      // {dug} and {needed}: digs done so far, and how many it takes.
      digProgress: z.string().min(1),
      why: section({
        // {class}: the head class's name.
        needsHead: z.string().min(1),
        // {condition}: the condition's name (world.json conditions).
        needsCondition: z.string().min(1),
        // {count}: how many living heads it takes.
        needsHeads: z.string().min(1),
        noMovement: z.string().min(1),
        // {turn}: the turn when it can be done again.
        notYet: z.string().min(1),
        done: z.string().min(1),
      }),
    }),
    event: section({
      kind: z.string().min(1),
      // {quest}: the name of the mini quest the event is a step of.
      questKind: z.string().min(1),
      raidKind: z.string().min(1),
      continueButton: z.string().min(1),
      // {cost}: e.g. "6 Muck".
      cost: z.string().min(1),
      gamble: z.string().min(1),
      // {count}: living heads a choice needs (events.json needsHeads).
      headsTag: z.string().min(1),
      cantAfford: z.string().min(1),
      // {n}: the amount, with its sign. {name}: the head class.
      effects: section({ alert: z.string().min(1), bodyHp: z.string().min(1), headsHp: z.string().min(1), reveal: z.string().min(1), battle: z.string().min(1), newHead: z.string().min(1), mutation: z.string().min(1), lead: z.string().min(1) }),
    }),
    dialogue: section({ tapToContinue: z.string().min(1) }),
    shrine: section({
      title: z.string().min(1),
      acceptButton: z.string().min(1),
      refuseButton: z.string().min(1),
      // How each effect is written; {n} becomes the number with its sign, e.g. "+1 movement".
      effects: section(Object.fromEntries(BLESSING_EFFECTS.map((e) => [e, z.string().min(1)])) as Record<(typeof BLESSING_EFFECTS)[number], z.ZodString>),
    }),
    battle: section({
      paused: z.string().min(1),
      pauseButton: z.string().min(1),
      resumeButton: z.string().min(1),
      speed: z.string().min(1),
      body: z.string().min(1),
      hintSelectHead: z.string(),
      selectAllButton: z.string().min(1),
      autoButton: z.string().min(1),
      severed: z.string().min(1),
      regrown: z.string().min(1),
      cauterized: z.string().min(1),
      victoryTitle: z.string().min(1),
      defeatTitle: z.string().min(1),
      continueButton: z.string().min(1),
      '//skills': z.string().optional(),
      hintSkills: z.string(),
      aimEnemy: z.string().min(1),
      aimHex: z.string().min(1),
      aimHead: z.string().min(1),
      aimStump: z.string().min(1),
      // {name}: the head.
      rage: z.string().min(1),
      grief: z.string().min(1),
      badIdea: z.string().min(1),
      eaten: z.string().min(1),
      '//m3': z.string().optional(),
      collected: z.string().min(1),
      escaped: z.string().min(1),
      allyKilled: z.string().min(1),
      '//m4': z.string().optional(),
      censerSwung: z.string().min(1),
      censerInterrupted: z.string().min(1),
      censerCracked: z.string().min(1),
      brazierLit: z.string().min(1),
      brazierOut: z.string().min(1),
      // {n}: how many percent softer the heads hit.
      startExposed: z.string().min(1),
      startInMist: z.string().min(1),
      // A head's level on its card, above level 1: {n}.
      level: z.string().min(1),
      skillFizzled: z.string().min(1),
      // The combo codex: {n} combos found of {total}.
      codexButton: z.string().min(1),
      codexTitle: z.string().min(1),
      codexCount: z.string().min(1),
      codexUnknown: z.string().min(1),
      codexClose: z.string().min(1),
      codexNew: z.string().min(1),
      // What The Spare finds with Rummage, by the find's id in heads.json.
      rummage: z.record(z.string(), z.string().min(1)),
    }),
    lineages: section({
      beginButton: z.string().min(1),
      continueButton: z.string().min(1),
      newLineageButton: z.string().min(1),
      bookButton: z.string().min(1),
      living: z.string().min(1),
      awaiting: z.string().min(1),
      confirmTitle: z.string().min(1),
      confirmBody: z.string().min(1),
      confirmYes: z.string().min(1),
      confirmNo: z.string().min(1),
      lineageName: z.string().min(1),
      deathHeading: z.string().min(1),
      lived: z.string().min(1),
      inheritsHeading: z.string().min(1),
      inheritsNothing: z.string().min(1),
      lostWithHer: z.string().min(1),
      unlocked: z.string().min(1),
      heiress: z.string().min(1),
      hatchButton: z.string().min(1),
      // The eggs she left (M3). eggTitle: {n}, the egg's number; extinctText: {lineage}; hiddenEggText: {name}, the
      // hydra in whose time the egg was hidden.
      eggsHeading: z.string().min(1),
      eggsHint: z.string().min(1),
      eggTitle: z.string().min(1),
      eggNothing: z.string().min(1),
      eggButton: z.string().min(1),
      extinctHeading: z.string().min(1),
      extinctText: z.string().min(1),
      hiddenEggText: z.string().min(1),
      hiddenEggTitle: z.string().min(1),
      interventionButton: z.string().min(1),
      endLineageButton: z.string().min(1),
      bookTitle: z.string().min(1),
      bookEmpty: z.string().min(1),
      bookEnded: z.string().min(1),
      // M7: a lineage whose last hydra put out the Eternal Flame.
      bookWon: z.string().min(1),
      bookLiving: z.string().min(1),
      bookStillAlive: z.string().min(1),
      bookTurns: z.string().min(1),
      bookUnlocks: z.string().min(1),
      bookUnlocked: z.string().min(1),
      bookLands: z.string().min(1),
      bookLandFound: z.string().min(1),
      bookLandUnknown: z.string().min(1),
      landDiscovered: z.string().min(1),
      /** Under the card of a land an earlier hydra found, the first time this one enters it. */
      landKnown: z.string().min(1),
      backButton: z.string().min(1),
      hudName: z.string().min(1),
      mutationGained: z.string().min(1),
      markTitle: z.string().min(1),
      markWords: z.string().min(1),
      ancestorRole: z.string().min(1),
      // How each effect of a mutation is written (mutations.json); {n} becomes the number with its sign.
      effects: section(Object.fromEntries(MUTATION_EFFECTS.map((e) => [e, z.string().min(1)])) as Record<(typeof MUTATION_EFFECTS)[number], z.ZodString>),
    }),
    // M7: the menu on the map and in battle.
    menu: section({
      button: z.string().min(1),
      title: z.string().min(1),
      resume: z.string().min(1),
      // {n}: percent.
      sound: z.string().min(1),
      soundOff: z.string().min(1),
      musicOn: z.string().min(1),
      musicOff: z.string().min(1),
      // {seed}
      seed: z.string().min(1),
      quit: z.string().min(1),
      quitBattle: z.string().min(1),
      // The Big World: the map's Near and Far views.
      viewNear: z.string().min(1),
      viewFar: z.string().min(1),
      // The test panel's button (balance.json testTools.panel).
      testPanel: z.string().min(1),
      // Full screen on and off (also key F).
      fullScreen: z.string().min(1),
      windowed: z.string().min(1),
    }),
    // The action bar on the map: each button's label and hover hint, and why a button can't be used now.
    actions: section({
      goOn: actionText,
      wait: actionText,
      meditate: actionText,
      lair: actionText,
      find: actionText,
      endTurn: actionText,
      why: section({
        noJourney: z.string().min(1),
        journeyWaits: z.string().min(1),
        moved: z.string().min(1),
        busy: z.string().min(1),
        inLair: z.string().min(1),
        // {turn}
        notYet: z.string().min(1),
        lairElsewhere: z.string().min(1),
        atLair: z.string().min(1),
      }),
      heads: section({ head: z.string().min(1), stump: z.string().min(1), empty: z.string().min(1) }),
      waited: z.string().min(1),
      meditated: z.string().min(1),
      silent: z.string().min(1),
    }),
    // The test panel (TestPanel.ts), testing only.
    testPanel: section({
      title: z.string().min(1),
      close: z.string().min(1),
      tabRun: z.string().min(1),
      tabHeads: z.string().min(1),
      tabNotes: z.string().min(1),
      tabMap: z.string().min(1),
      showBiomes: z.string().min(1),
      hideBiomes: z.string().min(1),
      biomesHelp: z.string().min(1),
      biomeLine: z.string().min(1),
      movesUnlimited: z.string().min(1),
      movesNormal: z.string().min(1),
      headsTalk: z.string().min(1),
      headsQuiet: z.string().min(1),
      serpentSpeaks: z.string().min(1),
      serpentQuiet: z.string().min(1),
      levels: z.string().min(1),
      add: z.string().min(1),
      muck: z.string().min(1),
      moisture: z.string().min(1),
      bones: z.string().min(1),
      resonance: z.string().min(1),
      fraying: z.string().min(1),
      frayDown: z.string().min(1),
      frayEmpty: z.string().min(1),
      frayUp: z.string().min(1),
      heal: z.string().min(1),
      reveal: z.string().min(1),
      revealed: z.string().min(1),
      calm: z.string().min(1),
      heads: z.string().min(1),
      grow: z.string().min(1),
      noRoom: z.string().min(1),
      mark: z.string().min(1),
      markHint: z.string().min(1),
      done: z.string().min(1),
      prompt: z.string().min(1),
      saved: z.string().min(1),
      count: z.string().min(1),
      send: z.string().min(1),
      sent: z.string().min(1),
      nothing: z.string().min(1),
      clear: z.string().min(1),
      cleared: z.string().min(1),
      full: z.string().min(1),
      notesHelp: z.string().min(1),
    }),
  })
  .strict();

// ---------------------------------------------------------------- story: dialogues.json and events.json

const STORY_TRIGGERS = ['afterBattle', 'newBiome', 'enemyAhead', 'restInLair', 'serpentOnTheWay', 'meditation', 'silence', 'serpentInBattle', 'eventOnly', 'newGeneration', 'ancestorInSleep', 'shrineOut', 'shrineRelit', 'exposed', 'castleOpened', 'castlePartWon', 'eternalFlameOut'] as const;
const flagList = z.array(z.string().min(1));
const storyConditionsSchema = section({
  rings: z.array(z.number().int().min(0)).optional(),
  biomes: z.array(z.string().min(1)).optional(),
  flags: flagList.optional(),
  notFlags: flagList.optional(),
  minAlert: z.number().optional(),
  maxAlert: z.number().optional(),
  minTurn: z.number().int().optional(),
  headClasses: z.array(z.string().min(1)).optional(),
  minHeads: z.number().int().min(0).optional(),
  maxHeads: z.number().int().min(0).optional(),
  won: z.boolean().optional(),
  severedAtLeast: z.number().int().min(0).optional(),
  grownAtLeast: z.number().int().min(0).optional(),
  cauterizedAtLeast: z.number().int().min(0).optional(),
  newEnemyTypes: z.array(z.string().min(1)).optional(),
  minGeneration: z.number().int().min(1).optional(),
  maxGeneration: z.number().int().min(1).optional(),
  mutations: z.array(z.string().min(1)).optional(),
  inheritedAtLeast: z.number().int().min(0).optional(),
  motherKilledBy: z.array(z.string().min(1)).optional(),
  levels: z.array(z.number().int().min(1).max(7)).optional(),
});
const speakerSchema = z
  .string()
  .regex(/^(toad|serpent|ancestor|grandMaster|head:[A-Za-z]+)$/, 'expected "toad", "serpent", "ancestor", "grandMaster", "head:any", "head:other", "head:new" or "head:<class id>"');
const dialogueLineSchema = section({ speaker: speakerSchema, text: z.string().min(1) });

export const dialoguesSchema = section({
  speakers: section({ toad: z.string().min(1), serpent: z.string().min(1), ancestor: z.string().min(1), grandMaster: z.string().min(1) }),
  serpentVoice: section({ minTurnsBetween: z.number().int().min(0), chancePerTurn: share, battleChance: share }),
  dialogues: z.array(
    section({
      id: z.string().min(1),
      trigger: z.enum(STORY_TRIGGERS),
      priority: z.number().optional(),
      once: z.boolean().optional(),
      conditions: storyConditionsSchema.optional(),
      lines: z.array(dialogueLineSchema).min(1),
      setFlags: flagList.optional(),
      choices: z.array(section({ text: z.string().min(1), setFlags: flagList.optional(), reply: z.array(dialogueLineSchema).optional() })).optional(),
    }),
  ),
});

/** A number in events.json, or a range [min, max] rolled when it happens. */
export type AmountData = number | [number, number];
export interface EventOutcomeData {
  '//'?: string;
  text: string;
  muck?: AmountData;
  moisture?: AmountData;
  bones?: AmountData;
  alert?: AmountData;
  bodyHp?: AmountData;
  headsHp?: AmountData;
  condition?: { '//'?: string; id: string; turns: number };
  reveal?: number;
  battle?: string;
  setFlags?: string[];
  dialogue?: string;
  newHead?: string;
  bore?: boolean;
  shaft?: boolean;
  wakeSource?: boolean;
  raid?: (typeof RAID_MARKS)[number];
  harm?: string;
  mercy?: string;
  mutation?: string;
  fraying?: number;
  easeObsession?: boolean;
  relic?: string;
  pointTo?: string;
  then?: EventStageData;
  lead?: { '//'?: string; event: string; distance: [number, number] };
}
export interface EventChoiceData {
  '//'?: string;
  text: string;
  always?: boolean;
  needsHead?: string;
  needsCondition?: string;
  needsVerse?: string;
  needsObsession?: string;
  needsHeads?: number;
  needsFlag?: string;
  cost?: { '//'?: string; muck?: number; moisture?: number; bones?: number };
  outcome?: EventOutcomeData;
  chance?: number;
  success?: EventOutcomeData;
  failure?: EventOutcomeData;
}
export interface EventStageData {
  '//'?: string;
  drawChoices?: number;
  choices: EventChoiceData[];
}

const ordered = (a: [number, number]) => a[0] <= a[1];
const intAmount = z.union([z.number().int(), z.tuple([z.number().int(), z.number().int()]).refine(ordered, 'a range is [min, max], min first')]);
const anyAmount = z.union([z.number(), z.tuple([z.number().int(), z.number().int()]).refine(ordered, 'a range is [min, max], min first')]);
const costSchema = section({ muck: z.number().int().min(0).optional(), moisture: z.number().int().min(0).optional(), bones: z.number().int().min(0).optional() });

const eventOutcomeSchema: z.ZodType<EventOutcomeData> = section({
  text: z.string().min(1),
  muck: intAmount.optional(),
  moisture: intAmount.optional(),
  bones: intAmount.optional(),
  alert: anyAmount.optional(),
  bodyHp: intAmount.optional(),
  headsHp: intAmount.optional(),
  condition: section({ id: z.string().min(1), turns: z.number().int().min(1) }).optional(),
  reveal: z.number().int().min(0).optional(),
  battle: z.string().min(1).optional(),
  setFlags: flagList.optional(),
  dialogue: z.string().min(1).optional(),
  newHead: z.string().min(1).optional(),
  bore: z.boolean().optional(),
  // A shaft straight down to the level below opens where the event is, sealed or not (the Cinderkin shortcut).
  shaft: z.boolean().optional(),
  // The mist source the event is on wakes up (surface.json mistSources).
  wakeSource: z.boolean().optional(),
  // The settlement the event is on is raided (deeds.json raids): trampled, drowned or emptied.
  raid: z.enum(RAID_MARKS).optional(),
  // A deed a race remembers (deeds.json races): harm done to it, or mercy shown.
  harm: z.string().min(1).optional(),
  mercy: z.string().min(1).optional(),
  mutation: z.string().min(1).optional(),
  // The song in the heads (madness.json): the Fraying bar rises (or, negative, falls) by this much.
  fraying: z.number().optional(),
  // A place of silence lets the newest obsession go (GAME_DESIGN.md §10.1).
  easeObsession: z.boolean().optional(),
  // A relic (relics.json id), or "any": one she hasn't got that lies this deep.
  relic: z.string().min(1).optional(),
  // The nearest other waiting site of this event on the map becomes known, like a lead (none is made).
  pointTo: z.string().min(1).optional(),
  // The story goes on: a next scene of the same event, with its own choices.
  then: z.lazy(() => eventStageSchema).optional(),
  // A lead: an event site with this event appears on the map, `distance` [min, max] hexes away.
  lead: section({ event: z.string().min(1), distance: z.tuple([z.number().int().min(1), z.number().int().min(1)]).refine(ordered, 'distance is [min, max], min first') }).optional(),
});

const eventChoiceSchema: z.ZodType<EventChoiceData> = section({
  text: z.string().min(1),
  always: z.boolean().optional(),
  needsHead: z.string().min(1).optional(),
  needsCondition: z.string().min(1).optional(),
  // Needs at least this many living heads (shown locked until she has them; the site waits for her to come back).
  needsHeads: z.number().int().min(1).max(9).optional(),
  // Only for a hydra who knows this verse of the Song (talents.json); hidden from the others.
  needsVerse: z.string().min(1).optional(),
  // Only while a head has this obsession (madness.json); hidden otherwise.
  needsObsession: z.string().min(1).optional(),
  // Needs a thing found for a quest (a flag, quests.json items): shown locked until she has it; the site waits.
  needsFlag: z.string().min(1).optional(),
  cost: costSchema.optional(),
  outcome: eventOutcomeSchema.optional(),
  chance: share.optional(),
  success: eventOutcomeSchema.optional(),
  failure: eventOutcomeSchema.optional(),
}).superRefine((c, ctx) => {
  const gamble = c.chance !== undefined;
  if (gamble && (!c.success || !c.failure || c.outcome)) ctx.addIssue({ code: 'custom', message: 'a gamble ("chance") needs "success" and "failure", and no "outcome"' });
  if (!gamble && (!c.outcome || c.success || c.failure)) ctx.addIssue({ code: 'custom', message: 'needs an "outcome" (or "chance" with "success" and "failure")' });
});

const eventStageSchema: z.ZodType<EventStageData> = section({
  drawChoices: z.number().int().min(1).optional(),
  choices: z.array(eventChoiceSchema).min(1),
});

export const eventsSchema = section({
  // What an event site left to chance shows of the kind of thing waiting there (2026-12-23).
  // A note under "//", then each marker by name.
  markers: z.record(z.string(), z.union([z.string(), section({ image: z.string().min(1), fallback: z.string().min(1), whenEmpty: z.string().min(1).optional() })])).optional(),
  events: z.array(
    section({
      id: z.string().min(1),
      title: z.string().min(1),
      quest: z.string().min(1).optional(),
      text: z.string().min(1),
      priority: z.number().optional(),
      weight: z.number().positive().optional(),
      once: z.boolean().optional(),
      byLeadOnly: z.boolean().optional(),
      mapFigure: z.string().min(1).optional(),
      marker: z.string().min(1).optional(),
      conditions: storyConditionsSchema.optional(),
      drawChoices: z.number().int().min(1).optional(),
      choices: z.array(eventChoiceSchema).min(1),
    }),
  ),
});

/**
 * Every choice of an event, in every scene (`then`), with where it is ("choices.1.success.then.choices.0") and its
 * outcomes by name.
 */
export function eachEventChoice(choices: readonly EventChoiceData[], visit: (c: EventChoiceData, path: string, outcomes: Array<[string, EventOutcomeData]>) => void, prefix = 'choices'): void {
  choices.forEach((c, j) => {
    const path = `${prefix}.${j}`;
    const outcomes: Array<[string, EventOutcomeData]> = [];
    for (const [name, o] of [['outcome', c.outcome], ['success', c.success], ['failure', c.failure]] as const) if (o) outcomes.push([`${path}.${name}`, o]);
    visit(c, path, outcomes);
    for (const [at, o] of outcomes) if (o.then) eachEventChoice(o.then.choices, visit, `${at}.then.choices`);
  });
}


// ---------------------------------------------------------------- talents.json (GAME_DESIGN.md §12.1)

/** What a verse of the Song can do (see talents.json). */
export const VERSE_EFFECTS = ['meditateCooldown', 'meditateHealing', 'waitTurns', 'echoRange', 'sight', 'myceliumSight', 'meditateResonance', 'ignoresDepth', 'bliss', 'songLines', 'lullaby', 'serpentAnswers'] as const;

const verseSchema = section({
  id: z.string().min(1),
  name: z.string().min(1),
  does: z.string().min(1),
  text: z.string().min(1).optional(),
  serpent: z.string().min(1),
  cost: z.number().int().min(0).optional(),
  fraying: z.number().int().min(0).optional(),
  effects: z.partialRecord(z.enum(VERSE_EFFECTS), z.number().int()),
});

export const talentsSchema = section({
  flesh: section({
    tierCosts: z.array(z.number().int().min(0)).min(1),
    burrowCost: z.number().int().min(1),
    burrowAlert: z.number().min(0),
    branches: z
      .array(
        section({
          id: z.string().min(1),
          name: z.string().min(1),
          about: z.string().min(1),
          tiers: z.array(z.tuple([z.string().min(1), z.string().min(1)])).min(1),
        }),
      )
      .min(1),
  }),
  song: section({
    ringCosts: z.array(z.number().int().min(0)).min(1),
    resonance: section({ meditate: z.number().int().min(0), resonantPlace: z.number().int().min(0), newLand: z.number().int().min(0), discovery: z.number().int().min(0) }),
    resonantBiomes: z.array(z.string().min(1)),
    resonantFromLevel: z.number().int().min(1),
    myceliumBiomes: z.array(z.string().min(1)),
    frayingMissChance: share,
    lullabyRange: z.number().int().min(0),
    discoveryEvents: z.array(z.string().min(1)),
    strands: z.array(section({ id: z.string().min(1), name: z.string().min(1), about: z.string().min(1), verses: z.array(verseSchema).min(1) })).min(1),
    dissonance: section({ name: z.string().min(1), about: z.string().min(1), verses: z.array(verseSchema) }),
  }),
  texts: z.record(z.string(), z.string()),
}).superRefine((data, ctx) => {
  const forms = new Set<string>();
  data.flesh.branches.forEach((b, i) =>
    b.tiers.forEach((t, j) =>
      t.forEach((id, k) => {
        if (forms.has(id)) ctx.addIssue({ code: 'custom', path: ['flesh', 'branches', i, 'tiers', j, k], message: `form "${id}" is in the tree twice` });
        forms.add(id);
      }),
    ),
  );
  if (data.flesh.branches.some((b) => b.tiers.length > data.flesh.tierCosts.length)) ctx.addIssue({ code: 'custom', path: ['flesh', 'tierCosts'], message: 'a price is needed for every tier' });
  const verses = new Set<string>();
  [...data.song.strands.flatMap((s) => s.verses), ...data.song.dissonance.verses].forEach((v) => {
    if (verses.has(v.id)) ctx.addIssue({ code: 'custom', path: ['song'], message: `verse id "${v.id}" is used twice` });
    verses.add(v.id);
  });
  if (data.song.strands.some((s) => s.verses.length > data.song.ringCosts.length)) ctx.addIssue({ code: 'custom', path: ['song', 'ringCosts'], message: 'a price is needed for every ring' });
});
export type TalentsData = z.infer<typeof talentsSchema>;

// ---------------------------------------------------------------- generations: mutations.json, lineage.json, flags.json

export const mutationsSchema = section({
  mutations: z
    .array(
      section({
        id: z.string().min(1),
        name: z.string().min(1),
        text: z.string().min(1),
        effects: z.partialRecord(z.enum(MUTATION_EFFECTS), z.number().int()),
        // Only a boss eaten gives it: marking shrines never offer it.
        bossOnly: z.boolean().optional(),
      }),
    )
    .min(1),
}).superRefine((data, ctx) => {
  const ids = new Set<string>();
  data.mutations.forEach((m, i) => {
    if (ids.has(m.id)) ctx.addIssue({ code: 'custom', path: ['mutations', i, 'id'], message: `mutation id "${m.id}" is used twice` });
    ids.add(m.id);
  });
});

const lines = z.array(z.string().min(1));
export const lineageSchema = section({
  names: z.array(z.string().min(1)).min(1),
  takeAncestorName: share,
  inheritedShare: share,
  ancestorVoice: section({ chance: share }),
  epitaphs: section({ byEnemy: entries(lines.min(1)), any: lines.min(1), ended: lines.min(1), won: lines.min(1), song: lines.min(1) }),
});

/** An encounter group (enemies.json) the Order sends, by weight. */
const orderGroupSchema = section({
  group: z.string().min(1),
  weight: z.number().positive(),
  minRing: z.number().int().min(0).optional(),
  fromStage: z.string().min(1).optional(),
});
export const orderSchema = section({
  alertStages: z
    .array(section({ id: z.string().min(1), at: z.number().min(0), text: z.string().min(1) }))
    .min(1)
    .refine((stages) => stages.every((s, i) => i === 0 || s.at > stages[i - 1]!.at), 'stages must go up: each "at" bigger than the one before')
    .refine((stages) => new Set(stages.map((s) => s.id)).size === stages.length, 'each stage needs its own id'),
  alertPerTurn: z.number().min(0),
  patrols: section({
    firstOnTurn: z.number().int().min(1),
    maxByStage: z.array(z.number().int().min(0)).min(1),
    everyTurnsByStage: z.array(z.number().int().min(1)).min(1),
    actMaxBonus: z.number().int().min(0),
    movement: z.number().int().min(1),
    sight: z.number().int().min(0),
    chaseTurns: z.number().int().min(0),
    arrived: z.string().min(1),
    groups: z.array(orderGroupSchema).min(1),
  }),
  messengers: section({
    headStart: z.number().int().min(0),
    movement: z.number().int().min(1),
    alertOnArrival: z.number(),
    alertWhenEaten: z.number(),
    bones: z.number().int().min(0),
    sent: z.string().min(1),
    escaped: z.string().min(1),
    eatenLines: z.array(z.string().min(1)).min(1),
  }),
  expeditions: section({
    fromStage: z.string().min(1),
    firstAfterTurns: z.number().int().min(0),
    everyTurns: z.number().int().min(1),
    movement: z.number().int().min(1),
    sent: z.string().min(1),
    groups: z.array(orderGroupSchema).min(1),
  }),
  // beaten: {act} is the number of the act that begins.
  greatBurning: section({
    atStage: z.string().min(1),
    movement: z.number().int().min(1),
    group: z.string().min(1),
    // Mutation ids (mutations.json): the hydra gets one she doesn't carry for eating the Master.
    mutations: z.array(z.string().min(1)),
    sent: z.string().min(1),
    // {act}: the act that begins.
    beaten: z.string().min(1),
  }),
  // {list}: what the Tithe Collector took.
  tithe: section({ percent: z.number().min(0).max(100), taken: z.string().min(1), nothing: z.string().min(1), receipt: z.string().min(1) }),
  siege: section({ perTurn: z.number().int().min(0), killedDefender: z.string().min(1), brokeEgg: z.string().min(1) }),
});

const text = z.string().min(1);
export const broodSchema = section({
  startingEggs: z.number().int().min(0),
  maxEggs: z.number().int().min(1),
  eggCost: section({ bones: z.number().int().min(0), muck: z.number().int().min(0), moisture: z.number().int().min(0).optional() }),
  hatchTurns: z.number().int().min(0),
  scouts: section({ movement: z.number().int().min(1), sight: z.number().int().min(0) }),
  lostDefense: section({ eggsBrokenShare: z.number().min(0).max(1) }),
  // Broodlings guarding the lair fight beside the hydra in the battle for it.
  battle: section({ maxHp: z.number().positive(), stepSeconds: z.number().positive(), attack: attackSchema }),
  texts: section({
    kind: text,
    name: text,
    text: text,
    // {n}: how many.
    eggs: text,
    noEggs: text,
    // {n}: the egg's number; {mutations}: what it carries; {role}: one of roles; {turns}: until it hatches.
    egg: text,
    eggHatching: text,
    noMutations: text,
    // {defenders}, {scouts}: how many.
    broodlings: text,
    rest: text,
    lay: text,
    nextEgg: text,
    hatchDefender: text,
    hatchScout: text,
    laid: text,
    // {n}: the egg's number; {turns}: until it hatches.
    hatchingStarted: text,
    hatched: text,
    hatchedScout: text,
    scoutKilled: text,
    // {n}: how many.
    eggsBroken: text,
    full: text,
    noEgg: text,
    alreadyHatching: text,
    // The Hidden Egg (GAME_DESIGN.md §12). hide: {n}, the egg's number.
    hide: text,
    hidden: text,
    keptHidden: text,
    alreadyHidden: text,
    roles: section({ defender: text, scout: text }),
  }),
});

// ---------------------------------------------------------------- the surface: surface.json (M4)

const turnsOfMist = z.number().min(0);
const namedText = section({ name: text, text });
export const SETTLEMENT_SITES = ['river', 'hill', 'field'] as const;
export const MIST_SOURCE_SITES = ['river', 'hill', 'field', 'forest'] as const;
export const surfaceSchema = section({
  generator: section({
    castle: section({ fromEdge: z.number().int().min(1), hillRadius: z.number().int().min(0) }),
    forest: section({ share, smoothing: z.number().int().min(0) }),
    hills: section({ share, smoothing: z.number().int().min(0) }),
    crags: section({ count: intRange(0), size: intRange(1) }),
    river: section({ winding: z.number().min(0) }),
    flameShrines: section({
      count: z.number().int().min(1),
      minApart: z.number().int().min(1),
      minFromPassage: z.number().int().min(1),
      minFromCastle: z.number().int().min(1),
      tierByCastleDistance: z.array(z.number().int().min(1)),
      // Tier ("1", "2", …) → encounter groups (enemies.json) by weight.
      groupsByTier: z.record(z.string().regex(/^[1-9]$/, 'expected a tier: "1", "2", "3"'), weights),
    }),
    camps: section({ count: z.number().int().min(0), minFromPassage: z.number().int().min(1), minFromCastle: z.number().int().min(1) }),
    settlements: z.array(section({ id: z.string().min(1), count: z.number().int().min(0), by: z.enum(SETTLEMENT_SITES) })),
    finds: section({ count: z.number().int().min(0), minFromPassage: z.number().int().min(0) }),
    eventSites: z.number().int().min(0),
    mistSources: section({ count: z.number().int().min(0), minFromPassage: z.number().int().min(0) }),
    spacing: z.number().int().min(1),
  }),
  passageMovement: z.number().int().min(0),
  alertPerHexDiscovered: z.number().min(0),
  seenFromAfar: section({ kinds: z.array(z.enum(['castle', 'flameShrine', 'settlement', 'passage'])) }),
  mist: section({
    exhale: section({ moisture: z.number().int().min(0), radius: z.number().int().min(0), radiusByClass: z.record(z.string(), z.number().int().min(0)), turns: turnsOfMist }),
    breatheAhead: section({ moisture: z.number().int().min(0), turns: turnsOfMist }).nullable(),
    offMistCost: z.number().min(1).nullable(),
    maxTurns: turnsOfMist,
    fade: section({ day: turnsOfMist, night: turnsOfMist, windExtra: turnsOfMist }),
    windChance: share,
    windDrift: z.number().int().min(0),
    riverAtNight: turnsOfMist,
    waterFade: z.number().min(0),
    censerClears: z.number().int().min(0),
    censerType: z.string().min(1),
    start: section({ radius: z.number().int().min(0), turns: turnsOfMist }),
  }),
  dayNight: section({ dayTurns: z.number().int().min(1), nightTurns: z.number().int().min(0), nightSight: z.number().int().min(0) }),
  exposed: section({ bodyHp: z.number().int().min(0), alert: z.number(), crawl: z.boolean(), battleDamagePercent: z.number().min(-100) }),
  battle: section({
    startClouds: section({ count: z.number().int().min(0), radius: z.number().int().min(0), seconds: z.number().positive(), fromBody: z.number().int().min(1) }),
  }),
  flameShrines: section({
    alertWhenPutOut: z.number(),
    lastingMistRadius: z.number().int().min(0),
    // Mutation ids (mutations.json).
    mutations: z.array(z.string().min(1)),
    firstMutationChance: share,
    mutationChance: share,
    // Flags (flags.json) set when one is put out.
    setFlags: z.array(z.string().min(1)).optional(),
    relight: section({ afterTurns: z.number().int().min(0), movement: z.number().int().min(1), group: z.string().min(1), alert: z.number() }),
  }),
  mistSources: section({
    lastingRadius: z.number().int().min(0),
    reach: section({ start: z.number().int().min(0), max: z.number().int().min(0), growsEachNight: z.number().int().min(0) }),
    breathTurns: turnsOfMist,
    spreadsOver: z.array(z.enum(['water', 'field', 'forest', 'hill'])),
    alertWhenWoken: z.number(),
    bogAfterTurns: z.number().int().min(1).nullable(),
    kinds: entries(section({ by: z.enum(MIST_SOURCE_SITES), weight: z.number().min(0), event: z.string().min(1), name: text, text })),
  }),
  bellows: section({ afterTurns: z.number().int().min(0), movement: z.number().int().min(1), clears: z.number().int().min(0), alert: z.number(), group: z.string().min(1) }),
  chimneys: section({
    moisture: z.number().int().min(0),
    turns: z.number().int().min(1),
    // Biome id (biomes.json) → turns there.
    fasterIn: z.record(z.string(), z.number().int().min(1)),
    mistRadius: z.number().int().min(0),
    maxGrowing: z.number().int().min(0),
  }),
  order: section({
    sightInMist: z.number().int().min(0),
    sight: z.number().int().min(0),
    patrols: section({
      firstOnTurn: z.number().int().min(1),
      maxByStage: z.array(z.number().int().min(0)).min(1),
      everyTurns: z.number().int().min(1),
      movement: z.number().int().min(1),
      chaseTurns: z.number().int().min(0),
      groups: z.array(orderGroupSchema).min(1),
    }),
  }),
  finds: entries(
    section({
      name: text,
      text,
      weight: z.number().min(0),
      unique: z.boolean().optional(),
      loot: lootSchema,
      revealsHiddenThreshold: z.boolean().optional(),
    }),
  ),
  // What the castle, the Passages, camps, shrines and each settlement of generator.settlements are called and say.
  places: entries(namedText),
  texts: section({
    // The kind line of a Passage's panel, underground and on the surface.
    wayUp: text,
    wayDown: text,
    climbUp: text,
    goDown: text,
    climbedUp: text,
    wentDown: text,
    exhaleMist: text,
    // {moisture}
    exhaleCost: text,
    exhaled: text,
    noMoisture: text,
    notOnSurface: text,
    // {n}: body HP lost.
    exposed: text,
    covered: text,
    nightFalls: text,
    dayBreaks: text,
    windyDay: text,
    day: text,
    night: text,
    // {n}: shrines still burning.
    shrinesBurning: text,
    // {left}: shrines still burning.
    shrineOut: text,
    allShrinesOut: text,
    relightSent: text,
    shrineRelit: text,
    crawl: text,
    // {n}: Moisture.
    breathAhead: text,
    // {n}: percent of damage the heads deal.
    exposedInBattle: text,
    noMovement: text,
    // {where}: the castle's or a camp's name.
    patrolOut: text,
    inMist: text,
    exposedNow: text,
    windy: text,
    offMist: text,
    sourceWoken: text,
    sourceAwake: text,
    sourceDried: text,
    bellowsSent: text,
    becameBog: text,
    plantSpores: text,
    // {moisture}
    plantSporesCost: text,
    sporesPlanted: text,
    sporesNoRoom: text,
    sporesTooMany: text,
    sporesNothingAbove: text,
    chimneyGrown: text,
    // {n}: turns left.
    sporesGrowing: text,
    // {dir}: one of windDirections.
    windFrom: text,
    windDirections: z.array(text).length(6),
  }),
}).superRefine((s, ctx) => {
  const ids = s.generator.settlements.map((p) => p.id);
  for (const id of ['castle', 'passage', 'camp', 'flameShrine', 'flameShrineOut', 'bog', 'chimney', ...ids]) {
    if (!(id in s.places)) ctx.addIssue({ code: 'custom', path: ['places'], message: `needs the name and text of "${id}"` });
  }
  if (ids.includes('camp')) ctx.addIssue({ code: 'custom', path: ['generator', 'settlements'], message: '"camp" is placed by generator.camps' });
  const tiers = s.generator.flameShrines.tierByCastleDistance.length + 1;
  for (let tier = 1; tier <= tiers; tier++) {
    if (!s.generator.flameShrines.groupsByTier[String(tier)]) ctx.addIssue({ code: 'custom', path: ['generator', 'flameShrines', 'groupsByTier'], message: `needs groups for tier ${tier} (there are ${tiers} tiers: one more than numbers in tierByCastleDistance)` });
  }
  if (!Object.values(s.finds).some((f) => f.weight > 0) && s.generator.finds.count > 0) ctx.addIssue({ code: 'custom', path: ['finds'], message: 'needs at least one find with a weight above 0' });
});

// ---------------------------------------------------------------- the castle and the last assault: castle.json (M7)

/** How the board of a battle in the castle looks (the manifest's battle_tile_<arena>_ground). */
export const CASTLE_ARENAS = ['castleYard', 'cathedral'] as const;
const perSecond = z.number().min(0);
export const castleSchema = section({
  gate: section({ shrinesOut: z.number().int().min(1), staysOpen: z.boolean() }),
  parts: section({
    list: z
      .array(
        section({
          id: z.string().min(1),
          name: text,
          text,
          // An encounter group (enemies.json).
          group: z.string().min(1),
          arena: z.enum(CASTLE_ARENAS),
          eternalFlame: z.boolean(),
        }),
      )
      .min(1),
  }),
  eternalFlame: section({
    strength: z.number().positive(),
    smother: section({ bodyPerSecond: perSecond, mistCloudPerSecond: perSecond, doused: z.number().min(0) }),
    burnsBodyPerSecond: perSecond,
    rekindlesPerSecond: perSecond,
    // Enemy types (enemies.json) the flame keeps standing.
    keeps: section({ types: z.array(z.string().min(1)), healPerSecond: perSecond }),
    // A status (combos.json) the Order gets when the flame goes out.
    fear: section({ status: z.string().min(1), seconds: z.number().min(0) }),
  }),
  victory: section({ setFlags: z.array(z.string().min(1)) }),
  texts: section({
    kind: text,
    // {left}: shrines still burning.
    shut: text,
    open: text,
    // {won}, {parts}
    taken: text,
    // {part}
    storm: text,
    pressOn: text,
    leave: text,
    fallBack: text,
    notNext: text,
    opened: text,
    shutAgain: text,
    // {part}
    partWon: text,
    // {n}: percent of the flame's strength left.
    flameLine: text,
    flameDoused: text,
    flameOut: text,
    flameKeeps: text,
    ending: section({
      title: text,
      // {name}, {lineage}, {generation}, {turns}
      lines: z.array(text).min(1),
      book: text,
      toTitle: text,
    }),
  }),
}).superRefine((c, ctx) => {
  const ids = c.parts.list.map((p) => p.id);
  ids.forEach((id, i) => {
    if (ids.indexOf(id) !== i) ctx.addIssue({ code: 'custom', path: ['parts', 'list', i, 'id'], message: `"${id}" is used twice` });
  });
  const last = c.parts.list.length - 1;
  c.parts.list.forEach((p, i) => {
    if (p.eternalFlame && i !== last) ctx.addIssue({ code: 'custom', path: ['parts', 'list', i, 'eternalFlame'], message: 'only the last part can be fought round the Eternal Flame' });
  });
});

export const FLAG_SCOPES = ['life', 'lineage', 'world'] as const;
export const flagsSchema = section({
  flags: entries(section({ scope: z.enum(FLAG_SCOPES), about: z.string().min(1) })),
});

const manifestEntrySchema = z
  .object({
    // Path to the image file inside public/, or null to use the placeholder drawn in code.
    file: z.string().min(1).nullable(),
    width: z.number().int().positive(),
    height: z.number().int().positive(),
    // An animation: this many frames side by side in the file; width and height are of one frame.
    frames: z.number().int().min(2).optional(),
  })
  .strict();

export const manifestSchema = z
  .object({
    images: z.record(z.string(), manifestEntrySchema),
  })
  .strict();

export type Balance = z.infer<typeof balanceSchema>;
/** An event put on a level when it is made: on `count` of the event sites in these rings (events.json, by id). */
// chance: share of the maps that get it at all (a rare one, like the Counting Square); default 1.
const depthSiteSchema = section({ event: z.string().min(1), rings: z.array(z.number().int().min(1)).min(1), count: z.number().int().min(1).optional(), chance: share.optional() });

/** The depth levels below -1 (depths.json, GAME_DESIGN.md §5.1). */
export const depthsSchema = section({
  cinderkinBreakthrough: section({
    chancePerTurn: z.number().min(0).max(1),
    minDistance: z.number().int().positive(),
    greatChancePerTurn: z.number().min(0).max(1),
    greatMinDistance: z.number().int().positive(),
    greatOncePerLevel: z.boolean(),
    greatTunnelGround: z.enum(['mud', 'salt', 'roots']),
    small: z.string().min(1),
    great: z.string().min(1),
  }),
  stairsDownRing: z.number().int().min(1),
  stairsMovement: z.number().int().min(0),
  levels: z
    .array(
      section({
        level: z.number().int().min(2).max(7),
        name: z.string().min(1),
        shortName: z.string().min(1).max(12),
        opensWith: z.enum(['greatBurning', 'always', 'flag']),
        opensWithFlag: z.string().min(1).optional(),
        landingBiome: z.string().min(1),
        encounterTierBonus: z.number().int(),
        orderEncounters: z.number().min(0).max(1).optional(),
        rings: z.array(section({ mainBiomes: z.array(z.string().min(1)).min(1).max(2), patchBiomes: z.record(z.string(), z.number().min(0)) })).min(1),
        sites: z.array(depthSiteSchema).optional(),
        randomEventSites: z.number().int().min(0).optional(),
        // A city instead of caves (GAME_DESIGN.md §5.1, the Hushed city): one of these plans, picked by the run's seed.
        city: section({
          versions: z
            .array(
              section({
                id: z.string().min(1),
                name: z.string().min(1),
                turnFreely: z.boolean(),
                avenues: section({ count: z.number().int().min(0).max(12), offset: z.number(), width: z.number().positive() }),
                ringRoads: z.array(section({ ring: z.number().int().min(1), at: z.number().min(0).max(1), width: z.number().positive() })),
                squares: z.array(section({ ring: z.number().int().min(0), at: z.number().min(0).max(1), angle: z.number(), radius: z.number().positive() })),
                lanes: z.array(z.array(section({ axis: z.enum(['q', 'r', 's']), spacing: z.number().int().min(2) })).nullable()),
                canals: z.array(section({ angle: z.number(), width: z.number().positive(), bridgeEvery: z.number().int().min(3) })).optional(),
                rubbleShare: z.number().min(0).max(0.6),
                alleyLength: z.tuple([z.number().int().min(1), z.number().int().min(1)]),
              }),
            )
            .min(1),
          buildings: z
            .array(
              section({
                minHexes: z.number().int().min(1),
                images: z.array(z.string().min(1)).min(1),
                far: z.boolean(),
                spacing: z.number().min(0),
                scale: z.number().positive(),
                maxScale: z.number().positive(),
              }),
            )
            .min(1),
        }).optional(),
        // What a biome's scenery may show on this level, by biome (GAME_DESIGN.md §5.1, the descent to the Hushed city):
        // onlyProps / onlyClumps keep just these pictures (numbers / names as in biomes.json), groupSize and leaderOnce
        // replace the biome's own. A biome not named here shows all it has.
        scenery: z
          .record(
            z.string(),
            section({
              onlyProps: z.array(z.number().int().min(1).max(12)).optional(),
              onlyClumps: z.array(z.string()).optional(),
              groupSize: z.tuple([z.number().int().min(1), z.number().int().min(1)]).optional(),
              leaderOnce: z.boolean().optional(),
            }),
          )
          .optional(),
      }),
    )
    .min(1),
  levelOneSites: z.array(depthSiteSchema).optional(),
  levelOne: section({ name: z.string().min(1), shortName: z.string().min(1).max(12) }),
  chasms: section({
    spacing: z.number().int().min(1),
    clearOfMiddle: z.number().int().min(0),
    rimSight: z.number().int().min(0),
    levels: z.array(
      section({
        level: z.number().int().min(1).max(7),
        count: z.number().int().min(0),
        length: z.tuple([z.number().int().min(1), z.number().int().min(1)]),
        widen: z.number().min(0).max(1),
        glow: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'a colour like "#d0702a"'),
        firstLook: z.string().min(1),
      }),
    ),
  }),
  cinderkin: section({
    movement: z.number().int().min(0),
    wanderRadius: z.number().int().min(1),
    shyWithin: z.number().int().min(0),
    trailLength: z.number().int().min(0),
    returnAfterTurns: z.tuple([z.number().int().min(1), z.number().int().min(1)]),
    returnAwayFrom: z.number().int().min(0),
    meetEvents: z.array(z.string().min(1)),
    letsYouBy: z.string().min(1),
    levels: z.array(section({ level: z.number().int().min(2).max(7), count: z.number().int().min(0), shy: z.boolean() })),
  }),
  texts: section({
    stairsDownName: z.string().min(1),
    stairsDownText: z.string().min(1),
    stairsUpName: z.string().min(1),
    stairsUpText: z.string().min(1),
    kindDown: z.string().min(1),
    kindUp: z.string().min(1),
    goDown: z.string().min(1),
    goUp: z.string().min(1),
    sealed: z.string().min(1),
    noMovement: z.string().min(1),
    wentDown: z.string().min(1),
    wentUp: z.string().min(1),
    levelLabel: z.string().min(1),
    shaftName: z.string().min(1),
    shaftText: z.string().min(1),
    shaftOpened: z.string().min(1),
  }),
}).superRefine((data, ctx) => {
  data.levels.forEach((l, i) => {
    if (l.level !== i + 2) ctx.addIssue({ code: 'custom', path: ['levels', i, 'level'], message: `levels go down one by one from 2 (-2): expected ${i + 2}` });
    if (l.opensWith === 'flag' && !l.opensWithFlag) ctx.addIssue({ code: 'custom', path: ['levels', i, 'opensWithFlag'], message: 'opensWith "flag" needs opensWithFlag: the flag that opens the stairs down' });
  });
});

export type DepthsData = z.infer<typeof depthsSchema>;

/** Curios (curios.json): pictures of a biome on the map that the hydra can look into, each with its event. */
export const curiosSchema = section({
  placement: section({
    inLair: z.number().int().min(0),
    perRing: z.array(z.number().int().min(0)).min(1),
    minFromLair: z.number().int().min(0),
    spacing: z.number().int().min(1),
  }),
  curios: z.record(
    z.string(),
    section({
      biome: z.string().min(1),
      // Which picture of the biome's sheet (map_props_<biome>), counted from 1 like the art prompts.
      picture: z.number().int().min(1),
      // Its size on the map (1 = the picture's own size).
      scale: z.number().positive().optional(),
      inWater: z.boolean().optional(),
      event: z.string().min(1),
    }),
  ),
});
export type CuriosData = z.infer<typeof curiosSchema>;

/** The head counter's group of heads and the head pages on the map (headPages.json). */
export const headPagesSchema = section({
  labels: section({
    strengths: z.string().min(1),
    weaknesses: z.string().min(1),
    skills: z.string().min(1),
    combos: z.string().min(1),
    unknownCombo: z.string().min(1),
    condition: z.string().min(1),
    noneGrown: z.string().min(1),
    // {name}, {level}, {hp}, {maxHp}
    headLine: z.string().min(1),
    // {n}
    stumps: z.string().min(1),
    habit: z.string().min(1),
    close: z.string().min(1),
    // {n}: how many heads of the kind she has.
    count: z.string().min(1),
  }),
  cluster: section({
    width: z.number().positive(),
    height: z.number().positive(),
    // Heads the hydra has are drawn this much bigger, the others this much smaller (1 = as in heads[].size).
    ownedScale: z.number().positive(),
    missingScale: z.number().positive(),
    heads: z.array(
      section({
        class: z.string().min(1),
        x: z.number().min(0).max(1),
        y: z.number().min(0).max(1),
        size: z.number().positive().max(1),
        flip: z.boolean(),
      }),
    ),
  }),
  pages: z.record(
    z.string(),
    section({
      epithet: z.string().min(1),
      quote: z.string().min(1),
      strengths: z.array(z.string().min(1)).min(1),
      weaknesses: z.array(z.string().min(1)).min(1),
      habit: z.string().min(1),
      accent: hexColor,
    }),
  ),
});
export type HeadPagesData = z.infer<typeof headPagesSchema>;
export type HeadsData = z.infer<typeof headsSchema>;
export type EnemiesData = z.infer<typeof enemiesSchema>;
export type CombosData = z.infer<typeof combosSchema>;
export type BiomesData = z.infer<typeof biomesSchema>;
export type ShrinesData = z.infer<typeof shrinesSchema>;
export type WorldData = z.infer<typeof worldSchema>;
export type Palette = z.infer<typeof paletteSchema>;
export type GameText = z.infer<typeof textSchema>;
export type AssetManifest = z.infer<typeof manifestSchema>;
export type DialoguesData = z.infer<typeof dialoguesSchema>;
export type StoryConditionsData = z.infer<typeof storyConditionsSchema>;
export type EventsData = z.infer<typeof eventsSchema>;
export type MutationsData = z.infer<typeof mutationsSchema>;
export type LineageData = z.infer<typeof lineageSchema>;
export type FlagsData = z.infer<typeof flagsSchema>;
export type OrderData = z.infer<typeof orderSchema>;
export type BroodData = z.infer<typeof broodSchema>;
export type SurfaceData = z.infer<typeof surfaceSchema>;
export type CastleData = z.infer<typeof castleSchema>;

// M7: sounds made in code until real files come (src/audio/synth.ts).
const soundLayerSchema = section({
  wave: z.enum(['sine', 'square', 'triangle', 'sawtooth', 'noise']),
  from: z.number().positive(),
  to: z.number().positive(),
  delay: z.number().min(0),
  seconds: z.number().positive(),
  volume: share,
  attack: z.number().min(0),
  sustain: z.boolean().optional(),
  release: z.number().min(0).optional(),
  wobble: section({ hz: z.number().positive(), depth: share }).optional(),
});
/** Moments that can have a sound (sounds.json cues); a new one needs code that plays it. */
export const SOUND_CUES = {
  ui: ['button', 'seal', 'goOn', 'wait', 'meditate', 'lair', 'find', 'endTurn', 'refused', 'head', 'menuOpen', 'menuClose', 'ending'],
  map: ['moved', 'mistExhaled', 'shrineOut', 'castleOpened', 'castleShut', 'rested', 'mutationGained', 'thresholdOpened', 'eggLaid', 'battleWon', 'findTaken', 'headLevelled', 'alertStage', 'climbed', 'newLand', 'landEntered', 'raidHit', 'raidCollapse', 'raidSplash', 'raidScream'],
  battle: ['headHits', 'hydraHurt', 'severed', 'regrown', 'cauterized', 'combo', 'skill', 'devoured', 'enemyKilled', 'brazierOut', 'flameDoused', 'flameOut', 'won', 'lost'],
} as const;
const cueList = <T extends readonly [string, ...string[]]>(names: T) => z.partialRecord(z.enum(names), z.string().min(1));
const trackKind = z.enum(['print', 'faint', 'ripple', 'none']);

/** Light, heat, steam and song drawn over the depth scenery (src/data/mapEffects.json). Only the look. */
const pixel = z.number();
const fxBase = { x: pixel, y: pixel, delay: z.number().min(0).optional() };
const fxColour = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'a colour like "#ff9c18"');
export const mapEffectSchema = z.discriminatedUnion('effect', [
  section({ effect: z.literal('glow'), ...fxBase, radius: z.number().positive(), colour: fxColour, strength: z.number().min(0), pulse: z.number().optional(), speed: z.number().optional(), phase: z.number().optional(), radiusPulse: z.number().optional() }),
  section({ effect: z.literal('glint'), ...fxBase, width: z.number().positive(), height: z.number().positive(), colour: fxColour, strength: z.number().min(0), pulse: z.number().optional(), speed: z.number().optional() }),
  section({ effect: z.literal('lantern'), ...fxBase, size: z.number().positive().optional() }),
  section({ effect: z.literal('sparks'), ...fxBase, height: z.number().positive(), count: z.number().int().positive().optional() }),
  section({ effect: z.literal('steam'), ...fxBase, reach: z.number().positive(), jet: z.number().optional(), breathe: z.number().positive().optional() }),
  section({ effect: z.literal('song'), ...fxBase, reach: z.number().positive(), angle: z.number() }),
  section({ effect: z.literal('draught'), ...fxBase, radius: z.number().positive() }),
  section({ effect: z.literal('signal'), ...fxBase, radius: z.number().positive() }),
  section({ effect: z.literal('drip'), ...fxBase, drop: z.number().positive() }),
  section({ effect: z.literal('waterDrop'), ...fxBase, drop: z.number().positive() }),
  section({ effect: z.literal('heatHaze'), ...fxBase, reach: z.number().positive() }),
  section({ effect: z.literal('shimmer'), ...fxBase, bars: z.number().int().positive(), gap: z.number(), width: z.number().positive(), sway: z.number() }),
  section({ effect: z.literal('glyphRing'), ...fxBase, radiusX: z.number().positive(), radiusY: z.number().positive() }),
  section({ effect: z.literal('beam'), ...fxBase, toX: pixel, toY: pixel, width: z.number().positive(), colour: fxColour, strength: z.number().min(0), pulse: z.number().optional(), speed: z.number().optional() }),
  section({
    effect: z.literal('motes'), ...fxBase, width: z.number().positive(), height: z.number().positive(),
    count: z.number().int().positive(), colour: fxColour, rise: z.number().optional(),
    drift: pixel.optional(), jump: z.number().positive().optional(),
  }),
  section({ effect: z.literal('lava'), width: z.number().positive(), speed: z.number(), path: z.array(z.tuple([pixel, pixel])).min(2), delay: z.number().min(0).optional() }),
  section({ effect: z.literal('candles'), at: z.array(z.tuple([pixel, pixel])).min(1), delay: z.number().min(0).optional() }),
  section({ effect: z.literal('lampGust'), lamps: z.array(z.tuple([pixel, pixel, z.number().positive()])).min(1), delayStep: z.number(), delay: z.number().min(0).optional() }),
  // The Counting Square (GAME_DESIGN.md §5.1): x, y its top-left corner, size its side; side slabs a side, counted from start.
  section({
    effect: z.literal('countingSquare'), ...fxBase, size: z.number().positive(),
    side: z.number().int().min(3).refine((n) => n % 2 === 1, 'an odd number of slabs, so the square has a middle slab'),
    start: z.number().int().min(1),
  }),
]);
export const mapEffectsSchema = section({
  /** Whole pictures by manifest key. */
  pictures: z.record(z.string(), z.array(mapEffectSchema).min(1)),
  /** Strips by manifest key, then frame number from 0. */
  strips: z.record(z.string(), z.record(z.string().regex(/^\d+$/, 'a frame number like "3"'), z.array(mapEffectSchema).min(1))),
});
export type MapEffect = z.infer<typeof mapEffectSchema>;
export type MapEffectsData = z.infer<typeof mapEffectsSchema>;

/** Event pictures as full-screen scenes, and the Book of Places (src/data/eventScenes.json). Only the look and the book. */
export const eventScenesSchema = section({
  /** How long the scene holds before the event page opens by itself, in milliseconds (a tap opens it sooner). */
  holdMs: z.number().int().min(500),
  /** Living light over an event picture, by its key, in pixels of the picture file. */
  scenes: z.record(z.string().regex(/^event_/, 'an event picture key like "event_hushedFootnote"'), z.array(mapEffectSchema).min(1)),
  /** Codex pages, by key: the event that finds the page, its title and caption in the Book. */
  codex: z.record(z.string().regex(/^codex_/, 'a codex page key like "codex_hushedMask"'), section({ event: z.string().min(1), title: z.string().min(1), caption: z.string().min(1) })),
  texts: section({ bookButton: z.string(), title: z.string(), places: z.string(), codex: z.string(), unknown: z.string(), added: z.string(), tapToGo: z.string(), back: z.string() }),
});
export type EventScenesData = z.infer<typeof eventScenesSchema>;

/** How the hydra walks on the map, and the tracks she leaves (src/data/hydraWalk.json). Only the look. */
export const hydraWalkSchema = section({
  walk: section({
    framesPerHex: z.number().int().positive(),
    stepMs: z.number().int().min(30),
    rampSteps: z.number().min(0),
    lurch: z.number().min(0).max(0.95),
    bobPixels: z.number().min(0),
    landingSquash: z.number().min(0).max(0.3),
    rollDegrees: z.number().min(0),
    legLiftPixels: z.number().min(0).max(6),
    headNodDegrees: z.number().min(0),
  }),
  carried: section({ stepMs: z.number().int().min(30), swayDegrees: z.number().min(0) }),
  tracks: section({
    byTerrain: section({
      water: trackKind,
      mud: trackKind,
      roots: trackKind,
      salt: trackKind,
      rock: trackKind,
      field: trackKind,
      forest: trackKind,
      hill: trackKind,
    }),
    printAlpha: share,
    faintAlpha: share,
    rippleAlpha: share,
    stayMs: z.number().int().min(0),
    fadeMs: z.number().int().min(1),
    maxMarks: z.number().int().min(0),
  }),
});

export const soundsSchema = section({
  defaultVolume: share,
  minGapSeconds: z.number().min(0),
  cues: section({ ui: cueList(SOUND_CUES.ui), map: cueList(SOUND_CUES.map), battle: cueList(SOUND_CUES.battle) }),
  ambience: section({
    volume: share,
    underground: z.string().min(1).nullable(),
    // The Big World: each biome its own background (GAME_DESIGN.md §9.2).
    biomes: z.record(z.string(), z.string().min(1).nullable()).optional(),
    surface: z.string().min(1).nullable(),
    battle: z.string().min(1).nullable(),
  }),
  // Music: a looped track per biome and on the title screen, written as notes in its sound's `notes`.
  music: section({
    volume: share,
    title: z.string().min(1).nullable().optional(),
    biomes: z.record(z.string(), z.string().min(1).nullable()).optional(),
  }).optional(),
  // A place of silence (GAME_DESIGN.md §10.1): the music fades out, the background sinks, a heart beats.
  silence: section({ heartbeat: z.string().min(1), heartbeatVolume: share, backgroundShare: share, fadeSeconds: z.number().min(0) }).optional(),
  sounds: entries(
    section({
      file: z.string().min(1).nullable(),
      volume: share,
      loop: z.boolean().optional(),
      layers: z.array(soundLayerSchema).min(1),
      // A track's score: each note becomes a layer (src/audio/music.ts). Times are in beats.
      beatSeconds: z.number().positive().optional(),
      // A track's length in beats (a loop of a set length; notes ringing past it come round into the start).
      beats: z.number().positive().optional(),
      notes: z
        .array(
          section({
            note: z.string().regex(/^[A-G][#b]?-?\d$/, 'a note like "D3", "Bb2" or "F#4"'),
            at: z.number().min(0),
            beats: z.number().positive(),
            slideTo: z.string().regex(/^[A-G][#b]?-?\d$/).optional(),
            wave: z.enum(['sine', 'square', 'triangle', 'sawtooth', 'noise']).optional(),
            volume: share.optional(),
            attack: z.number().min(0).optional(),
            wobble: section({ hz: z.number().positive(), depth: share }).optional(),
            hold: z.boolean().optional(),
            repeat: section({ times: z.number().int().min(1), every: z.number().positive() }).optional(),
            echo: section({ times: z.number().int().min(1), every: z.number().positive(), fall: share }).optional(),
            chorus: z.number().min(-100).max(100).optional(),
            overtones: z.array(section({ ratio: z.number().positive(), volume: share })).optional(),
          }),
        )
        .optional(),
    }),
  ),
});
export type SoundsData = z.infer<typeof soundsSchema>;
export type HydraWalkData = z.infer<typeof hydraWalkSchema>;
