// The depth levels (GAME_DESIGN.md §5.1, depths.json): each deeper level is its own map, made when the hydra first
// goes down; stairs lead down (sealed until a Great Burning is survived) and back up.
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { runRulesFrom } from '../src/data/runRules';
import { readRun, writeRun } from '../src/save/format';
import { hex, hexDistance, hexEquals, hexKey } from '../src/sim/hex';
import type { Hex } from '../src/sim/hex';
import { floodFill, isKeyless } from '../src/sim/map/rules';
import type { HexMap } from '../src/sim/map';
import { canUseStairs, createRun, eventArrived, levelOf, lowestLevel, makeLevel, openShaft, useStairs } from '../src/sim/turn';
import type { RunEvent } from '../src/sim/turn';
import type { RunState } from '../src/sim/turn';

const data = loadGameData();
const rules = runRulesFrom(data);

function rockBehind(map: HexMap, h: Hex): boolean {
  return [hex(h.q, h.r - 1), hex(h.q + 1, h.r - 1)].some((b) => (map.tiles.get(hexKey(b))?.terrain ?? 'rock') === 'rock');
}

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
  it('level -1 has one stairs down, in the ring depths.json names, reachable without keys, against the rock', () => {
    let againstRock = 0;
    for (let seed = 0; seed < 20; seed++) {
      const { map } = createRun(seed, rules);
      const down = stairs(map, true);
      expect(down).toHaveLength(1);
      expect(map.tiles.get(hexKey(down[0]!))!.ring).toBe(rules.depths.stairsDownRing);
      expect(floodFill(map.tiles, map.lair, rules.terrain, isKeyless).has(hexKey(down[0]!))).toBe(true);
      againstRock += rockBehind(map, down[0]!) ? 1 : 0;
    }
    expect(againstRock).toBeGreaterThanOrEqual(18);
  });

  it('every deeper level has stairs up where she lands, stairs down but on the last, no Passages, and is the same for the same seed', () => {
    let made = 0;
    let upAgainstRock = 0;
    let downAgainstRock = 0;
    for (let seed = 0; seed < 12; seed++) {
      const state = createRun(seed, rules);
      for (let level = 2; level <= lowestLevel(rules); level++) {
        const { map } = makeLevel(state, level, rules);
        state.depths.levels[String(level)] = { map, visibility: new Map(), echoes: [], draughtsFelt: [], hotUntil: {} };
        const down = stairs(map, true);
        // The stairs up lean on the rock near the landing (Piotr, 2026-12-23), reachable from it.
        const up = stairs(map, false);
        expect(up).toHaveLength(1);
        expect(hexDistance(up[0]!, map.lair)).toBeLessThanOrEqual(4);
        expect(floodFill(map.tiles, map.lair, rules.terrain, isKeyless).has(hexKey(up[0]!))).toBe(true);
        upAgainstRock += rockBehind(map, up[0]!) ? 1 : 0;
        if (down[0]) downAgainstRock += rockBehind(map, down[0]) ? 1 : 0;
        made++;
        expect(down).toHaveLength(level < lowestLevel(rules) ? 1 : 0);
        if (down[0]) expect(floodFill(map.tiles, map.lair, rules.terrain, isKeyless).has(hexKey(down[0]))).toBe(true);
        expect([...map.tiles.values()].some((t) => t.object?.kind === 'passage')).toBe(false);
      }
      const again = makeLevel(createRun(seed, rules), 3, rules).map;
      expect([...again.tiles.values()].map((t) => t.biome)).toEqual([...makeLevel(createRun(seed, rules), 3, rules).map.tiles.values()].map((t) => t.biome));
    }
    // Almost always against the rock, not in the open middle of a chamber.
    expect(upAgainstRock / made).toBeGreaterThan(0.9);
    expect(downAgainstRock / (made - 12)).toBeGreaterThan(0.9);
  });

  it('a level has the biomes depths.json gives it, the shared ones too (Fungal Deeps and Salt Mines on -2)', () => {
    const biomes = new Set([...makeLevel(createRun(7, rules), 2, rules).map.tiles.values()].map((t) => t.biome));
    for (const id of ['cultMines', 'fungalDeeps', 'saltMines']) expect(biomes.has(id)).toBe(true);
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
    expect(hexEquals(state.hydra.position, stairs(level2.map, false)[0]!)).toBe(true);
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

  it('below the levels where the Order still comes (orderEncounters) it waits nowhere, and each level carries the events depths.json puts on it by name', () => {
    const named = (map: HexMap) => [...map.tiles.values()].flatMap((t) => (t.object?.kind === 'event' && t.object.eventId ? [t.object.eventId] : []));
    for (let seed = 0; seed < 6; seed++) {
      const state = createRun(seed, rules);
      for (const site of rules.depths.levelOneSites) expect(named(state.map)).toContain(site.eventId);
      for (const depth of rules.depths.levels) {
        const { map } = makeLevel(state, depth.level, rules);
        if (depth.orderEncounters === 0) expect([...map.tiles.values()].some((t) => t.object?.kind === 'encounter')).toBe(false);
        // A rare one (chance below 1) is only on some maps: tested below.
        for (const site of depth.sites.filter((s) => s.chance >= 1)) expect(named(map)).toContain(site.eventId);
        const chance = [...map.tiles.values()].filter((t) => t.object?.kind === 'event' && t.object.eventId === null);
        if (depth.randomEventSites !== null) expect(chance.length).toBeLessThanOrEqual(depth.randomEventSites);
      }
    }
  });

  it('puts a rare named event (chance below 1) on about that share of the maps, the same for the same seed', () => {
    const city = rules.depths.levels.find((d) => d.sites.some((s) => s.eventId === 'countingSquare'))!;
    const rare = city.sites.find((s) => s.eventId === 'countingSquare')!;
    expect(rare.chance).toBeGreaterThan(0);
    expect(rare.chance).toBeLessThan(1);
    const has = (seed: number) => [...makeLevel(createRun(seed, rules), city.level, rules).map.tiles.values()].some((t) => t.object?.kind === 'event' && t.object.eventId === 'countingSquare');
    const seeds = Array.from({ length: 30 }, (_, i) => i);
    const share = seeds.filter(has).length / seeds.length;
    expect(share).toBeGreaterThan(rare.chance / 3);
    expect(share).toBeLessThan(Math.min(1, rare.chance * 2.5));
    expect(has(7)).toBe(has(7));
  });

  it('the stairs down to -3 open with the key of the Discordant', () => {
    const state = createRun(5, rules);
    state.order.act = 2;
    onStairsDown(state);
    useStairs(state, rules);
    onStairsDown(state);
    expect(canUseStairs(state, rules)).toEqual({ can: false, why: 'sealed' });
    state.story.flags.push('discordantKey');
    expect(canUseStairs(state, rules)).toEqual({ can: true });
    expect(useStairs(state, rules)[0]).toMatchObject({ level: 3, down: true });
  });

  it('a Cinderkin shaft goes down even where the stairs are sealed', () => {
    const state = createRun(9, rules);
    const at = openShaft(state, rules, state.hydra.position);
    expect(at).not.toBeNull();
    state.hydra.position = at!;
    state.hydra.movementLeft = state.hydra.movementPerTurn;
    expect(canUseStairs(state, rules)).toEqual({ can: true });
    expect(useStairs(state, rules)[0]).toMatchObject({ level: 2, down: true });
  });

  it('an event site left to chance on a deeper level draws only events of that level', () => {
    const state = createRun(13, rules);
    state.order.act = 2;
    onStairsDown(state);
    useStairs(state, rules);
    const fits = rules.story.events.filter((e) => (e.conditions.levels ?? [1]).includes(2)).map((e) => e.id);
    const tile = [...levelOf(state).map.tiles.values()].find((t) => t.object?.kind === 'event' && t.object.eventId === null)!;
    state.hydra.position = tile.hex;
    const events: RunEvent[] = [];
    eventArrived(state, tile.hex, rules, events);
    expect(fits).toContain(state.pendingEvent!.eventId);
  });
});
