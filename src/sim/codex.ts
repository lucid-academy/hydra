// The Codex (working name; GAME_DESIGN.md §12): who is who in the world and what the things on the map are. What the
// hydra knows grows line by line, from looking closer at things on the map, from events met and from story flags, and
// stays with the account. Pure: the scenes keep the facts (src/ui/loreStore.ts) and draw the entries.

import type { MapObject, Tile } from './map';

export type CodexTab = 'who' | 'lands' | 'things';

export interface CodexLine {
  text: string;
  rename?: string;
  inspected?: true;
  fromLevel?: number;
  event?: string;
  flag?: string;
}

export interface CodexEntry {
  id: string;
  tab: CodexTab;
  name: string;
  picture?: string;
  /** A faction's seal picture (codex.json "seal"). */
  seal?: string;
  /** Map keys (subjectKeys) this entry is about. */
  on: string[];
  lines: CodexLine[];
  chorus: string[];
}

/** What the account knows: entries looked at (with the deepest level they were looked at on), events met, flags. */
export interface LoreFacts {
  inspected: ReadonlyMap<string, number>;
  events: ReadonlySet<string>;
  flags: ReadonlySet<string>;
}

/** The parts of the data files the Codex is built from. */
export interface CodexSources {
  entries: Record<string, Omit<CodexEntry, 'id'>>;
  places: Record<string, { name: string; text: string; type?: string; biome?: string }>;
  thresholds: Record<string, { name: string; text: string }>;
  /** What raided settlements say, by kind and raid mark (deeds.json raids.ruins). */
  ruins?: Record<string, Partial<Record<string, { name: string; text: string }>>>;
  curios: Record<string, { biome: string; picture: number; event: string }>;
  events: ReadonlyArray<{ id: string; title: string; text: string }>;
  biomes: Record<string, { displayName: string; discoveryLine?: string }>;
  /** Does a picture key exist (manifest)? */
  hasImage: (key: string) => boolean;
}

/** First sentence of a text, and the rest. */
export function splitFirstSentence(text: string): [string, string] {
  const m = /^(.+?[.!?])\s+(.+)$/s.exec(text.trim());
  return m ? [m[1]!, m[2]!] : [text.trim(), ''];
}

/**
 * Every entry of the Codex: the written ones (codex.json), and one each for every place, threshold, curio and biome,
 * made from their own data files. A written entry with the same id (place.<id>...) replaces the made one; so does one
 * that claims the same map key (codex.json "on": ["place:silentBell"]).
 */
export function buildCodex(src: CodexSources): CodexEntry[] {
  const written: CodexEntry[] = Object.entries(src.entries)
    .filter(([id]) => id !== '//')
    .map(([id, e]) => ({ ...e, id, on: [...e.on], lines: [...e.lines], chorus: [...(e.chorus ?? [])] }));
  const claimed = new Set(written.flatMap((e) => e.on));
  const ids = new Set(written.map((e) => e.id));
  const made: CodexEntry[] = [];
  const add = (entry: CodexEntry): void => {
    if (ids.has(entry.id) || entry.on.some((k) => claimed.has(k))) return;
    made.push(entry);
  };
  const picture = (...keys: string[]): string | undefined => keys.find((k) => src.hasImage(k.split(':')[0]!));

  for (const [id, b] of Object.entries(src.biomes)) {
    if (id === '//') continue;
    add({
      id: `biome.${id}`, tab: 'lands', name: b.displayName, picture: picture(`discovery_${id}`, `map_landmark_${id}`), on: [`biome:${id}`],
      lines: [{ inspected: true, text: b.discoveryLine ?? b.displayName }], chorus: [],
    });
  }
  for (const [id, p] of Object.entries(src.places)) {
    if (id === '//') continue;
    const landmark = p.type === 'landmark' && p.biome ? `map_landmark_${p.biome}` : '';
    add({
      id: `place.${id}`, tab: 'lands', name: p.name, picture: picture(`map_place_${id}`, ...(landmark ? [landmark] : [])), on: [`place:${id}`],
      lines: [{ inspected: true, text: p.text }], chorus: [],
    });
  }
  for (const [id, t] of Object.entries(src.thresholds)) {
    if (id === '//') continue;
    add({
      id: `threshold.${id}`, tab: 'things', name: t.name, picture: picture(`map_threshold_${id}`, `map_threshold_${id}_open`), on: [`threshold:${id}`],
      lines: [{ inspected: true, text: t.text }], chorus: [],
    });
  }
  for (const [kind, marks] of Object.entries(src.ruins ?? {})) {
    for (const [mark, r] of Object.entries(marks)) {
      if (!r) continue;
      add({
        id: `raided.${kind}.${mark}`, tab: 'lands', name: r.name, picture: picture(`map_settlement_${kind}_ruin`, `map_settlement_${kind}`),
        on: [`raided:${kind}:${mark}`], lines: [{ inspected: true, text: r.text }], chorus: [],
      });
    }
  }
  for (const [id, c] of Object.entries(src.curios)) {
    if (id === '//') continue;
    const event = src.events.find((e) => e.id === c.event);
    if (!event) continue;
    const [first, rest] = splitFirstSentence(event.text);
    const lines: CodexLine[] = [{ inspected: true, text: first }];
    if (rest) lines.push({ event: event.id, text: rest });
    const sheet = `map_props_${c.biome}`;
    add({ id: `curio.${id}`, tab: 'things', name: event.title, picture: src.hasImage(sheet) ? `${sheet}:${c.picture - 1}` : undefined, on: [`curio:${id}`], lines, chorus: [] });
  }
  return [...written, ...made];
}

/** Is a line known to the account? */
export function lineKnown(entry: CodexEntry, line: CodexLine, facts: LoreFacts): boolean {
  if (line.inspected) {
    const deepest = facts.inspected.get(entry.id);
    return deepest !== undefined && deepest >= (line.fromLevel ?? 0);
  }
  if (line.event) return facts.events.has(line.event);
  if (line.flag) return facts.flags.has(line.flag);
  return false;
}

export function knownLines(entry: CodexEntry, facts: LoreFacts): CodexLine[] {
  return entry.lines.filter((line) => lineKnown(entry, line, facts));
}

export function isKnown(entry: CodexEntry, facts: LoreFacts): boolean {
  return entry.lines.some((line) => lineKnown(entry, line, facts));
}

/** The entry's name as the hydra knows it: the newest rename among the lines she knows, or the first name. */
export function knownName(entry: CodexEntry, facts: LoreFacts): string {
  let name = entry.name;
  for (const line of entry.lines) if (line.rename && lineKnown(entry, line, facts)) name = line.rename;
  return name;
}

/** What else stands on a hex besides its object. */
export interface HexExtras {
  /** A Cinderkin wanders on it. */
  cinderkin?: boolean;
  /** The hydra stands on it. */
  hydra?: boolean;
  /** The picture an event site waits under (events.json mapFigure), when its event is decided. */
  figure?: string | null;
}

/** What is on a hex, as map keys from the most exact to the least (codex.json explains them). */
export function subjectKeys(tile: Pick<Tile, 'biome' | 'object'> & { chasm?: true }, extras: HexExtras = {}): string[] {
  const keys: string[] = [];
  if (extras.cinderkin) keys.push('cinderkin');
  keys.push(...objectKeys(tile.object, extras));
  if (tile.chasm) keys.push('chasm');
  if (extras.hydra) keys.push('hydra');
  keys.push(`biome:${tile.biome}`);
  return keys;
}

function objectKeys(object: MapObject | null, extras: HexExtras): string[] {
  if (!object) return [];
  switch (object.kind) {
    case 'event': {
      if (object.done) return [];
      const keys: string[] = [];
      if (object.eventId) keys.push(`event:${object.eventId}`);
      if (extras.figure) keys.push(`figure:${extras.figure}`);
      if (object.marker) keys.push(`marker:${object.marker}`);
      keys.push('event');
      return keys;
    }
    case 'encounter':
      return [`group:${object.groupId}`, 'encounter'];
    case 'curio':
      return [`curio:${object.curioId}`];
    case 'place':
      return [`place:${object.placeId}`];
    case 'threshold':
      return object.state === 'hidden' ? [] : [`threshold:${object.thresholdId}`];
    case 'stairs':
      return object.shaft ? ['shaft'] : [object.down ? 'stairs:down' : 'stairs:up'];
    case 'settlement':
      return [...(object.raided ? [`raided:${object.settlementId}:${object.raided}`] : []), `settlement:${object.settlementId}`, 'settlement'];
    case 'find':
      return object.looted ? [] : ['find'];
    case 'remains':
      return ['remains'];
    default:
      return [object.kind];
  }
}

/** Index of entries by map key; the first entry to claim a key keeps it. */
export function indexByKey(entries: readonly CodexEntry[]): Map<string, CodexEntry> {
  const index = new Map<string, CodexEntry>();
  for (const entry of entries) for (const key of entry.on) if (!index.has(key)) index.set(key, entry);
  return index;
}

/**
 * The entries a look at a hex is about, the main one first (the most exact key with an entry), each once. Looking
 * counts for all of them: a closer look at the lair is a look at Old Mother Toad too.
 */
export function entriesFor(keys: readonly string[], index: ReadonlyMap<string, CodexEntry>): CodexEntry[] {
  const found: CodexEntry[] = [];
  for (const key of keys) {
    const entry = index.get(key);
    if (entry && !found.includes(entry)) found.push(entry);
  }
  return found;
}

/** Lines an event or a flag just taught, entry by entry, given the facts before and after. */
export function newlyLearned(entries: readonly CodexEntry[], before: LoreFacts, after: LoreFacts): CodexEntry[] {
  return entries.filter((entry) => entry.lines.some((line) => !lineKnown(entry, line, before) && lineKnown(entry, line, after)));
}
