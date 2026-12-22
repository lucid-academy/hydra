# Map art for the larger underground regions

These five source images were made with the built-in OpenAI image generator in Codex. The descriptions below are condensed prompts for recreating the artwork. Use the checked-in source pixels for an exact rebuild. The two door sprites use the first two designs from the object sheet as edit references. The hydra uses [Piotr's painting](../../../public/images/title_illustration.png) as a character reference.

## [Hydra](map_hydra_beast.png)

Draw one wingless, heavily built quadrupedal hydra in dark 16-bit pixel art. Three distinct heads fan out on short arching necks from one broad armoured chest. Brace the beast low on muscular front legs with enormous ivory talons. The highest head roars to the right, with both outer heads lower and looking outwards. Leave daylight between the heads. Match the cover's swept black spines, warm gold over bronze scales, pale throat plates, glowing amber eyes, red mouths and fangs. Three-quarter strategy view, light from the upper left. Square transparent canvas. No scenery, wings or coils. Preserve the silhouette at map scale.

The whole image maps to `map_hydra`. The game draws each idle pose from a 384 × 384 sprite on a single padded 480 × 480 canvas. Keep the toe positions fixed and check the neck joints in [mapHydra.ts](../../../src/scenes/mapHydra.ts) if the silhouette changes.

The importer and loader share [the same pixel densities](../../../src/assets/density.ts). Fixed screens use two pixels per layout unit. Map artwork uses four to twelve, with more detail for the hero than for background scenery. A 32-unit hero takes up 384 pixels at maximum canvas scale and 3× wheel zoom. The logical size and foot anchor stay fixed. New files must pass the frame dimension checks in `tests/density.test.ts`.

## [Ground deposits](key_art_deposits.png)

Create four isolated low deposits in a 2 × 2 transparent sheet. Use an elevated three-quarter view and crisp clustered pixels. In the top row draw shallow turquoise pools with ripples and a few mossy stones, small on the left and larger on the right. In the bottom row draw two sizes of wet copper-brown muck with a few pale protruding bones. Keep every object close to the floor. No jets of water or built structures.

Split at x = 804 and y = 460. In reading order, save the four rectangles as `map_moisture_ground`, `map_moisture_rich_ground`, `map_muck_ground` and `map_muck_rich_ground` with the PNG extension.

## [Map objects](key_art_map_objects.png)

Make a square 4 × 4 transparent sprite sheet for a dark fantasy strategy game. Use a consistent slightly elevated view, chunky pixels, dark contours, warm highlights and cool shadows. Separate the objects and centre each one within its own cell. Match paired structures in their active and inactive states. Each row follows the order in the table.

| Row | Left | Centre left | Centre right | Right |
| --- | --- | --- | --- | --- |
| 1 | `map_threshold_sealedDoor` | `map_threshold_sealedDoor_open` | `map_threshold_cinderBore_open` | `map_broodling` |
| 2 | `map_castle` | `map_castle_open` | `map_flame_shrine` | `map_flame_shrine_out` |
| 3 | `map_settlement_camp` | `map_settlement_village` | `map_settlement_mill` | `map_settlement_watchtower` |
| 4 | `map_tree` | `map_relight` | `map_passage_down` | `map_find` |

Cut along x = 0, 314, 627, 941, 1254 and y = 0, 298, 625, 941, 1254. Use the names above with the PNG extension. Replace the first two cells with the following edit.

## [Sealed Door](key_art_mute_doors.png)

Draw both stone masks side by side on transparency. Keep the upright door on the left and the fallen door lying face up on the right, half as tall. Preserve grey stone, ornate turquoise runes, amber edge highlights, closed eyes and a long triangular nose. Leave the entire chin smooth and uncarved. The ancestors have no mouths.

Split this sheet at x = 960 to get `map_threshold_sealedDoor.png` and `map_threshold_sealedDoor_open.png`.

## [Surface materials](key_art_surface.png)

Paint four evenly lit, low-contrast, repeating ground textures in a square 2 × 2 opaque atlas. Look straight down. In reading order use an olive meadow with worn grass, deep mossy woodland litter, warm brown hill soil with flat stone fragments, and dark blue-green water with thin horizontal glints. Use crisp clusters of pixels with no focal points, paths, trees, borders or labels.

For each quadrant take 620 × 620 pixels from (3 + 627 × column, 3 + 627 × row), counting from zero. Save as `texture_ground_surface_{field,forest,hill,water}.png` in reading order.

## Import

The individual PNGs are checked in alongside the sheets. [Aliases](../../aliases.json) skip the packed sheets and select the active sources. Run `npm run art` to rebuild the HD files and manifest, or `npm run art -- map_hydra` to import just the hero. Only the small images in [public/images](../../../public/images) ship with the game.
