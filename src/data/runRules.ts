// Picks the values the strategic-map simulation needs out of the data files.

import type { BiomeSettings, PlaceSettings, SurfaceGeneratorSettings, UndergroundGeneratorSettings } from '../sim/map';
import type { LineageRules } from '../sim/lineage';
import type { DeedRules, DepthSite, EventChoiceRules, EventOutcome, EventStage, OrderGroupRules, OrderRules, PlaceAction, RunRules, StoryRules, SurfaceRules, TalentRules } from '../sim/turn';
import { experienceRulesFrom } from './battleRules';
import { worldEventRulesFrom } from './worldEventRules';
import { questRulesFrom } from './questRules';
import type { GameData } from './index';
import type { AmountData, Balance, EventChoiceData, EventOutcomeData, OrderData } from './schemas';


/** `{ "remains": 40, "shrine": 20 }` → `[{ id: "remains", weight: 40 }, ...]`, leaving out weights of 0. */
function weighted<T extends string>(weights: Partial<Record<T, number>>): Array<{ id: T; weight: number }> {
  return (Object.entries(weights) as Array<[T, number | undefined]>).filter(([, w]) => (w ?? 0) > 0).map(([id, weight]) => ({ id, weight: weight! }));
}

export function generatorSettingsFrom(data: GameData): UndergroundGeneratorSettings {
  const { balance, enemies, biomes, world } = data;
  const gen = balance.undergroundGenerator;
  const biome = (id: string): BiomeSettings => {
    const b = biomes.biomes[id]!;
    return { id, ground: b.ground, encounterDensity: b.encounterDensity ?? 1 };
  };
  const groupsByTier: Record<number, Array<{ id: string; weight: number }>> = {};
  // Groups only the Order brings (orderOnly) never wait on the map.
  for (const g of enemies.encounterGroups) if (!g.orderOnly && !g.eventOnly) (groupsByTier[g.tier] ??= []).push({ id: g.id, weight: g.weight });
  const places: PlaceSettings[] = [
    ...Object.entries(world.places).map(([id, p]) => ({
      id,
      type: p.type,
      biome: p.biome ?? null,
      chance: p.chance ?? 0,
      where: p.where ?? 'chamber',
      ring: p.ring ?? null,
      carries: (p.actions ?? []).some((a) => a.carry === true),
    })),
    // A threshold that is also a rare place (the Cinder Scar).
    ...Object.entries(world.thresholds)
      .filter(([, t]) => t.rareChance !== undefined)
      .map(([id, t]) => ({ id, type: 'rare' as const, biome: null, chance: t.rareChance!, where: 'threshold' as const, ring: null, carries: false })),
  ];
  const { wetYear, myceliumBloom, oldWorkings } = world.runModifiers;
  return {
    radius: balance.map.undergroundRadius,
    lairBiome: biome(biomes.lairBiome),
    biomes: Object.fromEntries(Object.keys(biomes.biomes).filter((id) => id !== biomes.surfaceBiome).map((id) => [id, biome(id)])),
    lairRadius: gen.lairRadius,
    swampReach: gen.swampReach,
    lairExits: gen.lairExits,
    ringCenterOffset: gen.ringCenterOffset,
    edgeWobble: gen.edgeWobble,
    minRingWidth: gen.minRingWidth,
    bandThickness: gen.bandThickness,
    chamberSpacing: gen.chamberSpacing,
    corridors: { narrowShare: gen.corridors.narrowShare, extraLinkShare: gen.corridors.extraLinkShare, winding: gen.corridors.winding },
    deadEndSpur: gen.deadEndSpur,
    deadEndPocket: gen.deadEndPocket,
    thresholdSpacing: gen.thresholdSpacing,
    extraThresholds: Object.entries(world.thresholds).flatMap(([id, t]) => (t.oneOnBorder !== undefined ? [{ kind: id, border: t.oneOnBorder, chance: t.chance ?? 1 }] : [])),
    digTurns: Object.fromEntries(Object.entries(world.thresholds).flatMap(([id, t]) => (t.dig ? [[id, t.dig.turns]] : []))),
    encounterSpacing: gen.encounterSpacing,
    encounterMinDistanceFromLair: gen.encounterMinDistanceFromLair,
    passages: { firstRing: gen.passages.firstRing, secondRings: gen.passages.secondRings },
    rings: gen.rings.map((r) => ({
      outerEdge: r.outerEdge,
      mainBiomes: r.mainBiomes,
      mainBiomeShare: r.mainBiomeShare,
      patches: r.patches,
      patchBiomes: weighted(r.patchBiomes),
      chambers: r.chambers,
      chamberSize: r.chamberSize,
      deadEnds: r.deadEnds,
      deadEndContents: weighted(r.deadEndContents),
      minShrines: r.minShrines,
      encounters: r.encounters,
      encounterTier: r.encounterTier,
      muckDeposits: r.muckDeposits,
      moistureSources: r.moistureSources,
      eventSites: r.eventSites,
      thresholds: r.thresholds && { count: r.thresholds.count, kinds: weighted(r.thresholds.kinds) },
    })),
    shrineBlessingIds: data.shrines.blessings.map((b) => b.id),
    groupsByTier,
    resources: {
      muckPerDeposit: balance.resources.muckPerDeposit,
      moisturePerSource: balance.resources.moisturePerSource,
      richMultiplier: balance.resources.richDepositMultiplier,
    },
    places,
    locationsPerBiome: gen.locationsPerBiome,
    maxRarePlaces: gen.maxRarePlaces,
    undertowLength: gen.undertowLength,
    fastLanes: {
      currentBiomes: gen.fastLanes.currentBiomes,
      currents: gen.fastLanes.currents,
      currentLength: gen.fastLanes.currentLength,
      corridorBiomes: gen.fastLanes.corridorBiomes,
    },
    patchFinds: world.patchFinds,
    remainsLines: Object.fromEntries(Object.entries(world.remains.lines).map(([pool, lines]) => [pool, lines.length])),
    remainsLoot: world.remains.loot,
    hoardLoot: world.guardedHoard.loot,
    // Places the world remembers and run modifiers are given per run; see createRun.
    placesSeen: [],
    seenRarePlaceChance: gen.seenRarePlaceChance,
    modifiers: [],
    modifierRules: {
      wetYear: { waterShareBonus: wetYear.waterShareBonus, moistureMultiplier: wetYear.moistureMultiplier },
      myceliumBloom: { extraFungalPatches: myceliumBloom.extraFungalPatches, fungalBiome: myceliumBloom.fungalBiome },
      oldWorkings: { extraEncounters: oldWorkings.extraEncounters },
    },
  };
}

/** An event put on a depth level by name (depths.json sites). */
function site(s: { event: string; rings: number[]; count?: number; chance?: number }): DepthSite {
  return { eventId: s.event, rings: s.rings, count: s.count ?? 1, chance: s.chance ?? 1 };
}

export function runRulesFrom(data: GameData): RunRules {
  const { balance, heads, enemies, world } = data;
  const { map, terrain, resources, alert } = balance;
  const terrainRule = (t: Balance['terrain']['water']) => ({ moveCost: t.moveCost, blocksSight: t.blocksSight });
  return {
    movementPointsPerTurn: map.movementPointsPerTurn,
    sightRangeHexes: map.sightRangeHexes,
    landmarkSightRange: map.landmarkSightRange,
    echoRange: map.echoRange,
    fastLanes: { currentCost: map.fastLanes.currentCost, corridorCostShare: map.fastLanes.corridorCostShare },
    terrain: {
      water: terrainRule(terrain.water),
      mud: terrainRule(terrain.mud),
      roots: terrainRule(terrain.roots),
      salt: terrainRule(terrain.salt),
      rock: terrainRule(terrain.rock),
      field: terrainRule(terrain.field),
      forest: terrainRule(terrain.forest),
      hill: terrainRule(terrain.hill),
    },
    alertMin: alert.min,
    alertMax: alert.max,
    alertPerHexDiscovered: alert.perHexDiscovered,
    alertPerBattle: alert.perBattle,
    biomeRules: Object.fromEntries(Object.entries(data.biomes.biomes).flatMap(([id, b]) => (b.mapRule ? [[id, b.mapRule]] : []))),
    generator: generatorSettingsFrom(data),
    bodyMaxHp: balance.battle.bodyMaxHp,
    startingHeads: heads.startingHeads.map((classId) => ({ classId, maxHp: heads.classes[classId]!.maxHp })),
    hatchlingClasses: heads.hatchlingClassPool.map((classId) => ({ classId, maxHp: heads.classes[classId]!.maxHp })),
    maxHeads: heads.maxHeads,
    bonesPerEnemy: resources.bonesPerEnemy,
    blessings: Object.fromEntries(data.shrines.blessings.map((b) => [b.id, b.effects])),
    headNames: heads.names,
    healing: { bodyHpPerTurn: balance.healing.bodyHpPerTurn, headHpPerTurn: balance.healing.headHpPerTurn },
    stillness: { needsFullMoves: balance.stillness.needsFullMoves, wait: { ...balance.stillness.wait }, meditate: { ...balance.stillness.meditate } },
    encounterGroupMembers: Object.fromEntries(enemies.encounterGroups.map((g) => [g.id, g.members])),
    encounterGroupTiers: Object.fromEntries(enemies.encounterGroups.map((g) => [g.id, g.tier])),
    thresholds: Object.fromEntries(
      Object.entries(world.thresholds).map(([id, t]) => [
        id,
        {
          hidden: t.hidden === true,
          dug: t.dig !== undefined,
          headClass: t.open?.headClass ?? null,
          sealed: t.sealed ? { ways: t.sealed.ways.map((w) => ({ flag: w.flag })), setFlags: t.sealed.setFlags ?? [], dialogue: t.sealed.dialogue ?? null } : null,
        },
      ]),
    ),
    mutations: Object.fromEntries(data.mutations.mutations.map((m) => [m.id, m.effects])),
    bossMutations: data.mutations.mutations.filter((m) => m.bossOnly).map((m) => m.id),
    marks: { chance: data.shrines.marks.chance, rings: data.shrines.marks.rings },
    bore: Object.entries(world.thresholds)
      .filter(([, t]) => t.bore !== undefined)
      .map(([id, t]) => ({ thresholdId: id, ...t.bore! }))[0] ?? null,
    places: Object.fromEntries(
      Object.entries(world.places).map(([id, p]) => [
        id,
        {
          landmark: p.type === 'landmark' && p.seenThroughRock !== false,
          actions: (p.actions ?? []).map(
            (a): PlaceAction => ({
              id: a.id,
              movementCost: a.movementCost ?? 0,
              headClass: a.headClass ?? null,
              once: a.once === true,
              cooldownTurns: a.cooldownTurns ?? 0,
              gain: a.gain ?? {},
              condition: a.condition ?? null,
              carry: a.carry === true,
              revealHiddenThreshold: a.revealHiddenThreshold === true,
            }),
          ),
          silencesBattlesWithin: p.silencesBattlesWithin ?? null,
          visitEvent: p.visitEvent ?? null,
        },
      ]),
    ),
    conditions: Object.fromEntries(
      Object.entries(world.conditions).map(([id, c]) => [
        id,
        { movement: c.movement ?? 0, revealsEncounters: c.revealsEncounters === true, seenWithin: c.seenWithin ?? null, endsOnMove: c.endsOnMove === true, silence: c.silence === true, frayingPerTurn: c.frayingPerTurn ?? 0 },
      ]),
    ),
    headMaxHp: Object.fromEntries(Object.entries(heads.classes).map(([id, c]) => [id, c.maxHp])),
    story: storyRulesFrom(data),
    order: orderRulesFrom(data.order),
    brood: {
      startingEggs: data.brood.startingEggs,
      maxEggs: data.brood.maxEggs,
      eggCost: { bones: data.brood.eggCost.bones, muck: data.brood.eggCost.muck, moisture: data.brood.eggCost.moisture ?? 0 },
      hatchTurns: data.brood.hatchTurns,
      inheritedShare: data.lineage.inheritedShare,
      scouts: { movement: data.brood.scouts.movement, sight: data.brood.scouts.sight },
      lostDefenseBreaksShare: data.brood.lostDefense.eggsBrokenShare,
    },
    experience: experienceRulesFrom(data),
    surface: surfaceRulesFrom(data),
    depths: {
      stairsDownRing: data.depths.stairsDownRing,
      stairsMovement: data.depths.stairsMovement,
      levelOneSites: (data.depths.levelOneSites ?? []).map(site),
      cinderkin: {
        movement: data.depths.cinderkin.movement,
        wanderRadius: data.depths.cinderkin.wanderRadius,
        shyWithin: data.depths.cinderkin.shyWithin,
        trailLength: data.depths.cinderkin.trailLength,
        returnAfterTurns: [Math.min(...data.depths.cinderkin.returnAfterTurns), Math.max(...data.depths.cinderkin.returnAfterTurns)] as const,
        returnAwayFrom: data.depths.cinderkin.returnAwayFrom,
        meetEvents: data.depths.cinderkin.meetEvents,
        letsYouBy: data.depths.cinderkin.letsYouBy,
        levels: data.depths.cinderkin.levels.map((l) => ({ level: l.level, count: l.count, shy: l.shy })),
      },
      cinderkinBreakthrough: {
        chancePerTurn: data.depths.cinderkinBreakthrough.chancePerTurn,
        minDistance: data.depths.cinderkinBreakthrough.minDistance,
        greatChancePerTurn: data.depths.cinderkinBreakthrough.greatChancePerTurn,
        greatMinDistance: data.depths.cinderkinBreakthrough.greatMinDistance,
        greatOncePerLevel: data.depths.cinderkinBreakthrough.greatOncePerLevel,
        greatTunnelGround: data.depths.cinderkinBreakthrough.greatTunnelGround,
      },
      chasmRimSight: data.depths.chasms.rimSight,
      chasms: data.depths.chasms.levels.map((c) => ({
        level: c.level,
        count: c.count,
        length: [Math.min(...c.length), Math.max(...c.length)] as const,
        widen: c.widen,
        spacing: data.depths.chasms.spacing,
        clearOfMiddle: data.depths.chasms.clearOfMiddle,
        glow: c.glow,
        firstLook: c.firstLook,
      })),
      levels: data.depths.levels.map((l) => ({
        level: l.level,
        name: l.name,
        opensWith: l.opensWith,
        opensWithFlag: l.opensWithFlag ?? null,
        sites: (l.sites ?? []).map(site),
        randomEventSites: l.randomEventSites ?? null,
        landingBiome: l.landingBiome,
        encounterTierBonus: l.encounterTierBonus,
        orderEncounters: l.orderEncounters ?? 0,
        rings: l.rings.map((r) => ({ mainBiomes: r.mainBiomes, patchBiomes: weighted(r.patchBiomes) })),
        cityPlans: (l.city?.versions ?? []).map((v) => ({
          id: v.id,
          turnFreely: v.turnFreely,
          avenues: v.avenues,
          ringRoads: v.ringRoads,
          squares: v.squares,
          lanes: { byRing: v.lanes },
          canals: v.canals ?? [],
          rubbleShare: v.rubbleShare,
          alleyLength: [Math.min(...v.alleyLength), Math.max(...v.alleyLength)] as const,
        })),
      })),
    },
    castle: {
      gate: { shrinesOut: data.castle.gate.shrinesOut, staysOpen: data.castle.gate.staysOpen },
      parts: data.castle.parts.list.map((p) => ({ id: p.id, groupId: p.group, eternalFlame: p.eternalFlame })),
      victoryFlags: data.castle.victory.setFlags,
    },
    curios: {
      placement: { inLair: data.curios.placement.inLair, perRing: data.curios.placement.perRing, minFromLair: data.curios.placement.minFromLair, spacing: data.curios.placement.spacing },
      curios: Object.entries(data.curios.curios).map(([id, c]) => ({ id, biome: c.biome, eventId: c.event, inWater: c.inWater === true })),
    },
    talents: talentRulesFrom(data),
    ...stakesRulesFrom(data),
    deeds: deedRulesFrom(data),
    worldEvents: worldEventRulesFrom(data),
    quests: questRulesFrom(data),
  };
}

/** The song in the heads, relics and prophecies (madness.json, relics.json, prophecies.json). */
export function stakesRulesFrom(data: GameData): Pick<RunRules, 'madness' | 'relics' | 'prophecies'> {
  const { madness, relics, prophecies } = data;
  return {
    madness: {
      ...madness.fraying,
      ...madness.sources,
      lostEffects: madness.lost.effects,
      lostTurnsBeforeDeath: madness.lost.turnsBeforeDeath,
      obsessions: Object.fromEntries(Object.entries(madness.obsessions).map(([id, o]) => [id, o.effects])),
    },
    relics: {
      carryAtOnce: relics.carryAtOnce,
      relics: Object.fromEntries(Object.entries(relics.relics).map(([id, r]) => [id, { fromLevel: r.fromLevel, effects: r.effects }])),
      sets: Object.entries(relics.sets).map(([id, set]) => ({ id, relics: set.relics, effects: set.effects })),
    },
    prophecies: Object.entries(prophecies.prophecies).map(([id, p]) => ({ id, goal: p.goal, mutation: p.mutation })),
  };
}

/** The talent trees (talents.json): every verse with its strand, ring and price filled in. */
export function talentRulesFrom(data: GameData): TalentRules {
  const { flesh, song } = data.talents;
  return {
    flesh: { tierCosts: flesh.tierCosts, burrowCost: flesh.burrowCost, burrowAlert: flesh.burrowAlert, branches: flesh.branches.map((b) => ({ id: b.id, tiers: b.tiers })) },
    song: {
      verses: [
        ...song.strands.flatMap((s) => s.verses.map((v, i) => ({ id: v.id, strand: s.id, ring: i + 1, cost: v.cost ?? song.ringCosts[i]!, fraying: v.fraying ?? 0, effects: v.effects }))),
        ...song.dissonance.verses.map((v) => ({ id: v.id, strand: null, ring: 0, cost: v.cost ?? song.ringCosts[0]!, fraying: v.fraying ?? 0, effects: v.effects })),
      ],
      resonance: { ...song.resonance },
      resonantBiomes: song.resonantBiomes,
      resonantFromLevel: song.resonantFromLevel,
      myceliumBiomes: song.myceliumBiomes,
      frayingMissChance: song.frayingMissChance,
      lullabyRange: song.lullabyRange,
      discoveryEvents: song.discoveryEvents,
    },
  };
}

/** The surface (surface.json), with every field filled in. */
export function surfaceRulesFrom(data: GameData): SurfaceRules {
  const { surface, world } = data;
  const gen = surface.generator;
  const finds = Object.entries(surface.finds);
  const generator: SurfaceGeneratorSettings = {
    radius: data.balance.map.undergroundRadius,
    biome: data.biomes.surfaceBiome,
    castle: { fromEdge: gen.castle.fromEdge, hillRadius: gen.castle.hillRadius },
    forest: { share: gen.forest.share, smoothing: gen.forest.smoothing },
    hills: { share: gen.hills.share, smoothing: gen.hills.smoothing },
    crags: { count: gen.crags.count, size: gen.crags.size },
    river: { winding: gen.river.winding },
    flameShrines: {
      count: gen.flameShrines.count,
      minApart: gen.flameShrines.minApart,
      minFromPassage: gen.flameShrines.minFromPassage,
      minFromCastle: gen.flameShrines.minFromCastle,
      tierByCastleDistance: gen.flameShrines.tierByCastleDistance,
      groupsByTier: Object.fromEntries(Object.entries(gen.flameShrines.groupsByTier).map(([tier, w]) => [Number(tier), weighted(w)])),
    },
    camps: { count: gen.camps.count, minFromPassage: gen.camps.minFromPassage, minFromCastle: gen.camps.minFromCastle },
    settlements: gen.settlements.map((p) => ({ id: p.id, count: p.count, by: p.by })),
    finds: { count: gen.finds.count, minFromPassage: gen.finds.minFromPassage, pool: finds.filter(([, f]) => f.weight > 0).map(([id, f]) => ({ id, weight: f.weight, unique: f.unique === true })) },
    eventSites: gen.eventSites,
    mistSources: {
      count: gen.mistSources.count,
      minFromPassage: gen.mistSources.minFromPassage,
      pool: Object.entries(surface.mistSources.kinds).filter(([, k]) => k.weight > 0).map(([id, k]) => ({ id, weight: k.weight, by: k.by })),
    },
    spacing: gen.spacing,
  };
  const { mist, dayNight, exposed, flameShrines, order } = surface;
  return {
    generator,
    passageMovement: surface.passageMovement,
    alertPerHexDiscovered: surface.alertPerHexDiscovered,
    seenFromAfar: surface.seenFromAfar.kinds,
    mist: {
      exhale: { moisture: mist.exhale.moisture, radius: mist.exhale.radius, radiusByClass: mist.exhale.radiusByClass, turns: mist.exhale.turns },
      breatheAhead: mist.breatheAhead && { moisture: mist.breatheAhead.moisture, turns: mist.breatheAhead.turns },
      offMistCost: mist.offMistCost,
      windDrift: mist.windDrift,
      riverAtNight: mist.riverAtNight,
      maxTurns: mist.maxTurns,
      fade: { day: mist.fade.day, night: mist.fade.night, windExtra: mist.fade.windExtra },
      windChance: mist.windChance,
      waterFade: mist.waterFade,
      droughtFade: world.runModifiers.drought.mistFadeMultiplier,
      censerClears: mist.censerClears,
      censerType: mist.censerType,
      start: { radius: mist.start.radius, turns: mist.start.turns },
    },
    dayNight: { dayTurns: dayNight.dayTurns, nightTurns: dayNight.nightTurns, nightSight: dayNight.nightSight },
    exposed: { bodyHp: exposed.bodyHp, alert: exposed.alert, crawl: exposed.crawl, battleDamagePercent: exposed.battleDamagePercent },
    flameShrines: {
      alertWhenPutOut: flameShrines.alertWhenPutOut,
      lastingMistRadius: flameShrines.lastingMistRadius,
      mutations: flameShrines.mutations,
      firstMutationChance: flameShrines.firstMutationChance,
      mutationChance: flameShrines.mutationChance,
      setFlags: flameShrines.setFlags ?? [],
      relight: { afterTurns: flameShrines.relight.afterTurns, movement: flameShrines.relight.movement, groupId: flameShrines.relight.group, alert: flameShrines.relight.alert },
    },
    mistSources: {
      lastingRadius: surface.mistSources.lastingRadius,
      reach: { ...surface.mistSources.reach },
      breathTurns: surface.mistSources.breathTurns,
      spreadsOver: surface.mistSources.spreadsOver,
      alertWhenWoken: surface.mistSources.alertWhenWoken,
      bogAfterTurns: surface.mistSources.bogAfterTurns,
      kinds: Object.fromEntries(Object.entries(surface.mistSources.kinds).map(([id, k]) => [id, { eventId: k.event }])),
    },
    bellows: { ...surface.bellows, groupId: surface.bellows.group },
    chimneys: { moisture: surface.chimneys.moisture, turns: surface.chimneys.turns, fasterIn: surface.chimneys.fasterIn, mistRadius: surface.chimneys.mistRadius, maxGrowing: surface.chimneys.maxGrowing },
    order: {
      sightInMist: order.sightInMist,
      sight: order.sight,
      patrols: {
        firstOnTurn: order.patrols.firstOnTurn,
        maxByStage: order.patrols.maxByStage,
        everyTurns: order.patrols.everyTurns,
        movement: order.patrols.movement,
        chaseTurns: order.patrols.chaseTurns,
        groups: order.patrols.groups.map((g) => ({ groupId: g.group, weight: g.weight, minRing: 0, fromStage: g.fromStage ?? null })),
      },
    },
    finds: Object.fromEntries(finds.map(([id, f]) => [id, { loot: { muck: f.loot.muck ?? 0, moisture: f.loot.moisture ?? 0, bones: f.loot.bones ?? 0 }, revealsHiddenThreshold: f.revealsHiddenThreshold === true }])),
  };
}

/** How the Order reacts to the Alert and walks the underground, with every field filled in. */
export function orderRulesFrom(order: OrderData): OrderRules {
  const groups = (list: OrderData['patrols']['groups']): OrderGroupRules[] =>
    list.map((g) => ({ groupId: g.group, weight: g.weight, minRing: g.minRing ?? 0, fromStage: g.fromStage ?? null }));
  const { patrols, messengers, expeditions, greatBurning } = order;
  return {
    stages: order.alertStages.map((s) => ({ id: s.id, at: s.at })),
    alertPerTurn: order.alertPerTurn,
    patrols: {
      firstOnTurn: patrols.firstOnTurn,
      maxByStage: patrols.maxByStage,
      everyTurnsByStage: patrols.everyTurnsByStage,
      actMaxBonus: patrols.actMaxBonus,
      movement: patrols.movement,
      sight: patrols.sight,
      chaseTurns: patrols.chaseTurns,
      groups: groups(patrols.groups),
    },
    messengers: { headStart: messengers.headStart, movement: messengers.movement, alertOnArrival: messengers.alertOnArrival, alertWhenEaten: messengers.alertWhenEaten, bones: messengers.bones, eatenLines: messengers.eatenLines.length },
    expeditions: { fromStage: expeditions.fromStage, firstAfterTurns: expeditions.firstAfterTurns, everyTurns: expeditions.everyTurns, movement: expeditions.movement, groups: groups(expeditions.groups) },
    greatBurning: { atStage: greatBurning.atStage, movement: greatBurning.movement, groupId: greatBurning.group, mutations: greatBurning.mutations },
    tithePercent: order.tithe.percent,
    siege: { perTurn: order.siege.perTurn },
  };
}

/** Dialogues and events with every field filled in (a missing field means "nothing" or "no limit"). */
export function storyRulesFrom(data: GameData): StoryRules {
  const { dialogues, events } = data;
  const lines = (list: ReadonlyArray<{ speaker: string; text: string }> | undefined) => (list ?? []).map((l) => ({ speaker: l.speaker, text: l.text }));
  // A number, or a range rolled when it happens: the range's low end stands as the fixed number.
  const fixed = (a: AmountData | undefined) => (a === undefined ? 0 : typeof a === 'number' ? a : a[0]);
  const outcome = (o: EventOutcomeData): EventOutcome => {
    const ranges = Object.fromEntries((['muck', 'moisture', 'bones', 'alert', 'bodyHp', 'headsHp'] as const).flatMap((k) => (Array.isArray(o[k]) ? [[k, o[k]]] : [])));
    return {
      text: o.text,
      loot: { muck: fixed(o.muck), moisture: fixed(o.moisture), bones: fixed(o.bones) },
      alert: fixed(o.alert),
      bodyHp: fixed(o.bodyHp),
      headsHp: fixed(o.headsHp),
      condition: o.condition ? { id: o.condition.id, turns: o.condition.turns } : null,
      reveal: o.reveal ?? 0,
      battle: o.battle ?? null,
      setFlags: o.setFlags ?? [],
      dialogue: o.dialogue ?? null,
      newHead: o.newHead ?? null,
      bore: o.bore === true,
      shaft: o.shaft === true,
      wakeSource: o.wakeSource === true,
      raid: o.raid ?? null,
      harm: o.harm ?? null,
      mercy: o.mercy ?? null,
      mutation: o.mutation ?? null,
      fraying: o.fraying ?? 0,
      easeObsession: o.easeObsession === true,
      relic: o.relic ?? null,
      pointTo: o.pointTo ?? null,
      ranges,
      then: o.then ? stage(o.then.choices, o.then.drawChoices) : null,
      lead: o.lead ? { eventId: o.lead.event, distance: o.lead.distance } : null,
    };
  };
  const choice = (c: EventChoiceData): EventChoiceRules => ({
    text: c.text,
    always: c.always === true,
    needsHead: c.needsHead ?? null,
    needsCondition: c.needsCondition ?? null,
    needsHeads: c.needsHeads ?? 0,
    needsVerse: c.needsVerse ?? null,
    needsObsession: c.needsObsession ?? null,
    needsFlag: c.needsFlag ?? null,
    cost: { muck: c.cost?.muck ?? 0, moisture: c.cost?.moisture ?? 0, bones: c.cost?.bones ?? 0 },
    chance: c.chance ?? null,
    success: outcome((c.outcome ?? c.success)!),
    failure: c.failure ? outcome(c.failure) : null,
  });
  const stage = (choices: readonly EventChoiceData[], drawChoices: number | undefined): EventStage => ({ choices: choices.map(choice), drawChoices: drawChoices ?? null });
  return {
    speakerNames: dialogues.speakers,
    markerWhenEmpty: Object.fromEntries(Object.entries(events.markers ?? {}).flatMap(([id, m]) => (typeof m === 'string' || !m.whenEmpty ? [] : [[id, m.whenEmpty]]))),
    serpentVoice: dialogues.serpentVoice,
    ancestorVoiceChance: data.lineage.ancestorVoice.chance,
    dialogueIds: new Set(dialogues.dialogues.map((d) => d.id)),
    mutationNames: Object.fromEntries(data.mutations.mutations.map((m) => [m.id, m.name])),
    dialogues: dialogues.dialogues.map((d) => ({
      id: d.id,
      trigger: d.trigger,
      priority: d.priority ?? 0,
      once: d.once ?? true,
      conditions: d.conditions ?? {},
      lines: lines(d.lines),
      setFlags: d.setFlags ?? [],
      choices: (d.choices ?? []).map((c) => ({ text: c.text, setFlags: c.setFlags ?? [], reply: lines(c.reply) })),
    })),
    events: events.events.map((e) => ({
      id: e.id,
      title: e.title,
      quest: e.quest ?? null,
      text: e.text,
      priority: e.priority ?? 0,
      weight: e.weight ?? 1,
      once: e.once ?? true,
      conditions: e.conditions ?? {},
      choices: e.choices.map(choice),
      drawChoices: e.drawChoices ?? null,
      byLeadOnly: e.byLeadOnly === true,
      mapFigure: e.mapFigure ?? null,
      marker: e.marker ?? null,
    })),
    biomeNames: Object.fromEntries(Object.entries(data.biomes.biomes).map(([id, b]) => [id, b.displayName])),
    headClassNames: Object.fromEntries(Object.entries(data.heads.classes).map(([id, c]) => [id, c.displayName])),
  };
}

/** Names, inheritance, epitaphs, how long each flag is remembered and what the account can unlock (GAME_DESIGN.md §12). */
export function lineageRulesFrom(data: GameData): LineageRules {
  const { lineage, world } = data;
  return {
    names: lineage.names,
    takeAncestorName: lineage.takeAncestorName,
    epitaphs: { byEnemy: lineage.epitaphs.byEnemy, any: lineage.epitaphs.any, ended: lineage.epitaphs.ended, won: lineage.epitaphs.won, song: lineage.epitaphs.song },
    flagScopes: Object.fromEntries(Object.entries(data.flags.flags).map(([id, f]) => [id, f.scope])),
    biomeNames: Object.fromEntries(Object.entries(data.biomes.biomes).map(([id, b]) => [id, b.displayName])),
    dialogueIds: new Set(data.dialogues.dialogues.map((d) => d.id)),
    unlocks: Object.entries(world.runModifiers).flatMap(([id, m]) => {
      if (typeof m === 'string') return []; // the "//" note
      const { text: _text, '//': _note, ...challenge } = m.unlock;
      return [{ id, challenge }];
    }),
    normalYearWeight: world.modifierDraw.normalYearWeight,
    bynames: data.deeds.bynames,
  };
}

/** Raids and the memory of the races (deeds.json, GAME_DESIGN.md §5.6, §10.3). */
export function deedRulesFrom(data: GameData): DeedRules {
  const { raids, races } = data.deeds;
  return {
    raids: {
      drownedMistRadius: raids.drownedMistRadius,
      patrolAfter: raids.patrolAfter,
      ruins: raids.ruins,
      settlements: Object.fromEntries(
        Object.entries(raids.settlements).map(([id, r]) => [
          id,
          { eventId: r.event, variants: (r.variants ?? []).map((v) => ({ eventId: v.event, chance: v.chance })), instead: (r.instead ?? []).map((x) => ({ flag: x.flag, eventId: x.event })) },
        ]),
      ),
      streak: raids.streak,
    },
    races: Object.fromEntries(
      Object.entries(races).map(([id, r]) => [id, { steps: r.steps.map((s) => ({ deed: s.deed, atLeast: s.atLeast, setFlags: s.setFlags ?? [], dialogue: s.dialogue ?? null })) }]),
    ),
  };
}
