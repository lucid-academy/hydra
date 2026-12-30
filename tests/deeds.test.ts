// Raids on the surface's settlements and the memory of the races (GAME_DESIGN.md §5.6, §10.3, Piotr's pick of
// 2026-12-30): a village opens its raid, a raid leaves a ruin for good and calms the song, a drowned one keeps mist,
// camps stay shut, deeds counted per race set flags at their steps, and a hydra gets a byname in the Book of Lineages.

import { describe, expect, it } from 'vitest';
import { hex, hexDistance, hexKey, hexesInRange } from '../src/sim/hex';
import { entriesFor, subjectKeys } from '../src/sim/codex';
import { codexBook } from '../src/ui/codexEntries';
import type { Hex } from '../src/sim/hex';
import { CAMP } from '../src/sim/map';
import type { SurfaceMap, Tile } from '../src/sim/map';
import { bynameOf, chooseEventOption, fray, frayingNow, closeEvent, countDeed, currentEventStage, interestOf, moveHydra, pendingEventRules, reachableHexes } from '../src/sim/turn';
import type { RunState } from '../src/sim/turn';
import { loadGameData } from '../src/data';
import { flatMap, rules as allRules, runOn } from './runHelpers';
import { raidEventFor, raidSettlement } from '../src/sim/turn';
import type { RunEvent } from '../src/sim/turn';

// Most tests here want the plain raid every time: the variants (a raid in steps, a guarded village) are tested on their own.
const rules = {
  ...allRules,
  deeds: { ...allRules.deeds, raids: { ...allRules.deeds.raids, settlements: Object.fromEntries(Object.entries(allRules.deeds.raids.settlements).map(([k, v]) => [k, { ...v, variants: [] }])) } },
};

const data = loadGameData();

const PASSAGE = hex(0, 0);
const VILLAGE = hex(2, 0);
const CAMP_AT = hex(0, 2);

function fieldSurface(): SurfaceMap {
  const tiles = new Map<string, Tile>();
  for (const h of hexesInRange(hex(0, 0), 5)) tiles.set(hexKey(h), { hex: h, biome: 'surface', ring: 0, region: 'surface', terrain: 'field', object: null });
  tiles.get(hexKey(PASSAGE))!.object = { kind: 'passage' };
  tiles.get(hexKey(VILLAGE))!.object = { kind: 'settlement', settlementId: 'village' };
  tiles.get(hexKey(CAMP_AT))!.object = { kind: 'settlement', settlementId: CAMP };
  tiles.get('-5,0')!.object = { kind: 'castle' };
  return { radius: 5, tiles, castle: hex(-5, 0), passages: [PASSAGE], camps: [CAMP_AT], shrines: [] };
}

function upThere(): RunState {
  const state = runOn(flatMap(5, (tiles) => (tiles.get(hexKey(PASSAGE))!.object = { kind: 'passage' })), 12);
  state.order.nextPatrolTurn = 999;
  state.hydra.position = PASSAGE;
  state.hydra.layer = 'surface';
  const surface = fieldSurface();
  // Mist everywhere, so walking is cheap and nothing here is about the mist.
  const lasting: Record<string, string> = {};
  for (const key of surface.tiles.keys()) lasting[key] = 'passage';
  state.surface = { ...state.surface, map: surface, visibility: new Map(), mist: {}, lastingMist: lasting, exposed: false, windy: false, relights: {}, nextPatrolTurn: 999 };
  for (const key of surface.tiles.keys()) state.surface.visibility.set(key, 'remembered');
  state.resources = { muck: 0, moisture: 20, bones: 0 };
  return state;
}

const settlementAt = (state: RunState, h: Hex) => state.surface.map.tiles.get(hexKey(h))!.object as Extract<Tile['object'], { kind: 'settlement' }>;
const choiceIndex = (state: RunState, text: string) => currentEventStage(state, rules)!.choices.findIndex((c) => c.text === text);

describe('raids on the surface', () => {
  it('stepping onto a village opens its raid; camps stay shut', () => {
    const state = upThere();
    expect(reachableHexes(state, rules).has(hexKey(CAMP_AT))).toBe(false);
    expect(interestOf(settlementAt(state, VILLAGE), rules)).toBe('open');
    moveHydra(state, VILLAGE, rules);
    expect(state.pendingEvent?.eventId).toBe('raidVillage');
  });

  it('trampling leaves a ruin for good, calms the song and is remembered by the villagers', () => {
    const state = upThere();
    fray(state, rules, 6, [], { quiet: true });
    const before = frayingNow(state);
    moveHydra(state, VILLAGE, rules);
    chooseEventOption(state, rules, choiceIndex(state, 'Trample it.'));
    closeEvent(state);
    expect(settlementAt(state, VILLAGE).raided).toBe('trampled');
    expect(frayingNow(state)).toBeLessThan(before);
    expect(state.story.deeds?.villagers?.harm).toBe(1);
    expect(interestOf(settlementAt(state, VILLAGE), rules)).toBe(null);
    // A ruin opens nothing more, and she can walk through it.
    state.hydra.position = PASSAGE;
    state.hydra.movementLeft = 12;
    moveHydra(state, VILLAGE, rules);
    expect(state.pendingEvent).toBe(null);
  });

  it('a drowned village keeps mist that never fades round it', () => {
    const state = upThere();
    state.surface.lastingMist = { [hexKey(PASSAGE)]: 'passage' };
    for (const h of hexesInRange(PASSAGE, 1)) state.surface.mist[hexKey(h)] = 5;
    state.surface.mist[hexKey(hex(1, 0))] = 5;
    state.hydra.position = hex(1, 0);
    moveHydra(state, VILLAGE, rules);
    chooseEventOption(state, rules, choiceIndex(state, 'Drown it.'));
    expect(settlementAt(state, VILLAGE).raided).toBe('drowned');
    for (const h of hexesInRange(VILLAGE, rules.deeds.raids.drownedMistRadius)) expect(state.surface.lastingMist[hexKey(h)]).toBeDefined();
  });

  it('after a raid the Order sends a patrol from its nearest home to the place', () => {
    const state = upThere();
    moveHydra(state, VILLAGE, rules);
    const before = state.order.units.length;
    chooseEventOption(state, rules, choiceIndex(state, 'Trample it.'));
    const sent = state.order.units.slice(before);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.kind).toBe('patrol');
    expect(sent[0]!.layer).toBe('surface');
    expect(sent[0]!.goal).toEqual(VILLAGE);
    // From the camp (2 hexes away), not the castle (7 away).
    expect(hexDistance(sent[0]!.at, CAMP_AT)).toBeLessThanOrEqual(1);
  });

  it('a raided village is looked at as its ruin', () => {
    const state = upThere();
    moveHydra(state, VILLAGE, rules);
    chooseEventOption(state, rules, choiceIndex(state, 'Trample it.'));
    const book = codexBook(data);
    const [main] = entriesFor(subjectKeys(state.surface.map.tiles.get(hexKey(VILLAGE))!), book.byKey);
    expect(main?.id).toBe('raided.village.trampled');
    expect(main?.name).toBe(rules.deeds.raids.ruins.village!.trampled!.name);
  });

  it('once the villages dread her, a raid finds the village empty', () => {
    const state = upThere();
    state.story.flags.push('villagesInDread');
    moveHydra(state, VILLAGE, rules);
    expect(state.pendingEvent?.eventId).toBe('raidEmptyVillage');
  });
});

describe('raids with action (GAME_DESIGN.md §5.6, Piotr 2026-12-30)', () => {
  it('not every raid is the same: a variant comes up by its chance', () => {
    const state = upThere();
    const village = settlementAt(state, VILLAGE);
    expect(raidEventFor(state, village, allRules, () => 0)).toBe(allRules.deeds.raids.settlements.village!.variants[0]!.eventId);
    expect(raidEventFor(state, village, allRules, () => 0.99)).toBe('raidVillage');
  });

  it('a guarded village starts with a battle, and falls', () => {
    const state = upThere();
    state.surface.map.tiles.get(hexKey(VILLAGE))!.object = { kind: 'settlement', settlementId: 'village' };
    const at = VILLAGE;
    moveHydra(state, at, rules);
    state.pendingEvent = { ...state.pendingEvent!, eventId: 'raidVillageWatch' };
    chooseEventOption(state, rules, choiceIndex(state, 'Go through them.'));
    closeEvent(state);
    expect(settlementAt(state, VILLAGE).raided).toBe('trampled');
    expect(state.pendingBattle?.groupId).toBe('villageWatch');
  });

  it('a raid in steps: where to start, then what finishes it', () => {
    const state = upThere();
    moveHydra(state, VILLAGE, rules);
    state.pendingEvent = { ...state.pendingEvent!, eventId: 'raidVillageBlows' };
    chooseEventOption(state, rules, choiceIndex(state, 'Start with the granary.'));
    expect(settlementAt(state, VILLAGE).raided).toBeUndefined();
    chooseEventOption(state, rules, choiceIndex(state, 'Bring the body down on what is left.'));
    expect(settlementAt(state, VILLAGE).raided).toBe('trampled');
  });

  it('a rampage: a second raid in the same turn gives more and burns the fields round it', () => {
    const state = upThere();
    const other = hex(-2, 2);
    state.surface.map.tiles.get(hexKey(other))!.object = { kind: 'settlement', settlementId: 'mill' };
    const events: RunEvent[] = [];
    raidSettlement(state, VILLAGE, 'trampled', allRules, events);
    expect(events.some((e) => e.type === 'raidStreak')).toBe(false);
    const before = { ...state.resources };
    const moves = state.hydra.movementLeft;
    raidSettlement(state, other, 'trampled', allRules, events);
    const streak = allRules.deeds.raids.streak;
    expect(state.resources.bones).toBe(before.bones + streak.bones);
    expect(state.hydra.movementLeft).toBe(moves + streak.movementBack);
    expect(settlementAt(state, other).scorched).toBe(true);
    // The next turn starts a new streak.
    state.turn += streak.withinTurns + 1;
    expect(state.story.raidStreak?.count).toBe(2);
  });
});

describe('memory of the races', () => {
  it('a step sets its flags when the count reaches it, once', () => {
    const state = upThere();
    const step = rules.deeds.races.villagers!.steps.find((s) => s.setFlags.includes('villagesInDread'))!;
    const reached: string[] = [];
    for (let i = 0; i < step.atLeast + 2; i++) for (const s of countDeed(state, rules, 'villagers', 'harm')) reached.push(...s.setFlags);
    expect(reached.filter((f) => f === 'villagesInDread')).toHaveLength(1);
  });

  it('a byname comes from what she did most, if she did it often enough', () => {
    const bynames = { minDeeds: 3, byDeed: [{ race: 'villagers', deed: 'harm' as const, lines: ['the Unhoused'] }, { race: 'hushed', deed: 'mercy' as const, lines: ['the Listener'] }] };
    expect(bynameOf({ villagers: { harm: 2, mercy: 0 } }, bynames, (l) => l[0]!)).toBe(null);
    expect(bynameOf({ villagers: { harm: 4, mercy: 0 }, hushed: { harm: 0, mercy: 5 } }, bynames, (l) => l[0]!)).toBe('the Listener');
    expect(bynameOf(undefined, bynames, (l) => l[0]!)).toBe(null);
  });
});
