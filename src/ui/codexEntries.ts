// The Codex's entries built once from the game data (src/sim/codex.ts buildCodex), with the index by map key and the
// flags worth remembering.

import type { GameData } from '../data';
import { buildCodex, indexByKey, type CodexEntry, type CodexSources } from '../sim/codex';

type CodexRuins = NonNullable<CodexSources['ruins']>;

export interface CodexBook {
  entries: CodexEntry[];
  byKey: Map<string, CodexEntry>;
  /** Flags that teach the Codex a line. */
  flags: Set<string>;
  /** Events that teach the Codex a line. */
  events: Set<string>;
}

const built = new WeakMap<GameData, CodexBook>();

export function codexBook(data: GameData): CodexBook {
  const ready = built.get(data);
  if (ready) return ready;
  const entries = buildCodex({
    entries: data.codex.entries,
    places: data.world.places as unknown as Record<string, { name: string; text: string; type?: string; biome?: string }>,
    thresholds: data.world.thresholds as unknown as Record<string, { name: string; text: string }>,
    ruins: data.deeds.raids.ruins as CodexRuins,
    curios: data.curios.curios,
    events: data.events.events,
    biomes: data.biomes.biomes,
    hasImage: (key) => key in data.manifest.images,
  });
  const lines = entries.flatMap((e) => e.lines);
  const book: CodexBook = {
    entries,
    byKey: indexByKey(entries),
    flags: new Set(lines.flatMap((l) => (l.flag ? [l.flag] : []))),
    events: new Set(lines.flatMap((l) => (l.event ? [l.event] : []))),
  };
  built.set(data, book);
  return book;
}

/** A picture key that may name one frame of a sheet (`sheet:frame`). */
export function pictureRef(ref: string): [string, number | undefined] {
  const at = ref.indexOf(':');
  return at < 0 ? [ref, undefined] : [ref.slice(0, at), Number(ref.slice(at + 1))];
}
