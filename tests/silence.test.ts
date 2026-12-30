// The physics of the song (GAME_DESIGN.md §1, §5.1, §10.1; Piotr 2026-12-30).
// - Places of silence: where the waves of the song cancel, it adds nothing and the Fraying falls; the Serpent says
//   nothing there and meditating gives no Resonance. The first step ends it; each place works once.
// - The song counts: four steps, each a story flag that the codex page The Count shows as a line.

import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { hex, hexKey } from '../src/sim/hex';
import {
  chooseEventOption,
  closeEvent,
  endTurn,
  fray,
  frayingNow,
  liveObsessions,
  meditate,
  moveHydra,
  openEvent,
  serpentOnTheWay,
  silentNow,
  startCondition,
  talentsOf,
} from '../src/sim/turn';
import type { RunEvent, RunRules, RunState } from '../src/sim/turn';
import { codexBook } from '../src/ui/codexEntries';
import { flatMap, rules, runOn } from './runHelpers';

const data = loadGameData();

/** A run on a small flat map, the hydra two steps from the lair (so the end of a turn is not a rest). */
function away(edit: Parameters<typeof flatMap>[1] = () => {}): RunState {
  const state = runOn(flatMap(5, edit));
  state.hydra.position = hex(2, 0);
  return state;
}

/** Rules where the land she stands in fills the bar a little every turn, as the deep levels do. */
const singing: RunRules = { ...rules, madness: { ...rules.madness, perTurnInBiome: { ...rules.madness.perTurnInBiome, lairSwamp: 0.5 } } };

/** Picks the event choice whose text starts so. */
function pick(state: RunState, eventId: string, start: string): number {
  const event = rules.story.events.find((e) => e.id === eventId)!;
  const index = event.choices.findIndex((c) => c.text.startsWith(start));
  expect(index, `${eventId}: "${start}"`).toBeGreaterThanOrEqual(0);
  return index;
}

describe('places of silence', () => {
  it('are two conditions of world.json that end on the first step', () => {
    for (const id of ['stillLine', 'noEcho']) {
      const c = rules.conditions[id]!;
      expect(c.silence, id).toBe(true);
      expect(c.frayingPerTurn, id).toBeLessThan(0);
      expect(c.endsOnMove, id).toBe(true);
    }
    expect(rules.conditions['noEcho']!.frayingPerTurn).toBeLessThan(rules.conditions['stillLine']!.frayingPerTurn);
  });

  it('add no Fraying and lower it each turn while they last, then the song comes back', () => {
    const state = away();
    fray(state, singing, 6, []);
    startCondition(state, 'stillLine', 3, singing, []);
    expect(silentNow(state, singing)).toBe(true);
    const fell: number[] = [];
    for (let i = 0; i < 3; i++) {
      const events = endTurn(state, singing);
      expect(events.some((e) => e.type === 'frayingChanged' && e.amount < 0)).toBe(true);
      fell.push(frayingNow(state));
    }
    expect(fell).toEqual([5, 4, 3]);
    expect(silentNow(state, singing)).toBe(false);
    endTurn(state, singing);
    expect(frayingNow(state)).toBe(3.5);
  });

  it('end with her first step', () => {
    const state = away();
    startCondition(state, 'stillLine', 3, rules, []);
    const events = moveHydra(state, hex(3, 0), rules);
    expect(events).toContainEqual({ type: 'conditionEnded', id: 'stillLine' });
    expect(silentNow(state, rules)).toBe(false);
  });

  it('can still save a hydra Lost in the Song on her last turn', () => {
    const state = away();
    fray(state, rules, rules.madness.max, []);
    const limit = rules.madness.lostTurnsBeforeDeath!;
    state.hydra.lostInSong = limit - 1;
    startCondition(state, 'stillLine', 3, rules, []);
    const events = endTurn(state, rules);
    expect(events.some((e) => e.type === 'hydraDied')).toBe(false);
    expect(events.some((e) => e.type === 'songLoosened')).toBe(true);
    expect(state.hydra.lostInSong).toBeUndefined();
    expect(state.over).toBe(false);
  });

  it('keep the Serpent quiet, and a meditation there only rests: no Resonance, no Serpent', () => {
    const talkative: RunRules = { ...rules, story: { ...rules.story, serpentVoice: { ...rules.story.serpentVoice, chancePerTurn: 1, minTurnsBetween: 0 } } };
    const loud = away();
    loud.story.flags.push('heardSerpent');
    const heard: RunEvent[] = [];
    serpentOnTheWay(loud, talkative, heard);
    expect(heard.some((e) => e.type === 'dialogueQueued')).toBe(true);

    const quiet = away();
    quiet.story.flags.push('heardSerpent');
    startCondition(quiet, 'stillLine', 3, talkative, []);
    const none: RunEvent[] = [];
    serpentOnTheWay(quiet, talkative, none);
    expect(none).toEqual([]);

    const resonance = talentsOf(quiet).resonance;
    const events = meditate(quiet, talkative);
    expect(events.find((e) => e.type === 'meditated')).toEqual({ type: 'meditated', heard: false, silent: true });
    expect(events.some((e) => e.type === 'resonanceGained' || e.type === 'dialogueQueued')).toBe(false);
    expect(talentsOf(quiet).resonance).toBe(resonance);
  });

  it('A Still Line: resting there starts the silence, points to the next line, and is spent; leaving keeps it', () => {
    const state = away((tiles) => {
      tiles.get(hexKey(hex(3, 0)))!.object = { kind: 'event', eventId: 'stillLine', done: false };
      tiles.get(hexKey(hex(-4, 1)))!.object = { kind: 'event', eventId: 'stillLine', done: false };
    });
    state.visibility.delete(hexKey(hex(-4, 1)));
    moveHydra(state, hex(3, 0), rules);
    expect(state.pendingEvent?.eventId).toBe('stillLine');
    chooseEventOption(state, rules, pick(state, 'stillLine', 'Leave it'));
    closeEvent(state);
    const site = () => state.map.tiles.get(hexKey(hex(3, 0)))!.object as { done: boolean };
    expect(site().done).toBe(false);

    moveHydra(state, hex(2, 0), rules);
    moveHydra(state, hex(3, 0), rules);
    expect(state.pendingEvent?.eventId).toBe('stillLine');
    const events = chooseEventOption(state, rules, pick(state, 'stillLine', 'Rest on the line'));
    closeEvent(state);
    expect(silentNow(state, rules)).toBe(true);
    expect(events).toContainEqual({ type: 'leadPlaced', at: hex(-4, 1), eventId: 'stillLine' });
    expect(state.visibility.has(hexKey(hex(-4, 1)))).toBe(true);
    expect(site().done).toBe(true);
    // The heads hear one heart, once for the lineage.
    expect(state.story.seen).toContain('oneHeart');
  });

  it('A Room With No Echo: rest lets the newest obsession go and the bar falls fast', () => {
    const state = away((tiles) => {
      tiles.get(hexKey(hex(3, 0)))!.object = { kind: 'event', eventId: 'roomWithNoEcho', done: false };
    });
    const [first, second] = rules.madness.thresholds;
    fray(state, rules, second!, [], { headId: state.hydra.heads[0]!.id });
    const before = liveObsessions(state.hydra);
    expect(before.length).toBe(2);
    expect(first).toBeLessThan(second!);
    moveHydra(state, hex(3, 0), rules);
    const events = chooseEventOption(state, rules, pick(state, 'roomWithNoEcho', 'Rest in the quiet'));
    closeEvent(state);
    expect(events.some((e) => e.type === 'obsessionEased' && e.obsessionId === before[1]!.id)).toBe(true);
    expect(liveObsessions(state.hydra)).toEqual([before[0]]);
    const bar = frayingNow(state);
    endTurn(state, rules);
    expect(frayingNow(state)).toBe(bar + rules.conditions['noEcho']!.frayingPerTurn);
  });
});

describe('the song counts', () => {
  const steps = ['songCounted', 'songCountedDeep', 'songFromBelow', 'songIsSerpents'];

  it('each of the four steps is a world flag, a line of The Count, and comes from an event anyone can choose', () => {
    const page = codexBook(data).entries.find((e) => e.id === 'theCount')!;
    expect(page).toBeDefined();
    for (const flag of steps) {
      expect(data.flags.flags[flag]?.scope, flag).toBe('world');
      expect(page.lines.some((l) => l.flag === flag), flag).toBe(true);
      // No verse, no obsession, no head, no cost: the steps are never locked behind a puzzle or a talent.
      const open = rules.story.events.some((e) => e.choices.some((c) => c.success.setFlags.includes(flag) && !c.needsVerse && !c.needsObsession && !c.needsHead && !c.needsCondition && !c.cost.muck && !c.cost.moisture && !c.cost.bones));
      expect(open, flag).toBe(true);
    }
  });

  it('puts each step on its level by name, so no life has to be lucky to find it', () => {
    const byName = new Map<string, number[]>();
    const add = (id: string, level: number) => byName.set(id, [...(byName.get(id) ?? []), level]);
    for (const s of rules.depths.levelOneSites) add(s.eventId, 1);
    for (const d of rules.depths.levels) for (const s of d.sites) if (s.chance >= 1) add(s.eventId, d.level);
    expect(byName.get('chalkTally')).toEqual([1]);
    expect(byName.get('drawingFloor')).toEqual([3]);
    expect(byName.get('warmShaft')).toEqual([4]);
    expect(byName.get('notOurs')).toEqual([5]);
    expect(byName.get('stillLine')).toEqual([3, 4, 5, 6]);
    expect(byName.get('roomWithNoEcho')).toEqual([5, 6]);
  });

  it('never says "prime", never writes a number in digits, and names no real person', () => {
    const ids = ['chalkTally', 'regulationFortyOne', 'drawingFloor', 'twoWheels', 'stillLine', 'standingWater', 'openPipes', 'roomWithNoEcho', 'countingGroove', 'countingSquare', 'warmShaft', 'notOurs'];
    // Every "text" and "title" in the event, at any depth (its choices, their outcomes, the scenes after).
    const texts = (o: unknown): string[] =>
      Array.isArray(o) ? o.flatMap(texts) : o && typeof o === 'object' ? Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? (k === 'text' || k === 'title' ? [v] : []) : texts(v))) : [];
    for (const id of ids) {
      const event = data.events.events.find((e) => e.id === id)!;
      const words = texts(event).join(' ');
      expect(words.length, id).toBeGreaterThan(100);
      expect(words, id).not.toMatch(/prime|riemann|ulam|chladni|faraday|kundt|cage/i);
      expect(words, id).not.toMatch(/\d/);
    }
    const page = codexBook(data).entries.find((e) => e.id === 'theCount')!;
    for (const line of page.lines) expect(line.text).not.toMatch(/\d|prime/i);
  });

  it('the felt of the silent room is a relic of the Hushed, found only deep', () => {
    const wedge = data.relics.relics['feltWedge']!;
    expect(wedge.origin).toBe('hushed');
    expect(wedge.fromLevel).toBeGreaterThanOrEqual(5);
    expect(wedge.effects.frayingPercent).toBeLessThan(0);
    expect(rules.story.events.find((e) => e.id === 'roomWithNoEcho')!.choices.some((c) => c.success.relic === 'feltWedge')).toBe(true);
  });
});
