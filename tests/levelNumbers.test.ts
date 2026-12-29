import { describe, expect, it } from 'vitest';

// The game's texts name the depth levels and never number them (Piotr, 2026-12-29): the levels will be rebuilt more
// than once, and "level -4" would then lie. Notes for editors ("//", "about") and test-only buttons may number them.
// A minus before a number elsewhere ("-1 sight") is a penalty, not a level, and passes.

const FILES = import.meta.glob<unknown>('../src/data/*.json', { eager: true, import: 'default' });
const SKIP_KEYS = new Set(['//', 'about', 'testLevels']);
const NUMBERED = /\b(?:level|on|to|from|below|above|at|reach)\s+[-−–]\s?[1-9]\b|\blevel\s+[-−–]|\([-−–][1-9]\)/i;

function strings(value: unknown, path: string, out: { path: string; text: string }[]): void {
  if (typeof value === 'string') out.push({ path, text: value });
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${path}[${i}]`, out));
  else if (value && typeof value === 'object')
    for (const [key, v] of Object.entries(value)) if (!SKIP_KEYS.has(key) && !key.startsWith('//')) strings(v, `${path}.${key}`, out);
}

describe('level names, not numbers', () => {
  it('the pattern catches a numbered level and lets a penalty by', () => {
    expect(NUMBERED.test('Level -{level}: {name}')).toBe(true);
    expect(NUMBERED.test('Meditate at a resonant place on -4 or deeper')).toBe(true);
    expect(NUMBERED.test('-1 sight')).toBe(false);
  });

  it('no text the player reads numbers a depth level', () => {
    const found: string[] = [];
    for (const [file, json] of Object.entries(FILES)) {
      const all: { path: string; text: string }[] = [];
      strings(json, file.replace('../src/data/', ''), all);
      for (const { path, text } of all) if (NUMBERED.test(text)) found.push(`${path}: ${text}`);
    }
    expect(Object.keys(FILES).length).toBeGreaterThan(10);
    expect(found).toEqual([]);
  });
});
