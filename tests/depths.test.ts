// The depth levels (GAME_DESIGN.md §5.1, depths.json): each deeper level is its own map, made when the hydra first
// goes down; stairs lead down (sealed until a Great Burning is survived) and back up.
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { runRulesFrom } from '../src/data/runRules';
import { readRun, writeRun } from '../src/save/format';
import { hexEquals, hexKey } from '../src/sim/hex';
import type { Hex } from '../src/sim/hex';
import { floodFill, isKeyless } from '../src/sim/map/rules';
import type { HexMap } from '../src/sim/map';
import { canUseStairs, createRun, levelOf, lowestLevel, makeLevel, useStairs } from '../src/sim/turn';
import type { RunState } from '../src/sim/turn';

const data = loadGameData();
const rules = runRulesFrom(data);

function stairs(map: HexMap, down: boolean): Hex[] {
  return [...map.tiles.values()].filter((t) => t.object?.kind === 'stairs' && t.object.down === down).map((t) => t.hex);
}

/** Puts the hydra on the stairs down of the level she is on, with movement to spare. */
function onStairsDown(state: RunState): void {
  state.hydra.position = stairs(levelOf(state).map, true)[0]!;
  state.hydra.movementLeft = state.hydra.movementPerTurn;
  state.pendingPlace = state.hydra.position;
}

describe('the depth levels', () => {
  it('level -1 has one stairs down, in the ring depths.json names, reachable without keys', () => {
    for (let seed = 0; seed < 20; seed++) {
      const { map } = createRun(seed, rules);
      const down = stairs(map, true);
      expect(down).toHaveLength(1);
      expect(map.tiles.get(hexKey(down[0]!))!.ring).toBe(rules.depths.stairsDownRing);
      expect(floodFill(map.tiles, map.lair, rules.terrain, isKeyless).has(hexKey(down[0]!))).toBe(true);
    }
  });

  it('every deeper level has stairs up where she lands, stairs down but on the last, no Passages, and is the same for the same seed', () => {
    for (let seed = 0; seed < 12; seed++) {
      const state = createRun(seed, rules);
      for (let level = 2; level <= lowestLevel(rules); level++) {
        const { map } = makeLevel(state, level, rules);
        state.depths.levels[String(level)] = { map, visibility: new Map(), echoes: [], draughtsFelt: [], hotUntil: {} };
        expect(stairs(map, false)).toEqual([map.lair]);
        const down = stairs(map, true);
        expect(down).toHaveLength(level < lowestLevel(rules) ? 1 : 0);
        if (down[0]) expect(floodFill(map.tiles, map.lair, rules.terrain, isKeyless).has(hexKey(down[0]))).toBe(true);
        expect([...map.tiles.values()].some((t) => t.object?.kind === 'passage')).toBe(false);
      }
      const again = makeLevel(createRun(seed, rules), 3, rules).map;
      expect([...again.tiles.values()].map((t) => t.biome)).toEqual([...makeLevel(createRun(seed, rules), 3, rules).map.tiles.values()].map((t) => t.biome));
    }
  });

  it('a level has the biomes depths.json gives it, the shared ones too (Fungal Deeps and Salt Mines on -2)', () => {
    const biomes = new Set([...makeLevel(createRun(7, rules), 2, rules).map.tiles.values()].map((t) => t.biome));
    for (const id of ['discordantWorkings', 'fungalDeeps', 'saltMines']) expect(biomes.has(id)).toBe(true);
    expect(biomes.has('lairSwamp')).toBe(false);
  });

  it('no place stands on two levels of one run', () => {
    const state = createRun(11, rules);
    const placesOf = (map: HexMap) => [...map.tiles.values()].flatMap((t) => (t.object?.kind === 'place' ? [t.object.placeId] : []));
    const level2 = makeLevel(state, 2, rules);
    const both = placesOf(state.map).filter((id) => placesOf(level2.map).includes(id));
    expect(both).toEqual([]);
  });

  it('the stairs down to -2 stay sealed until a Great Burning is survived; then she goes down, and back up', () => {
    const state = createRun(21, rules);
    onStairsDown(state);
    expect(canUseStairs(state, rules)).toEqual({ can: false, why: 'sealed' });
    expect(useStairs(state, rules)).toEqual([]);

    state.order.act = 2;
    const top = state.hydra.position;
    expect(canUseStairs(state, rules)).toEqual({ can: true });
    const events = useStairs(state, rules);
    expect(events[0]).toMatchObject({ type: 'climbed', layer: 'deep', level: 2, down: true });
    expect(state.hydra.layer).toBe('deep');
    expect(state.depths.level).toBe(2);
    const level2 = levelOf(state);
    expect(hexEquals(state.hydra.position, level2.map.lair)).toBe(true);
    expect(level2.visibility.size).toBeGreaterThan(0);
    expect(state.hydra.movementLeft).toBe(state.hydra.movementPerTurn - rules.depths.stairsMovement);

    // Back up: she comes out on the stairs down of -1; the level below is kept as it was.
    state.hydra.movementLeft = state.hydra.movementPerTurn;
    expect(useStairs(state, rules)[0]).toMatchObject({ type: 'climbed', layer: 'underground', level: 1, down: false });
    expect(hexEquals(state.hydra.position, top)).toBe(true);
    expect(state.depths.levels['2']).toBe(level2);
    expect(state.depths.deepest).toBe(2);
  });

  it('a run on a deeper level is saved and comes back the same', () => {
    const state = createRun(33, rules);
    state.order.act = 2;
    onStairsDown(state);
    useStairs(state, rules);
    const loaded = readRun(writeRun({ lineage: 1, generation: 1, state }));
    expect(loaded).not.toBeNull();
    expect(loaded!.state).toEqual(state);
    expect(levelOf(loaded!.state).map.tiles).toBeInstanceOf(Map);
  });
});
