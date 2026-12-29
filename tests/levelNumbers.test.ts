import { describe, expect, it } from 'vitest';

// The game's texts name the depth levels and never number them (Piotr, 2026-12-29): the levels will be rebuilt more
// than once, and "level -4" would then lie. Notes for editors ("//", "about") and test-only buttons may number them.

// Every data file, read by Vite (no Node types in this project's typecheck).
const DATA = import.meta.glob<unknown>('../src/data/*.json', { eager: true, import: 'default' });
// does: stat summaries ("-1 sight"), not levels.
const SKIP_KEYS = new Set(['//', 'about', 'testLevels', 'does']);
const NUMBERED = /(^|[^\w#.])[-−–]\s?[1-9]\b|\blevel\s+[-−–]/i;

function strings(value: unknown, path: string, out: { path: string; text: string }[]): void {
  if (typeof value === 'string') out.push({ path, text: value });
  else if (Array.isArray(value)) value.forEach((v, i) => strings(v, `${path}[${i}]`, out));
  else if (value && typeof value === 'object')
    for (const [key, v] of Object.entries(value)) if (!SKIP_KEYS.has(key) && !key.startsWith('//')) strings(v, `${path}.${key}`, out);
}

describe('level names, not numbers', () => {
  it('no text the player reads numbers a depth level', () => {
    const found: string[] = [];
    for (const [file, json] of Object.entries(DATA)) {
      const all: { path: string; text: string }[] = [];
      strings(json, file.split('/').pop()!, all);
      for (const { path, text } of all) if (NUMBERED.test(text)) found.push(`${path}: ${text}`);
    }
    expect(found).toEqual([]);
  });
});
