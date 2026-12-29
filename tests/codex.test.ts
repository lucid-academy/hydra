import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { entriesFor, isKnown, knownLines, knownName, newlyLearned, subjectKeys, type CodexEntry, type CodexLine, type LoreFacts } from '../src/sim/codex';
import { createRun } from '../src/sim/turn';
import { codexBook } from '../src/ui/codexEntries';
import { rules } from './runHelpers';

const data = loadGameData();
const book = codexBook(data);
const facts = (over: Partial<LoreFacts> = {}): LoreFacts => ({ inspected: new Map(), events: new Set(), flags: new Set(), ...over });
const entry = (id: string): CodexEntry => book.entries.find((e) => e.id === id)!;

/** Levels (1 = -1) a biome can appear on: level -1 from balance.json rings, deeper ones from depths.json. */
function biomeLevels(): Map<string, Set<number>> {
  const levels = new Map<string, Set<number>>();
  const add = (biome: string, level: number): void => {
    if (!levels.has(biome)) levels.set(biome, new Set());
    levels.get(biome)!.add(level);
  };
  add(data.biomes.lairBiome, 1);
  for (const ring of data.balance.undergroundGenerator.rings) {
    for (const b of ring.mainBiomes) add(b, 1);
    for (const b of Object.keys(ring.patchBiomes ?? {})) add(b, 1);
  }
  for (const level of data.depths.levels) {
    for (const ring of level.rings) {
      for (const b of ring.mainBiomes) add(b, level.level);
      for (const b of Object.keys(ring.patchBiomes ?? {})) add(b, level.level);
    }
  }
  return levels;
}

/** The shallowest level (1 = -1) where a line can become known; Infinity if it can't. */
function shallowestLevel(e: CodexEntry, line: CodexLine): number {
  const eventLevels = (id: string): number => {
    const event = data.events.events.find((ev) => ev.id === id);
    const levels = (event?.conditions as { levels?: number[] } | undefined)?.levels;
    return levels && levels.length > 0 ? Math.min(...levels) : 1;
  };
  if (line.event) return eventLevels(line.event);
  if (line.flag) {
    // Every event that sets the flag; a flag no event sets (dialogues) counts as level -1.
    const setters = data.events.events.filter((ev) => JSON.stringify(ev).includes(`"${line.flag}"`) && JSON.stringify(ev).includes('setFlags'));
    return setters.length > 0 ? Math.min(...setters.map((ev) => eventLevels(ev.id))) : 1;
  }
  if (line.fromLevel) return line.fromLevel;
  // Looked at: as shallow as the thing can stand. Biomes and curios know their levels; anything else, level -1.
  const biome = e.id.startsWith('biome.') ? e.id.slice(6) : e.id.startsWith('curio.') ? data.curios.curios[e.id.slice(6)]?.biome : undefined;
  if (biome) return Math.min(...(biomeLevels().get(biome) ?? new Set([1])));
  return 1;
}

describe('the Codex', () => {
  it('has a written entry for every kind of thing on the map, and one for every place, threshold, curio and biome', () => {
    for (const key of ['hydra', 'lair', 'encounter', 'event', 'shrine', 'remains', 'muck', 'moisture', 'hoard', 'passage', 'stairs:down', 'stairs:up', 'shaft', 'chasm', 'cinderkin', 'flameShrine', 'castle', 'settlement', 'find']) {
      expect(book.byKey.has(key), key).toBe(true);
    }
    for (const id of Object.keys(data.world.places).filter((k) => k !== '//')) expect(book.byKey.has(`place:${id}`), id).toBe(true);
    for (const id of Object.keys(data.world.thresholds).filter((k) => k !== '//')) expect(book.byKey.has(`threshold:${id}`), id).toBe(true);
    for (const id of Object.keys(data.curios.curios)) expect(book.byKey.has(`curio:${id}`), id).toBe(true);
    for (const id of Object.keys(data.biomes.biomes)) expect(book.byKey.has(`biome:${id}`), id).toBe(true);
    for (const marker of Object.keys(data.events.markers ?? {}).filter((k) => k !== '//')) expect(book.byKey.has(`marker:${marker}`), marker).toBe(true);
  });

  it('names the Hushed nowhere a hydra can read it on levels -1 and -2 (Piotr: first traces on -3)', () => {
    const leaks: string[] = [];
    for (const e of book.entries) {
      const deepestOnly = e.lines.every((line) => shallowestLevel(e, line) >= 3);
      if (/hushed/i.test(e.name) && !deepestOnly) leaks.push(`${e.id}: name "${e.name}"`);
      for (const line of e.lines) {
        if (/hushed/i.test(line.text + ' ' + (line.rename ?? '')) && shallowestLevel(e, line) < 3) leaks.push(`${e.id}: "${line.text.slice(0, 50)}..."`);
      }
    }
    expect(leaks).toEqual([]);
  });

  it('learns by looking closer, by events and by flags, and names grow', () => {
    const oneCoil = entry('oneCoil');
    expect(isKnown(oneCoil, facts())).toBe(false);
    const looked = facts({ inspected: new Map([['oneCoil', 2]]) });
    expect(knownLines(oneCoil, looked)).toHaveLength(1);
    expect(knownName(oneCoil, looked)).toBe('Cultists Who Glare');
    const met = facts({ inspected: new Map([['oneCoil', 2]]), events: new Set(['oneCoilCheckpoint']) });
    expect(knownName(oneCoil, met)).toBe('The One Coil');
    expect(newlyLearned(book.entries, looked, met).map((e) => e.id)).toContain('oneCoil');
  });

  it('tells more of old things only when looked at deep enough', () => {
    const old = entry('markerOld');
    expect(knownLines(old, facts({ inspected: new Map([['markerOld', 1]]) }))).toHaveLength(1);
    expect(knownLines(old, facts({ inspected: new Map([['markerOld', 3]]) }))).toHaveLength(2);
  });

  it('finds what a hex holds, the most exact first, the lair also showing Old Mother Toad', () => {
    const state = createRun(7, rules);
    const lair = state.map.tiles.get(`${state.map.lair.q},${state.map.lair.r}`)!;
    const found = entriesFor(subjectKeys(lair, { hydra: true }), book.byKey).map((e) => e.id);
    expect(found[0]).toBe('oldMotherToad');
    expect(found).toContain('hydra');
    expect(found.at(-1)).toBe(`biome.${lair.biome}`);
    const ninefoldSite = subjectKeys({ biome: 'saltMines', object: { kind: 'event', eventId: 'ninefoldPilgrims', done: false } }, { figure: 'map_cultists_ninefold' });
    expect(entriesFor(ninefoldSite, book.byKey)[0]!.id).toBe('ninefold');
    const marked = subjectKeys({ biome: 'saltMines', object: { kind: 'event', eventId: null, done: false, marker: 'old' } });
    expect(entriesFor(marked, book.byKey)[0]!.id).toBe('markerOld');
    const hidden = subjectKeys({ biome: 'saltMines', object: { kind: 'threshold', thresholdId: 'draughtCrack', state: 'hidden', border: 1, floor: 'mud', dug: 0, digsNeeded: 0 } });
    expect(entriesFor(hidden, book.byKey).map((e) => e.id)).toEqual(['biome.saltMines']);
  });
});
