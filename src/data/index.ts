// All data files, validated once at startup. Import game data from here, not from the JSON files directly.

import balanceJson from './balance.json';
import paletteJson from './palette.json';
import textJson from './text.json';
import headsJson from './heads.json';
import enemiesJson from './enemies.json';
import combosJson from './combos.json';
import biomesJson from './biomes.json';
import shrinesJson from './shrines.json';
import worldJson from './world.json';
import dialoguesJson from './dialogues.json';
import eventsJson from './events.json';
import mutationsJson from './mutations.json';
import lineageJson from './lineage.json';
import flagsJson from './flags.json';
import orderJson from './order.json';
import broodJson from './brood.json';
import surfaceJson from './surface.json';
import depthsJson from './depths.json';
import castleJson from './castle.json';
import soundsJson from './sounds.json';
import hydraWalkJson from './hydraWalk.json';
import mapEffectsJson from './mapEffects.json';
import eventScenesJson from './eventScenes.json';
import curiosJson from './curios.json';
import headPagesJson from './headPages.json';
import talentsJson from './talents.json';
import madnessJson from './madness.json';
import deedsJson from './deeds.json';
import raidShowJson from './raidShow.json';
import theCountJson from './theCount.json';
import relicsJson from './relics.json';
import propheciesJson from './prophecies.json';
import codexJson from './codex.json';
import tutorialJson from './tutorial.json';
import worldEventsJson from './worldEvents.json';
import questsJson from './quests.json';
import { questsSchema, type QuestsData } from './questsSchemas';
import { questsProblems } from './questsChecks';
import { worldEventsSchema, type WorldEventsData } from './worldEventsSchemas';
import { worldEventsProblems } from './worldEventsChecks';
import { tutorialSchema, type TutorialData } from './tutorialSchemas';
import { codexSchema, type CodexData } from './codexSchemas';
import { deedsSchema, raidShowSchema, type DeedsData, type RaidShowData } from './deedsSchemas';
import { theCountSchema, type TheCountData } from './countSchemas';
import { madnessSchema, relicsSchema, propheciesSchema, type MadnessData, type RelicsData, type PropheciesData } from './stakesSchemas';
import manifestJson from '../assets/manifest.json';
import { battleProblems } from './battleChecks';
import { balanceSchema, biomesSchema, broodSchema, castleSchema, combosSchema, depthsSchema, soundsSchema, hydraWalkSchema, mapEffectsSchema, eventScenesSchema, dialoguesSchema, eventsSchema, flagsSchema, lineageSchema, mutationsSchema, orderSchema, shrinesSchema, enemiesSchema, headsSchema, manifestSchema, paletteSchema, surfaceSchema, textSchema, worldSchema, curiosSchema, headPagesSchema, talentsSchema, eachEventChoice } from './schemas';
import type {
  AssetManifest,
  Balance,
  StoryConditionsData,
  BiomesData,
  BroodData,
  CombosData,
  DialoguesData,
  EventsData,
  FlagsData,
  LineageData,
  MutationsData,
  OrderData,
  ShrinesData,
  SurfaceData,
  CastleData,
  DepthsData,
  SoundsData,
  HydraWalkData,
  MapEffectsData,
  EventScenesData,
  CuriosData,
  HeadPagesData,
  TalentsData,
  EnemiesData,
  GameText,
  HeadsData,
  Palette,
  WorldData,
} from './schemas';
import { DataError, validateData } from './validate';

export interface GameData {
  balance: Balance;
  palette: Palette;
  text: GameText;
  manifest: AssetManifest;
  heads: HeadsData;
  enemies: EnemiesData;
  combos: CombosData;
  biomes: BiomesData;
  shrines: ShrinesData;
  world: WorldData;
  dialogues: DialoguesData;
  events: EventsData;
  mutations: MutationsData;
  lineage: LineageData;
  flags: FlagsData;
  order: OrderData;
  brood: BroodData;
  surface: SurfaceData;
  depths: DepthsData;
  castle: CastleData;
  sounds: SoundsData;
  hydraWalk: HydraWalkData;
  mapEffects: MapEffectsData;
  eventScenes: EventScenesData;
  curios: CuriosData;
  headPages: HeadPagesData;
  talents: TalentsData;
  madness: MadnessData;
  deeds: DeedsData;
  raidShow: RaidShowData;
  theCount: TheCountData;
  relics: RelicsData;
  prophecies: PropheciesData;
  codex: CodexData;
  tutorial: TutorialData;
  /** What the world does by itself at the start of a turn (worldEvents.json); its scenes are among `events`. */
  worldEvents: WorldEventsData;
  /** Small chains of quests (quests.json); their scenes are among `events`, their dialogues among `dialogues`. */
  quests: QuestsData;
}

export function loadGameData(): GameData {
  const data: GameData = {
    balance: validateData('src/data/balance.json', balanceSchema, balanceJson),
    palette: validateData('src/data/palette.json', paletteSchema, paletteJson),
    text: validateData('src/data/text.json', textSchema, textJson),
    manifest: validateData('src/assets/manifest.json', manifestSchema, manifestJson),
    heads: validateData('src/data/heads.json', headsSchema, headsJson),
    enemies: validateData('src/data/enemies.json', enemiesSchema, enemiesJson),
    combos: validateData('src/data/combos.json', combosSchema, combosJson),
    biomes: validateData('src/data/biomes.json', biomesSchema, biomesJson),
    shrines: validateData('src/data/shrines.json', shrinesSchema, shrinesJson),
    world: validateData('src/data/world.json', worldSchema, worldJson),
    dialogues: validateData('src/data/dialogues.json', dialoguesSchema, dialoguesJson),
    events: validateData('src/data/events.json', eventsSchema, eventsJson),
    worldEvents: validateData('src/data/worldEvents.json', worldEventsSchema, worldEventsJson),
    quests: validateData('src/data/quests.json', questsSchema, questsJson),
    mutations: validateData('src/data/mutations.json', mutationsSchema, mutationsJson),
    lineage: validateData('src/data/lineage.json', lineageSchema, lineageJson),
    flags: validateData('src/data/flags.json', flagsSchema, flagsJson),
    order: validateData('src/data/order.json', orderSchema, orderJson),
    brood: validateData('src/data/brood.json', broodSchema, broodJson),
    surface: validateData('src/data/surface.json', surfaceSchema, surfaceJson),
    depths: validateData('src/data/depths.json', depthsSchema, depthsJson),
    castle: validateData('src/data/castle.json', castleSchema, castleJson),
    sounds: validateData('src/data/sounds.json', soundsSchema, soundsJson),
    hydraWalk: validateData('src/data/hydraWalk.json', hydraWalkSchema, hydraWalkJson),
    mapEffects: validateData('src/data/mapEffects.json', mapEffectsSchema, mapEffectsJson),
    eventScenes: validateData('src/data/eventScenes.json', eventScenesSchema, eventScenesJson),
    curios: validateData('src/data/curios.json', curiosSchema, curiosJson),
    headPages: validateData('src/data/headPages.json', headPagesSchema, headPagesJson),
    talents: validateData('src/data/talents.json', talentsSchema, talentsJson),
    madness: validateData('src/data/madness.json', madnessSchema, madnessJson),
    deeds: validateData('src/data/deeds.json', deedsSchema, deedsJson),
    raidShow: validateData('src/data/raidShow.json', raidShowSchema, raidShowJson),
    theCount: validateData('src/data/theCount.json', theCountSchema, theCountJson),
    relics: validateData('src/data/relics.json', relicsSchema, relicsJson),
    prophecies: validateData('src/data/prophecies.json', propheciesSchema, propheciesJson),
    codex: validateData('src/data/codex.json', codexSchema, codexJson),
    tutorial: validateData('src/data/tutorial.json', tutorialSchema, tutorialJson),
  };
  // The places world events lead to are events like any other (worldEvents.json scenes).
  data.events = { ...data.events, events: [...data.events.events, ...data.worldEvents.scenes.events] };
  // So are the steps of the quest chains (quests.json scenes), each shown as a step of its chain, and the chains'
  // dialogues are dialogues like any other.
  data.events = { ...data.events, events: [...data.events.events, ...questScenes(data.quests)] };
  data.dialogues = { ...data.dialogues, dialogues: [...data.dialogues.dialogues, ...data.quests.dialogues] };
  checkCrossReferences(data);
  return data;
}

/** The events of quests.json, each named as a step of the chain that places it (the panel shows the chain's title). */
function questScenes(quests: QuestsData): EventsData['events'] {
  const chainOf = new Map<string, string>();
  for (const c of quests.chains) {
    const sites = [...(c.start ?? []), ...c.steps.flatMap((s) => s.sites ?? []), ...c.endings.flatMap((e) => (e.leaves ? [e.leaves] : []))];
    for (const s of sites) if (!chainOf.has(s.event)) chainOf.set(s.event, c.title);
  }
  return quests.scenes.events.map((e) => (e.quest || !chainOf.has(e.id) ? e : { ...e, quest: chainOf.get(e.id)! }));
}

/** Names that one data file borrows from another must exist there. */
export function checkCrossReferences(
  data: Pick<GameData, 'heads' | 'combos'> &
    Partial<Pick<GameData, 'balance' | 'enemies' | 'biomes' | 'manifest' | 'world' | 'dialogues' | 'events' | 'mutations' | 'lineage' | 'flags' | 'shrines' | 'order' | 'surface' | 'depths' | 'castle' | 'sounds' | 'curios' | 'headPages' | 'talents' | 'madness' | 'relics' | 'prophecies' | 'codex' | 'deeds' | 'theCount' | 'worldEvents' | 'quests'>>,
): void {
  const statuses = Object.keys(data.combos.statuses);
  const problems: string[] = [];
  for (const [id, cls] of Object.entries(data.heads.classes)) {
    const status = cls.attack.appliesStatus;
    if (status !== undefined && !statuses.includes(status)) {
      problems.push(`  - src/data/heads.json, classes.${id}.attack.appliesStatus: unknown status "${status}"; known (from combos.json): ${statuses.join(', ')}`);
    }
  }
  problems.push(...battleProblems(data.heads, data.combos, data.enemies));
  const tags = new Set([...Object.values(data.heads.classes).flatMap((cls) => cls.attack.tags), ...Object.values(data.heads.skills).flatMap((s) => s.tags ?? [])]);
  data.combos.combos.forEach((combo, c) => {
    const tag = combo.conditions.attackTag;
    if (tag !== undefined && !tags.has(tag)) {
      problems.push(`  - src/data/combos.json, combos.${c}.conditions.attackTag: no head attack or skill has the tag "${tag}"; known (from heads.json): ${[...tags].join(', ')}`);
    }
  });
  if (data.balance && data.enemies) {
    // Every ring's tier of encounters needs groups of enemies, and every group should be met somewhere.
    const tiers = new Set(data.balance.undergroundGenerator.rings.map((r) => r.encounterTier));
    data.balance.undergroundGenerator.rings.forEach((ring, k) => {
      if (!data.enemies!.encounterGroups.some((g) => g.tier === ring.encounterTier)) {
        problems.push(`  - src/data/balance.json, undergroundGenerator.rings.${k}.encounterTier: no group in enemies.json has tier ${ring.encounterTier}`);
      }
    });
    for (const group of data.enemies.encounterGroups) {
      if (!tiers.has(group.tier)) problems.push(`  - src/data/enemies.json, encounterGroups ${group.id}: tier ${group.tier} is in no ring (balance.json undergroundGenerator.rings)`);
    }
  }
  if (data.balance && data.biomes && data.world) problems.push(...worldProblems(data.balance, data.biomes, data.world, data.heads, data.depths));
  if (data.balance && data.biomes && data.depths) problems.push(...depthProblems(data.balance, data.biomes, data.depths, data.events));
  if (data.order && data.enemies && data.balance && data.mutations) problems.push(...orderProblems(data.order, data.enemies, data.balance, data.mutations));
  if (data.surface && data.order && data.enemies && data.mutations) problems.push(...surfaceProblems(data.surface, data.order, data.enemies, data.mutations, data.heads));
  if (data.castle && data.enemies) problems.push(...castleProblems(data.castle, data.enemies, data.surface, statuses));
  if (data.sounds) {
    // Every cue plays a sound that exists.
    for (const [group, cues] of Object.entries(data.sounds.cues)) {
      if (group === '//') continue;
      for (const [cue, id] of Object.entries(cues as Record<string, string>)) {
        if (!(id in data.sounds.sounds)) problems.push(`  - src/data/sounds.json, cues.${group}.${cue}: no sound "${id}"; known: ${Object.keys(data.sounds.sounds).join(', ')}`);
      }
    }
    // Every place's background is a sound that exists.
    for (const place of ['underground', 'surface', 'battle'] as const) {
      const id = data.sounds.ambience[place];
      if (id !== null && !(id in data.sounds.sounds)) problems.push(`  - src/data/sounds.json, ambience.${place}: no sound "${id}"; known: ${Object.keys(data.sounds.sounds).join(', ')}`);
    }
    for (const [biome, id] of Object.entries(data.sounds.ambience.biomes ?? {})) {
      if (data.biomes && !(biome in data.biomes.biomes)) problems.push(`  - src/data/sounds.json, ambience.biomes.${biome}: no such biome; known: ${Object.keys(data.biomes.biomes).join(', ')}`);
      if (id !== null && !(id in data.sounds.sounds)) problems.push(`  - src/data/sounds.json, ambience.biomes.${biome}: no sound "${id}"; known: ${Object.keys(data.sounds.sounds).join(', ')}`);
    }
    const heart = data.sounds.silence?.heartbeat;
    if (heart !== undefined && !(heart in data.sounds.sounds)) problems.push(`  - src/data/sounds.json, silence.heartbeat: no sound "${heart}"; known: ${Object.keys(data.sounds.sounds).join(', ')}`);
    const bell = data.theCount?.bell.sound;
    if (bell !== undefined && !(bell in data.sounds.sounds)) problems.push(`  - src/data/theCount.json, bell.sound: no sound "${bell}" in sounds.json; known: ${Object.keys(data.sounds.sounds).join(', ')}`);
  }
  if (data.castle && data.manifest) {
    // Every arena of the castle needs its battle board's tile.
    const missing = [...new Set(data.castle.parts.list.map((p) => `battle_tile_${p.arena}_ground`))].filter((key) => !(key in data.manifest!.images));
    if (missing.length > 0) problems.push(`  - src/assets/manifest.json: castle.json needs these images (use "file": null for a placeholder): ${missing.join(', ')}`);
  }
  if (data.surface && data.manifest) {
    // The surface's buildings and finds need their map images.
    const keys = ['map_castle', 'map_flame_shrine', 'map_flame_shrine_out', 'map_find', 'map_relight', ...['camp', ...data.surface.generator.settlements.map((p) => p.id)].map((id) => `map_settlement_${id}`)];
    const missing = keys.filter((key) => !(key in data.manifest!.images));
    if (missing.length > 0) problems.push(`  - src/assets/manifest.json: surface.json needs these images (use "file": null for a placeholder): ${missing.join(', ')}`);
  }
  if (data.biomes && data.manifest) {
    // Every biome needs its map images (with "file": null the game draws a placeholder from the biome's colours).
    for (const [id, biome] of Object.entries(data.biomes.biomes)) {
      const keys = [
        `map_rock_${id}`,
        ...Object.keys(biome.ground).map((g) => `map_ground_${id}_${g}`),
        ...biome.decorations.map((k) => `map_deco_${k}`),
        `battle_tile_${id}_ground`,
        `battle_tile_${id}_water`,
      ];
      const missing = keys.filter((key) => !(key in data.manifest!.images));
      if (missing.length > 0) problems.push(`  - src/assets/manifest.json: biome ${id} needs these images (use "file": null for a placeholder): ${missing.join(', ')}`);
    }
  }
  if (data.world && data.manifest) {
    // Every threshold and place needs its map image.
    const keys = [
      // A threshold that is closed until opened shows map_threshold_<id>, and every threshold once open map_threshold_<id>_open.
      ...Object.entries(data.world.thresholds).flatMap(([id, t]) => [...(t.dig || t.open || t.sealed ? [`map_threshold_${id}`] : []), `map_threshold_${id}_open`]),
      ...Object.keys(data.world.places).map((id) => `map_place_${id}`),
      'map_remains',
      'map_hoard',
      'map_muck_rich',
      'map_moisture_rich',
      'map_draught',
      'map_echo',
    ];
    const missing = keys.filter((key) => !(key in data.manifest!.images));
    if (missing.length > 0) problems.push(`  - src/assets/manifest.json: world.json needs these images (use "file": null for a placeholder): ${missing.join(', ')}`);
  }
  if (data.dialogues && data.events && data.biomes && data.enemies && data.world) problems.push(...storyProblems(data as GameData));
  if (data.dialogues && data.events && data.world && data.mutations && data.lineage && data.flags && data.enemies && data.shrines && data.balance) {
    problems.push(...generationProblems(data as GameData));
  }
  if (data.talents && data.mutations) problems.push(...talentProblems(data.talents, data.mutations, data.biomes, data.events));
  if (data.madness || data.relics || data.prophecies) problems.push(...stakesProblems(data));
  if (data.codex) problems.push(...codexProblems(data));
  if (data.deeds) problems.push(...deedsProblems(data));
  if (data.worldEvents) problems.push(...worldEventsProblems(data));
  if (data.quests) problems.push(...questsProblems(data));
  if (problems.length > 0) throw new DataError(`Data files don't match each other:\n${problems.join('\n')}`);
}

/** Dialogues and events (dialogues.json, events.json) must name heads, biomes, groups, conditions and dialogues that exist. */
function storyProblems(data: GameData): string[] {
  const problems: string[] = [];
  const where = (file: string, path: string, message: string) => problems.push(`  - src/data/${file}, ${path}: ${message}`);
  const classes = Object.keys(data.heads.classes);
  const biomes = Object.keys(data.biomes.biomes);
  const enemyTypes = Object.keys(data.enemies.types);
  const groups = data.enemies.encounterGroups.map((g) => g.id);
  const dialogueIds = data.dialogues.dialogues.map((d) => d.id);
  const known = (list: readonly string[]) => `known: ${list.join(', ')}`;
  const checkConditions = (file: string, path: string, c: StoryConditionsData | undefined) => {
    for (const id of c?.biomes ?? []) if (!biomes.includes(id)) where(file, `${path}.biomes`, `unknown biome "${id}"; ${known(biomes)}`);
    for (const id of c?.headClasses ?? []) if (!classes.includes(id)) where(file, `${path}.headClasses`, `unknown head class "${id}"; ${known(classes)}`);
    for (const id of c?.newEnemyTypes ?? []) if (!enemyTypes.includes(id)) where(file, `${path}.newEnemyTypes`, `unknown enemy type "${id}"; ${known(enemyTypes)}`);
  };
  const checkSpeaker = (path: string, speaker: string) => {
    const role = speaker.replace(/^head:/, '');
    if (speaker.startsWith('head:') && !['any', 'other', 'new', ...classes].includes(role)) where('dialogues.json', path, `unknown speaker "${speaker}"; heads are head:any, head:other, head:new or head:<class> (${known(classes)})`);
  };
  data.dialogues.dialogues.forEach((d, i) => {
    const path = `dialogues.${i} (${d.id})`;
    if (dialogueIds.indexOf(d.id) !== i) where('dialogues.json', path, `the id "${d.id}" is used twice`);
    checkConditions('dialogues.json', `${path}.conditions`, d.conditions);
    d.lines.forEach((l, j) => checkSpeaker(`${path}.lines.${j}`, l.speaker));
    (d.choices ?? []).forEach((c, j) => (c.reply ?? []).forEach((l, k) => checkSpeaker(`${path}.choices.${j}.reply.${k}`, l.speaker)));
  });
  const eventIds = data.events.events.map((e) => e.id);
  // Events put on a level by name (depths.json sites) happen there, like those a lead puts on the map.
  const leadTargets = new Set<string>([
    ...[...(data.depths?.levelOneSites ?? []), ...(data.depths?.levels ?? []).flatMap((l) => l.sites ?? [])].map((s) => s.event),
    // Events the wandering Cinderkin open when met (depths.json cinderkin).
    ...(data.depths?.cinderkin.meetEvents ?? []),
  ]);
  // So do the events of curios (curios.json) and of places on the first visit (world.json visitEvent).
  for (const c of Object.values(data.curios?.curios ?? {})) leadTargets.add(c.event);
  for (const p of Object.values(data.world.places)) if (p.visitEvent) leadTargets.add(p.visitEvent);
  // And the events of the surface's mist sources (surface.json mistSources.kinds), which must exist.
  for (const [id, k] of Object.entries(data.surface.mistSources.kinds)) {
    leadTargets.add(k.event);
    if (!eventIds.includes(k.event)) where('surface.json', `mistSources.kinds.${id}.event`, `no event "${k.event}" in events.json`);
  }
  for (const m of Object.values(data.events.markers ?? {})) if (typeof m !== 'string' && m.whenEmpty) leadTargets.add(m.whenEmpty);
  // And the raids of the surface's settlements (deeds.json raids).
  for (const r of Object.values(data.deeds?.raids.settlements ?? {})) for (const e of [r.event, ...(r.variants ?? []).map((v) => v.event), ...(r.instead ?? []).map((x) => x.event)]) leadTargets.add(e);
  for (const e of data.events.events) eachEventChoice(e.choices, (_c, _at, outcomes) => outcomes.forEach(([, o]) => o.lead && leadTargets.add(o.lead.event)));
  // And the places world events lead to (worldEvents.json does.lead).
  for (const w of data.worldEvents?.events ?? []) if (w.does.lead) leadTargets.add(w.does.lead.event);
  // And the events quest chains put on the map (quests.json start, steps' sites, endings' leaves).
  for (const c of data.quests?.chains ?? []) {
    for (const s of [...(c.start ?? []), ...c.steps.flatMap((x) => x.sites ?? []), ...c.endings.flatMap((e) => (e.leaves ? [e.leaves] : []))]) leadTargets.add(s.event);
  }
  data.events.events.forEach((e, i) => {
    const path = `events.${i} (${e.id})`;
    if (eventIds.indexOf(e.id) !== i) where('events.json', path, `the id "${e.id}" is used twice`);
    checkConditions('events.json', `${path}.conditions`, e.conditions);
    if (e.byLeadOnly && !leadTargets.has(e.id)) where('events.json', `${path}.byLeadOnly`, 'no lead (an outcome\'s "lead"), depths.json site or Cinderkin meeting, curio (curios.json) nor place (world.json visitEvent) points to this event, so it can never happen');
    if (e.marker && (e.marker === '//' || !data.events.markers?.[e.marker])) where('events.json', `${path}.marker`, `unknown marker "${e.marker}"; ${known(Object.keys(data.events.markers ?? {}).filter((k) => k !== '//'))}`);
    if (e.mapFigure && !data.manifest.images[e.mapFigure]) where('events.json', `${path}.mapFigure`, `unknown image "${e.mapFigure}" (src/assets/manifest.json)`);
    eachEventChoice(e.choices, (c, at, outcomes) => {
      if (c.needsHead && !classes.includes(c.needsHead)) where('events.json', `${path}.${at}.needsHead`, `unknown head class "${c.needsHead}"; ${known(classes)}`);
      if (c.needsCondition && !data.world.conditions[c.needsCondition]) where('events.json', `${path}.${at}.needsCondition`, `unknown condition "${c.needsCondition}"; ${known(Object.keys(data.world.conditions))}`);
      if (c.needsVerse && data.talents && !verseIds(data.talents).includes(c.needsVerse)) where('events.json', `${path}.${at}.needsVerse`, `unknown verse "${c.needsVerse}"; ${known(verseIds(data.talents))}`);
      for (const [name, o] of outcomes) {
        const at = `${path}.${name}`;
        if (o.battle && !groups.includes(o.battle)) where('events.json', `${at}.battle`, `unknown enemy group "${o.battle}"; ${known(groups)}`);
        if (o.dialogue && !dialogueIds.includes(o.dialogue)) where('events.json', `${at}.dialogue`, `unknown dialogue "${o.dialogue}" (dialogues.json)`);
        if (o.condition && !data.world.conditions[o.condition.id]) where('events.json', `${at}.condition`, `unknown condition "${o.condition.id}"; ${known(Object.keys(data.world.conditions))}`);
        if (o.newHead && !classes.includes(o.newHead)) where('events.json', `${at}.newHead`, `unknown head class "${o.newHead}"; ${known(classes)}`);
        if (o.bore && !Object.values(data.world.thresholds).some((t) => t.bore)) where('events.json', `${at}.bore`, 'no threshold in world.json has "bore" (how the tunnel is melted)');
        if (o.lead && !eventIds.includes(o.lead.event)) where('events.json', `${at}.lead.event`, `unknown event "${o.lead.event}"`);
      }
    });
  });
  for (const [id, m] of Object.entries(data.events.markers ?? {})) {
    if (id === '//' || typeof m === 'string') continue;
    if (!data.manifest.images[m.fallback]?.file) where('events.json', `markers.${id}.fallback`, `"${m.fallback}" has no picture in src/assets/manifest.json`);
    const quiet = m.whenEmpty ? data.events.events.find((e) => e.id === m.whenEmpty) : undefined;
    if (m.whenEmpty && !quiet) where('events.json', `markers.${id}.whenEmpty`, `unknown event "${m.whenEmpty}"`);
    if (quiet && (quiet.once !== false || !quiet.byLeadOnly)) where('events.json', `markers.${id}.whenEmpty`, `"${m.whenEmpty}" must have "once": false and "byLeadOnly": true (it can come on any site of its kind, any number of times)`);
  }
  for (const [id, p] of Object.entries(data.world.places)) {
    if (p.visitEvent && !eventIds.includes(p.visitEvent)) where('world.json', `places.${id}.visitEvent`, `unknown event "${p.visitEvent}" (events.json)`);
  }
  if (data.headPages) {
    const classes = Object.keys(data.heads.classes);
    for (const id of classes) {
      if (!data.headPages.pages[id]) where('headPages.json', `pages.${id}`, `the head class "${id}" (heads.json) has no page`);
      if (!data.headPages.cluster.heads.some((h) => h.class === id)) where('headPages.json', 'cluster.heads', `the head class "${id}" (heads.json) has no place in the group`);
    }
    for (const id of Object.keys(data.headPages.pages)) if (!classes.includes(id)) where('headPages.json', `pages.${id}`, `unknown head class "${id}"; ${known(classes)}`);
    data.headPages.cluster.heads.forEach((h, i) => {
      if (!classes.includes(h.class)) where('headPages.json', `cluster.heads.${i}.class`, `unknown head class "${h.class}"; ${known(classes)}`);
    });
  }
  if (data.curios) {
    const rings = data.balance.undergroundGenerator.rings.length;
    if (data.curios.placement.perRing.length !== rings) where('curios.json', 'placement.perRing', `needs one number for each of the ${rings} rings (balance.json undergroundGenerator.rings)`);
    for (const [id, c] of Object.entries(data.curios.curios)) {
      if (!biomes.includes(c.biome)) where('curios.json', `curios.${id}.biome`, `unknown biome "${c.biome}"; ${known(biomes)}`);
      if (!eventIds.includes(c.event)) where('curios.json', `curios.${id}.event`, `unknown event "${c.event}" (events.json)`);
      const sheet = data.manifest.images[`map_props_${c.biome}`];
      if (!sheet?.frames || c.picture > sheet.frames) where('curios.json', `curios.${id}.picture`, `map_props_${c.biome} has ${sheet?.frames ?? 0} pictures (src/assets/manifest.json), so there is no picture ${c.picture}`);
    }
  }
  for (const [id, t] of Object.entries(data.world.thresholds)) {
    const said = t.sealed?.dialogue;
    if (said && !dialogueIds.includes(said)) where('world.json', `thresholds.${id}.sealed.dialogue`, `unknown dialogue "${said}" (dialogues.json)`);
  }
  return problems;
}

/**
 * Generations (M6): every flag must be listed in flags.json, mutations and enemy types must exist, a step of a mini quest
 * must not come again once its flags are known, and dialogue and event ids must differ (a lineage remembers dialogues).
 */
function generationProblems(data: GameData): string[] {
  const problems: string[] = [];
  const where = (file: string, path: string, message: string) => problems.push(`  - src/data/${file}, ${path}: ${message}`);
  const flags = Object.keys(data.flags.flags);
  const mutations = data.mutations.mutations.map((m) => m.id);
  const enemyTypes = Object.keys(data.enemies.types);
  const checkFlags = (file: string, path: string, list: readonly string[] | undefined) => {
    for (const flag of list ?? []) if (!flags.includes(flag)) where(file, path, `the flag "${flag}" is not listed in flags.json (add it there, with its scope)`);
  };
  const checkConditions = (file: string, path: string, c: StoryConditionsData | undefined) => {
    checkFlags(file, `${path}.flags`, c?.flags);
    checkFlags(file, `${path}.notFlags`, c?.notFlags);
    for (const id of c?.mutations ?? []) if (!mutations.includes(id)) where(file, `${path}.mutations`, `unknown mutation "${id}" (mutations.json)`);
    for (const id of c?.motherKilledBy ?? []) if (!enemyTypes.includes(id)) where(file, `${path}.motherKilledBy`, `unknown enemy type "${id}" (enemies.json)`);
  };
  if (data.surface) checkFlags('surface.json', 'flameShrines.setFlags', data.surface.flameShrines.setFlags);
  if (data.castle) checkFlags('castle.json', 'victory.setFlags', data.castle.victory.setFlags);
  data.dialogues.dialogues.forEach((d, i) => {
    const path = `dialogues.${i} (${d.id})`;
    checkConditions('dialogues.json', `${path}.conditions`, d.conditions);
    checkFlags('dialogues.json', `${path}.setFlags`, d.setFlags);
    (d.choices ?? []).forEach((c, j) => checkFlags('dialogues.json', `${path}.choices.${j}.setFlags`, c.setFlags));
  });
  const dialogueIds = new Set(data.dialogues.dialogues.map((d) => d.id));
  data.events.events.forEach((e, i) => {
    const path = `events.${i} (${e.id})`;
    if (dialogueIds.has(e.id)) where('events.json', path, `"${e.id}" is also the id of a dialogue; give one of them another id`);
    checkConditions('events.json', `${path}.conditions`, e.conditions);
    eachEventChoice(e.choices, (_c, _at, outcomes) => {
      for (const [name, o] of outcomes) {
        checkFlags('events.json', `${path}.${name}.setFlags`, o.setFlags);
        if (o.mutation && !mutations.includes(o.mutation)) where('events.json', `${path}.${name}.mutation`, `unknown mutation "${o.mutation}" (mutations.json)`);
        // A quest's flags are remembered by the next generations: a step done once must not come again.
        const set = o.setFlags ?? [];
        if (e.quest && set.length > 0 && !set.some((f) => e.conditions?.notFlags?.includes(f))) {
          where('events.json', `${path}.conditions.notFlags`, `a step of a mini quest needs one of the flags it sets (${set.join(', ')}) in notFlags, or it comes again in the next generation`);
        }
      }
    });
  });
  for (const [id, t] of Object.entries(data.world.thresholds)) {
    if (!t.sealed) continue;
    t.sealed.ways.forEach((w, j) => checkFlags('world.json', `thresholds.${id}.sealed.ways.${j}.flag`, [w.flag]));
    checkFlags('world.json', `thresholds.${id}.sealed.setFlags`, t.sealed.setFlags);
  }
  for (const id of Object.keys(data.lineage.epitaphs.byEnemy)) if (!enemyTypes.includes(id)) where('lineage.json', `epitaphs.byEnemy.${id}`, `unknown enemy type "${id}" (enemies.json)`);
  const rings = data.balance.undergroundGenerator.rings.length;
  for (const k of data.shrines.marks.rings) if (k > rings) where('shrines.json', 'marks.rings', `there is no ring ${k} (rings: ${rings})`);
  for (const [id, m] of Object.entries(data.world.runModifiers)) {
    if (typeof m === 'string') continue;
    if (m.unlock.flag !== undefined) checkFlags('world.json', `runModifiers.${id}.unlock.flag`, [m.unlock.flag]);
    if (m.unlock.reachRing !== undefined && m.unlock.reachRing > rings) where('world.json', `runModifiers.${id}.unlock.reachRing`, `there is no ring ${m.unlock.reachRing} (rings: ${rings})`);
  }
  return problems;
}

/** The Order (order.json) sends groups that exist in enemies.json, at Alert stages it names. */
function orderProblems(order: OrderData, enemies: EnemiesData, balance: Balance, mutations: MutationsData): string[] {
  const problems: string[] = [];
  const where = (path: string, message: string) => problems.push(`  - src/data/order.json, ${path}: ${message}`);
  const groups = enemies.encounterGroups.map((g) => g.id);
  const stages = order.alertStages.map((s) => s.id);
  const rings = balance.undergroundGenerator.rings.length;
  const checkGroup = (path: string, id: string) => {
    if (!groups.includes(id)) where(path, `unknown encounter group "${id}"; known (from enemies.json): ${groups.join(', ')}`);
  };
  const checkStage = (path: string, id: string) => {
    if (!stages.includes(id)) where(path, `unknown Alert stage "${id}"; known: ${stages.join(', ')}`);
  };
  for (const [name, list] of [['patrols.groups', order.patrols.groups], ['expeditions.groups', order.expeditions.groups]] as const) {
    list.forEach((g, i) => {
      checkGroup(`${name}.${i}.group`, g.group);
      if (g.fromStage !== undefined) checkStage(`${name}.${i}.fromStage`, g.fromStage);
      if (g.minRing !== undefined && g.minRing > rings) where(`${name}.${i}.minRing`, `there is no ring ${g.minRing} (rings: ${rings})`);
    });
  }
  if (!order.patrols.groups.some((g) => g.minRing === undefined && g.fromStage === undefined)) where('patrols.groups', 'needs at least one group without minRing and fromStage, so any entrance can send a patrol');
  for (const name of ['maxByStage', 'everyTurnsByStage'] as const) {
    if (order.patrols[name].length !== stages.length + 1) where(`patrols.${name}`, `needs ${stages.length + 1} numbers: one for no stage reached, then one for each of the ${stages.length} Alert stages`);
  }
  checkStage('expeditions.fromStage', order.expeditions.fromStage);
  checkStage('greatBurning.atStage', order.greatBurning.atStage);
  checkGroup('greatBurning.group', order.greatBurning.group);
  const mutationIds = mutations.mutations.map((m) => m.id);
  order.greatBurning.mutations.forEach((id, i) => {
    if (!mutationIds.includes(id)) where(`greatBurning.mutations.${i}`, `unknown mutation "${id}"; known (from mutations.json): ${mutationIds.join(', ')}`);
  });
  return problems;
}

/** The surface (surface.json) names groups, enemy types, Alert stages, mutations and head classes that exist. */
/** The castle's parts must name encounter groups that exist, and the Eternal Flame enemy types that exist. */
function castleProblems(castle: CastleData, enemies: EnemiesData, surface: SurfaceData | undefined, statuses: readonly string[]): string[] {
  const problems: string[] = [];
  const where = (path: string, message: string) => problems.push(`  - src/data/castle.json, ${path}: ${message}`);
  const groups = enemies.encounterGroups.map((g) => g.id);
  castle.parts.list.forEach((p, i) => {
    if (!groups.includes(p.group)) where(`parts.list.${i}.group`, `unknown encounter group "${p.group}"; known (from enemies.json): ${groups.join(', ')}`);
  });
  castle.eternalFlame.keeps.types.forEach((id, i) => {
    if (!(id in enemies.types)) where(`eternalFlame.keeps.types.${i}`, `unknown enemy type "${id}"; known (from enemies.json): ${Object.keys(enemies.types).join(', ')}`);
  });
  if (!statuses.includes(castle.eternalFlame.fear.status)) where('eternalFlame.fear.status', `unknown status "${castle.eternalFlame.fear.status}"; known (from combos.json): ${statuses.join(', ')}`);
  const shrines = surface?.generator.flameShrines.count;
  if (shrines !== undefined && castle.gate.shrinesOut > shrines) where('gate.shrinesOut', `the surface has only ${shrines} Flame Shrines (surface.json generator.flameShrines.count)`);
  return problems;
}

function surfaceProblems(surface: SurfaceData, order: OrderData, enemies: EnemiesData, mutations: MutationsData, heads: HeadsData): string[] {
  const problems: string[] = [];
  const where = (path: string, message: string) => problems.push(`  - src/data/surface.json, ${path}: ${message}`);
  const groups = enemies.encounterGroups.map((g) => g.id);
  const stages = order.alertStages.map((s) => s.id);
  const checkGroup = (path: string, id: string) => {
    if (!groups.includes(id)) where(path, `unknown encounter group "${id}"; known (from enemies.json): ${groups.join(', ')}`);
  };
  for (const [tier, list] of Object.entries(surface.generator.flameShrines.groupsByTier)) for (const id of Object.keys(list)) checkGroup(`generator.flameShrines.groupsByTier.${tier}`, id);
  checkGroup('flameShrines.relight.group', surface.flameShrines.relight.group);
  surface.order.patrols.groups.forEach((g, i) => {
    checkGroup(`order.patrols.groups.${i}.group`, g.group);
    if (g.fromStage !== undefined && !stages.includes(g.fromStage)) where(`order.patrols.groups.${i}.fromStage`, `unknown Alert stage "${g.fromStage}"; known (from order.json): ${stages.join(', ')}`);
    if (g.minRing !== undefined) where(`order.patrols.groups.${i}.minRing`, 'the surface has no rings');
  });
  if (!surface.order.patrols.groups.some((g) => g.fromStage === undefined)) where('order.patrols.groups', 'needs at least one group without fromStage');
  if (surface.order.patrols.maxByStage.length !== stages.length + 1) where('order.patrols.maxByStage', `needs ${stages.length + 1} numbers: one for no stage reached, then one for each of the ${stages.length} Alert stages`);
  if (!(surface.mist.censerType in enemies.types)) where('mist.censerType', `unknown enemy type "${surface.mist.censerType}" (enemies.json)`);
  const mutationIds = mutations.mutations.map((m) => m.id);
  surface.flameShrines.mutations.forEach((id, i) => {
    if (!mutationIds.includes(id)) where(`flameShrines.mutations.${i}`, `unknown mutation "${id}"; known (from mutations.json): ${mutationIds.join(', ')}`);
  });
  for (const id of Object.keys(surface.mist.exhale.radiusByClass)) if (!(id in heads.classes)) where('mist.exhale.radiusByClass', `unknown head class "${id}"; known: ${Object.keys(heads.classes).join(', ')}`);
  return problems;
}

/** The deeper levels (depths.json) use biomes that exist, with as many rings as level -1 (balance.json). */
function depthProblems(balance: Balance, biomes: BiomesData, depths: DepthsData, events: EventsData | undefined): string[] {
  const problems: string[] = [];
  const ringCount = balance.undergroundGenerator.rings.length;
  const known = Object.keys(biomes.biomes).filter((id) => id !== biomes.surfaceBiome);
  const where = (path: string, message: string) => problems.push(`  - src/data/depths.json, ${path}: ${message}`);
  const check = (path: string, id: string) => {
    if (!known.includes(id)) where(path, `unknown biome "${id}"; known (from biomes.json, the surface aside): ${known.join(', ')}`);
  };
  if (depths.stairsDownRing > ringCount) where('stairsDownRing', `there is no ring ${depths.stairsDownRing} (rings: ${ringCount})`);
  const eventIds = events?.events.map((e) => e.id);
  const checkSites = (path: string, sites: DepthsData['levelOneSites']) =>
    (sites ?? []).forEach((site, j) => {
      if (eventIds && !eventIds.includes(site.event)) where(`${path}.${j}.event`, `unknown event "${site.event}" (events.json)`);
      for (const ring of site.rings) if (ring > ringCount) where(`${path}.${j}.rings`, `there is no ring ${ring} (rings: ${ringCount})`);
    });
  checkSites('levelOneSites', depths.levelOneSites);
  depths.cinderkin.meetEvents.forEach((id, j) => {
    if (eventIds && !eventIds.includes(id)) where(`cinderkin.meetEvents.${j}`, `unknown event "${id}" (events.json)`);
  });
  depths.levels.forEach((level, i) => {
    checkSites(`levels.${i}.sites`, level.sites);
    check(`levels.${i}.landingBiome`, level.landingBiome);
    if (level.rings.length !== ringCount) where(`levels.${i}.rings`, `needs ${ringCount} rings, like balance.json undergroundGenerator.rings (now ${level.rings.length})`);
    level.rings.forEach((ring, k) => {
      ring.mainBiomes.forEach((id, b) => check(`levels.${i}.rings.${k}.mainBiomes.${b}`, id));
      for (const id of Object.keys(ring.patchBiomes)) check(`levels.${i}.rings.${k}.patchBiomes`, id);
    });
    for (const [id, shows] of Object.entries(level.scenery ?? {})) {
      check(`levels.${i}.scenery`, id);
      const clumps = biomes.biomes[id]?.scenery?.clumps ?? [];
      for (const name of shows.onlyClumps ?? []) if (!clumps.includes(name)) where(`levels.${i}.scenery.${id}.onlyClumps`, `"${name}" is none of ${id}'s clumps (biomes.json): ${clumps.join(', ')}`);
    }
  });
  return problems;
}

/** The rings (balance.json) and the world's places and thresholds (world.json) must use biomes, kinds and head classes that exist. */
function worldProblems(balance: Balance, biomes: BiomesData, world: WorldData, heads: HeadsData, depths: DepthsData | undefined): string[] {
  const problems: string[] = [];
  const gen = balance.undergroundGenerator;
  const ringBiomes = Object.keys(biomes.biomes).filter((id) => id !== biomes.lairBiome && id !== biomes.surfaceBiome);
  const where = (file: string, path: string, message: string) => problems.push(`  - src/data/${file}, ${path}: ${message}`);
  const checkBiome = (file: string, path: string, id: string) => {
    if (!ringBiomes.includes(id)) where(file, path, `unknown biome "${id}"; known (from biomes.json, the lair's swamp and the surface aside): ${ringBiomes.join(', ')}`);
  };
  gen.rings.forEach((ring, k) => {
    ring.mainBiomes.forEach((id, b) => checkBiome('balance.json', `undergroundGenerator.rings.${k}.mainBiomes.${b}`, id));
    for (const id of Object.keys(ring.patchBiomes)) checkBiome('balance.json', `undergroundGenerator.rings.${k}.patchBiomes`, id);
    for (const id of Object.keys(ring.thresholds?.kinds ?? {})) {
      const t = world.thresholds[id];
      if (!t) where('balance.json', `undergroundGenerator.rings.${k}.thresholds.kinds`, `unknown threshold "${id}"; known (from world.json): ${Object.keys(world.thresholds).join(', ')}`);
      else if (t.hidden || t.alwaysOpen) where('balance.json', `undergroundGenerator.rings.${k}.thresholds.kinds`, `"${id}" is placed by the generator itself; use thresholds that are dug or opened by a head`);
    }
  });
  for (const id of ringBiomes) {
    const deep = (depths?.levels ?? []).some((l) => l.rings.some((r) => r.mainBiomes.includes(id)));
    if (!deep && !gen.rings.some((r) => r.mainBiomes.includes(id))) where('balance.json', 'undergroundGenerator.rings', `biome "${id}" is the main biome of no ring (nor of a deeper level's ring in depths.json)`);
  }
  const ringCount = gen.rings.length;
  for (const k of [gen.passages.firstRing, ...gen.passages.secondRings]) {
    if (k > ringCount) where('balance.json', 'undergroundGenerator.passages', `there is no ring ${k} (rings: ${ringCount})`);
  }
  const classes = Object.keys(heads.classes);
  for (const [id, t] of Object.entries(world.thresholds)) {
    if (t.open && !classes.includes(t.open.headClass)) where('world.json', `thresholds.${id}.open.headClass`, `unknown head class "${t.open.headClass}"; known: ${classes.join(', ')}`);
    if (t.oneOnBorder !== undefined && t.oneOnBorder >= ringCount) where('world.json', `thresholds.${id}.oneOnBorder`, `there is no border ${t.oneOnBorder} (borders: 1 to ${ringCount - 1})`);
  }
  for (const [id, place] of Object.entries(world.places)) {
    if (place.biome !== undefined) checkBiome('world.json', `places.${id}.biome`, place.biome);
    if (place.ring !== undefined && place.ring > ringCount) where('world.json', `places.${id}.ring`, `there is no ring ${place.ring} (rings: ${ringCount})`);
    (place.actions ?? []).forEach((action, a) => {
      if (action.headClass && !classes.includes(action.headClass)) where('world.json', `places.${id}.actions.${a}.headClass`, `unknown head class "${action.headClass}"; known: ${classes.join(', ')}`);
    });
  }
  const landmarks = Object.values(world.places).filter((p) => p.type === 'landmark');
  for (const id of new Set(gen.rings.flatMap((r) => r.mainBiomes))) {
    if (landmarks.filter((p) => p.biome === id).length !== 1) where('world.json', 'places', `biome "${id}" is a main biome, so it needs exactly one landmark`);
  }
  for (const pool of Object.keys(world.remains.lines)) if (pool !== 'any') checkBiome('world.json', `remains.lines.${pool}`, pool);
  for (const id of Object.keys(world.patchFinds)) checkBiome('world.json', `patchFinds.${id}`, id);
  for (const id of Object.keys(world.echoes)) checkBiome('world.json', `echoes.${id}`, id);
  checkBiome('world.json', 'runModifiers.myceliumBloom.fungalBiome', world.runModifiers.myceliumBloom.fungalBiome);
  return problems;
}

function verseIds(talents: TalentsData): string[] {
  return [...talents.song.strands.flatMap((s) => s.verses), ...talents.song.dissonance.verses].map((v) => v.id);
}

/** The talent trees (talents.json) name forms that are mutations, and biomes and events that exist. */
function talentProblems(talents: TalentsData, mutations: MutationsData, biomes: BiomesData | undefined, events: EventsData | undefined): string[] {
  const problems: string[] = [];
  const where = (path: string, message: string) => problems.push(`  - src/data/talents.json, ${path}: ${message}`);
  const mutationIds = mutations.mutations.map((m) => m.id);
  talents.flesh.branches.forEach((b, i) =>
    b.tiers.forEach((t, j) =>
      t.forEach((id, k) => {
        if (!mutationIds.includes(id)) where(`flesh.branches.${i}.tiers.${j}.${k}`, `unknown mutation "${id}" (mutations.json)`);
      }),
    ),
  );
  if (biomes) {
    const ids = Object.keys(biomes.biomes);
    for (const [key, list] of [['resonantBiomes', talents.song.resonantBiomes], ['myceliumBiomes', talents.song.myceliumBiomes]] as const) {
      list.forEach((b, i) => !ids.includes(b) && where(`song.${key}.${i}`, `unknown biome "${b}" (biomes.json)`));
    }
  }
  if (events) {
    const ids = events.events.map((e) => e.id);
    talents.song.discoveryEvents.forEach((e, i) => !ids.includes(e) && where(`song.discoveryEvents.${i}`, `unknown event "${e}" (events.json)`));
  }
  return problems;
}

/**
 * The song in the heads, relics and prophecies (madness.json, relics.json, prophecies.json) name biomes, events and
 * mutations that exist; events name relics and obsessions that exist; no relic of the Hushed lies above level -3.
 */
function stakesProblems(data: Partial<GameData>): string[] {
  const problems: string[] = [];
  const where = (file: string, path: string, message: string) => problems.push(`  - src/data/${file}, ${path}: ${message}`);
  const known = (list: readonly string[]) => `known: ${list.join(', ')}`;
  const biomes = data.biomes ? Object.keys(data.biomes.biomes) : null;
  const events = data.events ? data.events.events.map((e) => e.id) : null;
  if (data.madness) {
    const { fraying, sources } = data.madness;
    fraying.thresholds.forEach((t, i) => {
      if (t >= fraying.max) where('madness.json', `fraying.thresholds.${i}`, `${t} is not below fraying.max (${fraying.max})`);
      if (i > 0 && t <= fraying.thresholds[i - 1]!) where('madness.json', `fraying.thresholds.${i}`, 'thresholds go from low to high');
    });
    for (const b of Object.keys(sources.perTurnInBiome)) if (biomes && !biomes.includes(b)) where('madness.json', `sources.perTurnInBiome.${b}`, `unknown biome; ${known(biomes)}`);
  }
  if (data.relics) {
    const relicIds = Object.keys(data.relics.relics);
    for (const [id, r] of Object.entries(data.relics.relics)) {
      if (r.origin === 'hushed' && r.fromLevel < 3) where('relics.json', `relics.${id}.fromLevel`, 'relics of the Hushed lie only from level -3 down (GAME_DESIGN.md §5.1, §10.2)');
    }
    for (const [id, set] of Object.entries(data.relics.sets)) {
      set.relics.forEach((r, i) => !relicIds.includes(r) && where('relics.json', `sets.${id}.relics.${i}`, `unknown relic "${r}"; ${known(relicIds)}`));
    }
  }
  if (data.prophecies) {
    const mutations = data.mutations ? data.mutations.mutations.map((m) => m.id) : null;
    for (const [id, p] of Object.entries(data.prophecies.prophecies)) {
      if (mutations && !mutations.includes(p.mutation)) where('prophecies.json', `prophecies.${id}.mutation`, `unknown mutation "${p.mutation}"; ${known(mutations)}`);
      if ('enterBiome' in p.goal && biomes && !biomes.includes(p.goal.enterBiome)) where('prophecies.json', `prophecies.${id}.goal.enterBiome`, `unknown biome; ${known(biomes)}`);
      if ('eventSeen' in p.goal && events && !events.includes(p.goal.eventSeen)) where('prophecies.json', `prophecies.${id}.goal.eventSeen`, `unknown event (events.json)`);
    }
  }
  if (data.events) {
    const relicIds = data.relics ? [...Object.keys(data.relics.relics), 'any'] : null;
    const obsessions = data.madness ? Object.keys(data.madness.obsessions) : null;
    data.events.events.forEach((e, i) =>
      eachEventChoice(e.choices, (c, at, outcomes) => {
        if (c.needsObsession && obsessions && !obsessions.includes(c.needsObsession)) where('events.json', `events.${i} (${e.id}).${at}.needsObsession`, `unknown obsession "${c.needsObsession}"; ${known(obsessions)}`);
        for (const [n, o] of outcomes) if (o.relic && relicIds && !relicIds.includes(o.relic)) where('events.json', `events.${i} (${e.id}).${n}.relic`, `unknown relic "${o.relic}"; ${known(relicIds)}`);
      }),
    );
  }
  return problems;
}

/** The Codex names events, flags, pictures and map things that must exist. */
function codexProblems(data: Partial<GameData>): string[] {
  const problems: string[] = [];
  const where = (id: string): string => `  - src/data/codex.json, entries.${id}`;
  const events = data.events ? new Set(data.events.events.map((e) => e.id)) : null;
  const flags = data.flags ? new Set(Object.keys(data.flags.flags)) : null;
  const markers = data.events?.markers ? new Set(Object.keys(data.events.markers).filter((k) => k !== '//')) : null;
  const groups = data.enemies ? new Set(data.enemies.encounterGroups.map((g) => g.id)) : null;
  for (const [id, entry] of Object.entries(data.codex!.entries)) {
    if (entry.picture && data.manifest && !(entry.picture.split(':')[0]! in data.manifest.images)) problems.push(`${where(id)}.picture: no image "${entry.picture}" in src/assets/manifest.json`);
    if (entry.seal && data.manifest && !(entry.seal in data.manifest.images)) problems.push(`${where(id)}.seal: no image "${entry.seal}" in src/assets/manifest.json`);
    entry.lines.forEach((line, i) => {
      if (line.event && events && !events.has(line.event)) problems.push(`${where(id)}.lines.${i}.event: no event "${line.event}" in events.json`);
      if (line.flag && flags && !flags.has(line.flag)) problems.push(`${where(id)}.lines.${i}.flag: no flag "${line.flag}" in flags.json`);
    });
    for (const key of entry.on) {
      const [kind, name] = key.split(':') as [string, string | undefined];
      const bad =
        (kind === 'event' && name && events && !events.has(name)) ||
        (kind === 'marker' && name && markers && !markers.has(name)) ||
        (kind === 'group' && name && groups && !groups.has(name)) ||
        (kind === 'place' && name && data.world && !(name in data.world.places)) ||
        (kind === 'curio' && name && data.curios && !(name in data.curios.curios)) ||
        (kind === 'figure' && name && data.manifest && !(name in data.manifest.images));
      if (bad) problems.push(`${where(id)}.on: "${key}" names nothing that exists`);
    }
  }
  return problems;
}

/**
 * Raids and the memory of the races (deeds.json) name settlements (surface.json), events (events.json), flags
 * (flags.json) and dialogues (dialogues.json); event outcomes name races and raid marks.
 */
function deedsProblems(data: Partial<GameData>): string[] {
  const problems: string[] = [];
  const deeds = data.deeds!;
  const where = (file: string, path: string, message: string) => problems.push(`  - ${file} at ${path}: ${message}`);
  const known = (list: readonly string[]) => `known: ${list.join(', ')}`;
  const eventIds = data.events ? data.events.events.map((e) => e.id) : null;
  const flagIds = data.flags ? Object.keys(data.flags.flags) : null;
  const dialogueIds = data.dialogues ? data.dialogues.dialogues.map((d) => d.id) : null;
  const settlementIds = data.surface ? data.surface.generator.settlements.map((s) => s.id) : null;
  const races = Object.keys(deeds.races);
  for (const [id, raid] of Object.entries(deeds.raids.settlements)) {
    if (settlementIds && !settlementIds.includes(id)) where('deeds.json', `raids.settlements.${id}`, `not a settlement of surface.json; ${known(settlementIds)}`);
    for (const [i, e] of [raid.event, ...(raid.instead ?? []).map((x) => x.event)].entries()) {
      if (eventIds && !eventIds.includes(e)) where('deeds.json', `raids.settlements.${id}${i === 0 ? '.event' : `.instead.${i - 1}.event`}`, `unknown event "${e}"`);
    }
    for (const [i, v] of (raid.variants ?? []).entries()) if (eventIds && !eventIds.includes(v.event)) where('deeds.json', `raids.settlements.${id}.variants.${i}.event`, `unknown event "${v.event}"`);
    for (const [i, x] of (raid.instead ?? []).entries()) if (flagIds && !flagIds.includes(x.flag)) where('deeds.json', `raids.settlements.${id}.instead.${i}.flag`, `unknown flag "${x.flag}" (flags.json)`);
  }
  for (const [race, r] of Object.entries(deeds.races)) {
    for (const [i, step] of r.steps.entries()) {
      for (const f of step.setFlags ?? []) if (flagIds && !flagIds.includes(f)) where('deeds.json', `races.${race}.steps.${i}.setFlags`, `unknown flag "${f}" (flags.json)`);
      if (step.dialogue && dialogueIds && !dialogueIds.includes(step.dialogue)) where('deeds.json', `races.${race}.steps.${i}.dialogue`, `unknown dialogue "${step.dialogue}"`);
    }
  }
  for (const [i, b] of deeds.bynames.byDeed.entries()) if (!races.includes(b.race)) where('deeds.json', `bynames.byDeed.${i}.race`, `unknown race "${b.race}"; ${known(races)}`);
  // Outcomes in events.json that count a deed must name a race of deeds.json.
  if (data.events) {
    const visit = (stage: { choices: ReadonlyArray<Record<string, unknown>> }, path: string) => {
      stage.choices.forEach((c, i) => {
        for (const key of ['outcome', 'success', 'failure'] as const) {
          const o = c[key] as { harm?: string; mercy?: string; then?: { choices: ReadonlyArray<Record<string, unknown>> } } | undefined;
          if (!o) continue;
          for (const deed of ['harm', 'mercy'] as const) {
            const race = o[deed];
            if (race !== undefined && !races.includes(race)) where('events.json', `${path}.choices.${i}.${key}.${deed}`, `unknown race "${race}" (deeds.json races); ${known(races)}`);
          }
          if (o.then) visit(o.then, `${path}.choices.${i}.${key}.then`);
        }
      });
    };
    data.events.events.forEach((e, i) => visit(e as unknown as { choices: ReadonlyArray<Record<string, unknown>> }, `events.${i} (${e.id})`));
  }
  return problems;
}
