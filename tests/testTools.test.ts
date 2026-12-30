// The test panel's commands (sim/turn/testTools.ts) and its notes file (save/testNotes.ts).

import { describe, expect, it } from 'vitest';
import {
  addHeadForTest,
  addResourceForTest,
  calmAlertForTest,
  createRun,
  frayForTest,
  frayingNow,
  healForTest,
  quietForTest,
  removeHeadForTest,
  setUnlimitedMovesForTest,
  talentsOf,
} from '../src/sim/turn';
import type { ShownDialogue, ShownLine } from '../src/sim/turn';
import { readTestNotes, readTestSettings, testNotesFile, testNotesFileName } from '../src/save';
import { rules } from './runHelpers';

const line = (speaker: ShownLine['speaker']): ShownLine => ({ speaker, name: speaker, classId: null, text: '...' });
const dialogue = (...speakers: ShownLine['speaker'][]): ShownDialogue => ({ id: 'x', lines: speakers.map(line), choices: [] });

describe('test panel commands', () => {
  it('adds resources and Resonance, never below zero', () => {
    const state = createRun(7, rules);
    const muck = state.resources.muck;
    addResourceForTest(state, 'muck', 10);
    expect(state.resources.muck).toBe(muck + 10);
    addResourceForTest(state, 'bones', -9999);
    expect(state.resources.bones).toBe(0);
    addResourceForTest(state, 'resonance', 10);
    expect(talentsOf(state).resonance).toBeGreaterThanOrEqual(10);
  });

  it('grows a head of a class up to the limit, and cuts one off but never the last', () => {
    const state = createRun(7, rules);
    const before = state.hydra.heads.length;
    addHeadForTest(state, rules, 'lantern');
    expect(state.hydra.heads.length).toBe(Math.min(before + 1, rules.maxHeads));
    expect(state.hydra.heads.at(-1)?.classId).toBe('lantern');
    while (state.hydra.heads.length < rules.maxHeads) addHeadForTest(state, rules, 'biter');
    expect(addHeadForTest(state, rules, 'biter')).toEqual([]);
    while (state.hydra.heads.length > 1) removeHeadForTest(state, state.hydra.heads[0]!.id);
    expect(removeHeadForTest(state, state.hydra.heads[0]!.id)).toEqual([]);
    expect(state.hydra.heads.length).toBe(1);
  });

  it('raises, lowers and empties the Fraying', () => {
    const state = createRun(7, rules);
    frayForTest(state, rules, 30);
    expect(frayingNow(state)).toBeGreaterThan(0);
    const raised = frayingNow(state);
    frayForTest(state, rules, -10);
    expect(frayingNow(state)).toBeCloseTo(Math.max(0, raised - 10));
    frayForTest(state, rules, null);
    expect(frayingNow(state)).toBe(0);
  });

  it('heals, calms the Order, and gives moves without a limit until turned off', () => {
    const state = createRun(7, rules);
    state.hydra.bodyHp = 1;
    healForTest(state);
    expect(state.hydra.bodyHp).toBe(state.hydra.bodyMaxHp);
    state.alert = 70;
    calmAlertForTest(state, rules);
    expect(state.alert).toBe(rules.alertMin);
    setUnlimitedMovesForTest(state, 40);
    expect(state.hydra.movementLeft).toBe(40);
    setUnlimitedMovesForTest(state, null);
    expect(state.hydra.movementLeft).toBe(state.hydra.movementPerTurn);
  });

  it('keeps quiet the heads or the Serpent, never the Toad or a mother', () => {
    const both = { heads: true, serpent: true };
    expect(quietForTest(dialogue('head', 'head'), { heads: true, serpent: false })).toBe(true);
    expect(quietForTest(dialogue('head', 'head'), { heads: false, serpent: true })).toBe(false);
    expect(quietForTest(dialogue('serpent', 'head'), { heads: true, serpent: false })).toBe(false);
    expect(quietForTest(dialogue('serpent'), { heads: false, serpent: true })).toBe(true);
    expect(quietForTest(dialogue('toad', 'head'), both)).toBe(false);
    expect(quietForTest(dialogue('ancestor', 'serpent'), both)).toBe(false);
  });
});

describe('test panel storage', () => {
  it('reads switches and notes safely', () => {
    expect(readTestSettings(null)).toEqual({ unlimitedMoves: false, quietHeads: false, quietSerpent: false });
    expect(readTestSettings('{broken')).toEqual({ unlimitedMoves: false, quietHeads: false, quietSerpent: false });
    expect(readTestSettings('{"quietHeads":true}').quietHeads).toBe(true);
    expect(readTestNotes('{"format":99,"notes":[1]}')).toEqual([]);
  });

  it('names the file by the local time and says what it holds', () => {
    const made = new Date(2026, 11, 30, 9, 5);
    expect(testNotesFileName(made)).toBe('hydra-notes-2026-12-30-0905.json');
    const file = testNotesFile([], made);
    expect(file).toMatchObject({ game: 'hydra', kind: 'testNotes', notes: [] });
  });
});
