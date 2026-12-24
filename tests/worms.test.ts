// The Cinderkin wandering the deep levels (GAME_DESIGN.md §1, §5.1; depths.json cinderkin): shy on -3, met from -4.
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { runRulesFrom } from '../src/data/runRules';
import { readRun, writeRun } from '../src/save/format';
import { hexDistance, hexKey, hexNeighbors } from '../src/sim/hex';
import { createRun, endTurn, jumpToLevelForTest, levelOf, look, moveHydra, wormsHere, wormsNoticeHydra } from '../src/sim/turn';
import type { RunEvent, RunState } from '../src/sim/turn';

const data = loadGameData();
const rules = runRulesFrom(data);
const cinderkin = rules.depths.cinderkin;

function onLevel(seed: number, level: number): RunState {
  const state = createRun(seed, rules);
  jumpToLevelForTest(state, level, rules);
  return state;
}

const positions = (state: RunState) => wormsHere(state).map((w) => hexKey(w.at)).join(' ');

/** Passes turns without moving (the hydra stays put on her landing). */
function wait(state: RunState, turns: number): RunEvent[] {
  const events: RunEvent[] = [];
  for (let i = 0; i < turns; i++) events.push(...endTurn(state, rules));
  return events;
}

describe('the Cinderkin', () => {
  it('are out on the deep levels the data names, away from the hydra, on free dry ground', () => {
    for (const level of [3, 4, 6]) {
      const state = onLevel(7, level);
      const want = cinderkin.levels.find((l) => l.level === level)!.count;
      expect(wormsHere(state)).toHaveLength(want);
      for (const w of wormsHere(state)) {
        const tile = levelOf(state).map.tiles.get(hexKey(w.at))!;
        expect(tile.object).toBeNull();
        expect(tile.terrain).not.toBe('water');
        expect(hexDistance(w.at, state.hydra.position)).toBeGreaterThanOrEqual(cinderkin.returnAwayFrom);
      }
    }
    expect(wormsHere(onLevel(7, 2))).toHaveLength(0);
    expect(wormsHere(createRun(7, rules))).toHaveLength(0);
  });

  it('crawl a little every turn, never onto objects, and leave a trail', () => {
    const state = onLevel(4, 4);
    const before = wormsHere(state).map((w) => ({ ...w }));
    wait(state, 1);
    for (const w of wormsHere(state)) {
      const was = before.find((b) => b.id === w.id)!;
      expect(hexDistance(w.at, was.at)).toBeLessThanOrEqual(cinderkin.movement);
      expect(levelOf(state).map.tiles.get(hexKey(w.at))!.object).toBeNull();
    }
    wait(state, 5);
    expect(wormsHere(state).some((w) => w.trail.length > 0)).toBe(true);
    for (const w of wormsHere(state)) expect(w.trail.length).toBeLessThanOrEqual(cinderkin.trailLength);
  });

  it('crawl the same way for the same seed and moves', () => {
    const a = onLevel(9, 5);
    const b = onLevel(9, 5);
    wait(a, 6);
    wait(b, 6);
    expect(positions(a)).toBe(positions(b));
  });

  it('on -3 go down into the floor when she comes near, and come up again elsewhere later', () => {
    const state = onLevel(5, 3);
    const worm = wormsHere(state)[0]!;
    const spot = hexNeighbors(worm.at).find((h) => {
      const t = levelOf(state).map.tiles.get(hexKey(h));
      return t && t.object === null && rules.terrain[t.terrain].moveCost !== null;
    })!;
    state.hydra.position = spot;
    const events: RunEvent[] = [];
    wormsNoticeHydra(state, rules, events);
    expect(events.some((e) => e.type === 'wormBurrowed' && e.wormId === worm.id)).toBe(true);
    expect(wormsHere(state).some((w) => w.id === worm.id)).toBe(false);
    const count = wormsHere(state).length;
    const later = wait(state, cinderkin.returnAfterTurns[1]);
    expect(later.some((e) => e.type === 'wormSurfaced')).toBe(true);
    expect(wormsHere(state).length).toBeGreaterThanOrEqual(count);
  });

  it('from -4 on can be met: walking onto one opens its event, and then it goes', () => {
    const state = onLevel(5, 4);
    const worm = wormsHere(state)[0]!;
    const spot = hexNeighbors(worm.at).find((h) => {
      const t = levelOf(state).map.tiles.get(hexKey(h));
      return t && t.object === null && rules.terrain[t.terrain].moveCost === 1 && !wormsHere(state).some((w) => hexKey(w.at) === hexKey(h));
    })!;
    state.hydra.position = spot;
    state.hydra.movementLeft = 5;
    look(state, rules);
    const events = moveHydra(state, worm.at, rules);
    const met = events.find((e) => e.type === 'wormMet');
    expect(met).toBeDefined();
    expect(state.pendingEvent?.eventId).toBe(cinderkin.meetEvents[0]);
    expect(wormsHere(state).some((w) => w.id === worm.id)).toBe(false);
  });

  it('are kept in the saved game', () => {
    const state = onLevel(3, 6);
    wait(state, 2);
    const loaded = readRun(writeRun({ lineage: 1, generation: 1, state } as never))!;
    expect(positions(loaded.state)).toBe(positions(state));
  });
});
