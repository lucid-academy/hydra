// Chasms (GAME_DESIGN.md §5.1, song channels; depths.json chasms): carved from rock between chambers, they never change
// where one can walk, only let sight across.
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { runRulesFrom } from '../src/data/runRules';
import { hexDistance, hexKey, hexNeighbors } from '../src/sim/hex';
import { hexesSeenFrom } from '../src/sim/map';
import type { HexMap, Tile } from '../src/sim/map';
import { createRun, makeLevel, sightNow } from '../src/sim/turn';

const data = loadGameData();
const rules = runRulesFrom(data);

const chasmTiles = (map: HexMap): Tile[] => [...map.tiles.values()].filter((t) => t.chasm === true);

describe('chasms', () => {
  it('are carved on every level the data names, more on -4 than on -1', () => {
    let one = 0;
    let four = 0;
    for (let seed = 0; seed < 6; seed++) {
      const state = createRun(seed, rules);
      one += chasmTiles(state.map).length;
      four += chasmTiles(makeLevel(state, 4, rules).map).length;
    }
    expect(one).toBeGreaterThan(0);
    expect(four).toBeGreaterThan(one * 3);
  });

  it('are only plain rock of the rings, touching nothing, away from the middle', () => {
    for (let seed = 0; seed < 6; seed++) {
      const state = createRun(seed, rules);
      for (const map of [state.map, makeLevel(state, 3, rules).map, makeLevel(state, 4, rules).map]) {
        for (const t of chasmTiles(map)) {
          expect(t.terrain).toBe('rock');
          expect(t.object).toBeNull();
          expect(t.region).toBe('ring');
          expect(hexDistance(t.hex, map.lair)).toBeGreaterThanOrEqual(data.depths.chasms.clearOfMiddle);
          for (const n of hexNeighbors(t.hex)) expect(map.tiles.get(hexKey(n))?.object ?? null).toBeNull();
        }
      }
    }
  });

  it('are the same for the same seed', () => {
    const keys = (seed: number) => chasmTiles(makeLevel(createRun(seed, rules), 4, rules).map).map((t) => hexKey(t.hex)).sort();
    expect(keys(11)).toEqual(keys(11));
    expect(keys(11)).not.toEqual(keys(12));
  });

  it('let sight across where rock would block it', () => {
    const state = createRun(3, rules);
    const map = makeLevel(state, 4, rules).map;
    const rim = [...map.tiles.values()].find((t) => t.terrain !== 'rock' && hexNeighbors(t.hex).some((n) => map.tiles.get(hexKey(n))?.chasm))!;
    const seen = hexesSeenFrom(map, rim.hex, 4, rules.terrain);
    for (const t of chasmTiles(map)) delete t.chasm;
    const seenWithout = hexesSeenFrom(map, rim.hex, 4, rules.terrain);
    expect(seen.size).toBeGreaterThan(seenWithout.size);
  });
});

describe('the edge of a chasm', () => {
  it('lets her see further (depths.json chasms rimSight)', () => {
    const state = createRun(3, rules);
    const map = state.map;
    const rim = [...map.tiles.values()].find((t) => t.terrain !== 'rock' && hexNeighbors(t.hex).some((n) => map.tiles.get(hexKey(n))?.chasm))!;
    state.hydra.position = rim.hex;
    const plain = sightNow(state, { ...rules, depths: { ...rules.depths, chasmRimSight: 0 } });
    expect(sightNow(state, rules)).toBe(plain + data.depths.chasms.rimSight);
  });
});
