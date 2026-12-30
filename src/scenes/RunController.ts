// Owns the current run and passes commands from the scenes to sim/.
// Scenes listen for 'changed' to redraw, and for 'events' to animate what just happened.

import * as Phaser from 'phaser';
import type { BattleResult, BattleRules, BattleSetup } from '../sim/battle';
import type { Hex } from '../sim/hex';
import { hex, hexDistance, hexKey, hexNeighbors } from '../sim/hex';
import { hexesSeenFrom, updateVisibility } from '../sim/map';
import type { MapObject, RaidMark } from '../sim/map';
import { Rng } from '../sim/rng';
import {
  canUsePassage,
  canUseStairs,
  tileHere,
  findRelic,
  fray,
  acceptBlessing,
  addOrderUnit,
  chooseEventOption,
  closeEvent,
  dialogueShown,
  doPlaceAction,
  endTurn,
  exhaleMist,
  plantSpores,
  isWaiting,
  finishBattle,
  gainMutation,
  growHeads,
  hatchEgg,
  hideEgg,
  inspect,
  isNight,
  layEgg,
  leavePlace,
  levelOf,
  jumpToLevelForTest,
  meditate,
  evolve,
  learnVerse,
  talentsOf,
  waitTurn,
  lookAround,
  mapOf,
  moveHydra,
  movementForTurn,
  noteSightings,
  openSealed,
  orderUnitAt,
  pendingBattleSetup,
  plannedJourney,
  reachableHexes,
  refuseBlessing,
  serpentInBattle,
  startCondition,
  storyDialogue,
  usePassage,
  useStairs,
  stormCastle,
  visibilityOf,
  workThreshold,
  wormsHere,
  raidSettlement,
  startQuests,
  syncQuests,
} from '../sim/turn';
import type { BroodlingRole, Journey, OrderUnitKind, Reachable, RunEvent, RunRules, RunState, ShownDialogue, ShownLine, StoryFacts } from '../sim/turn';
import { lineages } from './LineageKeeper';
import {
  addHeadForTest,
  addResourceForTest,
  calmAlertForTest,
  frayForTest,
  worldEventForTest,
  healForTest,
  quietForTest,
  noFogForTest,
  removeHeadForTest,
  setUnlimitedMovesForTest,
} from '../sim/turn';
import type { TestResource } from '../sim/turn';
import { loadTestSettings, saveTestSettings } from '../save';
import type { TestSettings } from '../save';

const REGISTRY_KEY = 'run';

export class RunController extends Phaser.Events.EventEmitter {
  readonly rules: RunRules;
  readonly battleRules: BattleRules;
  readonly state: RunState;
  /** Biomes the player has already been shown the name of (only for the screen; not part of the game state). A saved
   * run starts with those it has been in, so a loaded game doesn't announce them again. */
  readonly knownBiomes = new Set<string>();
  /** Events of the last command, for a scene that starts right after it (e.g. the map after a battle). */
  lastEvents: RunEvent[] = [];
  /** The map is still showing the last move; panels wait until it ends ('settled'). Only for the screen. */
  animating = false;
  /** The run's modifiers have been shown to the player. Only for the screen. */
  modifiersShown = false;
  /** World events whose picture has played full screen in this run, each only the first time. Only for the screen. */
  readonly worldEventPicturesShown = new Set<string>();
  /** A dialogue is on screen; the map and the HUD wait. Only for the screen. */
  talking = false;

  /** A run of the living hydra: new (createRun) or saved. Lineages (LineageKeeper) make them. */
  constructor(state: RunState, rules: RunRules, battleRules: BattleRules) {
    super();
    this.rules = rules;
    this.battleRules = battleRules;
    this.state = state;
    for (const biome of state.story.biomesEntered) this.knownBiomes.add(biome);
  }

  reachable(): Map<string, Reachable> {
    return reachableHexes(this.state, this.rules);
  }

  /** A travel plan to a known hex, maybe several turns away (null if there is no way there). */
  plan(target: Hex): Journey | null {
    return plannedJourney(this.state, target, this.rules);
  }

  /** Tells the screen something it should show briefly. */
  notice(id: 'outOfReach' | 'noWayThere' | 'journeyWaits'): void {
    this.emit('notice', id);
  }

  moveTo(target: Hex): void {
    this.publish(moveHydra(this.state, target, this.rules));
  }

  /** A tap on a place or a threshold: opens its panel, walking next to the threshold first if needed. */
  inspect(target: Hex): void {
    const events = inspect(this.state, target, this.rules);
    if (events.length === 0) this.emit('notice', 'outOfReach');
    this.publish(events);
  }

  doPlaceAction(actionId: string): void {
    this.publish(doPlaceAction(this.state, actionId, this.rules));
  }

  workThreshold(): void {
    this.publish(workThreshold(this.state, this.rules));
  }

  /** Up or down the Passage whose panel is open. */
  usePassage(): void {
    this.publish(usePassage(this.state, this.rules));
  }

  /**
   * What Space does with no way marked for today: the stairs or the Passage she stands on take her through (when
   * she has the movement for it); any other place she stands on with something to do opens its panel. False when
   * there is nothing here to use.
   */
  useHere(): boolean {
    const here = this.state.hydra.position;
    const kind = tileHere(this.state, here)?.object?.kind;
    if (kind === 'stairs' && canUseStairs(this.state, this.rules).can) {
      this.useStairs();
      return true;
    }
    if (kind === 'passage' && canUsePassage(this.state, this.rules).can) {
      this.usePassage();
      return true;
    }
    if (!this.canUseHere()) return false;
    const events = inspect(this.state, here, this.rules);
    this.publish(events);
    return events.length > 0;
  }

  /** Whether she stands on something Space can use (see useHere). */
  canUseHere(): boolean {
    const object = tileHere(this.state, this.state.hydra.position)?.object;
    if (!object) return false;
    if (object.kind === 'place') return (this.rules.places[object.placeId]?.actions.length ?? 0) > 0;
    return object.kind === 'stairs' || object.kind === 'passage' || object.kind === 'lair';
  }

  /** Down or up the stairs whose panel is open (GAME_DESIGN.md §5.1). */
  useStairs(): void {
    this.publish(useStairs(this.state, this.rules));
  }

  /** Exhale Mist, on the surface. */
  exhaleMist(): void {
    this.publish(exhaleMist(this.state, this.rules));
  }

  /** Spores into the ground on level -1: a fungal chimney up to the surface grows here in a while. */
  plantSpores(): void {
    this.publish(plantSpores(this.state, this.rules, isWaiting(this.state)));
  }

  layEgg(): void {
    this.publish(layEgg(this.state, this.rules));
  }

  hatchEgg(eggId: string, role: BroodlingRole): void {
    this.publish(hatchEgg(this.state, eggId, role, this.rules));
  }

  /** Old Mother Toad hides the egg for the lineage (the lineage keeper keeps it). */
  hideEgg(eggId: string): void {
    this.publish(hideEgg(this.state, eggId));
  }

  /** Opens the sealed threshold whose panel is open, its way number `way`. */
  openSealed(way: number): void {
    this.publish(openSealed(this.state, this.rules, way));
  }

  leavePlace(): void {
    leavePlace(this.state);
    this.emit('changed');
  }

  chooseEventOption(index: number): void {
    this.publish(chooseEventOption(this.state, this.rules, index));
  }

  /** Closes the event's panel after its choice; a dialogue or a battle it started comes next. */
  closeEvent(): void {
    closeEvent(this.state);
    this.emit('changed');
  }

  /** The dialogue to show next, or null. */
  nextDialogue(): ShownDialogue | null {
    return this.state.story.dialogues[0] ?? null;
  }

  /** The dialogue on screen has been read to the end; `choice` is the answer picked, if it had answers. */
  dialogueShown(choice: number | null): void {
    dialogueShown(this.state, this.rules, choice);
  }

  /** The dialogue screen has closed. */
  doneTalking(): void {
    this.talking = false;
    this.emit('changed');
  }

  /** A short line of the Serpent for the battle about to start, or null. */
  serpentLine(): ShownLine | null {
    return serpentInBattle(this.state, this.rules);
  }

  /** The map has finished showing the last move. */
  settle(): void {
    this.animating = false;
    this.emit('settled');
  }

  endTurn(): void {
    this.publish(endTurn(this.state, this.rules));
  }

  /** Wait: she lies still and hidden, and the turn ends (stillness.ts). */
  waitTurn(): void {
    this.publish(waitTurn(this.state, this.rules));
  }

  /** Meditate: the Serpent speaks, she heals a little more, and the turn ends (stillness.ts). */
  /** The Flesh: a form, in the lair (GAME_DESIGN.md §12.1). */
  evolve(formId: string): void {
    this.publish(evolve(this.state, this.rules, formId));
  }

  /** Test URLs: verses she knows, and Resonance and Bones; deep enough for every ring. */
  songForTest(verses: readonly string[], resonance: number | null): void {
    const song = talentsOf(this.state);
    song.verses = [...new Set([...song.verses, ...verses])];
    song.resonantDepth = 6;
    if (resonance !== null) {
      song.resonance = resonance;
      this.state.resources.bones = resonance;
    }
    this.emit('changed');
  }

  /** Test URLs: the Fraying bar this full (obsessions come as thresholds pass), and these relics. */
  stakesForTest(fraying: number | null, relics: readonly string[], obsessions: readonly string[] = []): void {
    const events: RunEvent[] = [];
    if (fraying !== null) fray(this.state, this.rules, fraying - talentsOf(this.state).fraying, events, { quiet: true });
    const rng = new Rng(1);
    for (const id of relics) if (this.rules.relics.relics[id]) findRelic(this.state, this.rules, id, rng, events);
    const heads = this.state.hydra.heads;
    const known = obsessions.filter((id) => this.rules.madness.obsessions[id]);
    if (known.length > 0) this.state.hydra.obsessions = known.slice(0, heads.length).map((id, i) => ({ headId: heads[i]!.id, id }));
    this.publish(events);
  }

  /** The Song: a verse. */
  learnVerse(verseId: string): void {
    this.publish(learnVerse(this.state, this.rules, verseId));
  }

  meditate(): void {
    this.publish(meditate(this.state, this.rules));
  }

  battleSetup(): BattleSetup | null {
    return pendingBattleSetup(this.state, this.rules);
  }

  finishBattle(result: BattleResult): void {
    this.publish(finishBattle(this.state, result, this.rules));
  }

  acceptBlessing(): void {
    this.publish(acceptBlessing(this.state, this.rules));
  }

  refuseBlessing(): void {
    this.publish(refuseBlessing(this.state));
  }

  /**
   * For `?scene=battle`: a battle against the given group without walking to it, optionally with a wounded body, or as
   * the battle for the lair with `allies` Broodlings guarding it.
   */
  /**
   * For `?castle=2` with ?scene=map: the castle's gate stands open and that many parts of the assault are taken.
   * Testing only.
   */
  castleForTest(partsWon: number): void {
    const { castle } = this.state.surface;
    castle.opened = true;
    castle.partsWon = Math.min(partsWon, this.rules.castle.parts.length - 1);
  }

  /**
   * For `?castle=2` with ?scene=battle: the test battle is that part of the castle's assault, fought at its walls
   * (the last part with the Eternal Flame). Testing only.
   */
  startCastleTestBattle(part: number, bodyHp: number | null = null): void {
    const parts = this.rules.castle.parts;
    const index = Math.min(part, parts.length - 1);
    if (this.state.hydra.layer !== 'surface') this.surfaceForTest();
    this.castleForTest(index);
    const { castle } = this.state.surface.map;
    this.state.hydra.position = hexNeighbors(castle).find((h) => this.state.surface.map.tiles.has(hexKey(h))) ?? this.state.hydra.position;
    // In a little mist, as a hydra who breathed some before storming (?exposed=1: none).
    this.state.surface.mist[hexKey(this.state.hydra.position)] = this.rules.surface.mist.exhale.turns;
    this.state.pendingBattle = { at: castle, layer: 'surface', groupId: parts[index]!.groupId, castlePart: index };
    if (bodyHp !== null) this.state.hydra.bodyHp = Math.min(this.state.hydra.bodyMaxHp, bodyHp);
  }

  /** For `?mutations=` with ?scene=map: she gains these mutations (unknown ids are skipped). Testing only. */
  mutationsForTest(ids: readonly string[]): void {
    const events: RunEvent[] = [];
    for (const id of ids) if (id in this.rules.mutations) gainMutation(this.state, id, this.rules, events);
    this.state.hydra.movementLeft = movementForTurn(this.state, this.rules);
  }

  /**
   * For `?heads=` and `?level=` with ?scene=map: her heads are new heads of these classes (empty: the ones she has),
   * every one of them at that level, as if grown on the map (to try the castle with a hydra who got that far). Testing only.
   */
  headsForTest(classes: readonly string[], level: number | null): void {
    const { state, rules } = this;
    const valid = classes.filter((c) => c in rules.headMaxHp);
    if (valid.length > 0) {
      state.hydra.heads = [];
      for (const classId of valid) growHeads(state, rules, 1, classId);
    }
    if (level === null) return;
    const xp = rules.experience;
    const lvl = Math.max(1, Math.min(level, xp.experienceForLevel.length + 1));
    for (const head of state.hydra.heads) {
      head.maxHp = Math.round((head.maxHp * (1 + ((lvl - 1) * xp.maxHpPercentPerLevel) / 100)) / (1 + ((head.level - 1) * xp.maxHpPercentPerLevel) / 100));
      head.hp = head.maxHp;
      head.level = lvl;
      head.xp = xp.experienceForLevel[lvl - 2] ?? 0;
    }
  }

  /** Storms the next part of the castle from its panel. */
  stormCastle(): void {
    this.publish(stormCastle(this.state, this.rules));
  }

  startTestBattle(groupId: string, bodyHp: number | null = null, allies: number | null = null): void {
    const layer = this.state.hydra.layer;
    // Up there it is fought where she stands (in mist or not); underground anywhere.
    const at = layer === 'surface' ? this.state.hydra.position : hex(0, 0);
    this.state.pendingBattle = allies !== null ? { at: this.state.map.lair, layer: 'underground', groupId, defense: true } : { at, layer, groupId };
    if (allies !== null) this.state.lair.defenders = allies;
    if (bodyHp !== null) this.state.hydra.bodyHp = Math.min(this.state.hydra.bodyMaxHp, bodyHp);
  }

  /**
   * For `?near=shrine` and the like: moves the hydra next to the nearest object of that kind, or the nearest place or
   * threshold or curio of that id (`?near=brineLake`, `?near=saltPlug`, `?near=drownedHelmet`), or a marking shrine (`?near=mark`), or a chasm (`?near=chasm`) or a Cinderkin (`?near=cinderkin`), and shows the
   * area around it. Testing only; it skips the walk (and the Alert it would cost).
   */
  placeNear(kind: string): void {
    const { hydra } = this.state;
    const map = mapOf(this.state);
    const from = hydra.layer === 'surface' ? (this.state.surface.map.passages[0] ?? hydra.position) : levelOf(this.state).map.lair;
    const matches = (object: MapObject | null): boolean =>
      object?.kind === kind ||
      (object?.kind === 'settlement' && object.settlementId === kind) ||
      (object?.kind === 'find' && object.findId === kind) ||
      (object?.kind === 'place' && object.placeId === kind) ||
      (object?.kind === 'threshold' && object.thresholdId === kind) ||
      (object?.kind === 'curio' && object.curioId === kind) ||
      (kind === 'mark' && object?.kind === 'shrine' && object.mark !== undefined);
    // `?near=chasm`: next to the nearest chasm (GAME_DESIGN.md §5.1).
    // `?near=cinderkin`: a little way from the nearest Cinderkin on a deep level (sim/turn/worms.ts).
    const worms = new Set(wormsHere(this.state).map((w) => hexKey(w.at)));
    const objects = [...map.tiles.values()].filter((t) => (kind === 'chasm' ? t.chasm === true : kind === 'cinderkin' ? worms.has(hexKey(t.hex)) : matches(t.object))).sort((a, b) => hexDistance(a.hex, from) - hexDistance(b.hex, from));
    for (const target of objects) {
      const spot = hexNeighbors(target.hex)
        .map((h) => map.tiles.get(hexKey(h)))
        .find((t) => t && t.object === null && this.rules.terrain[t.terrain].moveCost !== null);
      if (!spot) continue;
      hydra.position = spot.hex;
      updateVisibility(visibilityOf(this.state), hexesSeenFrom(map, spot.hex, hydra.sightRange, this.rules.terrain));
      // Up there, in a little mist, so the test starts where she could stand.
      if (hydra.layer === 'surface') this.state.surface.mist[hexKey(spot.hex)] = this.rules.surface.mist.exhale.turns;
      return;
    }
  }

  /**
   * For `?say=`: queues a dialogue by id (any trigger), to see it on screen; `facts` tell it of her mother (with
   * ?ancestors=). Testing only.
   */
  sayForTest(id: string, facts: StoryFacts = {}): void {
    if (!this.rules.story.dialogues.some((d) => d.id === id)) {
      console.warn(`?say=${id} is not a dialogue in dialogues.json`);
      return;
    }
    if (!storyDialogue(this.state, this.rules, id, [], facts)) console.warn(`?say=${id}: the hydra has no heads (or no mother, or no mutation) to say it`);
  }

  /** For `?event=`: an event site with that event on a free hex next to the hydra. Testing only. */
  eventForTest(id: string): void {
    if (!this.rules.story.events.some((e) => e.id === id)) {
      console.warn(`?event=${id} is not an event in events.json`);
      return;
    }
    const { hydra } = this.state;
    const map = mapOf(this.state);
    const spot = hexNeighbors(hydra.position)
      .map((h) => map.tiles.get(hexKey(h)))
      .find((t) => t && t.object === null && this.rules.terrain[t.terrain].moveCost !== null);
    if (spot) spot.object = { kind: 'event', eventId: id, done: false };
  }

  /** The Serpent's battle line of a dialogue, for `?say=` with `?scene=battle`. Testing only. */
  serpentLineForTest(id: string): ShownLine | null {
    const d = this.rules.story.dialogues.find((x) => x.id === id && x.trigger === 'serpentInBattle');
    const line = d?.lines[0];
    return line ? { speaker: 'serpent', name: this.rules.story.speakerNames.serpent ?? '', classId: null, text: line.text } : null;
  }

  /**
   * For `?flags=`: story flags set from the start, as if earlier steps of a quest were done (by her mother, for the
   * givers' memory of her). The quest chains' sites go on the maps, and the journal takes them as known. Testing only.
   */
  flagsForTest(flags: readonly string[]): void {
    for (const flag of flags) if (!this.state.story.flags.includes(flag)) this.state.story.flags.push(flag);
    startQuests(this.state, this.rules);
    syncQuests(this.state, this.rules, []);
  }

  /** For `?conditions=`: conditions on the hydra from the start, for a few turns. Testing only. */
  conditionsForTest(ids: readonly string[]): void {
    for (const id of ids) {
      if (!this.rules.conditions[id]) console.warn(`?conditions=${id} is not a condition in world.json`);
      else startCondition(this.state, id, 5, this.rules, []);
    }
  }

  /** For `?units=`: the Order's people of these kinds 2–3 hexes from the hydra, where she sees them. Testing only. */
  unitsForTest(kinds: readonly string[]): void {
    const { state, rules } = this;
    const spots = [...mapOf(state).tiles.values()].filter((t) => {
      const d = hexDistance(t.hex, state.hydra.position);
      return d >= 2 && d <= 3 && t.object === null && rules.terrain[t.terrain].moveCost !== null && visibilityOf(state).get(hexKey(t.hex)) === 'visible';
    });
    for (const kind of kinds) {
      if (!['patrol', 'messenger', 'expedition', 'greatBurning'].includes(kind)) {
        console.warn(`?units=${kind}: not a kind of unit (patrol, messenger, expedition, greatBurning)`);
        continue;
      }
      const spot = spots.find((t) => !orderUnitAt(state, t.hex, state.hydra.layer));
      if (!spot) continue;
      addOrderUnit(state, kind as OrderUnitKind, spot.hex, kind === 'messenger' ? '' : 'patrol', rules, state.hydra.layer);
    }
    noteSightings(state);
  }

  /** For `?alert=`: the Alert at the start. Testing only. */
  alertForTest(alert: number): void {
    this.state.alert = Math.min(this.rules.alertMax, Math.max(this.rules.alertMin, alert));
  }

  /** For `?reveal=1`: every hex of her map becomes known (seen before), to look at the whole map. Testing only. */
  revealAll(): void {
    const visibility = visibilityOf(this.state);
    for (const key of mapOf(this.state).tiles.keys()) if (!visibility.has(key)) visibility.set(key, 'remembered');
  }

  /** For `?surface=1`: the hydra starts up on the surface, on the first Passage. Testing only. */
  surfaceForTest(): void {
    const { state } = this;
    const passage = state.surface.map.passages[0];
    if (!passage) return;
    state.hydra.position = passage;
    state.hydra.layer = 'surface';
    // Moisture to breathe mist with, as if she had gathered some below.
    state.resources.moisture = Math.max(state.resources.moisture, 20);
    state.surface.nextPatrolTurn ??= state.turn + this.rules.surface.order.patrols.firstOnTurn;
    lookAround(state, this.rules, []);
  }

  /** For `?depth=2`: the hydra starts on that depth level, where its stairs up stand (every level above made too). Testing only. */
  depthForTest(level: number): void {
    if (jumpToLevelForTest(this.state, level, this.rules).length > 0) lookAround(this.state, this.rules, []);
  }

  /** The menu's test row: the hydra goes straight to a depth level (1 = level -1), and the map redraws. Testing only. */
  jumpToLevel(level: number): void {
    const events = jumpToLevelForTest(this.state, level, this.rules);
    if (events.length === 0) return;
    lookAround(this.state, this.rules, events);
    this.publish(events);
  }

  /** For `?raided=`: every village, mill and watchtower within 8 hexes of her raided so (deeds.json raids). Testing only. */
  raidForTest(mark: RaidMark): Array<{ at: Hex; mark: RaidMark }> {
    const events: RunEvent[] = [];
    for (const tile of this.state.surface.map.tiles.values()) {
      if (tile.object?.kind !== 'settlement' || !this.rules.deeds.raids.settlements[tile.object.settlementId]) continue;
      if (hexDistance(tile.hex, this.state.hydra.position) <= 8) raidSettlement(this.state, tile.hex, mark, this.rules, events);
    }
    const raids = events.flatMap((e) => (e.type === 'settlementRaided' ? [{ at: e.at, mark: e.mark }] : []));
    const from = this.state.hydra.position;
    return raids.sort((a, b) => hexDistance(a.at, from) - hexDistance(b.at, from));
  }

  /** For `?exposed=1`: no mist under her where she stands on the surface. Testing only. */
  exposeForTest(): void {
    const key = hexKey(this.state.hydra.position);
    delete this.state.surface.mist[key];
    delete this.state.surface.lastingMist[key];
  }

  /** For `?night=1`: the game starts on the first turn of the night. Testing only. */
  nightForTest(): void {
    while (!isNight(this.state.turn, this.rules)) this.state.turn++;
  }

  /** For `?wind=0..5`: a windy day, the wind blowing that way. Testing only. */
  windForTest(direction: number): void {
    this.state.surface.windy = true;
    this.state.surface.windDirection = direction;
  }

  // ---------------------------------------------------------------- the test panel (TestPanel.ts). Testing only.

  /** The test panel's switches; kept in the browser (save/testSettings.ts). */
  readonly testSettings: TestSettings = loadTestSettings();
  /** Movement points she has while moves have no limit (balance.json testTools.unlimitedMoves). */
  testMoves = 0;

  setTestSwitch(key: keyof TestSettings, on: boolean): void {
    this.testSettings[key] = on;
    saveTestSettings(this.testSettings);
    if (key === 'unlimitedMoves') this.refillTestMoves(true);
    if (key === 'noFog') noFogForTest(this.state, this.rules, on);
    this.emit('changed');
  }

  /** While moves have no limit, she always has them; `switched`: the switch was just turned, so off brings her back. */
  private refillTestMoves(switched = false): void {
    // No fog of war stays so after every command (a move, a level's stairs) until it is turned off.
    if (this.testSettings.noFog) noFogForTest(this.state, this.rules, true);
    if (this.testSettings.unlimitedMoves) setUnlimitedMovesForTest(this.state, this.testMoves);
    else if (switched) setUnlimitedMovesForTest(this.state, null);
  }

  /** The panel keeps this dialogue quiet (heads or Serpent muted). */
  quietForTest(dialogue: ShownDialogue): boolean {
    return quietForTest(dialogue, { heads: this.testSettings.quietHeads, serpent: this.testSettings.quietSerpent });
  }

  addResourceForTest(kind: TestResource, amount: number): void {
    this.publish(addResourceForTest(this.state, kind, amount));
  }

  addHeadForTest(classId: string): void {
    this.publish(addHeadForTest(this.state, this.rules, classId));
  }

  removeHeadForTest(headId: string): void {
    this.publish(removeHeadForTest(this.state, headId));
  }

  /** The Fraying bar up or down; null empties it. */
  frayForTest(amount: number | null): void {
    this.publish(frayForTest(this.state, this.rules, amount));
  }

  healForTest(): void {
    this.publish(healForTest(this.state));
  }

  calmAlertForTest(): void {
    this.publish(calmAlertForTest(this.state, this.rules));
  }

  /**
   * A world event (worldEvents.json) happens now, here (or, with `announce`, is announced for its turn); with no id,
   * one is drawn as at the start of a turn. Returns false when it can't happen here (the panel says so).
   */
  worldEventForTest(id: string | null, announce = false): boolean {
    const events = worldEventForTest(this.state, this.rules, id, announce);
    this.publish(events);
    return events.length > 0;
  }


  private publish(events: RunEvent[]): void {
    this.refillTestMoves();
    if (events.length === 0) return;
    this.lastEvents = events;
    this.emit('events', events);
    this.emit('changed');
  }
}

/**
 * The run to play when a scene opens without one (a test URL such as ?scene=map): the living hydra's, or a new
 * hydra's. With a seed: a new lineage with that seed. Either way it is stored for all scenes.
 */
export function startNewRun(scene: Phaser.Scene, seed?: number): RunController {
  return seed === undefined ? lineages(scene).playNow() : lineages(scene).newLineage(seed);
}

/** Stores the run being played for all scenes. */
export function setRun(game: Phaser.Game, run: RunController): void {
  game.registry.set(REGISTRY_KEY, run);
}

export function getRun(scene: Phaser.Scene): RunController | undefined {
  return scene.registry.get(REGISTRY_KEY) as RunController | undefined;
}

export function requireRun(scene: Phaser.Scene): RunController {
  const run = getRun(scene);
  if (!run) throw new Error('No run in progress: call startNewRun() first.');
  return run;
}
