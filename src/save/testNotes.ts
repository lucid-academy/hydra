// Piotr's notes for Claude from the test panel (TestPanel.ts): a marked part of the screen, what lies there, and his
// words. Kept in the browser until he sends them (one file, docs/TEST_NOTES.md says how to read it). Testing only.

import { readSaved, removeSaved, writeSaved } from './storage';

export const TEST_NOTES_KEY = 'hydra.testNotes.v1';
export const TEST_NOTES_FORMAT = 1;

export interface TestNote {
  /** When it was written (ISO time of the browser). */
  at: string;
  text: string;
  /** Which build: "v2" for the preview at /hydra/v2/, "main" for the game itself. */
  build: string;
  seed: number;
  generation: number;
  turn: number;
  /** 0 = the surface, -1 = the first level down, and so on. */
  level: number;
  /** Where the hydra stood. */
  hydraAt: { q: number; r: number };
  /** The marked part of the screen, in screen units (the screen is 640 × 360 of them). */
  marked: { x: number; y: number; width: number; height: number };
  /** What lies under the middle of the marked part on the map, and every picture drawn in it (manifest keys). */
  spot: unknown;
  /** The marked part as a JPEG (data URL), and the whole screen, smaller, with the part framed. */
  picture: string | null;
  screen: string | null;
}

export interface TestNotesFile {
  game: 'hydra';
  kind: 'testNotes';
  format: number;
  made: string;
  notes: TestNote[];
}

export function readTestNotes(text: string | null): TestNote[] {
  if (text === null) return [];
  try {
    const saved = JSON.parse(text) as { format?: unknown; notes?: unknown };
    return saved.format === TEST_NOTES_FORMAT && Array.isArray(saved.notes) ? (saved.notes as TestNote[]) : [];
  } catch {
    return [];
  }
}

export function loadTestNotes(): TestNote[] {
  return readTestNotes(readSaved(TEST_NOTES_KEY));
}

/** Returns false when the browser has no room for them. */
export function saveTestNotes(notes: TestNote[]): boolean {
  return writeSaved(TEST_NOTES_KEY, JSON.stringify({ format: TEST_NOTES_FORMAT, notes }));
}

export function clearTestNotes(): void {
  removeSaved(TEST_NOTES_KEY);
}

/** The file Piotr sends: every note, with a header saying what it is. */
export function testNotesFile(notes: TestNote[], made: Date): TestNotesFile {
  return { game: 'hydra', kind: 'testNotes', format: TEST_NOTES_FORMAT, made: made.toISOString(), notes };
}

/** e.g. hydra-notes-2026-12-30-1805.json (the browser's local time). */
export function testNotesFileName(made: Date): string {
  const two = (n: number) => String(n).padStart(2, '0');
  return `hydra-notes-${made.getFullYear()}-${two(made.getMonth() + 1)}-${two(made.getDate())}-${two(made.getHours())}${two(made.getMinutes())}.json`;
}
