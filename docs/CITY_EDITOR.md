# City editor

A page next to the game, for laying out a Hushed city by hand (Piotr, 2026-12-29: "like the map editor of Heroes";
GAME_DESIGN.md §5.1, the Hushed city). He builds a city and sends the file to Claude as a sample of the style the
city levels should have. Not part of the game: plain DOM and a 2D canvas, no Phaser.

- Address: `city-editor/` next to the game, e.g. https://lucid-academy.github.io/hydra/v2/city-editor/
- Code: `city-editor/index.html` (the page), `src/editor/main.ts` (drawing and input), `src/editor/cityLayout.ts`
  (the file format, tested), `src/editor/cityTemplate.ts` (templates from the game's generator, tested in
  `tests/cityEditor.test.ts`).
- Templates are the city plans in `src/data/depths.json` (`levels[].city.versions`), laid out by the game's own
  generator for the chosen seed, with buildings where `src/scenes/cityBuildings.ts` puts them. A new plan in the data
  shows up in the editor by itself.
- The palette lists every `map_*` picture in the manifest that has a file; "Miasto Hushed" shows the ones whose key
  holds `hushed`, `songChannels` or `hushedCity`. New pictures (e.g. Astra's `map_clump_hushedCity_*`) appear there
  as soon as they are in the manifest.
- The ground is painted by the game's `GroundPainter` (at 1 pixel per map unit on phones, 2 elsewhere).
- Saving: the current city is kept in the browser by itself (`localStorage` `hydra.cityEditor.current`); "Moje miasta"
  keeps named copies; "Wyślij Claude'owi" downloads the file or copies it as text.
- URL parameters (for screenshots): `?template=<id>&seed=<n>` opens a template instead of the saved city, `zoom=<z>`,
  `select=<i>` selects the i-th piece, `kinds=1` shows the kinds of hexes in colour.

## Reading a city file (for Claude)

The file is JSON (`format: "hydra-city-layout"`, `version: 1`), written to be read:

- `name`, `notes`: Piotr's name for the city and his own words about its style. Read the notes first.
- `template`, `seed`: what it was started from (`empty` for a blank map).
- `rows`: one string per hex row, `rows[i]` is r = i - radius, its first letter is q = max(-radius, -r - radius).
  Each row sits half a hex to the right of the one above, so the strings read as a squashed picture of the city.
  Letters (`legend`): `.` street, `:` square, `~` water, `#` block (houses, rock in the game), `W` wall (rock band
  between the city's rings), space: outside the map.
- `biomeRows`, `biomeLetters`: the biome of each hex, the same way.
- `pieces`: the pictures standing on the map: manifest `image` (and `frame` of a sheet), the hex (`q`, `r`), the feet's
  offset from the hex middle (`dx`, `dy`, map units; a hex is 30 wide and rows are 18 apart), `scale` against the
  picture's own size, `flip`, and `far` (seen from afar in the game).

To look at it the way Piotr saw it, open the editor and use "Wczytaj plik".
