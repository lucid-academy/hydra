// A city as Piotr lays it out in the city editor (city-editor/, GAME_DESIGN.md §5.1, the Hushed city): what every hex
// is (street, square, water, a block of houses, a wall) and the pictures standing on the map. This is the file he
// sends to Claude as a sample of the style of city he wants, so it is written to be read: the hexes as rows of
// letters (one row per r, like a little picture of the city), the pictures as a plain list.
// Plain TypeScript, no Phaser and no browser, so it can be tested.

import { z } from 'zod';
import { hexKey } from '../sim/hex';
import type { Hex } from '../sim/hex';

/** What a hex of the city is. */
export type CityHexKind = 'street' | 'square' | 'water' | 'block' | 'wall' | 'outside';

/** One letter per kind in the saved rows. Readable on purpose: '.' street, ':' square, '~' water, '#' block, 'W' wall, ' ' outside. */
export const KIND_LETTERS: Readonly<Record<CityHexKind, string>> = {
  street: '.',
  square: ':',
  water: '~',
  block: '#',
  wall: 'W',
  outside: ' ',
};

const KIND_OF_LETTER: ReadonlyMap<string, CityHexKind> = new Map(Object.entries(KIND_LETTERS).map(([kind, letter]) => [letter, kind as CityHexKind]));

/** A picture standing on the map. Its feet stand `dx`, `dy` (map units) from its hex's middle, as in the game. */
export interface CityPiece {
  /** Unique within the layout, for undo and selection. */
  id: number;
  /** Manifest key (src/assets/manifest.json). */
  image: string;
  /** Frame of a sheet (map_props_*), or null for a single picture. */
  frame: number | null;
  q: number;
  r: number;
  dx: number;
  dy: number;
  /** Size against the picture's own (1 = as the manifest gives it). */
  scale: number;
  flip: boolean;
  /** In the game: seen from afar as a dark outline (the grand buildings). */
  far: boolean;
}

export interface CityLayout {
  /** Radius of the map in hexes (the game's undergroundRadius). */
  radius: number;
  /** Each hex's kind and biome, by hexKey "q,r". Hexes off the map are left out. */
  kinds: Map<string, CityHexKind>;
  biomes: Map<string, string>;
  pieces: CityPiece[];
  /** Where it started: the template (depths.json city.versions id, or "empty") and the seed. */
  template: string;
  seed: number;
  name: string;
  /** Piotr's own words about the style he wants. */
  notes: string;
}

/** Every hex of a map of this radius, row by row (r from top), each row left to right. */
export function mapRows(radius: number): Array<{ r: number; qFrom: number; qTo: number }> {
  const rows = [];
  for (let r = -radius; r <= radius; r++) rows.push({ r, qFrom: Math.max(-radius, -r - radius), qTo: Math.min(radius, -r + radius) });
  return rows;
}

export function emptyLayout(radius: number, biome: string, name = 'New city'): CityLayout {
  const kinds = new Map<string, CityHexKind>();
  const biomes = new Map<string, string>();
  for (const row of mapRows(radius)) {
    for (let q = row.qFrom; q <= row.qTo; q++) {
      const key = hexKey({ q, r: row.r });
      kinds.set(key, 'street');
      biomes.set(key, biome);
    }
  }
  return { radius, kinds, biomes, pieces: [], template: 'empty', seed: 0, name, notes: '' };
}

/** Paints every hex within `size - 1` steps of `center` with `kind`; returns the hexes that changed. */
export function paintHexes(layout: CityLayout, center: Hex, size: number, kind: CityHexKind): Hex[] {
  const changed: Hex[] = [];
  const reach = Math.max(0, size - 1);
  for (let dq = -reach; dq <= reach; dq++) {
    for (let dr = Math.max(-reach, -dq - reach); dr <= Math.min(reach, -dq + reach); dr++) {
      const h = { q: center.q + dq, r: center.r + dr };
      const key = hexKey(h);
      const before = layout.kinds.get(key);
      if (before === undefined || before === kind) continue;
      layout.kinds.set(key, kind);
      changed.push(h);
    }
  }
  return changed;
}

export function nextPieceId(layout: CityLayout): number {
  return layout.pieces.reduce((max, p) => Math.max(max, p.id), 0) + 1;
}

// ------------------------------------------------------------------ the saved file

/** The file's format name and version; a newer editor reads older versions, never the other way round. */
export const CITY_FILE_FORMAT = 'hydra-city-layout';
export const CITY_FILE_VERSION = 1;

const pieceSchema = z.object({
  image: z.string().min(1),
  frame: z.number().int().nonnegative().nullable().default(null),
  q: z.number().int(),
  r: z.number().int(),
  dx: z.number().default(0),
  dy: z.number().default(0),
  scale: z.number().positive().default(1),
  flip: z.boolean().default(false),
  far: z.boolean().default(false),
});

const fileSchema = z.object({
  format: z.literal(CITY_FILE_FORMAT),
  version: z.number().int().min(1).max(CITY_FILE_VERSION),
  name: z.string().default('City'),
  notes: z.string().default(''),
  template: z.string().default('empty'),
  seed: z.number().int().default(0),
  radius: z.number().int().min(1).max(80),
  legend: z.record(z.string(), z.string()).optional(),
  biomeLetters: z.record(z.string(), z.string()),
  rows: z.array(z.string()),
  biomeRows: z.array(z.string()),
  pieces: z.array(pieceSchema),
});

/** The file as Claude reads it: rows of letters, one per r, each starting at the row's first q. */
export function layoutToFile(layout: CityLayout): string {
  const biomeIds = [...new Set(layout.biomes.values())].sort();
  const letters = 'abcdefghijklmnopqrstuvwxyz';
  const letterOf = new Map(biomeIds.map((id, i) => [id, letters[i] ?? '?']));
  const rows: string[] = [];
  const biomeRows: string[] = [];
  for (const row of mapRows(layout.radius)) {
    let kinds = '';
    let biomes = '';
    for (let q = row.qFrom; q <= row.qTo; q++) {
      const key = hexKey({ q, r: row.r });
      kinds += KIND_LETTERS[layout.kinds.get(key) ?? 'outside'];
      biomes += letterOf.get(layout.biomes.get(key) ?? '') ?? '?';
    }
    rows.push(kinds);
    biomeRows.push(biomes);
  }
  const file = {
    format: CITY_FILE_FORMAT,
    version: CITY_FILE_VERSION,
    name: layout.name,
    notes: layout.notes,
    template: layout.template,
    seed: layout.seed,
    radius: layout.radius,
    help: 'Hex map, pointy-top, axial (q, r). rows[i] is r = i - radius; its first letter is q = max(-radius, -r - radius). Hexes in a row sit half a hex to the right of the row above. Pieces: manifest key, hex, feet offset from the hex middle in map units (a hex is 30 wide, rows 18 apart), size against the picture\'s own.',
    legend: Object.fromEntries(Object.entries(KIND_LETTERS).map(([kind, letter]) => [letter === ' ' ? 'space' : letter, kind])),
    biomeLetters: Object.fromEntries([...letterOf].map(([id, letter]) => [letter, id])),
    rows,
    biomeRows,
    pieces: layout.pieces.map(({ id: _id, ...piece }) => ({ ...piece, dx: round(piece.dx), dy: round(piece.dy), scale: round(piece.scale, 3) })),
  };
  // One line per field, per row and per piece, so the rows read as a picture of the city.
  const lines = Object.entries(file).map(([key, value]) =>
    Array.isArray(value) ? `"${key}": [\n${value.map((v) => `  ${JSON.stringify(v)}`).join(',\n')}\n]` : `"${key}": ${JSON.stringify(value)}`,
  );
  return `{\n${lines.join(',\n')}\n}\n`;
}

/** Reads a file back; throws an Error with a readable message when it is not one. */
export function layoutFromFile(text: string): CityLayout {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error('This is not a city file (not JSON).');
  }
  const parsed = fileSchema.safeParse(json);
  if (!parsed.success) throw new Error(`This is not a city file: ${parsed.error.issues.slice(0, 3).map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')}`);
  const f = parsed.data;
  const shape = mapRows(f.radius);
  if (f.rows.length !== shape.length || f.biomeRows.length !== shape.length) throw new Error(`The city file has ${f.rows.length} rows, a map of radius ${f.radius} has ${shape.length}.`);
  const kinds = new Map<string, CityHexKind>();
  const biomes = new Map<string, string>();
  shape.forEach((row, i) => {
    const letters = f.rows[i]!;
    const biomeLetters = f.biomeRows[i]!;
    for (let q = row.qFrom; q <= row.qTo; q++) {
      const at = q - row.qFrom;
      const key = hexKey({ q, r: row.r });
      kinds.set(key, KIND_OF_LETTER.get(letters[at] ?? ' ') ?? 'outside');
      biomes.set(key, f.biomeLetters[biomeLetters[at] ?? ''] ?? Object.values(f.biomeLetters)[0] ?? 'hushedRuins');
    }
  });
  return {
    radius: f.radius,
    kinds,
    biomes,
    pieces: f.pieces.map((p, i) => ({ ...p, id: i + 1 })),
    template: f.template,
    seed: f.seed,
    name: f.name,
    notes: f.notes,
  };
}

function round(value: number, digits = 1): number {
  const k = 10 ** digits;
  return Math.round(value * k) / k;
}
