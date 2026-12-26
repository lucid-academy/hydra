// Cinderkin coming through the walls (GAME_DESIGN.md §5.1 "Otwory po Cinderkin"; sim/turn/breakthroughs.ts):
// an ordinary one leaves a hole that is only scenery, a great one (rare, once a level) a tunnel the hydra can walk.
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { runRulesFrom } from '../src/data/runRules';
import { readRun, writeRun } from '../src/save/format';
import { hexKey } from '../src/sim/hex';
import { breakthroughTurn } from '../src/sim/turn/breakthroughs';
import { createRun, jumpToLevelForTest, levelOf, look } from '../src/sim/turn';
import type { RunEvent, RunRules, RunState } from '../src/sim/turn';

const data = loadGameData();
const base = runRulesFrom(data);

function withChances(small: number, great: number): RunRules {
  return { ...base, depths: { ...base.depths, cinderkinBreakthrough: { ...base.depths.cinderkinBreakthrough, chancePerTurn: small, greatChancePerTurn: great } } };
}

function onLevel(seed: number, level: number, rules: RunRules): RunState {
  const state = createRun(seed, rules);
  jumpToLevelForTest(state, level, rules);
  look(state, rules);
  return state;
}

function turns(state: RunState, rules: RunRules, count: number): RunEvent[] {
  const events: RunEvent[] = [];
  for (let i = 0; i < count; i++) {
    state.turn++;
    breakthroughTurn(state, rules, events);
  }
  return events;
}

const breaks = (events: RunEvent[]) => events.filter((e): e is Extract<RunEvent, { type: 'cinderBreakthrough' }> => e.type === 'cinderBreakthrough');

describe('Cinderkin coming through the walls', () => {
  it('leave small holes that are only scenery: the rock stays rock', () => {
    const rules = withChances(1, 0);
    const state = onLevel(5, 4, rules);
    const made = breaks(turns(state, rules, 6));
    expect(made.length).toBeGreaterThan(0);
    for (const e of made) {
      expect(e.size).toBe('small');
      const tile = levelOf(state).map.tiles.get(hexKey(e.at))!;
      expect(tile.terrain).toBe('rock');
      expect(levelOf(state).holes![hexKey(e.at)]).toBe('small');
    }
  });

  it('a great one melts a tunnel the hydra can walk, joining open ground, once a level', () => {
    const rules = withChances(0, 1);
    const state = onLevel(5, 4, rules);
    const made = breaks(turns(state, rules, 10));
    expect(made).toHaveLength(1);
    const tile = levelOf(state).map.tiles.get(hexKey(made[0]!.at))!;
    expect(tile.terrain).toBe(rules.depths.cinderkinBreakthrough.greatTunnelGround);
    expect(rules.terrain[tile.terrain].moveCost).not.toBeNull();
    expect(levelOf(state).holes![hexKey(made[0]!.at)]).toBe('great');
    expect(levelOf(state).greatCinderkinCame).toBe(true);
  });

  it('only happen where Cinderkin roam, and the same run gives the same holes', () => {
    const rules = withChances(1, 0.3);
    expect(breaks(turns(onLevel(5, 2, rules), rules, 5))).toHaveLength(0);
    expect(breaks(turns(createRun(5, rules), rules, 5))).toHaveLength(0);
    const a = onLevel(9, 5, rules);
    const b = onLevel(9, 5, rules);
    expect(JSON.stringify(breaks(turns(a, rules, 8)))).toBe(JSON.stringify(breaks(turns(b, rules, 8))));
  });

  it('stay on the level after saving and loading', () => {
    const rules = withChances(1, 1);
    const state = onLevel(5, 4, rules);
    turns(state, rules, 3);
    const holes = { ...levelOf(state).holes };
    expect(Object.keys(holes).length).toBeGreaterThan(1);
    const loaded = readRun(writeRun({ lineage: 1, generation: 1, state }))!;
    expect(levelOf(loaded.state).holes).toEqual(holes);
    expect(levelOf(loaded.state).greatCinderkinCame).toBe(true);
  });
});
