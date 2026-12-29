// Wait and Meditate (balance.json stillness, stillness.ts) and the test-only jump between depth levels.
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { runRulesFrom } from '../src/data/runRules';
import { hexEquals, hexKey } from '../src/sim/hex';
import {
  canMeditate,
  canWait,
  createRun,
  depthNow,
  hiddenUnlessWithin,
  jumpToLevelForTest,
  levelOf,
  meditate,
  moveHydra,
  reachableHexes,
  waitTurn,
} from '../src/sim/turn';
import type { RunState } from '../src/sim/turn';

const data = loadGameData();
const rules = runRulesFrom(data);

/** A run with the hydra one step out of her lair, with a full turn ahead. */
function awayFromLair(seed = 7): RunState {
  const state = createRun(seed, rules);
  const step = [...reachableHexes(state, rules).values()].find((r) => r.path.length >= 1)!;
  moveHydra(state, step.path[step.path.length - 1]!, rules);
  state.pendingPlace = null;
  state.pendingEvent = null;
  state.hydra.movementLeft = state.hydra.movementPerTurn;
  return state;
}

describe('Wait', () => {
  it('hides her until she moves, and ends the turn', () => {
    const state = awayFromLair();
    const turn = state.turn;
    expect(canWait(state, rules).can).toBe(true);
    const events = waitTurn(state, rules);
    expect(events.some((e) => e.type === 'waited')).toBe(true);
    expect(state.turn).toBe(turn + 1);
    expect(state.hydra.conditions.some((c) => c.id === 'lurking')).toBe(true);
    expect(hiddenUnlessWithin(state, rules)).toBe(1);
    const next = [...reachableHexes(state, rules).values()].find((r) => r.path.length >= 1)!;
    moveHydra(state, next.path[next.path.length - 1]!, rules);
    expect(state.hydra.conditions.some((c) => c.id === 'lurking')).toBe(false);
  });

  it('is only for a hydra that has not moved this turn', () => {
    const state = awayFromLair();
    state.hydra.movementLeft -= 1;
    expect(canWait(state, rules)).toEqual({ can: false, why: 'moved' });
    expect(waitTurn(state, rules)).toEqual([]);
  });
});

describe('Meditate', () => {
  it('makes the Serpent speak, heals more than a plain turn, and then waits its cooldown', () => {
    const still = awayFromLair();
    still.hydra.bodyHp = 50;
    expect(canMeditate(still, rules).can).toBe(true);
    const events = meditate(still, rules);
    const said = events.find((e) => e.type === 'meditated');
    expect(said).toEqual({ type: 'meditated', heard: true });
    expect(events.some((e) => e.type === 'dialogueQueued')).toBe(true);
    // A plain End Turn heals once; meditating heals extraHealingTurns more.
    expect(still.hydra.bodyHp).toBe(50 + still.hydra.regeneration * (1 + rules.stillness.meditate.extraHealingTurns));
    still.hydra.movementLeft = still.hydra.movementPerTurn;
    still.story.dialogues = [];
    const check = canMeditate(still, rules);
    expect(check.can).toBe(false);
    if (!check.can) expect(check.why).toBe('notYet');
  });

  it('is not for the lair, where End Turn rests', () => {
    const state = createRun(3, rules);
    expect(hexEquals(state.hydra.position, state.map.lair)).toBe(true);
    expect(canMeditate(state, rules)).toEqual({ can: false, why: 'inLair' });
  });
});

describe('the test jump between depth levels', () => {
  it('goes down to any level and back up to the lair', () => {
    const state = createRun(11, rules);
    const down = jumpToLevelForTest(state, 4, rules);
    expect(down).toHaveLength(1);
    expect(depthNow(state)).toBe(4);
    expect(state.hydra.layer).toBe('deep');
    expect(Object.keys(state.depths.levels).sort()).toEqual(['2', '3', '4']);
    // She lands on the stairs up, which lean on the rock near the level's landing.
    const up = [...levelOf(state).map.tiles.values()].find((t) => t.object?.kind === 'stairs' && !t.object.down)!;
    expect(hexKey(state.hydra.position)).toBe(hexKey(up.hex));
    jumpToLevelForTest(state, 1, rules);
    expect(depthNow(state)).toBe(1);
    expect(state.hydra.layer).toBe('underground');
    expect(hexEquals(state.hydra.position, state.map.lair)).toBe(true);
  });

  it('level 0 is the surface: she comes up on the first Passage, and can go back down', () => {
    const state = createRun(11, rules);
    jumpToLevelForTest(state, 3, rules);
    const up = jumpToLevelForTest(state, 0, rules);
    expect(up).toEqual([expect.objectContaining({ type: 'climbed', layer: 'surface', level: 0 })]);
    expect(state.hydra.layer).toBe('surface');
    expect(hexEquals(state.hydra.position, state.surface.map.passages[0]!)).toBe(true);
    expect(state.surface.nextPatrolTurn).not.toBeNull();
    jumpToLevelForTest(state, 2, rules);
    expect(state.hydra.layer).toBe('deep');
    expect(depthNow(state)).toBe(2);
  });
});
