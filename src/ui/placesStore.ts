// The Book of Places: every event the player's hydras have ever met, kept across runs and lineages, like the combo
// codex (codexStore.ts). Event pictures and codex pages found through those events show in the book.
// No storage (private windows): the book starts empty each time.

import { readSaved, writeSaved } from '../save/storage';

const KEY = 'hydra.places.v1';
const VERSION = 1;

interface PlacesFile {
  version: number;
  events: string[];
}

let cache: Set<string> | null = null;

export function metEvents(): Set<string> {
  if (cache) return cache;
  cache = new Set();
  try {
    const raw = readSaved(KEY);
    if (raw) {
      const file = JSON.parse(raw) as Partial<PlacesFile>;
      if (file.version === VERSION && Array.isArray(file.events)) {
        for (const id of file.events) if (typeof id === 'string') cache.add(id);
      }
    }
  } catch {
    // An unreadable book starts empty.
  }
  return cache;
}

/** Notes an event as met. Returns true if it is new to the book. */
export function meetEvent(id: string): boolean {
  const known = metEvents();
  if (known.has(id)) return false;
  known.add(id);
  const file: PlacesFile = { version: VERSION, events: [...known] };
  writeSaved(KEY, JSON.stringify(file));
  return true;
}

/** For tests: forget the cached copy so the next read comes from storage. */
export function forgetPlacesCache(): void {
  cache = null;
}
