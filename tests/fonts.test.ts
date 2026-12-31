import { describe, expect, it } from 'vitest';
import { FONT, FONT_SETS, fontSetFrom, inCapitals } from '../src/ui/fonts';

/** The font files the game ships (only their names are read). */
const SHIPPED = new Set(Object.keys(import.meta.glob('../public/fonts/**/*.ttf')).map((path) => path.replace('../public/', '')));

/** The family a role asks for first, without quotes ("'Seal Title', Georgia, serif" -> "Seal Title"). */
const firstFamily = (stack: string): string => stack.split(',')[0]!.trim().replace(/^'|'$/g, '');

describe('font sets', () => {
  it('writes in "Pieczęć" (Cinzel, Crimson Pro), and in the earlier "Księga" only when ?fonts=book asks', () => {
    expect(fontSetFrom('')).toBe('seal');
    expect(fontSetFrom('?seed=123&fonts=book')).toBe('book');
    expect(fontSetFrom('?fonts=seal')).toBe('seal');
    expect(fontSetFrom('?fonts=order')).toBe('seal');
    expect(fontSetFrom('?fonts=toString')).toBe('seal');
  });

  it('uses the game’s own set without a browser address, headings in capitals', () => {
    expect(FONT).toEqual(FONT_SETS.seal.fonts);
    expect(FONT.title).toContain('Seal Title');
    expect(inCapitals('Fraying')).toBe('FRAYING');
    expect(inCapitals('HYDRA')).toBe('HYDRA');
  });

  for (const [id, set] of Object.entries(FONT_SETS)) {
    it(`${id}: every role has its font file, and the story font has an italic`, () => {
      const families = new Set(set.faces.map((face) => face.family));
      for (const stack of Object.values(set.fonts)) expect(families, stack).toContain(firstFamily(stack));
      const story = firstFamily(set.fonts.story);
      expect(set.faces.some((face) => face.family === story && 'style' in face && face.style === 'italic')).toBe(true);
      for (const face of set.faces) expect(SHIPPED.has(face.file), face.file).toBe(true);
    });
  }
});
