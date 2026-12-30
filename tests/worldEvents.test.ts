// The world's own events at the start of a turn (Piotr 2026-12-30; worldEvents.json, sim/turn/worldEvents.ts): by level
// and biome, not every turn, never the same twice in a row, the serious ones announced a turn before, and the same
// seed and moves give the same events.
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { readRun, writeRun } from '../src/save/format';
import { hex, hexDistance, hexKey } from '../src/sim/hex';
import type { Hex } from '../src/sim/hex';
import type { Tile } from '../src/sim/map';
import {
  createRun,
  endTurn,
  fittingWorldEvents,
  hiddenUnlessWithin,
  jumpToLevelForTest,
  levelOf,
  look,
  moveHydra,
  inspect,
  startCondition,
  talentsOf,
  workThreshold,
  worldEventForTest,
  worldEventsOf,
  worldEventsTurn,
} from '../src/sim/turn';
import type { RunEvent, RunRules, RunState, WorldEventRules } from '../src/sim/turn';
import { flatMap, rules, runOn } from './runHelpers';

const data = loadGameData();

/** Rules where only these events can come, at once and every turn they can. */
function only(ids: readonly string[], over: Partial<RunRules['worldEvents']> = {}): RunRules {
  const events = rules.worldEvents.events.filter((e) => ids.includes(e.id));
  return { ...rules, worldEvents: { ...rules.worldEvents, chancePerTurn: 1, minTurnsBetween: 0, quietTurnsOnArrival: 0, cooldownTurns: 0, events, ...over } };
}

/** The same event everywhere: on every level, in any biome, with no conditions. */
function anywhere(id: string): WorldEventRules {
  const rule = rules.worldEvents.events.find((e) => e.id === id)!;
  return { ...rule, levels: [0, 1, 2, 3, 4, 5, 6, 7], biomes: null, conditions: {} };
}

/** A map of rock with one straight tunnel along r = 0 (q from -radius to radius), the lair in the middle. */
function tunnelMap(radius: number, extra: (tiles: Map<string, Tile>) => void = () => {}) {
  return flatMap(radius, (tiles) => {
    for (const t of tiles.values()) if (t.hex.r !== 0) t.terrain = 'rock';
    extra(tiles);
  });
}

function standAt(state: RunState, at: Hex): void {
  state.hydra.position = at;
  look(state, rules);
}

const ofType = <T extends RunEvent['type']>(events: readonly RunEvent[], type: T) => events.filter((e): e is Extract<RunEvent, { type: T }> => e.type === type);

/** Turns pass with nothing in the way: no Order, nothing waiting, the hydra kept alive. */
function passTurns(state: RunState, r: RunRules, turns: number): RunEvent[] {
  const all: RunEvent[] = [];
  for (let i = 0; i < turns; i++) {
    state.order.units = [];
    state.pendingBattle = null;
    state.pendingEvent = null;
    state.pendingPlace = null;
    state.pendingShrine = null;
    state.hydra.bodyHp = state.hydra.bodyMaxHp;
    all.push(...endTurn(state, r));
  }
  return all;
}

/** A real run, the hydra standing in a chamber of the first ring away from the lair. */
function realRun(seed: number): RunState {
  const state = createRun(seed, rules);
  const chamber = state.map.layout.chambers.find((c) => c.ring === 1 && hexDistance(c.hexes[0]!, state.map.lair) >= 6)!;
  standAt(state, chamber.hexes[0]!);
  return state;
}

describe('world events: the data', () => {
  const all = data.worldEvents.events;

  it('every level, the surface to the hives, has some', () => {
    for (let level = 0; level <= 7; level++) expect(all.filter((e) => e.levels.includes(level)).length, `level ${level}`).toBeGreaterThanOrEqual(3);
  });

  it('their texts give no numbers and, on the two upper levels, never name the Hushed', () => {
    for (const e of all) {
      const texts = [e.name, e.text, e.warning?.text, e.hitText, e.endText, e.fizzleText, ...(e.heads ?? []).map((h) => h.text)].filter((t): t is string => t !== undefined);
      for (const t of texts) expect(t, e.id).not.toMatch(/\d|prime/i);
      if (e.levels.some((l) => l === 1 || l === 2)) for (const t of texts) expect(t, e.id).not.toMatch(/hush/i);
    }
    const scene = data.events.events.find((e) => e.id === 'processionAtPrayer')!;
    expect(JSON.stringify(scene)).not.toMatch(/hush/i);
  });

  it('the Order comes only on the surface and the level with the lair', () => {
    for (const e of all.filter((x) => x.does.patrol)) for (const level of e.levels) expect([0, 1]).toContain(level);
  });

  it('each has a picture in the manifest the size of an event band, event_world_<id> unless it names another', () => {
    for (const rule of rules.worldEvents.events) {
      expect(rule.picture, rule.id).toBe(all.find((e) => e.id === rule.id)?.picture ?? `event_world_${rule.id}`);
      const image = data.manifest.images[rule.picture];
      expect(image, rule.picture).toBeDefined();
      expect([image?.width, image?.height], rule.picture).toEqual([336, 112]);
    }
  });
});

describe('world events: the rhythm', () => {
  it('come now and then, never the same twice running, never in the first quiet turns, and the same for the same seed', () => {
    const run = (seed: number) => {
      const state = realRun(seed);
      const events = passTurns(state, rules, 160);
      return events.filter((e) => e.type === 'worldEventHappened' || e.type === 'worldEventWarned').map((e) => `${(e as { id: string }).id}@${(e as { at: Hex | null }).at ? hexKey((e as { at: Hex }).at) : '-'}`);
    };
    const first = run(11);
    expect(first).toEqual(run(11));
    expect(first.length).toBeGreaterThanOrEqual(5);
    // Drawn ones (warned or happening at once) are never the same one twice in a row.
    const state = realRun(23);
    const start = state.turn;
    const drawn: Array<{ id: string; turn: number }> = [];
    for (let i = 0; i < 160; i++) {
      const pendingBefore = worldEventsOf(state).pending;
      const events = passTurns(state, rules, 1);
      for (const e of events) {
        if (e.type === 'worldEventWarned') drawn.push({ id: e.id, turn: state.turn });
        if (e.type === 'worldEventHappened' && !(pendingBefore && pendingBefore.id === e.id)) drawn.push({ id: e.id, turn: state.turn });
      }
    }
    expect(drawn.length).toBeGreaterThan(3);
    expect(drawn[0]!.turn - start).toBeGreaterThanOrEqual(rules.worldEvents.quietTurnsOnArrival);
    for (let i = 1; i < drawn.length; i++) {
      expect(drawn[i]!.id).not.toBe(drawn[i - 1]!.id);
      expect(drawn[i]!.turn - drawn[i - 1]!.turn).toBeGreaterThanOrEqual(rules.worldEvents.minTurnsBetween);
    }
  });

  it('fit the level and the biome she is in', () => {
    const state = realRun(5);
    const biome = levelOf(state).map.tiles.get(hexKey(state.hydra.position))!.biome;
    for (const e of fittingWorldEvents(state, rules)) {
      expect(e.levels).toContain(1);
      if (e.biomes) expect(e.biomes).toContain(biome);
    }
    jumpToLevelForTest(state, 4, rules);
    for (const e of fittingWorldEvents(state, rules)) expect(e.levels).toContain(4);
    expect(fittingWorldEvents(state, rules).some((e) => e.id === 'orderBells')).toBe(false);
  });

  it('nothing that works through the song reaches her in a place of silence', () => {
    const state = realRun(5);
    jumpToLevelForTest(state, 4, rules);
    const throughSong = (e: WorldEventRules): boolean => e.does.fraying !== 0 || e.does.resonance > 0;
    expect(fittingWorldEvents(state, rules).some(throughSong)).toBe(true);
    startCondition(state, 'stillLine', 3, rules, []);
    expect(fittingWorldEvents(state, rules).some(throughSong)).toBe(false);
    // Made to happen there all the same (the test panel), it leaves the Fraying and the Resonance alone.
    const song = (): { fraying: number; resonance: number } => ({ fraying: talentsOf(state).fraying, resonance: talentsOf(state).resonance });
    const before = song();
    expect(worldEventForTest(state, rules, 'songSwell').length).toBeGreaterThan(0);
    expect(song()).toEqual(before);
  });
});

describe('world events: on the map', () => {
  it('rubble is announced, then fills a narrow bit of tunnel in sight, sheds Muck, and can be dug through', () => {
    const r = only(['tremor']);
    const state = runOn(tunnelMap(8), 5);
    standAt(state, hex(-2, 0));
    const warned = ofType(worldEventForTest(state, r, null), 'worldEventWarned');
    expect(warned).toHaveLength(1);
    const at = warned[0]!.at!;
    expect(at.r).toBe(0);
    expect(hexDistance(at, state.hydra.position)).toBeGreaterThanOrEqual(2);
    const events: RunEvent[] = [];
    state.turn += 1;
    worldEventsTurn(state, r, events);
    expect(ofType(events, 'worldEventHappened')[0]?.hit).toBe(false);
    const tile = state.map.tiles.get(hexKey(at))!;
    expect(tile.terrain).toBe('rock');
    expect(tile.object).toMatchObject({ kind: 'threshold', thresholdId: 'rubbleChoke', state: 'closed' });
    const spilled = [...state.map.tiles.values()].filter((t) => t.object?.kind === 'muck');
    expect(spilled.length).toBeLessThanOrEqual(1);
    // Never shut in: she digs through.
    const side = hex(at.q - 1, 0);
    standAt(state, side);
    state.hydra.movementLeft = 5;
    inspect(state, at, rules);
    for (let i = 0; i < 3 && tile.object?.kind === 'threshold' && tile.object.state !== 'open'; i++) {
      state.hydra.movementLeft = 5;
      state.pendingPlace = at;
      workThreshold(state, rules);
    }
    expect(tile.object).toMatchObject({ state: 'open' });
    expect(tile.terrain).not.toBe('rock');
  });

  it('rubble that comes down where she stands hurts her and leaves the tunnel open', () => {
    const r = only(['tremor']);
    const state = runOn(tunnelMap(8), 5);
    standAt(state, hex(-2, 0));
    const at = ofType(worldEventForTest(state, r, null), 'worldEventWarned')[0]!.at!;
    standAt(state, at);
    const hp = state.hydra.bodyHp;
    const events: RunEvent[] = [];
    state.turn += 1;
    worldEventsTurn(state, r, events);
    expect(ofType(events, 'worldEventHappened')[0]?.hit).toBe(true);
    expect(state.hydra.bodyHp).toBeLessThan(hp);
    expect(state.map.tiles.get(hexKey(at))!.terrain).toBe('mud');
  });

  it('never fills a tunnel next to something that matters', () => {
    const r = only(['tremor']);
    const state = runOn(tunnelMap(8, (tiles) => {
      tiles.get(hexKey(hex(-4, 0)))!.object = { kind: 'stairs', down: true };
    }), 5);
    standAt(state, hex(-2, 0));
    for (let i = 0; i < 20; i++) {
      worldEventsOf(state).pending = null;
      const at = ofType(worldEventForTest(state, r, null), 'worldEventWarned')[0]?.at;
      if (at) for (const n of [hex(-5, 0), hex(-3, 0), hex(-1, 0), hex(1, 0)]) expect(hexKey(at)).not.toBe(hexKey(n));
    }
  });

  it('high water covers mud by the water, then falls back and leaves Moisture', () => {
    const r: RunRules = { ...only([]), worldEvents: { ...only([]).worldEvents, events: [anywhere('highWater')] } };
    const state = runOn(flatMap(6, (tiles) => {
      for (const t of tiles.values()) if (t.hex.q >= 3) t.terrain = 'water';
    }), 5);
    standAt(state, hex(1, 0));
    const happened = ofType(worldEventForTest(state, r, 'highWater'), 'worldEventHappened');
    expect(happened).toHaveLength(1);
    const covered = happened[0]!.hexes;
    expect(covered.length).toBeGreaterThanOrEqual(3);
    for (const h of covered) expect(state.map.tiles.get(hexKey(h))!.terrain).toBe('water');
    // Through a save, it still knows what to give back.
    const saved = readRun(writeRun({ lineage: 1, generation: 1, state }))!.state;
    const turns = r.worldEvents.events[0]!.does.flood!.turns;
    const events: RunEvent[] = [];
    for (let i = 0; i < turns; i++) {
      saved.turn += 1;
      worldEventsTurn(saved, { ...r, worldEvents: { ...r.worldEvents, chancePerTurn: 0 } }, events);
    }
    expect(ofType(events, 'worldEventEnded')).toHaveLength(1);
    for (const h of covered) expect(saved.map.tiles.get(hexKey(h))!.terrain).toBe('mud');
    expect(covered.filter((h) => saved.map.tiles.get(hexKey(h))!.object?.kind === 'moisture').length).toBeGreaterThan(0);
  });

  it('a burst puffball hides the ground and her for a few turns', () => {
    const r: RunRules = { ...only([]), worldEvents: { ...only([]).worldEvents, events: [anywhere('puffball')] } };
    const state = runOn(flatMap(6), 5);
    standAt(state, hex(1, 0));
    const happened = ofType(worldEventForTest(state, r, 'puffball'), 'worldEventHappened')[0]!;
    standAt(state, happened.at!);
    expect(hiddenUnlessWithin(state, r)).toBeLessThanOrEqual(r.worldEvents.events[0]!.does.spores!.seenWithin);
    const turns = r.worldEvents.events[0]!.does.spores!.turns;
    const events: RunEvent[] = [];
    for (let i = 0; i < turns; i++) {
      state.turn += 1;
      worldEventsTurn(state, { ...r, worldEvents: { ...r.worldEvents, chancePerTurn: 0 } }, events);
    }
    expect(ofType(events, 'worldEventEnded')).toHaveLength(1);
    expect(hiddenUnlessWithin(state, r)).toBe(Infinity);
  });

  it('a thin wall gives way where the way round is long', () => {
    const r: RunRules = { ...only([]), worldEvents: { ...only([]).worldEvents, events: [anywhere('wallGives')] } };
    // Two tunnels, r = 0 and r = 2, joined only far off at q = 7: the rock between them at r = 1 is thin.
    const state = runOn(flatMap(8, (tiles) => {
      for (const t of tiles.values()) if (t.hex.r !== 0 && t.hex.r !== 2 && !(t.hex.q === 7 && t.hex.r === 1)) t.terrain = 'rock';
    }), 5);
    standAt(state, hex(-3, 0));
    const happened = ofType(worldEventForTest(state, r, 'wallGives'), 'worldEventHappened')[0]!;
    expect(happened.at!.r).toBe(1);
    expect(state.map.tiles.get(hexKey(happened.at!))!.terrain).toBe('mud');
  });

  it('finds come to light near her, in sight', () => {
    const r: RunRules = { ...only([]), worldEvents: { ...only([]).worldEvents, events: [anywhere('cryptNiche'), anywhere('brineSeep')] } };
    const state = runOn(flatMap(6), 5);
    standAt(state, hex(1, 0));
    const remains = ofType(worldEventForTest(state, r, 'cryptNiche'), 'worldEventHappened')[0]!;
    expect(state.map.tiles.get(hexKey(remains.at!))!.object).toMatchObject({ kind: 'remains', pool: 'oldCrypts', looted: false });
    const brine = ofType(worldEventForTest(state, r, 'brineSeep'), 'worldEventHappened')[0]!;
    for (const h of brine.hexes) expect(state.map.tiles.get(hexKey(h))!.object?.kind).toBe('moisture');
  });

  it('a procession leads to a service she can visit, and walk away from', () => {
    const state = realRun(9);
    const events = worldEventForTest(state, only(['discordantProcession']), 'discordantProcession');
    const placed = ofType(events, 'leadPlaced')[0]!;
    expect(placed.eventId).toBe('processionAtPrayer');
    expect(levelOf(state).map.tiles.get(hexKey(placed.at))!.object).toMatchObject({ kind: 'event', eventId: 'processionAtPrayer', done: false });
  });

  it('bells bring a patrol of the Order to where she was, on the level with the lair', () => {
    const state = realRun(3);
    const r = only(['orderBells']);
    state.alert = 40;
    const was = state.hydra.position;
    expect(ofType(worldEventForTest(state, r, null), 'worldEventWarned')).toHaveLength(1);
    state.turn += 1;
    const events: RunEvent[] = [];
    worldEventsTurn(state, r, events);
    const arrived = ofType(events, 'orderArrived');
    expect(arrived).toHaveLength(1);
    expect(state.order.units.find((u) => u.id === arrived[0]!.unitId)?.goal).toEqual(was);
    // Not below that level: the Order doesn't walk there.
    jumpToLevelForTest(state, 2, rules);
    expect(worldEventForTest(state, r, 'orderBells')).toEqual([]);
  });

  it('a Cinderkin comes up near her on the deep levels, where she can see it', () => {
    const state = createRun(4, rules);
    jumpToLevelForTest(state, 5, rules);
    look(state, rules);
    const r = only(['cinderkinNear']);
    const before = (levelOf(state).worms ?? []).length;
    const events = worldEventForTest(state, r, 'cinderkinNear');
    const surfaced = ofType(events, 'wormSurfaced');
    expect(surfaced).toHaveLength(1);
    expect(levelOf(state).visibility.get(hexKey(surfaced[0]!.at))).toBe('visible');
    expect(levelOf(state).worms!.length).toBe(before + 1);
  });

  it('an announced one waits through a save, and comes to nothing if she leaves the level', () => {
    const r = only(['tremor']);
    const state = runOn(tunnelMap(8), 5);
    standAt(state, hex(-2, 0));
    worldEventForTest(state, r, null);
    const saved = readRun(writeRun({ lineage: 1, generation: 1, state }))!.state;
    expect(worldEventsOf(saved).pending?.id).toBe('tremor');
    saved.hydra.layer = 'surface';
    saved.turn += 1;
    const events: RunEvent[] = [];
    worldEventsTurn(saved, r, events);
    expect(ofType(events, 'worldEventHappened')).toHaveLength(0);
    expect(worldEventsOf(saved).pending).toBeNull();
  });

  it('the test panel makes one happen at once, or says it can\'t here', () => {
    const state = runOn(flatMap(6), 5);
    standAt(state, hex(1, 0));
    expect(worldEventForTest(state, rules, 'riverFog')).toEqual([]);
    expect(ofType(worldEventForTest(state, rules, 'ventBreath'), 'worldEventHappened')).toHaveLength(1);
    expect(state.hydra.conditions.some((c) => c.id === 'warmed')).toBe(true);
  });

  it('come with endTurn in a real run, and leave the map playable', () => {
    const state = realRun(17);
    const events = passTurns(state, only(['tremor', 'wallGives', 'farEcho', 'bogBelch', 'highWater', 'cryptNiche', 'rootsHeave', 'puffball']), 30);
    expect(ofType(events, 'worldEventHappened').length).toBeGreaterThan(0);
    // She can still go somewhere.
    const to = [...state.map.tiles.values()].find((t) => t.terrain !== 'rock' && t.object === null && hexDistance(t.hex, state.hydra.position) === 1);
    if (to) {
      state.hydra.movementLeft = 5;
      moveHydra(state, to.hex, rules);
      expect(hexKey(state.hydra.position)).toBe(hexKey(to.hex));
    }
  });
});
