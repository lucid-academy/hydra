import { describe, expect, it } from 'vitest';
import { hex, hexDistance, hexKey } from '../src/sim/hex';
import type { Tile } from '../src/sim/map';
import { chooseEventOption, closeEvent, createRun, interestOf, makeLevel, moveHydra } from '../src/sim/turn';
import type { RunState } from '../src/sim/turn';
import { flatMap, rules, runOn } from './runHelpers';

const curioTiles = (state: RunState): Tile[] => [...state.map.tiles.values()].filter((t) => t.object?.kind === 'curio');

describe('curios on the map', () => {
  it('stand in their own biome, on free ground, apart, each once', () => {
    let total = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const state = createRun(seed, rules);
      const tiles = curioTiles(state);
      total += tiles.length;
      const ids = tiles.map((t) => (t.object as { curioId: string }).curioId);
      expect(new Set(ids).size).toBe(ids.length);
      for (const t of tiles) {
        const curio = rules.curios.curios.find((c) => c.id === (t.object as { curioId: string }).curioId)!;
        expect(t.biome).toBe(curio.biome);
        expect(t.terrain === 'water').toBe(curio.inWater);
        expect(t.lane).toBeUndefined();
        expect(hexDistance(t.hex, state.map.lair)).toBeGreaterThanOrEqual(rules.curios.placement.minFromLair);
        for (const other of tiles) if (other !== t) expect(hexDistance(other.hex, t.hex)).toBeGreaterThanOrEqual(rules.curios.placement.spacing);
      }
    }
    // Most worlds get most of their curios.
    const wanted = rules.curios.placement.inLair + rules.curios.placement.perRing.reduce((a, b) => a + b, 0);
    expect(total / 60).toBeGreaterThan(wanted * 0.6);
  });

  it('come out the same from the same seed', () => {
    const where = (seed: number) => curioTiles(createRun(seed, rules)).map((t) => hexKey(t.hex)).sort();
    expect(where(42)).toEqual(where(42));
  });

  it('come on deeper levels too, never one already in the run', () => {
    let deep = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const state = createRun(seed, rules);
      const above = new Set(curioTiles(state).map((t) => (t.object as { curioId: string }).curioId));
      const level = makeLevel(state, 2, rules);
      const below = [...level.map.tiles.values()].filter((t) => t.object?.kind === 'curio').map((t) => (t.object as { curioId: string }).curioId);
      deep += below.length;
      for (const id of below) expect(above.has(id)).toBe(false);
    }
    expect(deep).toBeGreaterThan(0);
  });
});

describe('a curio stepped on', () => {
  const run = () => {
    const curio = rules.curios.curios[0]!;
    const map = flatMap(4, (tiles) => {
      tiles.get(hexKey(hex(2, 0)))!.object = { kind: 'curio', curioId: curio.id, done: false };
    });
    return { state: runOn(map), curio };
  };

  it('opens its event, and after a choice stays on the map, visited', () => {
    const { state, curio } = run();
    expect(interestOf(state.map.tiles.get(hexKey(hex(2, 0)))!.object, rules)).toBe('open');
    moveHydra(state, hex(2, 0), rules);
    expect(state.pendingEvent?.eventId).toBe(curio.eventId);
    const free = rules.story.events.find((e) => e.id === curio.eventId)!.choices.findIndex((c) => !c.needsHead && !c.needsCondition && c.cost.muck + c.cost.moisture + c.cost.bones === 0);
    chooseEventOption(state, rules, free);
    closeEvent(state);
    const object = state.map.tiles.get(hexKey(hex(2, 0)))!.object;
    expect(object).toEqual({ kind: 'curio', curioId: curio.id, done: true });
    expect(interestOf(object, rules)).toBe('spent');
  });

  it('is never walked through on the way elsewhere', () => {
    const { state } = run();
    const events = moveHydra(state, hex(3, 0), rules);
    const path = events.find((e) => e.type === 'moved');
    expect(path && 'path' in path ? path.path.some((h) => hexKey(h) === '2,0') : false).toBe(false);
    expect(state.pendingEvent).toBeNull();
  });
});

describe('a place with an event of its own', () => {
  it('opens the event the first time, not the panel', () => {
    const map = flatMap(4, (tiles) => {
      tiles.get(hexKey(hex(2, 0)))!.object = { kind: 'place', placeId: 'drownedChapel', visited: false, used: [], readyOnTurn: {}, carryPath: null };
    });
    const state = runOn(map);
    moveHydra(state, hex(2, 0), rules);
    expect(state.pendingPlace).toBeNull();
    expect(state.pendingEvent?.eventId).toBe(rules.places['drownedChapel']!.visitEvent);
    chooseEventOption(state, rules, 0);
    closeEvent(state);
    expect(interestOf(state.map.tiles.get(hexKey(hex(2, 0)))!.object, rules)).toBe('spent');
  });

  it('every place gives something: an action or an event on the first visit', () => {
    for (const [id, place] of Object.entries(rules.places)) {
      expect(place.actions.length > 0 || place.visitEvent !== null, id).toBe(true);
    }
  });
});

describe('event site markers', () => {
  it('every site left to chance shows a kind, and stepping on it brings an event of that kind', () => {
    let checked = 0;
    for (let seed = 1; seed <= 20; seed++) {
      const state = createRun(seed, rules);
      const sites = [...state.map.tiles.values()].filter((t) => t.object?.kind === 'event' && t.object.eventId === null);
      for (const site of sites) expect((site.object as { marker?: string }).marker).toBeDefined();
      const site = sites[0];
      if (!site) continue;
      const marker = (site.object as { marker: string }).marker;
      const map = flatMap(4, (tiles) => {
        tiles.get(hexKey(hex(2, 0)))!.object = { kind: 'event', eventId: null, done: false, marker };
        for (const t of tiles.values()) (t as { biome: string }).biome = site.biome;
      });
      const run = runOn(map);
      moveHydra(run, hex(2, 0), rules);
      const event = rules.story.events.find((e) => e.id === run.pendingEvent?.eventId);
      if (event) {
        expect(event.marker).toBe(marker);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(5);
  });
  it('a site whose kind has nothing left opens its quiet event, never an event of another kind', () => {
    for (const marker of Object.keys(rules.story.markerWhenEmpty)) {
      const map = flatMap(4, (tiles) => {
        tiles.get(hexKey(hex(2, 0)))!.object = { kind: 'event', eventId: null, done: false, marker };
      });
      const run = runOn(map);
      run.story.seen.push(...rules.story.events.filter((e) => e.marker === marker && e.once).map((e) => e.id));
      // Repeatable events of the kind may still come; anything else must not.
      moveHydra(run, hex(2, 0), rules);
      const event = rules.story.events.find((e) => e.id === run.pendingEvent?.eventId);
      expect(event?.marker).toBe(marker);
      if (rules.story.events.every((e) => e.marker !== marker || e.once || e.byLeadOnly || (e.conditions.levels ?? [1]).every((l) => l !== 1)))
        expect(event?.id).toBe(rules.story.markerWhenEmpty[marker]);
    }
  });

  it('no kind is promised more often than it has events to give', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const state = createRun(seed, rules);
      const count = new Map<string, number>();
      for (const t of state.map.tiles.values()) if (t.object?.kind === 'event' && t.object.eventId === null && t.object.marker) count.set(t.object.marker, (count.get(t.object.marker) ?? 0) + 1);
      for (const [marker, n] of count) {
        const pool = rules.story.events.filter((e) => e.marker === marker && !e.byLeadOnly && (e.conditions.levels ?? [1]).includes(1));
        if (pool.every((e) => e.once)) expect(n).toBeLessThanOrEqual(pool.length);
      }
    }
  });
});

describe('the Order in the deep', () => {
  it('keeps some of its groups on the workings, none deeper, and its lost stand on the levels below', () => {
    let workings = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const state = createRun(seed, rules);
      for (const level of [2, 3, 4]) {
        const map = makeLevel(state, level, rules).map;
        const groups = [...map.tiles.values()].filter((t) => t.object?.kind === 'encounter').length;
        if (level === 2) workings += groups;
        else expect(groups).toBe(0);
      }
      const lost = [...makeLevel(state, 3, rules).map.tiles.values()].filter((t) => t.object?.kind === 'event' && t.object.eventId === 'lostPatrolAsh');
      expect(lost.length).toBe(1);
    }
    expect(workings).toBeGreaterThan(0);
  });
});
