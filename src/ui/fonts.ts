// The game's typefaces in one place, so a new font is a change here and nowhere else (stage "Wygląd mapy").
// The game writes in the "Pieczęć" fonts (GAME_DESIGN.md §13, Piotr's pick of 2026-12-31): Cinzel, letters cut in
// stone like the seals and the title's HYDRA, and Crimson Pro, a clear book face. Files in public/fonts/ (OFL,
// licences beside the files, CREDITS.md).
//
// ?fonts=book shows the game in the fonts it had before, "Księga" (chosen 2026-10-06), to compare or to go back:
// a look to try, not a test, so the saved game still loads. Going back for good = 'book' in fontSetFrom below.
// Only the set in use is loaded.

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
}

const SERIF = 'Georgia, serif';

export const FONT_SETS = {
  /** "Pieczęć", the game's fonts since 2026-12-31: Cinzel for names and headings, Crimson Pro for the rest. */
  seal: {
    fonts: {
      title: `'Seal Title', ${SERIF}`,
      story: `'Seal Story', ${SERIF}`,
      text: `'Seal Text', ${SERIF}`,
      callout: `'Seal Callout', ${SERIF}`,
    },
    faces: [
      { family: 'Seal Title', file: 'fonts/Cinzel[wght].ttf', weight: '600' },
      { family: 'Seal Callout', file: 'fonts/Cinzel[wght].ttf', weight: '800' },
      { family: 'Seal Story', file: 'fonts/CrimsonPro[wght].ttf', weight: '500' },
      { family: 'Seal Story', file: 'fonts/CrimsonPro-Italic[wght].ttf', style: 'italic', weight: '500' },
      { family: 'Seal Text', file: 'fonts/CrimsonPro[wght].ttf', weight: '600' },
    ],
  },
  /** "Księga", the fonts of 2026-10-06 to 2026-12-31: an old printed book. */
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
  },
} as const satisfies Record<string, FontSet>;

export type FontSetId = keyof typeof FONT_SETS;

/** The set the URL asks for with ?fonts= (any other value, or none: the game's own). */
export function fontSetFrom(search: string): FontSetId {
  const asked = new URLSearchParams(search).get('fonts')?.trim() ?? '';
  return Object.hasOwn(FONT_SETS, asked) ? (asked as FontSetId) : 'seal';
}

const chosen: FontSet = FONT_SETS[fontSetFrom(typeof location === 'undefined' ? '' : location.search)];

export const FONT: Fonts = chosen.fonts;

/**
 * A heading in the title font, in capitals. One place decides how headings are written, so a font that reads
 * badly in capitals (a gothic one, tried in 2026-12) changes this and not every screen.
 */
export function inCapitals(text: string): string {
  return text.toUpperCase();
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
