// The city editor's file (src/editor/cityLayout.ts) and templates (cityTemplate.ts): what Piotr sends to Claude must
// read back the same, and every city plan in depths.json must open as a template.
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { emptyLayout, layoutFromFile, layoutToFile, paintHexes } from '../src/editor/cityLayout';
import { cityFromTemplate, cityTemplates } from '../src/editor/cityTemplate';

const data = loadGameData();

describe('city editor', () => {
  it('opens every city plan in depths.json as a template, with buildings', () => {
    const templates = cityTemplates(data);
    expect(templates.length).toBeGreaterThanOrEqual(3);
    for (const t of templates) {
      const city = cityFromTemplate(data, t.id, 7);
      const kinds = [...city.kinds.values()];
      expect(kinds.filter((k) => k === 'block').length, t.id).toBeGreaterThan(50);
      expect(kinds.filter((k) => k === 'street' || k === 'square').length, t.id).toBeGreaterThan(200);
      expect(city.pieces.length, t.id).toBeGreaterThan(10);
      expect(city.pieces.some(p => p.image.endsWith('Ruin')), t.id).toBe(true);
      expect(city.pieces.some(p => data.manifest.images[p.image + 'Ruin']?.file), t.id).toBe(true);
      for (const piece of city.pieces) {
        expect(piece.image).toMatch(/^map_(landmark|clump)_hushedCity/);
        expect(data.manifest.images[piece.image]?.file).toBeTruthy();
        if (piece.far) expect(piece.image).toMatch(/(landmark_hushedCity|_organHall|_amphitheatre)$/);
      }
    }
  });

  it('reads back what it saved', () => {
    const city = cityFromTemplate(data, cityTemplates(data)[0]!.id, 3);
    city.notes = 'Narrow streets, "big" squares.';
    city.pieces[0]!.flip = true;
    const text = layoutToFile(city);
    const back = layoutFromFile(text);
    expect([...back.kinds]).toEqual([...city.kinds]);
    expect([...back.biomes]).toEqual([...city.biomes]);
    expect(back.notes).toBe(city.notes);
    expect(back.pieces.map((p) => [p.image, p.q, p.r, p.flip, p.far])).toEqual(city.pieces.map((p) => [p.image, p.q, p.r, p.flip, p.far]));
    expect(layoutToFile(back)).toBe(text);
  });

  it('paints a brush of hexes and says what changed', () => {
    const city = emptyLayout(5, 'hushedRuins');
    expect(paintHexes(city, { q: 0, r: 0 }, 2, 'water')).toHaveLength(7);
    expect(paintHexes(city, { q: 0, r: 0 }, 2, 'water')).toHaveLength(0);
    expect(paintHexes(city, { q: 5, r: 0 }, 2, 'block').length).toBeLessThan(7);
  });

  it('says plainly when a file is not a city', () => {
    expect(() => layoutFromFile('hello')).toThrow(/not a city file/);
    expect(() => layoutFromFile('{"format":"x"}')).toThrow(/not a city file/);
  });
});
