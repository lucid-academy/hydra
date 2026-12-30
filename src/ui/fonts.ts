// The game's typefaces in one place, so a new font is a change here and nowhere else (stage "Wygląd mapy").
// The game writes in the "Księga" fonts (GAME_DESIGN.md §13): IM Fell English SC, Alegreya and Alegreya Sans,
// loaded from public/fonts/ (OFL, licences beside the files, CREDITS.md).
//
// ?fonts=order|seal|scribe tries another set on any URL (a look to try, not a test: the saved game still loads).
// The sets are proposals for Piotr to pick from (thread "Wybierz klimatyczne czcionki do gry"); their files sit in
// public/fonts/preview/ and only load when asked for. TODO(design): once he picks, that set becomes FONT and the
// others go.

export interface Fonts {
  /** Names and headings: places, shrines and blessings, biomes, the end of a battle, the title screen. */
  title: string;
  /** Longer lines read like a book: what a place or a blessing says, Game Over. */
  story: string;
  /** Everything small and quick to read: the top bar, head cards, buttons, notices. */
  text: string;
  /** Lines called out over the battle: a head severed, two growing back, a combo. */
  callout: string;
}

/** One font file, under the family name the game asks for. A variable font is pinned to one weight per family. */
interface Face {
  family: string;
  file: string;
  style?: 'normal' | 'italic';
  weight?: string;
}

interface FontSet {
  fonts: Fonts;
  faces: readonly Face[];
  /** Headings the game writes in capitals stay so (false for a gothic face: blackletter capitals in a row can't be read). */
  capitals: boolean;
}

const SERIF = 'Georgia, serif';
const PREVIEW = 'fonts/preview/';

export const FONT_SETS = {
  /** "Księga", the fonts chosen on 2026-10-06: an old printed book. */
  book: {
    fonts: {
      title: `'IM Fell English SC', ${SERIF}`,
      story: `Alegreya, ${SERIF}`,
      text: "'Alegreya Sans', sans-serif",
      callout: `'IM Fell English SC', ${SERIF}`,
    },
    faces: [
      { family: 'IM Fell English SC', file: 'fonts/IMFellEnglishSC-Regular.ttf' },
      { family: 'Alegreya', file: 'fonts/Alegreya-Regular.ttf' },
      { family: 'Alegreya', file: 'fonts/Alegreya-Italic.ttf', style: 'italic' },
      { family: 'Alegreya Sans', file: 'fonts/AlegreyaSans-Regular.ttf' },
    ],
    capitals: true,
  },
  /** "Zakon": the Order's chronicle. Gothic headings (Grenze Gotisch), a sturdy old book for the rest (Vollkorn). */
  order: {
    fonts: {
      title: `'Order Title', ${SERIF}`,
      story: `'Order Story', ${SERIF}`,
      text: `'Order Text', ${SERIF}`,
      callout: `'Order Callout', ${SERIF}`,
    },
    faces: [
      { family: 'Order Title', file: `${PREVIEW}GrenzeGotisch[wght].ttf`, weight: '600' },
      { family: 'Order Callout', file: `${PREVIEW}GrenzeGotisch[wght].ttf`, weight: '700' },
      { family: 'Order Story', file: `${PREVIEW}Vollkorn[wght].ttf`, weight: '400' },
      { family: 'Order Story', file: `${PREVIEW}Vollkorn-Italic[wght].ttf`, style: 'italic', weight: '400' },
      { family: 'Order Text', file: `${PREVIEW}Vollkorn[wght].ttf`, weight: '500' },
    ],
    capitals: false,
  },
  /** "Pieczęć": letters cut in stone like the seals and the title's HYDRA (Cinzel), a clear book face (Crimson Pro). */
  seal: {
    fonts: {
      title: `'Seal Title', ${SERIF}`,
      story: `'Seal Story', ${SERIF}`,
      text: `'Seal Text', ${SERIF}`,
      callout: `'Seal Callout', ${SERIF}`,
    },
    faces: [
      { family: 'Seal Title', file: `${PREVIEW}Cinzel[wght].ttf`, weight: '600' },
      { family: 'Seal Callout', file: `${PREVIEW}Cinzel[wght].ttf`, weight: '800' },
      { family: 'Seal Story', file: `${PREVIEW}CrimsonPro[wght].ttf`, weight: '500' },
      { family: 'Seal Story', file: `${PREVIEW}CrimsonPro-Italic[wght].ttf`, style: 'italic', weight: '500' },
      { family: 'Seal Text', file: `${PREVIEW}CrimsonPro[wght].ttf`, weight: '600' },
    ],
    capitals: true,
  },
  /**
   * "Kronikarz": a scribe's hand, like the codex pages. Calligraphic small caps (Almendra SC), stories in a
   * pen-written hand (Fondamento), the small print in a plain manuscript book face with clear numbers (Caudex).
   */
  scribe: {
    fonts: {
      title: `'Scribe Title', ${SERIF}`,
      story: `'Scribe Story', ${SERIF}`,
      text: `'Scribe Text', ${SERIF}`,
      callout: `'Scribe Title', ${SERIF}`,
    },
    faces: [
      { family: 'Scribe Title', file: `${PREVIEW}AlmendraSC-Regular.ttf` },
      { family: 'Scribe Story', file: `${PREVIEW}Fondamento-Regular.ttf` },
      { family: 'Scribe Story', file: `${PREVIEW}Fondamento-Italic.ttf`, style: 'italic' },
      { family: 'Scribe Text', file: `${PREVIEW}Caudex-Regular.ttf` },
    ],
    capitals: true,
  },
} as const satisfies Record<string, FontSet>;

export type FontSetId = keyof typeof FONT_SETS;

/** The set the URL asks for with ?fonts= (any other value, or none: the game's own). */
export function fontSetFrom(search: string): FontSetId {
  const asked = new URLSearchParams(search).get('fonts')?.trim() ?? '';
  return Object.hasOwn(FONT_SETS, asked) ? (asked as FontSetId) : 'book';
}

const chosen: FontSet = FONT_SETS[fontSetFrom(typeof location === 'undefined' ? '' : location.search)];

export const FONT: Fonts = chosen.fonts;

/**
 * A heading in the title font: in capitals where that font reads well so; a gothic face writes words instead, as
 * written ("Fraying") or, for a word in capitals, with only its first letter big ("HYDRA" -> "Hydra").
 */
export function inCapitals(text: string): string {
  return headingCase(text, chosen.capitals);
}

/** inCapitals for a set that does (true) or doesn't (false) write headings in capitals. */
export function headingCase(text: string, capitals: boolean): string {
  if (capitals) return text.toUpperCase();
  return text === text.toUpperCase() ? text.toLowerCase().replace(/(^|\s)\p{L}/gu, (letter) => letter.toUpperCase()) : text;
}

/**
 * Loads the fonts. Resolves when they can be drawn (the first scene waits, because a text keeps the font it was made
 * with); if a file fails to load, the texts fall back to the browser's own fonts named after them.
 */
export async function loadFonts(): Promise<void> {
  try {
    await Promise.all(
      chosen.faces.map(async ({ family, file, style = 'normal', weight = 'normal' }) => {
        // Brackets in a variable font's name ("[wght]") are escaped for the URL; the file keeps its own name.
        const face = new FontFace(family, `url("${file.replace(/\[/g, '%5B').replace(/\]/g, '%5D')}")`, { style, weight });
        document.fonts.add(await face.load());
      }),
    );
  } catch (error) {
    console.warn('A font failed to load; the game uses the browser’s own fonts instead.', error);
  }
}
