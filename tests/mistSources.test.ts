// The living mist on the surface (GAME_DESIGN.md §5.6, 2026-12-29): walking off the mist, mist sources woken by an
// event, their breath growing at night, the wind, the river at night, Bellows Brothers drying a source, a bog, and
// spores on level -1 growing into a fungal chimney.

import { describe, expect, it } from 'vitest';
import { hex, hexDistance, hexKey, hexesInRange } from '../src/sim/hex';
import type { Hex } from '../src/sim/hex';
import { CAMP, generateSurface } from '../src/sim/map';
import type { SurfaceMap, Tile } from '../src/sim/map';
import {
  canPlantSpores,
  chooseEventOption,
  closeEvent,
  createRun,
  drySource,
  endTurn,
  hasMist,
  moveHydra,
  pendingEventRules,
  plantSpores,
  putMist,
  reachableHexes,
  usePassage,
  wakeSource,
} from '../src/sim/turn';
import type { RunEvent, RunRules, RunState } from '../src/sim/turn';
import { flatMap, rules, runOn, testRules } from './runHelpers';

const PASSAGE = hex(0, 0);
const SOURCE = hex(3, 0);

/** An all-field surface of radius 6: a Passage in the middle, an old well at (3, 0), the castle and a camp far off. */
function fieldSurface(edit: (tiles: Map<string, Tile>) => void = () => {}): SurfaceMap {
  const tiles = new Map<string, Tile>();
  for (const h of hexesInRange(hex(0, 0), 6)) tiles.set(hexKey(h), { hex: h, biome: 'surface', ring: 0, region: 'surface', terrain: 'field', object: null });
  tiles.get(hexKey(PASSAGE))!.object = { kind: 'passage' };
  tiles.get(hexKey(SOURCE))!.object = { kind: 'mistSource', sourceId: 'oldWell', awake: false, awakeSince: null };
  tiles.get('-6,0')!.object = { kind: 'castle' };
  tiles.get('6,-6')!.object = { kind: 'settlement', settlementId: CAMP };
  edit(tiles);
  return { radius: 6, tiles, castle: hex(-6, 0), passages: [PASSAGE], camps: [hex(6, -6)], shrines: [] };
}

/** Calm weather, so that a test about something else isn't blown about. */
const calm: RunRules = { ...testRules, surface: { ...rules.surface, mist: { ...rules.surface.mist, windChance: 0, riverAtNight: 0 } } };

function upThere(surface = fieldSurface(), movement = 8): RunState {
  const state = runOn(flatMap(6, (tiles) => (tiles.get(hexKey(PASSAGE))!.object = { kind: 'passage' })), movement);
  state.order.nextPatrolTurn = 999;
  state.hydra.position = PASSAGE;
  state.hydra.layer = 'surface';
  state.surface = { ...state.surface, map: surface, visibility: new Map(), mist: {}, lastingMist: { [hexKey(PASSAGE)]: 'passage' }, exposed: false, windy: false, relights: {}, nextPatrolTurn: 999 };
  for (const key of surface.tiles.keys()) state.surface.visibility.set(key, 'remembered');
  state.resources = { muck: 0, moisture: 20, bones: 0 };
  return state;
}

function turns(state: RunState, n: number, r: RunRules = calm): RunEvent[] {
  const events: RunEvent[] = [];
  for (let i = 0; i < n; i++) {
    state.hydra.movementLeft = state.hydra.movementPerTurn;
    events.push(...endTurn(state, r));
  }
  return events;
}

describe('the generator', () => {
  it('lays mist sources out on every surface, each kind where it belongs', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const state = createRun(seed, rules);
      const sources = [...state.surface.map.tiles.values()].filter((t) => t.object?.kind === 'mistSource');
      expect(sources).toHaveLength(rules.surface.generator.mistSources.count);
      for (const t of sources) {
        const object = t.object as Extract<Tile['object'], { kind: 'mistSource' }>;
        expect(object.awake).toBe(false);
        expect(rules.surface.mistSources.kinds[object.sourceId]).toBeDefined();
        for (const p of state.surface.map.passages) expect(hexDistance(p, t.hex)).toBeGreaterThanOrEqual(rules.surface.generator.mistSources.minFromPassage);
      }
    }
  });

  it('makes the same sources from the same seed', () => {
    const passages = [hex(0, 0)];
    const gen = rules.surface.generator;
    const at = (map: SurfaceMap) => [...map.tiles.values()].filter((t) => t.object?.kind === 'mistSource').map((t) => [hexKey(t.hex), t.object]);
    expect(at(generateSurface(11, gen, rules.terrain, passages))).toEqual(at(generateSurface(11, gen, rules.terrain, passages)));
  });
});

describe('walking without mist', () => {
  it('costs twice the movement, and she can always do it', () => {
    const state = upThere();
    state.resources.moisture = 0;
    const reach = reachableHexes(state, calm);
    // Mist only on the Passage: each field step off it costs 2.
    expect(reach.get('1,0')!.cost).toBe(2);
    expect(reach.get('2,0')!.cost).toBe(4);
    expect(reach.has('5,0')).toBe(false);
    putMist(state, [hex(1, 0), hex(2, 0)], 3, calm);
    expect(reachableHexes(state, calm).get('2,0')!.cost).toBe(2);
    moveHydra(state, hex(-2, 0), calm);
    expect(state.hydra.position).toEqual(hex(-2, 0));
    expect(state.hydra.movementLeft).toBe(4);
    expect(state.resources.moisture).toBe(0);
  });
});

describe('mist sources', () => {
  it('stepping on one asleep opens its event; a choice wakes it, and mist lies round it for good', () => {
    const state = upThere();
    putMist(state, [hex(1, 0), hex(2, 0), hex(3, 0)], 3, calm);
    moveHydra(state, SOURCE, calm);
    expect(pendingEventRules(state, calm)?.id).toBe('sourceOldWell');
    const event = pendingEventRules(state, calm)!;
    const generic = event.choices.findIndex((c) => c.always && c.success.wakeSource);
    const alert = state.alert;
    const events = chooseEventOption(state, calm, generic);
    closeEvent(state);
    expect(events).toContainEqual({ type: 'sourceWoken', at: SOURCE, sourceId: 'oldWell' });
    expect(state.alert).toBeGreaterThan(alert);
    for (const h of hexesInRange(SOURCE, calm.surface.mistSources.lastingRadius)) expect(state.surface.lastingMist[hexKey(h)]).toBe(hexKey(SOURCE));
    // Its breath reaches further than the lasting mist, and holds after many turns.
    turns(state, 3);
    for (const h of hexesInRange(SOURCE, calm.surface.mistSources.reach.start)) expect(hasMist(state, h)).toBe(true);
    // Leaving it asleep keeps it asleep, to come back to.
    const other = upThere();
    putMist(other, [hex(1, 0), hex(2, 0), hex(3, 0)], 3, calm);
    moveHydra(other, SOURCE, calm);
    const leave = pendingEventRules(other, calm)!.choices.findIndex((c) => !c.success.wakeSource && c.chance === null);
    chooseEventOption(other, calm, leave);
    closeEvent(other);
    expect(other.surface.map.tiles.get(hexKey(SOURCE))!.object).toMatchObject({ awake: false });
  });

  it('breathes further after every nightfall, up to its most, and not up hills', () => {
    const hill = hex(3, -3);
    const state = upThere(fieldSurface((tiles) => (tiles.get(hexKey(hill))!.terrain = 'hill')));
    const r: RunRules = { ...calm, surface: { ...calm.surface, mistSources: { ...calm.surface.mistSources, bogAfterTurns: null }, bellows: { ...calm.surface.bellows, afterTurns: 999 } } };
    wakeSource(state, SOURCE, r, []);
    const { reach } = r.surface.mistSources;
    const { dayTurns, nightTurns } = r.surface.dayNight;
    turns(state, (dayTurns + nightTurns) * 3, r);
    expect(state.surface.sourceReach![hexKey(SOURCE)]).toBe(reach.max);
    expect(hasMist(state, hex(3 - reach.max, 0))).toBe(true);
    expect(hasMist(state, hill)).toBe(false);
  });

  it('Bellows Brothers come from the nearest camp to dry it; it sleeps again and its mist fades', () => {
    const state = upThere();
    const r: RunRules = { ...calm, surface: { ...calm.surface, mistSources: { ...calm.surface.mistSources, bogAfterTurns: null } } };
    wakeSource(state, SOURCE, r, []);
    let events: RunEvent[] = [];
    while (!events.some((e) => e.type === 'bellowsSent') && state.turn < 20) events = turns(state, 1, r);
    expect(state.turn - 1).toBeGreaterThanOrEqual(r.surface.bellows.afterTurns);
    const unit = state.order.units.find((u) => u.kind === 'bellows')!;
    expect(unit.goal).toEqual(SOURCE);
    // They blow the loose mist away round them as they walk.
    expect(hexesInRange(unit.at, r.surface.bellows.clears).filter((h) => state.surface.mist[hexKey(h)] !== undefined)).toEqual([]);
    const later = turns(state, 10, r);
    expect(later).toContainEqual({ type: 'sourceDried', at: SOURCE });
    expect(state.surface.map.tiles.get(hexKey(SOURCE))!.object).toMatchObject({ kind: 'mistSource', awake: false });
    expect(Object.values(state.surface.lastingMist)).not.toContain(hexKey(SOURCE));
    expect(state.order.units.some((u) => u.kind === 'bellows')).toBe(false);
  });

  it('drying does nothing to a source asleep', () => {
    const state = upThere();
    const events: RunEvent[] = [];
    drySource(state, SOURCE, calm, events);
    expect(events).toEqual([]);
  });

  it('held awake long enough, it sinks into a bog: a way down and up that nobody can dry', () => {
    const state = upThere();
    const r: RunRules = { ...calm, surface: { ...calm.surface, bellows: { ...calm.surface.bellows, afterTurns: 999 } } };
    wakeSource(state, SOURCE, r, []);
    const events = turns(state, r.surface.mistSources.bogAfterTurns!, r);
    expect(events).toContainEqual({ type: 'becameBog', at: SOURCE });
    expect(state.surface.map.tiles.get(hexKey(SOURCE))!.object).toEqual({ kind: 'passage', made: 'bog' });
    expect(state.map.tiles.get(hexKey(SOURCE))!.object).toEqual({ kind: 'passage', made: 'bog' });
    // Still breathing mist.
    expect(hasMist(state, SOURCE)).toBe(true);
    // Down through it.
    state.hydra.position = SOURCE;
    state.hydra.movementLeft = 5;
    usePassage(state, r);
    expect(state.hydra.layer).toBe('underground');
    expect(state.hydra.position).toEqual(SOURCE);
  });
});

describe('the wind', () => {
  it('drifts loose mist downwind on a windy day; mist that never fades stays', () => {
    const state = upThere();
    putMist(state, [hex(1, 1)], 6, calm);
    state.surface.windy = true;
    state.surface.windDirection = 0;
    // The day doesn't end on this turn: the wind holds.
    state.turn = 2;
    turns(state, 1);
    expect(state.surface.mist['1,1']).toBeUndefined();
    expect(state.surface.mist['2,1']).toBeGreaterThan(0);
    expect(hasMist(state, PASSAGE)).toBe(true);
  });

  it('dawn brings a direction with a windy day, and none with a calm one', () => {
    const windy: RunRules = { ...testRules, surface: { ...rules.surface, mist: { ...rules.surface.mist, windChance: 1 } } };
    const state = upThere();
    const { dayTurns, nightTurns } = windy.surface.dayNight;
    turns(state, dayTurns + nightTurns, windy);
    expect(state.surface.windy).toBe(true);
    expect(state.surface.windDirection).toBeGreaterThanOrEqual(0);
    turns(state, dayTurns, windy);
    expect(state.surface.windDirection).toBeNull();
  });
});

describe('the river at night', () => {
  it('breathes mist onto the water by night, not by day', () => {
    const river: Hex = hex(0, 4);
    const state = upThere(fieldSurface((tiles) => (tiles.get(hexKey(river))!.terrain = 'water')));
    const r: RunRules = { ...calm, surface: { ...calm.surface, mist: { ...calm.surface.mist, riverAtNight: 2 } } };
    turns(state, 1, r);
    expect(hasMist(state, river)).toBe(false);
    const { dayTurns } = r.surface.dayNight;
    turns(state, dayTurns, r);
    expect(hasMist(state, river)).toBe(true);
  });
});

describe('fungal chimneys', () => {
  function below(): RunState {
    const state = upThere();
    state.hydra.layer = 'underground';
    state.hydra.position = hex(-3, 0);
    return state;
  }

  it('spores planted on level -1 grow into a chimney up to the surface, with mist round its mouth', () => {
    const state = below();
    expect(canPlantSpores(state, calm, false)).toEqual({ can: true });
    const events = plantSpores(state, calm, false);
    expect(events).toEqual([{ type: 'sporesPlanted', at: hex(-3, 0), turns: calm.surface.chimneys.turns }]);
    expect(state.hydra.movementLeft).toBe(0);
    expect(state.resources.moisture).toBe(20 - calm.surface.chimneys.moisture);
    expect(canPlantSpores(state, calm, false)).toEqual({ can: false, why: 'noRoom' });
    const later = turns(state, calm.surface.chimneys.turns);
    expect(later).toContainEqual({ type: 'chimneyGrown', at: hex(-3, 0) });
    expect(state.map.tiles.get('-3,0')!.object).toEqual({ kind: 'passage', made: 'chimney' });
    expect(state.surface.map.tiles.get('-3,0')!.object).toEqual({ kind: 'passage', made: 'chimney' });
    expect(hasMist(state, hex(-3, 0))).toBe(true);
    expect(state.surface.visibility.has('-3,0')).toBe(true);
    state.hydra.movementLeft = 5;
    usePassage(state, calm);
    expect(state.hydra.layer).toBe('surface');
  });

  it('grow faster in the fungal deeps, and come to nothing under a building', () => {
    const state = below();
    (state.map.tiles.get('-3,0') as { biome: string }).biome = 'fungalDeeps';
    expect(plantSpores(state, calm, false)[0]).toMatchObject({ turns: calm.surface.chimneys.fasterIn['fungalDeeps'] });
    state.surface.map.tiles.get('-3,0')!.object = { kind: 'settlement', settlementId: 'village' };
    const events = turns(state, calm.surface.chimneys.fasterIn['fungalDeeps']!);
    expect(events).toContainEqual({ type: 'sporesFailed', at: hex(-3, 0) });
    expect(state.map.tiles.get('-3,0')!.object).toBeNull();
  });

  it('only on level -1, on open ground, not too many at once, and for Moisture', () => {
    const state = below();
    state.resources.moisture = 0;
    expect(canPlantSpores(state, calm, false)).toEqual({ can: false, why: 'moisture' });
    state.resources.moisture = 20;
    state.hydra.position = PASSAGE;
    expect(canPlantSpores(state, calm, false)).toEqual({ can: false, why: 'noRoom' });
    for (const at of ['1,1', '2,1']) state.map.tiles.get(at)!.object = { kind: 'sporeBed', readyOnTurn: 99 };
    state.hydra.position = hex(-3, 0);
    expect(canPlantSpores(state, calm, false)).toEqual({ can: false, why: 'tooMany' });
    state.hydra.layer = 'surface';
    expect(canPlantSpores(state, calm, false)).toEqual({ can: false, why: 'notBelow' });
  });
});
