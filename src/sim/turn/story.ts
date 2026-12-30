// The story on the map (GAME_DESIGN.md §10, §11): flags, dialogues that react to what happened, events with choices,
// and mini quests (events chained by flags). All of it is data (src/data/dialogues.json, events.json); this file
// decides which dialogue or event fits a moment, and applies what a choice does.

import { hexDistance, hexEquals, hexKey, hexesInRange } from '../hex';
import type { Hex } from '../hex';
import { Rng } from '../rng';
import type {
  DialogueLineRules,
  DialogueRules,
  EventChoiceRules,
  EventOutcome,
  EventRules,
  EventStage,
  RolledField,
  RunEvent,
  RunRules,
  RunState,
  ShownDialogue,
  ShownLine,
  StoryConditions,
  StoryState,
  StoryTrigger,
} from './types';
import { gainMutation } from './mutations';
import { easeObsession, fray, hasObsession } from './madness';
import { findRelic } from './relics';
import { checkProphecy } from './prophecy';
import { bonesGained, knowsVerse, noteDiscovery } from './talents';
import { openShaft } from './depths';
import { depthNow } from './levels';
import { wakeSource } from './mistSources';
import { countDeed, raidEventFor, raidSettlement } from './deeds';
import { boreTunnel, growHeads, look, mapOf, openThreshold, pendingThreshold, raiseAlert, silentNow, startCondition, tileHere, visibilityOf } from './world';
import { questEventOpened, questGreeting, syncQuests } from './quests';

/** What happened just now, for the conditions of a dialogue (and the names in its lines). */
export interface StoryFacts {
  biome?: string;
  won?: boolean;
  severed?: number;
  grown?: number;
  cauterized?: number;
  newEnemyTypes?: readonly string[];
  /** Heads that just grew (ids), for head:new. */
  newHeadIds?: readonly string[];
  /** A new generation: her mother's name and killer (an enemy type), and the mutations she inherited. */
  mother?: string;
  motherKilledBy?: string | null;
  inherited?: readonly string[];
}

export function newStory(seed: number, lairBiome: string): StoryState {
  return { flags: [], seen: [], enemyTypesMet: [], biomesEntered: [lairBiome], lastSerpentTurn: 1, dialogues: [], rngState: (seed ^ 0x570e7) >>> 0 };
}

/** Do the conditions hold now? */
export function conditionsHold(state: RunState, c: StoryConditions, facts: StoryFacts = {}): boolean {
  const { story, hydra } = state;
  const here = tileHere(state, hydra.position);
  const has = (flag: string) => story.flags.includes(flag);
  return (
    (c.rings === undefined || (here !== undefined && c.rings.includes(here.ring))) &&
    (c.biomes === undefined || (here !== undefined && c.biomes.includes(facts.biome ?? here.biome))) &&
    (c.flags ?? []).every(has) &&
    !(c.notFlags ?? []).some(has) &&
    (c.minAlert === undefined || state.alert >= c.minAlert) &&
    (c.maxAlert === undefined || state.alert <= c.maxAlert) &&
    (c.minTurn === undefined || state.turn >= c.minTurn) &&
    (c.headClasses ?? []).every((cls) => hydra.heads.some((h) => h.classId === cls)) &&
    (c.minHeads === undefined || hydra.heads.length >= c.minHeads) &&
    (c.maxHeads === undefined || hydra.heads.length <= c.maxHeads) &&
    (c.won === undefined || facts.won === c.won) &&
    (c.severedAtLeast === undefined || (facts.severed ?? 0) >= c.severedAtLeast) &&
    (c.grownAtLeast === undefined || (facts.grown ?? 0) >= c.grownAtLeast) &&
    (c.cauterizedAtLeast === undefined || (facts.cauterized ?? 0) >= c.cauterizedAtLeast) &&
    (c.newEnemyTypes === undefined || c.newEnemyTypes.some((t) => (facts.newEnemyTypes ?? []).includes(t))) &&
    (c.minGeneration === undefined || state.generation >= c.minGeneration) &&
    (c.maxGeneration === undefined || state.generation <= c.maxGeneration) &&
    (c.mutations ?? []).every((id) => hydra.mutations.includes(id)) &&
    (c.inheritedAtLeast === undefined || (facts.inherited ?? []).length >= c.inheritedAtLeast) &&
    (c.motherKilledBy === undefined || (facts.motherKilledBy !== undefined && facts.motherKilledBy !== null && c.motherKilledBy.includes(facts.motherKilledBy))) &&
    (c.levels === undefined || c.levels.includes(depthNow(state)))
  );
}

function withRng<T>(story: StoryState, use: (rng: Rng) => T): T {
  const rng = Rng.fromState(story.rngState);
  const result = use(rng);
  story.rngState = rng.getState();
  return result;
}

/** Of the things that fit, those with the highest priority. */
function best<T extends { priority: number }>(fitting: readonly T[]): T[] {
  const top = Math.max(...fitting.map((f) => f.priority));
  return fitting.filter((f) => f.priority === top);
}

// ---------------------------------------------------------------- dialogues

/**
 * The lines of a dialogue with their speakers found among the heads, or null if a speaker can't be found
 * (head:other needs two heads, head:new a new one, head:<class> a head of that class).
 * {any}, {other} and {new} in a text are those heads' names, {biome} the biome's name, {name} the hydra's, {lineage}
 * her lineage's, {mother} her mother's, and {mutation} one of the mutations she inherited (or else carries); a dialogue
 * that needs a mother or a mutation she doesn't have can't be said.
 */
function castDialogue(state: RunState, rules: RunRules, d: DialogueRules, facts: StoryFacts, rng: Rng): ShownDialogue | null {
  const heads = state.hydra.heads;
  const cast = new Map<string, (typeof heads)[number]>();
  const newHeads = heads.filter((h) => (facts.newHeadIds ?? []).includes(h.id));
  const all = [...d.lines, ...d.choices.flatMap((c) => c.reply)];
  const taken = () => new Set([...cast.values()].map((h) => h.id));
  // Heads of a class first, so head:any never turns out to be the same head as head:biter.
  const classRoles = [...new Set(all.map((l) => l.speaker.replace(/^head:/, '')))].filter((r) => !['toad', 'serpent', 'ancestor', 'grandMaster', 'new', 'any', 'other'].includes(r));
  for (const role of classRoles) {
    const pool = heads.filter((h) => h.classId === role && !taken().has(h.id));
    if (pool.length === 0) return null;
    cast.set(role, rng.pick(pool));
  }
  for (const role of ['new', 'any', 'other']) {
    if (!all.some((l) => l.speaker === `head:${role}` || l.text.includes(`{${role}}`))) continue;
    const pool = (role === 'new' ? newHeads : heads).filter((h) => !taken().has(h.id));
    if (pool.length === 0) return null;
    cast.set(role, rng.pick(pool));
  }
  const story = rules.story;
  const uses = (placeholder: string) => all.some((l) => l.text.includes(`{${placeholder}}`)) || d.choices.some((c) => c.text.includes(`{${placeholder}}`));
  if ((uses('mother') || all.some((l) => l.speaker === 'ancestor')) && !facts.mother) return null;
  let mutation: string | null = null;
  if (uses('mutation')) {
    const pool = (facts.inherited ?? []).length > 0 ? facts.inherited! : state.hydra.mutations;
    if (pool.length === 0) return null;
    mutation = story.mutationNames[rng.pick(pool)] ?? null;
  }
  const fill = (text: string) =>
    text
      .replace(/\{(any|other|new)\}/g, (_, role: string) => cast.get(role)!.name)
      .replace(/\{biome\}/g, story.biomeNames[facts.biome ?? tileHere(state, state.hydra.position)?.biome ?? ''] ?? '')
      .replace(/\{name\}/g, state.hydra.name)
      .replace(/\{lineage\}/g, state.lineageName)
      .replace(/\{mother\}/g, facts.mother ?? '')
      .replace(/\{mutation\}/g, mutation ?? '');
  const line = (l: DialogueLineRules): ShownLine => {
    if (l.speaker === 'toad' || l.speaker === 'serpent' || l.speaker === 'grandMaster') return { speaker: l.speaker, name: story.speakerNames[l.speaker] ?? l.speaker, classId: null, text: fill(l.text) };
    if (l.speaker === 'ancestor') return { speaker: 'ancestor', name: facts.mother ?? story.speakerNames.ancestor ?? '', classId: null, text: fill(l.text) };
    const head = cast.get(l.speaker.replace(/^head:/, ''))!;
    return { speaker: 'head', name: head.name, classId: head.classId, text: fill(l.text) };
  };
  return { id: d.id, lines: d.lines.map(line), choices: d.choices.map((c) => ({ text: fill(c.text), reply: c.reply.map(line) })) };
}

/** Says a dialogue: it is queued for the screen, counts as seen, and sets its flags. */
function say(state: RunState, rules: RunRules, d: DialogueRules, shown: ShownDialogue, events: RunEvent[]): void {
  const { story } = state;
  story.dialogues.push(shown);
  if (!story.seen.includes(d.id)) story.seen.push(d.id);
  setFlags(state, d.setFlags);
  events.push({ type: 'dialogueQueued', id: d.id });
  // The Serpent's voice frays the heads a little (madness.ts, GAME_DESIGN.md §10.1).
  if (shown.lines.some((l) => l.speaker === 'serpent')) fray(state, rules, rules.madness.serpentLine, events, { quiet: true });
}

/** Something happened: the dialogue that fits it best is queued (if any fits). Returns whether one was. */
export function storyMoment(state: RunState, rules: RunRules, trigger: StoryTrigger, facts: StoryFacts, events: RunEvent[]): boolean {
  const { story } = state;
  const fitting = rules.story.dialogues.filter(
    (d) => d.trigger === trigger && !(d.once && story.seen.includes(d.id)) && conditionsHold(state, d.conditions, facts),
  );
  return withRng(story, (rng) => {
    // The best that can be cast; if none of the best can, the next best.
    let left = fitting;
    while (left.length > 0) {
      const top = best(left);
      const order = top.map((d) => ({ d, key: rng.next() })).sort((a, b) => a.key - b.key);
      for (const { d } of order) {
        const shown = castDialogue(state, rules, d, facts, rng);
        if (shown) {
          say(state, rules, d, shown, events);
          return true;
        }
      }
      left = left.filter((d) => !top.includes(d));
    }
    return false;
  });
}

/** Queues a dialogue by id (an event's choice asks for it). */
export function storyDialogue(state: RunState, rules: RunRules, id: string, events: RunEvent[], facts: StoryFacts = {}): boolean {
  const d = rules.story.dialogues.find((x) => x.id === id);
  if (!d) throw new Error(`Unknown dialogue "${id}"`);
  const shown = withRng(state.story, (rng) => castDialogue(state, rules, d, facts, rng));
  if (!shown) return false;
  say(state, rules, d, shown, events);
  return true;
}

/** The screen has shown the first queued dialogue; `choice` is the answer picked (if it had choices). */
export function dialogueShown(state: RunState, rules: RunRules, choice: number | null): void {
  const shown = state.story.dialogues.shift();
  if (!shown || choice === null) return;
  setFlags(state, rules.story.dialogues.find((d) => d.id === shown.id)?.choices[choice]?.setFlags ?? []);
}

/** At the end of a turn away from the lair, the Serpent may speak (not too often). */
export function serpentOnTheWay(state: RunState, rules: RunRules, events: RunEvent[]): void {
  const { story } = state;
  const voice = rules.story.serpentVoice;
  // In a place of silence the Serpent does not reach her (GAME_DESIGN.md §10.1).
  if (silentNow(state, rules)) return;
  if (state.turn - story.lastSerpentTurn < voice.minTurnsBetween) return;
  if (!withRng(story, (rng) => rng.chance(voice.chancePerTurn))) return;
  if (storyMoment(state, rules, 'serpentOnTheWay', {}, events)) story.lastSerpentTurn = state.turn;
}

/** A short line of the Serpent for the battle about to start (said over the battle, without a pause), or null. */
export function serpentInBattle(state: RunState, rules: RunRules): ShownLine | null {
  if (!withRng(state.story, (rng) => rng.chance(rules.story.serpentVoice.battleChance))) return null;
  const events: RunEvent[] = [];
  if (!storyMoment(state, rules, 'serpentInBattle', {}, events)) return null;
  // Not shown as a dialogue: the battle shows its first line itself.
  return state.story.dialogues.pop()?.lines[0] ?? null;
}

/** Enemy types of a group met for the first time; from now on they are known. */
export function meetEnemies(state: RunState, types: readonly string[]): string[] {
  const fresh = [...new Set(types)].filter((t) => !state.story.enemyTypesMet.includes(t));
  state.story.enemyTypesMet.push(...fresh);
  return fresh;
}

// ---------------------------------------------------------------- events

/** The hydra steps on an event site: the event that fits best happens (or, if none does, the site is empty). */
export function eventArrived(state: RunState, at: Hex, rules: RunRules, events: RunEvent[]): boolean {
  const tile = tileHere(state, at);
  const object = tile?.object;
  if (object?.kind === 'curio') return curioArrived(state, at, rules, events);
  if (object?.kind === 'mistSource') return sourceArrived(state, at, rules, events);
  if (object?.kind === 'settlement') return settlementArrived(state, at, rules, events);
  if (object?.kind !== 'event' || object.done) return false;
  const { story } = state;
  if (object.eventId === null) {
    // On the surface, only events that name its biome: the rest happen underground. Events a lead places never come by chance.
    // Underground, an event without levels comes by chance only on level -1: the deeper levels have their own.
    const fitsHere = (e: EventRules) =>
      state.hydra.layer === 'surface' ? (e.conditions.biomes ?? []).includes(tile!.biome) : (e.conditions.levels ?? [1]).includes(depthNow(state));
    const any = rules.story.events.filter((e) => !e.byLeadOnly && fitsHere(e) && !(e.once && story.seen.includes(e.id)) && conditionsHold(state, e.conditions));
    // A marked site keeps its promise (events.json markers): only its kind comes, never something its picture doesn't show.
    // With nothing of its kind left, the marker's quiet event (whenEmpty); a site without a marker takes anything that fits.
    const fitting = object.marker ? any.filter((e) => e.marker === object.marker) : any;
    const quiet = object.marker ? rules.story.markerWhenEmpty[object.marker] : undefined;
    if (fitting.length > 0) object.eventId = withRng(story, (rng) => rng.weightedPick(best(fitting))).id;
    else if (quiet && rules.story.events.some((e) => e.id === quiet)) object.eventId = quiet;
    else {
      object.done = true;
      return false;
    }
  }
  openEvent(state, at, object.eventId, rules, events);
  return true;
}

/** Opens the panel of an event, by id, on the hex `at`. */
export function openEvent(state: RunState, at: Hex, eventId: string, rules: RunRules, events: RunEvent[]): void {
  const { story } = state;
  // An heiress at a step her mother began: the giver remembers (quests.json sites "mother").
  const greeting = questGreeting(state, rules, eventId);
  if (!story.seen.includes(eventId)) story.seen.push(eventId);
  questEventOpened(state, rules, eventId);
  const event = rules.story.events.find((e) => e.id === eventId);
  const object = tileHere(state, at)?.object;
  const site = object?.kind === 'event' || object?.kind === 'curio' ? object : null;
  // Coming back to an unfinished site: the scene she left, with what she could not take before and the ways to walk
  // away (or the whole scene, if she walked away from it). Otherwise the first scene, as drawn.
  let path = site?.waitingPath ?? [];
  let stage = event ? stageAt(event, path) : null;
  if (event && !stage) [path, stage] = [[], { choices: event.choices, drawChoices: event.drawChoices ?? null }];
  const waiting = site?.waiting;
  const shown = !stage
    ? []
    : waiting
      ? stage.choices.flatMap((c, i) => (waiting.includes(i) || (isFreeChoice(c) && isEmptyOutcome(c.success)) ? [i] : []))
      : drawShown(state, stage);
  const previous = event && path.length > 0 ? outcomeAfter(event, path) : null;
  state.pendingEvent = { at, eventId, path: path.map((s) => ({ ...s })), shown, previous, result: null };
  if (greeting) state.pendingEvent.greeting = greeting;
  state.pendingEvent.locks = [...path.map(() => []), lockedShown(state, rules)];
  events.push({ type: 'eventReached', at, eventId });
}

/** The hydra steps on a mist source asleep: its event opens (surface.json mistSources.kinds). */
function sourceArrived(state: RunState, at: Hex, rules: RunRules, events: RunEvent[]): boolean {
  const object = tileHere(state, at)?.object;
  if (object?.kind !== 'mistSource' || object.awake) return false;
  const eventId = rules.surface.mistSources.kinds[object.sourceId]?.eventId;
  if (!eventId || !rules.story.events.some((e) => e.id === eventId)) return false;
  openEvent(state, at, eventId, rules, events);
  return true;
}

/** The hydra steps on a village, a mill or a watchtower still standing: its raid opens (deeds.json raids). */
function settlementArrived(state: RunState, at: Hex, rules: RunRules, events: RunEvent[]): boolean {
  const object = tileHere(state, at)?.object;
  if (object?.kind !== 'settlement') return false;
  const eventId = withRng(state.story, (rng) => raidEventFor(state, object, rules, () => rng.next()));
  if (!eventId || !rules.story.events.some((e) => e.id === eventId)) return false;
  openEvent(state, at, eventId, rules, events);
  return true;
}

/** The hydra steps on a curio she hasn't looked into: its event opens (curios.json). */
function curioArrived(state: RunState, at: Hex, rules: RunRules, events: RunEvent[]): boolean {
  const object = tileHere(state, at)?.object;
  if (object?.kind !== 'curio' || object.done) return false;
  const curio = rules.curios.curios.find((c) => c.id === object.curioId);
  if (!curio || !rules.story.events.some((e) => e.id === curio.eventId)) {
    object.done = true;
    return false;
  }
  openEvent(state, at, curio.eventId, rules, events);
  return true;
}

/**
 * A place seen for the first time that has an event for it (world.json visitEvent): the event opens instead of the
 * place's panel. Call after the hydra stops on a place.
 */
export function placeVisitEvent(state: RunState, rules: RunRules, events: RunEvent[]): boolean {
  const at = state.pendingPlace;
  if (!at || state.pendingEvent) return false;
  const object = tileHere(state, at)?.object;
  if (object?.kind !== 'place') return false;
  const eventId = rules.places[object.placeId]?.visitEvent ?? null;
  const first = events.some((e) => e.type === 'placeReached' && e.firstVisit && e.placeId === object.placeId);
  if (!eventId || !first || !rules.story.events.some((e) => e.id === eventId)) return false;
  state.pendingPlace = null;
  openEvent(state, at, eventId, rules, events);
  return true;
}

export function pendingEventRules(state: RunState, rules: RunRules): EventRules | null {
  const id = state.pendingEvent?.eventId;
  return id ? (rules.story.events.find((e) => e.id === id) ?? null) : null;
}

/** The scene of the event that is open now: the first one, or the one its earlier choices led to. */
export function currentEventStage(state: RunState, rules: RunRules): EventStage | null {
  const event = pendingEventRules(state, rules);
  const pending = state.pendingEvent;
  if (!event || !pending) return null;
  return stageAt(event, pending.path);
}

/** The scene an event reaches by these choices, or null when they lead nowhere (the data changed). */
function stageAt(event: EventRules, path: ReadonlyArray<{ choice: number; success: boolean }>): EventStage | null {
  let stage: EventStage = { choices: event.choices, drawChoices: event.drawChoices ?? null };
  for (const step of path) {
    const outcome = outcomeOf(stage, step);
    if (!outcome?.then) return null;
    stage = outcome.then;
  }
  return stage;
}

function outcomeOf(stage: EventStage, step: { choice: number; success: boolean }): EventOutcome | null {
  const choice = stage.choices[step.choice];
  return choice ? (step.success || !choice.failure ? choice.success : choice.failure) : null;
}

/** What came of the last of these choices (shown above the scene they lead to). */
function outcomeAfter(event: EventRules, path: ReadonlyArray<{ choice: number; success: boolean }>): EventOutcome | null {
  const stage = stageAt(event, path.slice(0, -1));
  return stage ? outcomeOf(stage, path[path.length - 1]!) : null;
}

/** Choices of the open scene shown but locked, that she can see (a verse or an obsession is hidden, so not these). */
function lockedShown(state: RunState, rules: RunRules): number[] {
  return (state.pendingEvent?.shown ?? []).filter((i) => {
    const check = canChooseEventOption(state, rules, i);
    return !check.can && check.why !== 'needsVerse' && check.why !== 'needsObsession' && check.why !== 'done';
  });
}

/** Indices of the choices of a scene shown this time: all, or those marked `always` and a random draw of the rest. */
function drawShown(state: RunState, stage: EventStage): number[] {
  // A choice of a verse of the Song is there only for a hydra who knows it, and then always; so is a choice of an
  // obsession (madness.json) while a head has it.
  const special = (i: number) => stage.choices[i]!.needsVerse ?? stage.choices[i]!.needsObsession ?? null;
  const open = (i: number) => {
    const c = stage.choices[i]!;
    return (!c.needsVerse || knowsVerse(state, c.needsVerse)) && (!c.needsObsession || hasObsession(state, c.needsObsession));
  };
  const all = stage.choices.map((_, i) => i).filter(open);
  if (stage.drawChoices === null || stage.drawChoices >= all.length) return all;
  const kept = all.filter((i) => stage.choices[i]!.always || special(i) !== null);
  const rest = all.filter((i) => !stage.choices[i]!.always && special(i) === null);
  withRng(state.story, (rng) => {
    while (kept.length < stage.drawChoices! && rest.length > 0) kept.push(rest.splice(rng.int(0, rest.length - 1), 1)[0]!);
  });
  return kept.sort((a, b) => a - b);
}

export type EventChoiceCheck = { can: true } | { can: false; why: 'needsHead' | 'needsHeads' | 'needsCondition' | 'needsFlag' | 'needsVerse' | 'needsObsession' | 'cost' | 'done' };

export function canChooseEventOption(state: RunState, rules: RunRules, index: number): EventChoiceCheck {
  const pending = state.pendingEvent;
  const choice = currentEventStage(state, rules)?.choices[index];
  if (!choice || !pending || pending.result || !pending.shown.includes(index)) return { can: false, why: 'done' };
  if (choice.needsHead && !state.hydra.heads.some((h) => h.classId === choice.needsHead && h.hp > 0)) return { can: false, why: 'needsHead' };
  if ((choice.needsHeads ?? 0) > state.hydra.heads.filter((h) => h.hp > 0).length) return { can: false, why: 'needsHeads' };
  if (choice.needsCondition && !state.hydra.conditions.some((c) => c.id === choice.needsCondition)) return { can: false, why: 'needsCondition' };
  // A thing found for a quest (quests.json items): she has it once its flag is set.
  if (choice.needsFlag && !state.story.flags.includes(choice.needsFlag)) return { can: false, why: 'needsFlag' };
  if (choice.needsVerse && !knowsVerse(state, choice.needsVerse)) return { can: false, why: 'needsVerse' };
  if (choice.needsObsession && !hasObsession(state, choice.needsObsession)) return { can: false, why: 'needsObsession' };
  const { resources } = state;
  if (resources.muck < choice.cost.muck || resources.moisture < choice.cost.moisture || resources.bones < choice.cost.bones) return { can: false, why: 'cost' };
  return { can: true };
}

/** A choice anyone can take: nothing needed, nothing paid. */
function isFreeChoice(c: EventChoiceRules): boolean {
  return !c.needsHead && !c.needsCondition && !c.needsFlag && !c.needsVerse && !c.needsObsession && !(c.needsHeads ?? 0) && c.cost.muck === 0 && c.cost.moisture === 0 && c.cost.bones === 0;
}

/** An outcome with its ranges rolled into plain numbers. */
function rollOutcome(state: RunState, o: EventOutcome): EventOutcome {
  const ranges = o.ranges;
  if (!ranges || Object.keys(ranges).length === 0) return o;
  return withRng(state.story, (rng) => {
    const roll = (field: RolledField, fixed: number) => {
      const range = ranges[field];
      return range ? rng.int(range[0], range[1]) : fixed;
    };
    return {
      ...o,
      loot: { muck: roll('muck', o.loot.muck), moisture: roll('moisture', o.loot.moisture), bones: roll('bones', o.loot.bones) },
      alert: roll('alert', o.alert),
      bodyHp: roll('bodyHp', o.bodyHp),
      headsHp: roll('headsHp', o.headsHp),
      ranges: {},
    };
  });
}

/**
 * Picks a choice of the event's open scene: pays its cost, rolls a gamble and the outcome's ranges, and applies what
 * comes of it. If the outcome goes on (`then`), the next scene opens; otherwise the event ends with this result.
 */
export function chooseEventOption(state: RunState, rules: RunRules, index: number): RunEvent[] {
  const pending = state.pendingEvent;
  const event = pendingEventRules(state, rules);
  const stage = currentEventStage(state, rules);
  if (!pending || !event || !stage || !canChooseEventOption(state, rules, index).can) return [];
  const choice = stage.choices[index]!;
  for (const kind of ['muck', 'moisture', 'bones'] as const) state.resources[kind] -= choice.cost[kind];
  const success = choice.chance === null || choice.failure === null || withRng(state.story, (rng) => rng.chance(choice.chance!));
  const outcome = rollOutcome(state, success ? choice.success : choice.failure!);
  const events: RunEvent[] = [];
  const listener = choice.needsHead ? state.hydra.heads.find((h) => h.classId === choice.needsHead && h.hp > 0)?.id : choice.needsObsession ? state.hydra.obsessions?.find((o) => o.id === choice.needsObsession)?.headId : undefined;
  applyOutcome(state, rules, outcome, pending.at, events, listener);
  events.unshift({ type: 'eventResolved', at: pending.at, eventId: event.id, choice: index, success });
  if (outcome.then && outcome.then.choices.length > 0) {
    pending.path.push({ choice: index, success });
    pending.previous = outcome;
    pending.shown = drawShown(state, outcome.then);
    (pending.locks ??= []).push(lockedShown(state, rules));
    syncQuests(state, rules, events);
    return events;
  }
  pending.result = { text: outcome.text, choice: index, success, outcome };
  // Finding something of the song's (talents.json discoveryEvents) gives Resonance.
  noteDiscovery(state, rules, event.id, events);
  checkProphecy(state, rules, events);
  const object = tileHere(state, pending.at)?.object;
  if (object?.kind === 'event' || object?.kind === 'curio') {
    // Something left to come back for keeps the site (Piotr, 2026-12-30): walked away without anything happening, or
    // a choice was locked (a head, nine heads, a cost). It stays on the map, unfinished, and offers that again.
    // In a later scene she comes back to that scene: the choices that led there are not paid or given twice.
    const depth = pending.path.length;
    const walkedAway = isEmptyOutcome(choice.success) && (choice.failure === null || isEmptyOutcome(choice.failure));
    let at = -1;
    let waiting: number[] = [];
    for (let d = depth; d >= 0 && at < 0; d--) {
      const locked = (pending.locks?.[d] ?? []).filter((i) => !(d === depth && i === index));
      if (locked.length > 0) [at, waiting] = [d, locked];
    }
    delete object.waiting;
    delete object.waitingPath;
    if (walkedAway) {
      if (depth > 0) object.waitingPath = pending.path.map((s) => ({ ...s }));
    } else if (at >= 0) {
      object.waiting = waiting;
      if (at > 0) object.waitingPath = pending.path.slice(0, at).map((s) => ({ ...s }));
    }
    object.done = !walkedAway && at < 0;
  }
  // A quest chain may have moved (quests.json): told, and the sites it wants now put on the maps.
  syncQuests(state, rules, events);
  return events;
}

/**
 * An outcome that changes nothing: the hydra walks away. Choosing it leaves the site as it was, to come back to.
 */
export function isEmptyOutcome(o: EventOutcome): boolean {
  const l = o.loot;
  return (
    l.muck === 0 && l.moisture === 0 && l.bones === 0 && o.alert === 0 && o.bodyHp === 0 && o.headsHp === 0 && o.condition === null && o.reveal === 0 &&
    o.battle === null && o.setFlags.length === 0 && o.dialogue === null && o.newHead === null && !o.bore && !o.shaft && o.mutation === null &&
    (o.fraying ?? 0) === 0 && (o.relic ?? null) === null && (o.then ?? null) === null && (o.lead ?? null) === null && Object.keys(o.ranges ?? {}).length === 0 && !hasOtherEffects(o)
  );
}

/** Outcome fields added later than isEmptyOutcome knows (mercy, prophecy...): any of them counts as something happening. */
function hasOtherEffects(o: EventOutcome): boolean {
  const known = new Set(['text', 'loot', 'alert', 'bodyHp', 'headsHp', 'condition', 'reveal', 'battle', 'setFlags', 'dialogue', 'newHead', 'bore', 'shaft', 'mutation', 'fraying', 'relic', 'ranges', 'then', 'lead']);
  return Object.entries(o).some(([k, v]) => !known.has(k) && v !== null && v !== undefined && v !== false && v !== 0 && !(Array.isArray(v) && v.length === 0));
}

/** Closes the event's panel (after its choice). A battle it started waits on the map. */
export function closeEvent(state: RunState): void {
  if (state.pendingEvent?.result) state.pendingEvent = null;
}

/**
 * A lead: an event site with `eventId` on a free hex of this layer, `distance` hexes from the hydra (one she doesn't
 * know yet if there is one), marked as known so it shows on the map. Null when no hex fits.
 */
export function placeLead(state: RunState, rules: RunRules, eventId: string, distance: readonly [number, number]): Hex | null {
  const map = mapOf(state);
  const visibility = visibilityOf(state);
  const from = state.hydra.position;
  const taken = new Set(state.order.units.filter((u) => u.layer === state.hydra.layer).map((u) => hexKey(u.at)));
  const free: Hex[] = [];
  for (const tile of map.tiles.values()) {
    const d = hexDistance(from, tile.hex);
    if (d < distance[0] || d > distance[1] || tile.object !== null || tile.ring === 0) continue;
    if (rules.terrain[tile.terrain].moveCost === null || taken.has(hexKey(tile.hex))) continue;
    free.push(tile.hex);
  }
  if (free.length === 0) return null;
  const unknown = free.filter((h) => !visibility.has(hexKey(h)));
  const at = withRng(state.story, (rng) => rng.pick(unknown.length > 0 ? unknown : free));
  map.tiles.get(hexKey(at))!.object = { kind: 'event', eventId, done: false };
  if (!visibility.has(hexKey(at))) visibility.set(hexKey(at), 'remembered');
  return at;
}

/**
 * The nearest other site of `eventId` still waiting on this map (not the one at `at`) becomes known, so it shows on
 * the map like a lead. Null when there is none.
 */
export function pointToNearest(state: RunState, eventId: string, at: Hex): Hex | null {
  let nearest: Hex | null = null;
  for (const tile of mapOf(state).tiles.values()) {
    const o = tile.object;
    if (o?.kind !== 'event' || o.eventId !== eventId || o.done || hexEquals(tile.hex, at)) continue;
    if (nearest === null || hexDistance(at, tile.hex) < hexDistance(at, nearest)) nearest = tile.hex;
  }
  if (nearest) {
    const visibility = visibilityOf(state);
    if (!visibility.has(hexKey(nearest))) visibility.set(hexKey(nearest), 'remembered');
  }
  return nearest;
}

function applyOutcome(state: RunState, rules: RunRules, o: EventOutcome, at: Hex, events: RunEvent[], listener?: string): void {
  const { hydra, resources } = state;
  for (const kind of ['muck', 'moisture', 'bones'] as const) resources[kind] = Math.max(0, resources[kind] + (kind === 'bones' ? bonesGained(state, rules, o.loot.bones) : o.loot[kind]));
  if (o.alert !== 0) raiseAlert(state, o.alert, rules);
  if (o.bodyHp !== 0) hydra.bodyHp = Math.max(1, Math.min(hydra.bodyMaxHp, hydra.bodyHp + o.bodyHp));
  if (o.headsHp !== 0) for (const head of hydra.heads) head.hp = Math.max(1, Math.min(head.maxHp, head.hp + o.headsHp));
  if (o.condition) {
    startCondition(state, o.condition.id, o.condition.turns, rules, events);
    // A place of silence: the heads, with nothing else to hear, hear each other (dialogues.json trigger silence).
    if (rules.conditions[o.condition.id]?.silence) storyMoment(state, rules, 'silence', {}, events);
  }
  if (o.reveal > 0) {
    const visibility = visibilityOf(state);
    for (const h of hexesInRange(hydra.position, o.reveal)) {
      const key = hexKey(h);
      if (mapOf(state).tiles.has(key) && !visibility.has(key)) visibility.set(key, 'remembered');
    }
  }
  setFlags(state, o.setFlags);
  if (o.newHead) growHeads(state, rules, 1, o.newHead);
  if (o.mutation) gainMutation(state, o.mutation, rules, events);
  // The song in the heads, and relics (GAME_DESIGN.md §10.1, §10.2). A head the choice needed is the one who listened.
  if (o.fraying) fray(state, rules, o.fraying, events, { headId: listener });
  if (o.easeObsession) easeObsession(state, events);
  if (o.relic) withRng(state.story, (rng) => findRelic(state, rules, o.relic!, rng, events));
  if (o.lead) {
    const placed = placeLead(state, rules, o.lead.eventId, o.lead.distance);
    events.push(placed ? { type: 'leadPlaced', at: placed, eventId: o.lead.eventId } : { type: 'leadLost', eventId: o.lead.eventId });
  }
  if (o.pointTo) {
    const found = pointToNearest(state, o.pointTo, at);
    events.push(found ? { type: 'leadPlaced', at: found, eventId: o.pointTo } : { type: 'leadLost', eventId: o.pointTo });
  }
  if (o.bore) {
    const tunnel = withRng(state.story, (rng) => boreTunnel(state, rules, at, rng));
    events.push(tunnel ? { type: 'tunnelBored', at: tunnel.at, path: tunnel.path } : { type: 'boreFailed' });
  }
  if (o.wakeSource) wakeSource(state, at, rules, events);
  if (o.raid) raidSettlement(state, at, o.raid, rules, events);
  // What the races remember (deeds.json races, GAME_DESIGN.md §10.3): a step reached sets its flags and says its line.
  for (const [deed, race] of [['harm', o.harm], ['mercy', o.mercy]] as const) {
    if (!race) continue;
    for (const step of countDeed(state, rules, race, deed)) {
      setFlags(state, step.setFlags);
      if (step.dialogue) storyDialogue(state, rules, step.dialogue, events);
    }
  }
  if (o.shaft) {
    const shaft = openShaft(state, rules, at);
    if (shaft) events.push({ type: 'shaftOpened', at: shaft });
  }
  if (o.battle) {
    state.pendingBattle = { at, layer: state.hydra.layer, groupId: o.battle };
    const fresh = meetEnemies(state, rules.encounterGroupMembers[o.battle] ?? []);
    storyMoment(state, rules, 'enemyAhead', { newEnemyTypes: fresh }, events);
  }
  if (o.dialogue) storyDialogue(state, rules, o.dialogue, events);
}

export function setFlags(state: RunState, flags: readonly string[]): void {
  for (const flag of flags) if (!state.story.flags.includes(flag)) state.story.flags.push(flag);
}

// ---------------------------------------------------------------- sealed thresholds (a step of a mini quest)

export type SealedWayCheck = { can: true } | { can: false; why: 'missing' | 'notSealed' };

/** Can the sealed threshold whose panel is open be opened its way number `way` (is that way's flag set)? */
export function canOpenSealed(state: RunState, rules: RunRules, way: number): SealedWayCheck {
  const tile = pendingThreshold(state);
  const sealed = tile?.object.state === 'closed' ? rules.thresholds[tile.object.thresholdId]?.sealed : null;
  const flag = sealed?.ways[way]?.flag;
  if (!flag) return { can: false, why: 'notSealed' };
  return state.story.flags.includes(flag) ? { can: true } : { can: false, why: 'missing' };
}

/** Opens the sealed threshold whose panel is open, its way number `way`: it sets its flags and says its dialogue. */
export function openSealed(state: RunState, rules: RunRules, way: number): RunEvent[] {
  const tile = pendingThreshold(state);
  if (!tile || !canOpenSealed(state, rules, way).can) return [];
  const sealed = rules.thresholds[tile.object.thresholdId]!.sealed!;
  const events: RunEvent[] = [];
  openThreshold(tile);
  events.push({ type: 'thresholdOpened', at: tile.hex, thresholdId: tile.object.thresholdId });
  state.pendingPlace = null;
  look(state, rules);
  setFlags(state, sealed.setFlags);
  if (sealed.dialogue) storyDialogue(state, rules, sealed.dialogue, events);
  syncQuests(state, rules, events);
  return events;
}
