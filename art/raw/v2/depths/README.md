# The Depths

**Read [AGENTS.md](../../../../AGENTS.md) first.** Withdrawn pictures (lore fixes of 2026-12-22) are in `art/archive/2026-12-22-lore/`. [Brief and prompts](../../../../docs/ART_PROMPTS_DEPTHS.md) · [Reference sketches](https://github.com/lucid-academy/hydra/tree/4daceca92bba3efcee24c1682b5610c8f541801f/art/concept/codex) · [Image sizes and files](../../../../docs/ASSETS.md#the-depths)

The source PNGs here are the inputs for the existing art importer. OpenAI image generation in Codex produced the artwork using the strategy map and Piotr's drawings as references. Use the checked-in pixels for an exact rebuild.

## Map and discoveries

The shared prompt calls for a three-quarter view from about 45° above, top-left highlights, clustered pixels, a narrow teal-black outline, four to six tones per material and clear space between silhouettes. Groups A and B pair related objects on the same transparent sheet for scale. Each region has its own sheet of three smaller groups and a landmark. The isolated subjects were split at empty gutters before import. The Ninefold standard has four pale heads to either side of the central one. The two shafts share the same 40×32 layout box and foot anchor.

The mines use sour yellow-green lanterns, the veins have dim embers, the channels catch cold light from below, the city machines carry isolated turquoise runes and the cathedral windows glow through black glass. Ground tiles wrap in both directions. The walls wrap horizontally. The five 16∶9 discoveries keep the main subject above the caption. Piotr supplied the Song Channels discovery. Earlier panoramic originals and exports are in `art/archive/2026-12-24-depth-vistas/`. The eight props and six patches in each region follow the frame order in the brief, counting from one in `biomes.json`. Its `scenery` lists select artwork and glows for the existing renderer.

The Wakers carry mining gear, including rope in place of the bell in the earlier brief. The omen shows a spiral. The Great Serpent appears only as coils around the core.

Use `npm run art -- map_stairs_up map_stairs_down` to rebuild specific keys. To rebuild only the map and discovery art in this collection from the repository root, run the following in PowerShell.

```powershell
$keys = (Get-ChildItem art/raw/v2/depths -Filter '*.png').BaseName
node scripts/art.mjs @keys
```

## Portraits and pages

The [portraits](../../../concept/portraits/) use opaque colour planes, narrow highlights and transparent cutouts. The source files use the ID without `dialogue_`. Fit them to a transparent 384×440 canvas, centred along the bottom, in `public/portraits/`.

The [seven codex leaves](../../../concept/codex/) keep the 3∶4 format, aged paper, ink diagrams, construction lines and invented marginal script from the sketches. Use `npm run art -- codex_depthsMap` to rebuild an individual leaf as a 768×1024 indexed PNG in `public/images/`. Both sets use smooth resizing to preserve ink and paint.

## Review

Open `/gallery/` on the local Vite server to browse full illustrations, compare props or enter a region. Click a plate to enlarge it, use the arrow keys to advance and Escape to return. The map links use the game's existing test mode and bypass saved runs. “Explore this map” opens the animated discovery. “View the whole map” reveals the region with the existing `reveal=1` option.
