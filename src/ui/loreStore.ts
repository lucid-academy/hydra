// What the account knows for the Codex (src/sim/codex.ts), kept across runs and lineages like the Book of Places
// (placesStore.ts): which entries a hydra has looked at closely (and how deep she was), and the story flags that have
// taught the Codex something, so lineage and life flags stay learned after the lineage ends.
// Not "hydra.codex.v1": that key is the combo codex of the battles (codexStore.ts).
// No storage (private windows): the Codex starts empty each time.

import { readSaved, writeSaved } from '../save/storage';
import type { LoreFacts } from '../sim/codex';
import { metEvents } from './placesStore';

const KEY = 'hydra.lore.v1';
const VERSION = 1;

interface LoreFile {
  version: number;
  /** Entry id -> the deepest level it was looked at on (1 = level -1, 0 = the surface). */
  inspected: Record<string, number>;
  flags: string[];
}

let cache: { inspected: Map<string, number>; flags: Set<string> } | null = null;

function load(): { inspected: Map<string, number>; flags: Set<string> } {
  if (cache) return cache;
  cache = { inspected: new Map(), flags: new Set() };
  try {
    const raw = readSaved(KEY);
    if (raw) {
      const file = JSON.parse(raw) as Partial<LoreFile>;
      if (file.version === VERSION) {
        for (const [id, level] of Object.entries(file.inspected ?? {})) if (typeof level === 'number') cache.inspected.set(id, level);
        for (const flag of file.flags ?? []) if (typeof flag === 'string') cache.flags.add(flag);
      }
    }
  } catch {
    // An unreadable codex starts empty.
  }
  return cache;
}

function save(): void {
  const lore = load();
  const file: LoreFile = { version: VERSION, inspected: Object.fromEntries(lore.inspected), flags: [...lore.flags] };
  writeSaved(KEY, JSON.stringify(file));
}

/** Notes a closer look at entries on a level. Returns the ids that had never been looked at before. */
export function noteInspected(ids: readonly string[], level: number): string[] {
  const lore = load();
  const fresh: string[] = [];
  let changed = false;
  for (const id of ids) {
    const was = lore.inspected.get(id);
    if (was === undefined) fresh.push(id);
    if (was === undefined || level > was) {
      lore.inspected.set(id, level);
      changed = true;
    }
  }
  if (changed) save();
  return fresh;
}

/** Keeps flags that teach the Codex something, so they stay learned whatever their scope. */
export function rememberFlags(flags: Iterable<string>, worthKeeping: ReadonlySet<string>): void {
  const lore = load();
  let changed = false;
  for (const flag of flags) {
    if (worthKeeping.has(flag) && !lore.flags.has(flag)) {
      lore.flags.add(flag);
      changed = true;
    }
  }
  if (changed) save();
}

/** Everything the account knows, with any flags known right now (world knowledge, the running life's story). */
export function loreFacts(moreFlags: Iterable<string> = []): LoreFacts {
  const lore = load();
  return { inspected: new Map(lore.inspected), events: new Set(metEvents()), flags: new Set([...lore.flags, ...moreFlags]) };
}

/** For tests and ?lore=reset: forget everything. */
export function forgetLore(): void {
  cache = { inspected: new Map(), flags: new Set() };
  save();
}
