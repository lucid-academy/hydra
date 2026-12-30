import { describe, expect, it } from 'vitest';
import { FONT, FONT_SETS, fontSetFrom, headingCase, inCapitals } from '../src/ui/fonts';

/** The font files the game ships (only their names are read). */
const SHIPPED = new Set(Object.keys(import.meta.glob('../public/fonts/**/*.ttf')).map((path) => path.replace('../public/', '')));

/** The family a role asks for first, without quotes ("'Order Title', Georgia, serif" -> "Order Title"). */
const firstFamily = (stack: string): string => stack.split(',')[0]!.trim().replace(/^'|'$/g, '');

describe('font sets', () => {
  it('picks the set named by ?fonts=, and the game’s own for anything else', () => {
    expect(fontSetFrom('?fonts=order')).toBe('order');
    expect(fontSetFrom('?seed=123&fonts=seal')).toBe('seal');
    expect(fontSetFrom('?fonts=scribe')).toBe('scribe');
    expect(fontSetFrom('?fonts=comic')).toBe('book');
    expect(fontSetFrom('?fonts=toString')).toBe('book');
    expect(fontSetFrom('')).toBe('book');
  });

  it('writes in the game’s own set without a browser address, headings in capitals', () => {
    expect(FONT).toEqual(FONT_SETS.book.fonts);
    expect(inCapitals('Fraying')).toBe('FRAYING');
    expect(inCapitals('HYDRA')).toBe('HYDRA');
  });

  it('keeps a gothic set’s headings as words (blackletter capitals in a row cannot be read)', () => {
    expect(FONT_SETS.order.capitals).toBe(false);
    expect(headingCase('Fraying', false)).toBe('Fraying');
    expect(headingCase('A Tremor', false)).toBe('A Tremor');
    expect(headingCase('HYDRA', false)).toBe('Hydra');
    expect(headingCase('WORLD EVENTS', false)).toBe('World Events');
    expect(headingCase('End Turn', true)).toBe('END TURN');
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
