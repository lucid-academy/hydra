# The Depths

**Read [AGENTS.md](../../../../AGENTS.md) first.** Withdrawn pictures (lore fixes of 2026-12-22) are in `art/archive/2026-12-22-lore/`. [Brief and prompts](../../../../docs/ART_PROMPTS_DEPTHS.md) · [Reference sketches](https://github.com/lucid-academy/hydra/tree/4daceca92bba3efcee24c1682b5610c8f541801f/art/concept/codex) · [Image sizes and files](../../../../docs/ASSETS.md#the-depths)

The source PNGs here are the inputs for the existing art importer. OpenAI image generation in Codex produced the artwork using the strategy map and Piotr's drawings as references. Use the checked-in pixels for an exact rebuild.

## Map and discoveries

The shared prompt calls for a three-quarter view from about 45° above, top-left highlights, clustered pixels, a narrow teal-black outline, four to six tones per material and clear space between silhouettes. Groups A and B pair related objects on the same transparent sheet for scale. Each region has its own sheet of three smaller groups and a landmark. The isolated subjects were split at empty gutters before import. The Ninefold standard has four pale heads to either side of the central one. The two shafts share the same 40×32 layout box and foot anchor.

The mines use sour yellow-green lanterns, the veins have dim embers, the cathedral windows glow through black glass and the city machines carry isolated turquoise runes. Ground tiles wrap in both directions. The walls wrap horizontally. The four compositions for first discovery have an 8∶3 aspect ratio with the main subject above the caption. The eight props and six patches in each region follow the frame order in the brief, counting from one in `biomes.json`. Its `scenery` lists select artwork and glows for the existing renderer.

Use `npm run art -- map_stairs_up map_stairs_down` to rebuild specific keys. To rebuild only the map and discovery art in this collection from the repository root, run the following in PowerShell.

```powershell
$keys = (Get-ChildItem art/raw/v2/depths -Filter '*.png').BaseName
node scripts/art.mjs @keys
```

## Portraits and pages

The [portraits](../../../concept/portraits/) use opaque colour planes, narrow highlights and transparent cutouts. The source files use the ID without `dialogue_`. Fit them to a transparent 384×440 canvas, centred along the bottom, in `public/portraits/`.

The [six codex leaves](../../../concept/codex/) keep the 3∶4 format, aged paper, ink diagrams, construction lines and invented marginal script from the sketches. Resize each one to 768×1024 in `public/images/` with its original name. Both sets use smooth resizing to preserve ink and paint. The codex uses indexed PNGs for delivery. Sharp settings are `{ palette: true, colours: 256, dither: 0.65, effort: 7, compressionLevel: 9 }`.

## Review

Open `/gallery/` on the local Vite server to browse full illustrations, compare props or enter a region. Click a plate to enlarge it, use the arrow keys to advance and Escape to return. The map links use the game's existing test mode and bypass saved runs. For a discovery card, append `&vista=cultMines`, `&vista=ashVeins`, `&vista=hiveCathedrals` or `&vista=hushedRuins` to a map link.
