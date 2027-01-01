# Assets — graphics specification

Every graphic is loaded by a key from `src/assets/manifest.json`. To replace a placeholder with a picture from GPT:

1. Save the picture as `art/raw/<key>.png`, e.g. `art/raw/battle_body.png` (any size; prompts are in `docs/ART_PROMPTS.md`).
2. Run `npm run art`. It removes the magenta background, trims and shrinks the picture to the size listed below, saves it to `public/images/<key>.png` and sets `"file"` in the manifest. The saved picture has twice the pixels of the listed size in each direction, because the game is in HD (GAME_DESIGN.md §13). The originals in `art/raw/` are never changed, so the import can be run again at any time (e.g. once the palette is settled).
3. No code changes needed.

A finished PNG at the exact size can also go straight into `public/images/`, with its path (relative to `public/`) as `"file"` in the manifest.

The v2 sources live in `art/raw/v2/`. The [map art notes](../art/raw/v2/MAP.md) describe the source sheets. The aliases in `art/aliases.json` select `map_hydra_beast` and the four `_ground` deposits, retaining earlier versions as spares. Use the regular manifest key when running `npm run art -- map_hydra`.

The idle hydra and reed beds each use one PNG. The game redraws the hydra on one canvas and reuses the reed poses. When replacing `map_hydra`, check the neck joints in `src/scenes/mapHydra.ts` against the 384×384 sprite and the matching frames in `map_hydra_walk`. For the two 128×112 reed beds, check the gaps between crowns in `REEDS` in `src/scenes/mapLife.ts`. After changing either, check the outline and foot position at normal zoom with `?scene=map&seed=123`.

How `npm run art` treats each kind of image (`scripts/artImport.ts`):

- **Textures** (`texture_*`): no background; the middle square of the picture is squashed to the listed size.
- **Full-screen pictures** (`title_background`): cropped to the screen's shape and shrunk.
- **Everything else** stands on magenta: the background goes, stray specks go, and the figure is fitted into its box keeping its shape. Things that stand (soldiers, the body, decorations, objects, portraits) sit on the bottom edge of the box; others in the middle.
- **Purple** stays, even where it touches the background (since 2026-10-05): the import clears only clearly magenta pixels, magenta in shadow, and the soft edge where the background blends into the figure. Colours almost as magenta as the background itself (red and blue high, green near zero) still go with it, and a dark outline around purple and pink things still gives the cleanest edge.
- **Tinted images** (heads, mist, marks) are turned grey, the brightest part white.
- **Shrinking** gives each game pixel the most common colour of the block of pixels it covers, so no blurred colours appear.
- **Animations:** frames as `art/raw/<key>_frame1.png`, `_frame2.png`... (or several figures side by side on one picture when the manifest entry has `"frames"`), cut with one common box and saved as a strip; `"frames"` in the manifest says how many.
- **Palette:** when `art/palette.json` exists (`{"colors": ["#rrggbb", ...]}`), every colour is replaced by the nearest palette colour. There is none for now: colours stay as drawn (Piotr's decision of 2026-10-06, `GAME_DESIGN.md` §13).

General rules for all graphics (use them in every image-generator prompt):

- Pixel art, hard pixel edges, no anti-aliasing, no blur, no gradients smoother than pixel dithering.
- The game is laid out on a **640×360** screen, and every size below is in its units. The game is in HD (GAME_DESIGN.md §13): it draws at the screen's resolution and uses art with **twice the pixels** of the listed size (a 14×16 decoration is a 28×32 picture). Pictures from GPT are much bigger anyway: the import shrinks them to that.
- Palette (from `src/data/palette.json`): cold underground — near-black `#05090a`, deep teal `#0e3b3f`, swamp green `#2f4a2a`, sickly yellow-green bioluminescence `#c6e04a`; warm Order — gold `#d9a93b`, orange `#e0702a`, banner red `#9e2323`, fire `#ffcf5c`; mist — pale greenish grey `#a9b8a8`, semi-transparent.
- Mood: dark fantasy with deadpan humour. Cold mist against warm firelight.

## title_illustration

The v2 title screen uses Piotr's original opaque 1672×941 painting, one frame, stored in `public/images/title_illustration.png` outside the pixel art importer. Its one change: the second, spiny neck painted behind the long-tongued head (one head on two necks once they move) is filled with the sky plate, with a dark rim on the remaining neck (2026-12-23). The untouched original is in [art/archive/2026-12-23-title](../art/archive/2026-12-23-title/public/title_illustration.png). It fills the 640×360 layout with smooth filtering and a centred crop. The painting carries no text. The game places the name and subtitle in the clouds between the hydra and tree, and the menu below the figures.

Hand-traced masks isolate all eight heads and their necks. Eye glows follow the heads, and breath and drops start at the moving mouths. With reduced motion enabled, the game shows the static original.

The masks and pivots in `src/scenes/titleHeads.ts` and the effects in `src/scenes/titleMotion.ts` use the painting's pixel coordinates. Recheck their alignment when replacing the illustration. The gold lettering and enamel buttons are drawn from the game's fonts in `src/scenes/titleArt.ts`.

## title_sky

`public/images/title_sky.webp` is an opaque 1672×941 background, one frame, aligned to the same centred crop as `title_illustration`. Only the gaps exposed by the moving heads and necks show this layer. See the [source PNG](../art/raw/v2/key_art_title_sky.png) and [prompt](../art/raw/v2/TITLE.md).

## title_background

| | |
|---|---|
| Size | 640×360 px |
| Frames | 1 (static) |
| Anchor | top-left (0, 0) |
| Background | opaque, fills the whole screen |
| Used in | dim background of the Book of Lineages, generation and ending screens |

The original backdrop shows the Order's castle above a dark swamp, with lights in the windows and bands of mist over the water. Keep the centre calm and dark behind the book and story text.

Prompt sketch: *"Pixel art, 640x360, hard pixels, no anti-aliasing. Night over a dark swamp. On a hill to the right, a gothic castle with a cathedral spire topped by a small eternal flame, a few warm orange windows. Murky green swamp water with teal ripples, yellow-green bioluminescent spores, pale greenish mist drifting low from the left. Cold palette of teal, black and swamp green against small warm gold and orange lights. Empty dark area top centre for a title."*

## Terrain textures: texture_ground_<biome>_<kind>, texture_rock_<biome>

| | |
|---|---|
| Size | 96×67 px each: a 96×96 square squashed to the camera angle |
| Frames | 1 |
| Anchor | none (never drawn on its own) |
| Background | none: the texture fills the whole image |
| Used in | map ground and rock tiles, battle board tiles |

Real ground is not drawn hex by hex. GPT draws a square texture, straight from above and flat; the import squashes its height to 0.7 (the camera looks at the ground from about 45°), and when the game starts it cuts the tiles out of it: `map_ground_<biome>_<kind>` (30×28), `battle_tile_<biome>_<kind>` (42×46) and, from the rock texture, `map_rock_<biome>` (30×40). Each tile is cut 8 times from different parts of the texture, so neighbouring hexes differ. The game adds a 1 px darker rim to every hex face and builds the walls under its lower edges from the biome's rock texture (or the ground texture if there is no rock yet), darker on the left, lighter on the right. A tile image with its own file in the manifest wins over the texture. The battle board uses the texture of the ground the encounter stood on (water, mud, roots or salt).

Keys, one per kind of ground in each biome (`src/data/biomes.json`): `lairSwamp` (water, mud), `floodedCaves` (water, mud), `rootTangle` (mud, roots), `fungalDeeps` (water, mud), `oldCrypts` (water, mud), `saltMines` (mud, salt), and one rock texture per biome. Prompts: `docs/ART_PROMPTS.md`.

The texture should be even all over (nothing big in the middle, nothing that only works once), low in contrast, with chunky detail 2–6 px big at the game size. It does not have to tile seamlessly: the game never repeats it side by side.

## Map graphics: the underground seen from a slant

The strategic map uses the same slanted view as the battle, in the spirit of Songs of Conquest: the ground is a carpet of squashed hexes in each biome's look, rock is raised into blocks, and decorations, objects and the hydra stand up on their hexes. Rules for every map graphic, on top of the general ones above:

- Hexes are 30 px wide and 24 px tall on screen; hex centres are 30 px apart within a row and rows are 18 px apart.
- Light from the upper left. Transparent background outside the drawn shape.
- Things that stand on a hex have their **feet at the bottom middle** of the image; the game puts the feet 3 px below the hex centre.
- The numbers the game relies on are also in `src/assets/mapArt.ts`.
- Biomes (`src/data/biomes.json`) decide which ground, rock and decoration images a hex uses. A new biome needs its own `map_ground_…` and `map_rock_…` images in the manifest; with `"file": null` the game draws a placeholder from the biome's colours.
- The map has no hex tiles: the ground is painted straight from the terrain textures (`texture_ground_…`, `texture_rock_…`) as one surface, rock raised 12 px with cliffs and shadows (`src/assets/groundPainter.ts`). `map_ground_…`, `map_rock_…`, `map_mark` and `map_fog_edge` are no longer used (`map_glow` only sets the size of lights). The light, the soft shadows under things, the darkness and the line around where the hydra can go are made in code and are not art to replace.

## Map ground: map_ground_<biome>_<water|mud|roots|salt>

| | |
|---|---|
| Size | 30×28 px each |
| Frames | 1 |
| Anchor | middle of the hex face, (15, 12) |
| Background | transparent outside the tile |
| Used in | strategic map, one per open hex |

A squashed pointy-top hex seen from a slant: top point (15, 0), straight sides at x=0 and x=29 from y=6 to y=18, bottom point (15, 23). Below its two lower edges, a 4 px earth wall (only seen at the edge of the known map, where it makes the ground look like a thick carpet). Keep the face quiet, with a slightly darker 1 px rim so the grid reads faintly; decorations are drawn on top.

Current keys (biome × ground): `lairSwamp` (water, mud), `floodedCaves` (water, mud), `rootTangle` (mud, roots), `fungalDeeps` (water, mud), `oldCrypts` (water, mud), `saltMines` (mud, salt). For the first four the manifest also lists the other combinations, in case a biome's ground shares change.

- **water:** murky still water in the biome's tint, a few light ripples.
- **mud:** the biome's floor: swamp mud (Lair Swamp), wet stone and silt (Flooded Caves), dark soil (Root Tangle), purplish spongy fungal ground (Fungal Deeps).
- **roots:** dark soil with thick roots crawling across it (2 movement points: it should look slow).
- **salt:** a dry, cracked white crust with crystals catching the light (3 movement points: it should look hard going).
- In **Old Crypts** the "mud" is the floor of old catacombs: worn flagstones, dust, cracks.

Prompt sketch: *"Pixel art game tile, 30x28 pixels, transparent background. A pointy-top hexagon floor tile seen from a slanted top-down angle (squashed, 30 wide and 24 tall) with a 4 px earth edge below its lower sides. [Dark olive swamp mud / murky teal water with faint ripples / dark soil with thick crawling roots / purplish spongy fungal ground]. Low contrast, dark underground cave, hard pixels, no anti-aliasing."*

## Map rock: map_rock_<biome>

| | |
|---|---|
| Size | 30×40 px |
| Frames | 1 |
| Anchor | middle of the hex it stands on, (15, 24); its top face is raised 12 px above that |
| Background | transparent |
| Used in | strategic map, impassable rock |

The hex raised into a rough block of cave rock: the top face (same shape as a ground tile, at the top of the image) with rock walls below it down to the ground, darker on the left. It hides what stands right behind it, like a cave wall. In the biome's rock colour.

## Map decorations: map_deco_<kind>

| | |
|---|---|
| Size | 14×16 px each |
| Frames | 1 |
| Anchor | bottom middle (7, 15) |
| Background | transparent |
| Used in | strategic map, scattered over open hexes (each biome lists its kinds in biomes.json) |

Small things that make each biome feel different. They do nothing in the game. Each biome lists its kinds in `src/data/biomes.json`; pebbles lie in every biome and bones in three, so keep those two in neutral colours.

- **reeds** (the only thing that grows out of water), **bones**, **pebbles**, **stalagmite**, **puddle**, **roots**, **sprout**, **mushroom**,
- **crystal:** pale pink-white salt crystals (Salt Mines),
- **urn:** a clay burial urn, **brokenPillar:** the stump of a stone column with a fallen chunk (Old Crypts),
- **glowMushroom:** a mushroom with a bright cap; the game adds a light in the biome's glow colour around it.

## Map objects

| Key | Size | What |
|---|---|---|
| map_lair | 52×30 | The lair: a dark pool with a glowing yellow-green rim, reeds and old bones around it. Anchor: bottom middle, 9 px below the hex centre. |
| map_shrine | 26×46 | A shrine of the Great Serpent: a stone pillar on a plinth, a serpent coiled round it, a glowing teal gem on top. |
| map_passage | 40×64 | The way up to the surface. Worn stone steps climb between mossy rocks. Leave the space above them clear for the light. |
| map_passage_light | 40×64 | Translucent rays and dust drawn in code over the underground steps, with the same anchor and visibility as the passage. |
| map_muck | 18×7 | Low clods of copper-brown clay, a tuft of green and a slow bubble. |
| map_moisture | 18×8 | Groundwater in a low turquoise pool edged with mossy pebbles. |
| map_encounter_1, _2, _3 | 22×36, 36×38, 44×40 | The Order under a red banner with a gold flame. One standard bearer at tier 1, two soldiers with a shield at tier 2, three with a plumed captain and a torch on the right at tier 3. |
| map_hydra | 32×32 | A single dark bronze beast with a plate-armoured chest, planted talons and three crested heads. The 384×384 sprite has space around the jaws to keep them distinct. |
| map_patrol | 26×30 | Two soldiers of the Order in red tabards marching right without a banner. The front soldier carries a lantern at the top right. The map adds warm light around it. |
| map_messenger | 14×22 | A running courier with a red hood, a satchel at his hip and a sealed white letter in his hand. |
| map_expedition | 40×38 | Four soldiers in red tabards marching under a banner with a gold flame, with lit torches at both ends. |
| map_great_burning | 40×52 | Four soldiers carrying a Master of the Order in ivory robes and a gold mitre, seated high in a gilded chair under a red canopy. The tallest group on the map. |
| map_broodling | 14×14 | A Broodling (M3): a hatchling hydra with one small head, green and wet, glowing eye. Shown as a scout on the map and, flipped, guarding the lair round its pool. Drawn in code for now. |
| map_egg | 6×8 | A hydra egg in the lair (M3): pale, speckled, a little luminous; up to six sit round the pool. One that is hatching wobbles (in code). Drawn in code for now. |

All objects: 1 frame, anchor at the feet (bottom middle) unless noted, transparent background.

## Lost patrols and refuges

The seven `map_order_*` figures in [lostOrder](../art/raw/v2/lostOrder/) stand on their bottom centre at 8× density. The patrols and knights use 26×30 boxes, Outpost Nine 30×30, the lamp camp 32×26 and the chapel 32×30. Each named site uses its own `mapFigure` in `events.json`. The last lamp, the outpost and the last knight also have 336×112 event paintings at 2× density.

## Map thresholds: map_threshold_<id>, map_threshold_<id>_open

Thresholds are the few ways through the rock bands between the rings of the world (`GAME_DESIGN.md` §9.3, `src/data/world.json`). Each has two images: **closed** (it blocks the tunnel; the hydra has to deal with it) and **open** (what is left once it is dealt with). 1 frame each, transparent background.

**Closed** (`map_threshold_<id>`): 30×30 px (`rootWall` and `sealedDoor` 30×32). Anchor: bottom middle; the game puts it **10 px below the hex centre**, at the front of the hex, so it fills the tunnel. The hex under it is drawn as the floor it will have when open. Rock in the row in front may hide its lowest few pixels, so put the important part in the upper two thirds.

| Key | What |
|---|---|
| map_threshold_rubbleChoke | A mound of fallen boulders and broken stone filling the tunnel, biggest stones at the bottom. Grey-brown, lighter than the cave floor so it reads as rubble. Dug through over a few turns. |
| map_threshold_rootWall | Roots as thick as a man's leg grown across the tunnel every which way, a darker tangle behind them. A Biter gnaws through. |
| map_threshold_saltPlug | A block of white rock salt sealing the tunnel. Someone began carving a saint's face into it and stopped after the brows, one eye and a nose. An Acid Spitter dissolves it. |
| map_threshold_smoulderingSeam | A wall of black coal, cracked, glowing orange from inside, a few threads of smoke. The game adds an orange light. A Mist Breather smothers it. |
| map_threshold_sealedDoor | A round door of grey-purple stone across the tunnel, no handle, no hinge, no keyhole; in the middle a long calm face with closed eyes and no mouth; thin teal arcs (#7fe0d6) around it like rings of sound. The game adds a faint teal light. Only a step of the quest "The Silent Song" opens it (one per world, between rings 2 and 3). |

`draughtCrack` has no closed image: while hidden it looks like plain rock, and the game draws drifting air (`map_draught`) on the hexes next to it. Neither has `cinderBore`: the Cinderkin melt it during an event, and it appears open.

**Open** (`map_threshold_<id>_open`): 30×22 px. They **lie flat on the hex** (drawn under everything that stands): anchor bottom middle, 10 px below the hex centre, so the image covers the hex face, its top edge at the top point of the face. Keep them low and quiet, like a stain on the floor. Exception: `map_threshold_oldWorkings_open` is 30×30 and **stands** like a closed one (feet 10 px below the hex centre).

| Key | What |
|---|---|
| map_threshold_rubbleChoke_open | Rubble pushed to both sides of a way dug through, a clear path in the middle. |
| map_threshold_rootWall_open | Gnawed root stumps at both sides, the bitten ends pale; wood chips on the floor. |
| map_threshold_saltPlug_open | A crust of white salt round the edges where the plug was, a little puddle of brine in the middle. |
| map_threshold_smoulderingSeam_open | A patch of grey ash with a few dull red embers, smothered. |
| map_threshold_draughtCrack_open | A dark, jagged crack across the floor, wide enough to squeeze through, pale wisps of air rising from it. |
| map_threshold_cinderScar_open | A patch of black glass where the rock melted long ago, a few orange specks still warm (made by the Cinderkin, tiny fire insects, in huge numbers). |
| map_threshold_sealedDoor_open | The round stone door lying flat where it fell, the mouthless face looking up, cracked, its teal arcs gone dark. |
| map_threshold_cinderBore_open | A fresh tunnel floor melted by the Cinderkin: soft black glass with bright orange and yellow runnels of molten rock. The game adds a flickering orange light on every hex of the tunnel while it is hot (3 turns). |
| map_threshold_oldWorkings_open | The mouth of an old shaft of the Order: two timber props and a beam, cut dead straight, rails running in, a long-dead lantern of the Order (gold) hanging on a nail. |

## Map places: map_place_<id>

Places are the things worth finding in the world (`src/data/world.json`, `places`). 1 frame each, transparent background, **feet at the bottom middle**, which the game puts 3 px below the hex centre, like every standing object. Light from the upper left. The game adds a soft light over most of them (`PLACE_GLOWS` in `src/scenes/MapScene.ts`), so a glowing part can stay modest.

**Landmarks** are tall, one per biome, meant to be recognised from afar. When one stands in front of the hydra, a closed threshold, an encounter or a shrine, the game makes it see-through (anything 40 px or taller), so the bottom of a landmark can be busy but the silhouette should read on its own.

| Key | Size | Biome | What |
|---|---|---|---|
| map_place_sunkenOak | 40×46 | Root Tangle | A whole oak that fell through the ceiling and landed upside down: its roots spread up like a crown, its branches dug into the floor, one green leaf out of spite. |
| map_place_drownedChapel | 34×46 | Flooded Caves | The bell tower of a chapel of the Order standing out of black water: grey stone, a pointed spire, a golden bell in the arch. |
| map_place_ossuaryCathedral | 40×46 | Old Crypts | A gothic cathedral front built of bone: a tall arch, a rose window ringed with skulls, a gable, a candle glowing inside the dark door. |
| map_place_saltSaint | 28×46 | Salt Mines | A tall statue of a miner carved from white salt, holding his pick, standing on a plinth, licked to a shine. |
| map_place_motherCap | 46×46 | Fungal Deeps | A giant mushroom whose cap is the ceiling of the cave: a wide purple cap, a pale stalk, gills glowing pink-white underneath. |

**Locations** (1–2 per biome) and **rare places**:

| Key | Size | What |
|---|---|---|
| map_place_undertow | 34×20 | Flooded Caves. A round pool of black water turning in a slow spiral, pale teal streaks on it. Lies low. |
| map_place_gallowsRoots | 32×32 | Root Tangle. Roots grown down from the Order's gallows tree above, hanging from a beam of root, holding skulls and bones, filed neatly. |
| map_place_brineLake | 38×22 | Salt Mines. A still lake of pale grey-green brine with a thick white salt rim. Lies low. |
| map_place_ninefoldCamp | 36×32 | Salt Mines. A camp of the Ninefold (the few cultists who see the hydra as a manifestation of the Serpent; they support it but do not worship it): a patched tent, a small fire, and a green banner with nine little heads on it. |
| map_place_myceliumWhisper | 34×22 | Fungal Deeps. A web of glowing purple mycelium spreading over the floor from one bright point. Lies low. |
| map_place_silentBell | 26×36 | Fungal Deeps. A big stone bell of the Hushed hanging in a stone frame, overgrown with purple fungus, a faint teal line of humming under it. |
| map_place_lostSurvey | 30×22 | Rare, in a dead end. The bones of a survey party of the Order, still holding their instruments: a brass instrument on a tripod, scattered papers. |
| map_place_hushedStair | 32×36 | Rare, ring 3. Stone stairs going down to a dark doorway with a door that has no handle on this side; faint teal lines humming on the door. |

## Map finds: map_remains, map_hoard, map_muck_rich, map_moisture_rich

1 frame each, transparent background, feet at the bottom middle (3 px below the hex centre).

| Key | Size | What |
|---|---|---|
| map_remains | 22×14 | Someone who died here, lying down: a skull, ribs, long bones, what is left of a satchel. Greyed out by the game once searched. |
| map_hoard | 26×20 | Supplies somebody piled up: a wooden chest with a gold clasp, a sack, a flask of water, a bone. |
| map_muck_rich | 24×10 | A larger bank with a half-buried rib cage, moss and two bubbling spots. |
| map_moisture_rich | 24×10 | Several adjoining pools with separate ripples. |

## Map helpers: map_glow, map_mark, map_fog_edge, map_draught, map_echo, map_track_print, map_track_ripple

Can stay code placeholders:

- **map_glow** (64×64): a soft round light in white; the game tints it and adds it on top (lair, shrines, springs, glowing fungi, torches).
- **map_mark** (30×24): the outline of a squashed hex in white, tinted by the game to show where the hydra can go this turn.
- **map_fog_edge** (30×28): a ragged pattern of dark pixels laid over known hexes next to the unknown, so the darkness doesn't end in a hard line.
- **map_draught** (24×16): three pale wavy streaks of moving air in gusts, bright in the middle and fading at the ends. Drawn over the hexes next to a hidden threshold, drifting and pulsing; centred 4 px above the hex centre.
- **map_echo** (16×16): a bright dot with two pairs of arcs spreading left and right, like sound. Floats 16 px above a hex at the edge of the known map, where an echo of a place was heard, until the place is seen.
- **map_track_print** (7×6): one claw print of the hydra pressed into mud, seen at the map's slant: three thin claw marks pointing up (away from the viewer) and an oval pad, a dark hollow with a lighter lip of mud on its near edge, transparent around. The game lays it where her feet come down (soft ground only), flips it for the right feet and when she walks toward the viewer, and fades it after a while.
- **map_track_ripple** (16×8): a thin flat ring on dark water, brighter on its near half, transparent inside and around. Spreads and fades where her feet come down in water.

## Battle graphics: the slanted view

The battle is a board of hexes seen from a slant (like the board in Into the Breach, but made of hexes), with the hydra's body in the middle. Rules for every battle graphic, on top of the general ones above:

- **Seen from a slant:** the ground is squashed (a hex is 42 px wide and 36 px tall on screen); people and the hydra stand up and are seen from the side and a little from above (three-quarter view).
- **Everyone faces right.** The game mirrors them when they face left.
- Light from the upper left. Transparent background (tiles only have transparency outside the hex).
- The board is 13 hexes across and 9 rows deep. Hex centres are 42 px apart within a row and rows are 27 px apart.
- The numbers that the game relies on (tile sizes, the body's anchor, where feet stand) are also in `src/assets/battleArt.ts`.

## Battle tiles: battle_tile_<biome>_<ground|water>

| | |
|---|---|
| Size | 42×46 px each |
| Frames | 1 |
| Anchor | centre of the top face, (21, 18) |
| Background | transparent outside the tile |
| Used in | battle board; one tile per hex |

The battle board looks like the place of the encounter: the tiles of its biome, and the `water` tile if the encounter stood in water. Current keys: `lairSwamp`, `floodedCaves`, `rootTangle`, `fungalDeeps`, `oldCrypts`, `saltMines`, each with `_ground` and `_water`. With `"file": null` the game draws a placeholder from the biome's colours in `src/data/biomes.json`.

Two parts, one under the other:

- **Top face (upper 36 px):** a pointy-top hex squashed vertically: top point at (21, 0), straight sides at x=0 and x=41 from y=9 to y=27, bottom point at (21, 35). Keep it quiet and low-contrast (soldiers, heads and HP bars are drawn on top) with a 1 px darker rim, so neighbouring hexes read as separate fields.
- **Wall (lower 10 px):** earth under the two lower edges of the hex, as if the board were a thick slab: darker on the left half, a little lighter on the right, a few darker horizontal layers. Only the front row of the board shows its walls; the next row covers the rest.

The battle board has no tiles when its ground has a texture: the whole board is painted from the texture as one surface, walls along the front edge (`paintBoard` in `src/assets/terrain.ts`), with a faint line along the sides of the hexes. The line round a head's reach, the rings round targets, the light, the torch glow and the soft shadows are made in code and are not art to replace.

The ground should match the biome's map ground (see map_ground_*), only larger: swamp mud, wet stone, dark soil with roots, spongy fungal ground; the water tiles are murky still water in the biome's tint.

Prompt sketch: *"Pixel art game tile, 42x46 pixels, transparent background. A pointy-top hexagon floor tile seen from a slanted top-down angle (squashed vertically, 42 wide and 36 tall), [dark olive swamp mud / wet grey-green stone / dark soil with roots / purplish spongy fungal ground / murky still water], subtle detail and a 1 px darker rim; below its two lower edges a 10 px thick earth side wall, darker on the left, slightly lighter on the right, like a board game slab. Hard pixels, no anti-aliasing, dark fantasy underground."*

## battle_body

| | |
|---|---|
| Size | 144×110 px |
| Frames | 1 (static for now) |
| Anchor | middle of its footprint, (72, 70) from the left and top edges (`BODY_FOOT` in `src/assets/battleArt.ts`) |
| Background | transparent |
| Used in | battle, the hydra's Body |

The hydra's torso seen from the side and above, **without heads and necks** (the game draws the necks, and the heads are separate images). Since 2026-10-06 it is drawn in the style of the cover and the head portraits: a heavy mound of thick serpent coils, old bronze scales in a near-black net, pale cream belly plates along the sides of the coils, dark olive moss (prompt: `docs/ART_PROMPTS.md`, section "Hydra w bitwie"). The lowest coil covers the seven hexes and overhangs them a little at the sides; the coils pile up into a crown about 70 px above the anchor. It has no front or back: necks leave it in every direction and soldiers stand all around it, so no tail and no head-shaped bumps.

The necks leave the body on an oval round the crown: its middle 40 px above the anchor, 34 px to either side and 14 px to the front and back (`NECK_RING`), each on the side its head looks to. The game draws them in the body's colours: the dark net as the outline, bronze scales, a lit stripe on the upper left and the cream belly plates on the side the head looks to.

GPT drew the coils wider than the prompt's 144×128 (about 4 to 3), so the image is 144×110. The first body (2026-10-03) was a squat green mound, 132×110 with its anchor at (66, 66); it stays in the repository's history.

## battle_head

| | |
|---|---|
| Size | 36×18 px (the jaw: 36×9 px) |
| Frames | 1 (static for now) |
| Anchor | centre |
| Background | transparent |
| Used in | battle, one per head, at the end of its neck |

One hydra head seen from the side, **snout pointing right**, a glowing eye, a long mouth line. Draw it in **pale grey / white with a dark outline**: the game tints it with the colour of the head's class (from `src/data/heads.json`), so one image serves all classes. It stays in use until each class has its own head (next section).

Real art comes in two parts, so the game can open the mouth: **battle_head** is the head without its lower jaw (36×18, the art sits at the bottom middle of the image) and **battle_head_jaw** is the lower jaw alone (36×9, the art sits at the top right, so the tips of both jaws line up). The game hangs the jaw under the head, both centred on the same point, the jaw's top edge overlapping the head's bottom edge by 3 px (`JAW_OVERLAP` in `src/assets/battleArt.ts`), so the teeth interlock and the mouth is shut. To bite, the jaw turns around its back end (the leftmost drawn pixel of the jaw image, found by the game). GPT draws both parts side by side on one picture (`art/raw/battle_head.png`) and the import splits them. The placeholder head has its jaw drawn in, so its battle_head_jaw stays empty.

The size was 20×14 until the first GPT head (2026-10-03): GPT drew it at about 43×21 pixels of its own, and squeezed to 20 px it turned to noise. At 36 px it keeps its eye, teeth and crest.

## Class heads: battle_head_<class>, battle_head_<class>_jaw

| | |
|---|---|
| Size | head and jaw, width × height in px: biter 40×24 and 40×12; acidSpitter 38×26 and 38×12; mistBreather 38×24 and 38×12; screamer 38×28 and 38×12; glutton 38×24 and 38×22 (the swollen throat hangs from the jaw); spare 32×18 and 32×10; strangler 44×18 and 44×10; tender 40×26 and 40×12; lantern 40×34 and 40×12 (the lure rises above the head). Only the Biter's (and the old green Spare's) are measured from a picture; the others are guesses from the portraits, tuned when each is imported. |
| Frames | 1 (static; the game animates it, as battle_head) |
| Anchor | centre, as battle_head |
| Background | transparent |
| Used in | battle, every head of that class |

Each head class gets its own head and jaw (GAME_DESIGN.md §13), drawn from its painted portrait in `art/concept/portraits/` and in its own colours: the game does **not** tint them. They come in the same two pieces as battle_head: GPT draws the head without its lower jaw and the jaw alone side by side on one picture (`art/raw/battle_head_<class>.png`), the import splits them, the head sits at the bottom middle of its image and the jaw at the top right. The class's feature (bolt, hood, gills, bone pipes, lure and so on) belongs to the head piece and may make it taller or longer than the skull, so each class's size is tuned in the manifest after its import, to keep the skulls about the same size (the Biter's is the biggest). Prompts: `docs/ART_PROMPTS.md`, section "Hydra w bitwie".

The battle shows a class's own head as soon as its image is imported, and the tinted battle_head for the classes still without one. The Biter has its own head since 2026-10-06. Moss hangs below the Biter's mouth, so its jaw tucks 11 px under the head image instead of 3 (`JAW_OVERLAP_BY_CLASS` in `src/assets/battleArt.ts`); each new head gets its number at import, from where its mouth line is.

## Order soldiers: battle_enemy_manAtArms, battle_enemy_headhunter, battle_enemy_torchbearer

| | |
|---|---|
| Size | 26×38 px each |
| Frames | 1 (static for now; the game makes them bob, hop and lunge) |
| Anchor | feet, at the bottom middle (13, 37) |
| Background | transparent |
| Used in | battle, one per soldier standing on a hex |

People of the Order of the Eternal Flame, standing, seen from the side and a little from above, **facing right**, holding their gear on the right side (towards the enemy). Each must be recognisable at a glance by colour and gear:

- **battle_enemy_manAtArms:** banner-red tabard with a small gold flame, steel helmet with a visor, a sword held upright. Drawn since 2026-10-06 (plate armour, a red cape and a small shield, like the cover); the other two are still drawn in code.
- **battle_enemy_headhunter:** dark blood-red, broader build, a big axe.
- **battle_enemy_torchbearer:** a lay brother in a brown habit, tonsured head, no helmet, carrying a burning torch: the only bright, warm flame on the board. The middle of the flame is **10 px right of and 32 px above the feet** (in the HD picture 20 and 64 px; `TORCH_FLAME` in `src/assets/battleArt.ts`): in HD the torch's light and glow shine from there.

A new enemy type needs an image with the key `battle_enemy_<type id from enemies.json>`; without one, the game shows the Man-at-Arms.

## The Order's new people (M3): battle_enemy_crossbowman, battle_enemy_titheCollector, battle_enemy_knight, battle_enemy_masterOfTheOrder

| | |
|---|---|
| Size | 28×38 (crossbowman), 26×40 (Tithe Collector), 28×40 (knight, Master) px |
| Frames | 1 (the game makes them bob, hop and lunge) |
| Anchor | feet, at the bottom middle |
| Background | transparent |
| Used in | battle, from Alert stage 75 (the Master: the Great Burning) |

Same look, angle and facing as the soldiers above (facing right, gear on the right side). Each must read at a glance:

- **battle_enemy_crossbowman:** red tabard over a padded jack, open steel cap, a crossbow held level, a quiver at the hip. Lighter than the Man-at-Arms.
- **battle_enemy_titheCollector:** a clerk, not a soldier: dark violet-black robe, a wide black hat, an open ledger in his hand, a purse at the belt. Thin and very upright.
- **battle_enemy_knight:** a Knight of the Eternal Flame: full white-and-steel plate, a closed helm with a red plume, a white tabard with a red flame, a long sword. The heaviest figure on the board after the Master.
- **battle_enemy_masterOfTheOrder:** the boss. Deep red robes over gilded plate, a tall gold-crested helm, a great burning torch held high (its flame at the same place as the Torchbearer's, 10 px right of and 32 px above the feet, so its light and glow shine from there). He can be drawn taller than 40 px; then the manifest gets his size and he stays anchored at his feet.

## battle_broodling

| | |
|---|---|
| Size | 16×14 px |
| Frames | 1 (the game makes it hop, lunge and wriggle) |
| Anchor | feet, at the bottom middle (8, 13) |
| Background | transparent |
| Used in | the battle for the lair: Broodlings guarding it stand on hexes round the body |

A hatchling of the hydra, the same bronze scales as her body, one small head on a short neck, mouth open, facing right. About the size of a soldier's boot: it should look brave and far too small.

The Order looks like the soldiers on the game's cover (plate armour, red tabards and capes, red banners), with a gold flame as its emblem instead of the cover's lion. Prompts: `docs/ART_PROMPTS.md`, section "Zakon i hydra na mapie, Zakon w bitwie: próba".

## dialogue_<class>, dialogue_oldMotherToad

| | |
|---|---|
| Size | as painted (now about 330–445 px; the manifest gives half of that, in screen units) |
| Frames | 1 |
| Anchor | bottom-left (heads), bottom-right (Toad) |
| Background | transparent |
| Used in | the dialogue screen (M5) |

Painted dialogue portraits (GAME_DESIGN.md §13), one per head class (`dialogue_biter`, `dialogue_acidSpitter`, ...) and `dialogue_oldMotherToad`. Files in `public/portraits/<id>.png`, copied as they are from `art/concept/portraits/` (not through `npm run art`: they are not pixel art and are scaled smoothly). A head is shown 196 units tall, Old Mother Toad 250 units wide, standing on the text box. Everyone looks right in the painting; on the right side of the screen the game mirrors the portrait. A bigger painting just needs new width and height in the manifest (half its pixels). New speakers (prisoners, Masters of the Order, ancestors) get a key of their own.

## portrait_oldMotherToad

| | |
|---|---|
| Size | 128×160 px |
| Frames | 1 |
| Anchor | top-left |
| Background | transparent |
| Used in | nothing: the dialogue screen uses the painted `dialogue_oldMotherToad` |

Old Mother Toad, guardian of the lair and mentor: a bust (head and shoulders), seen from the front and turned a little to the side. Portraits are a separate shot and don't follow the game camera.

Since 2026-10-04 dialogue portraits are painted (GAME_DESIGN.md §13); since M5 the painted one is in the game. This pixel portrait is kept, unused, until Piotr decides about it.

## battle_stump, battle_scar

| | |
|---|---|
| Size | 10×8 px each |
| Frames | 1 |
| Anchor | centre |
| Background | transparent |
| Used in | battle, on the rim of the body where a head was severed |

- **battle_stump:** a fresh neck stump seen from a slant: a raw dark red oval with a darker rim. Two new heads will grow from it.
- **battle_scar:** the same stump burnt shut: charred black-brown, no red. Nothing grows from it.

## battle_mist_puff

20×11 px, anchor centre. A small puff of mist: solid middle breaking up into scattered pixels at the edge, **white**. The game tints it pale greenish grey (or yellow-green when the Mist turns to Acid Fog) and floats a few of them over each misty hex. Can stay a code placeholder; in HD, without a file, the game floats soft puffs made in code instead.

## battle_shadow, battle_hex_mark, battle_hex_fill

Helpers that can stay code placeholders:

- **battle_shadow** (22×7): a plain oval, drawn black and half see-through under each soldier's feet.
- **battle_hex_mark** (42×36): the outline of a squashed hex in white, tinted by the game to show a head's reach, targets and where the body is going.
- **battle_hex_fill** (42×36): the same hex filled white, tinted pale for Mist over a hex.

In HD the game draws soft shadows, lines and soft Mist patches in code instead, so these three are only for the classic game.

## map_event

| | |
|---|---|
| Size | 16×24 units (32×48 px) |
| Frames | 1 |
| Anchor | bottom middle, on the hex's ground |
| Background | transparent (magenta `#FF00FF` in the GPT image) |
| Used in | the map: an event site (M5); it disappears once the event is done |

A leaning stone with the Serpent's teal spiral carved into its face, moss on the edges and pale mushrooms at its foot. The game adds a faint teal light at the spiral.


## map_cultists, map_cinderkin, map_cinder_shaft (depth levels, 2026-12-22)

| | |
|---|---|
| Size | map_cultists 26×24 units (208×192 px), map_cinderkin 28×16 (224×128 px), map_cinder_shaft 30×22 (240×176 px) |
| Frames | 1 |
| Anchor | bottom middle, on the hex's ground |
| Background | transparent (magenta `#FF00FF` in the GPT image) |
| Used in | On the map, a group of the Discordant, a lone grazing Cinderkin and a round shaft melted straight down into the rock. |

## battle_enemy_discordantBrother, battle_enemy_oneCoilZealot, battle_enemy_cinderMite, battle_enemy_cinderDrone

| | |
|---|---|
| Size | Brother and Zealot 26×38 units (52×76 px); cinderMite 20×16 (40×32 px); cinderDrone 48×26 (96×52 px) |
| Frames | 1 (animated in code) |
| Anchor | bottom middle, feet on the hex |
| Background | transparent |
| Used in | battles started by events on the deeper levels. Brother: a ragged cultist in a sackcloth robe with scales sewn on, a torch. Zealot: shaved head, a single coiled rope over the shoulder, an axe. Mite: a handful of rice-sized insects of hot rock, glowing. Drone: a long segmented grub of cooled lava with glowing seams. |
## The surface (M4)

Fields, woods, hills, villages and the Order's castle share the underground map's camera angle (GAME_DESIGN.md §5.6, §5.7). Draw objects in daylight with the light from the upper left, a transparent background and the feet at the bottom middle. The game darkens the scene at night. The [surface sources](../art/raw/v2/MAP.md) supply the ground, trees, buildings and units. Surface outcrops share the mossy rock and cliff face of Lair Swamp. The remaining fallback drawings live in `src/assets/surfacePlaceholders.ts`.

### Surface textures: texture_ground_surface_<field|forest|hill|water>, texture_rock_surface

The same kind of textures as the underground ones (see "Terrain textures" above: 96×67 each, a 96×96 square squashed to the camera angle). The surface biome is `surface` in `src/data/biomes.json`, and its grounds are `field` (most of it), `forest`, `hill` and `water`. The map is painted from them, and the battle board up there from the texture of the ground the fight stood on. Without them the game paints speckled ground from the biome's colours (`grounds` in biomes.json). Woods get their trees from `map_tree`, standing on top, so the forest texture is only the forest floor. `map_ground_surface_*`, `map_rock_surface` and `battle_tile_surface_*` are listed in the manifest like every biome's, but the painted ground replaces them.

### Surface map objects

[Raid stages](../art/raw/v2/raids/) use fixed canvases at eight pixels per layout unit. Import removes magenta without trimming, scaling or moving the surviving parts. All stages line up with the standing PNG at bottom centre. The fallen tower uses the wider 192×176 box with the same feet. Drowned pictures retain the original roof position. In the game the waterline in `raidShow.json` descends to the hex's front edge. The [gallery](../public/gallery/#raids) shows the original canvases.

| Key | Size | What |
|---|---|---|
| map_castle | 56×52 | A pale stone castle of the Order with pennants on red tiled towers and a lowered portcullis. |
| map_flame_shrine | 22×34 | A Flame Shrine, burning: a pillar on a plinth, a gold bowl with a tall flame. Its light shines **27 px above the feet** (54 px in HD). Its guard (`map_encounter_*`) stands beside it, 12 px to the right and 2 px in front, so keep the shrine narrow. |
| map_flame_shrine_out | 22×26 | The same shrine put out by the hydra: the bowl cold and wet, no flame, mist spilling over it. Shorter, because the flame is gone. No light. |
| map_settlement_camp | 32×26 | A camp of the Order: two tents, a flagpole, a campfire in front. The fire's light is **4 px above the feet**. |
| map_settlement_village | 38×28 | Straw roofs and a small grey church with a red steeple. |
| map_settlement_mill | 32×32 | A watermill: a house and its wheel (the water is the map's). |
| map_settlement_watchtower | 18×38 | A timber watchtower with a red roof, ladder and pennant. |
| map_settlement_village_damaged | 38×28 | The village mid-raid: half a roof caved in, fence pushed over, church wall cracked. Drawn over the standing sprite (same canvas, same walls in place) so the game can cross-fade. Prompt: ART_PROMPTS_SCENES.md pack 9. |
| map_settlement_mill_damaged | 32×32 | The mill mid-raid: wheel askew, hole in the roof. Over the standing sprite. |
| map_settlement_watchtower_damaged | 18×38 | The tower mid-raid: one leg bent, leaning, rails broken. Over the standing sprite. |
| map_settlement_village_ruin | 38×28 | Trampled: roofs collapsed into the walls, steeple lying broken, only low walls. Bottom middle, same footprint. Until it exists the game shows the village darkened, cut off at the top, with `map_ruin_rubble`. |
| map_settlement_mill_ruin | 32×32 | Trampled: wheel torn off and broken, roof caved in. Bottom middle. |
| map_settlement_watchtower_ruin | 24×22 | Trampled: legs snapped, platform on its side, pennant in the mud. Low and wide. Bottom middle at the standing tower's feet. |
| map_settlement_village_drowned | 38×28 | Sunk to the windowsills in flat bog water, tilted, reeds, mist. Same canvas as the standing village. |
| map_settlement_mill_drowned | 32×32 | Sunk to the upper windows, wheel half under. Same canvas. |
| map_settlement_watchtower_drowned | 18×38 | Sunk to the platform, leaning. Same canvas. |
| map_settlement_village_emptied | 38×28 | Whole but abandoned: doors open, windows dark, no smoke, cart left in the lane. |
| map_raid_debris | 6 × 8×8 | Flying pieces in one row: thatch, plank, charred beam, stone, roof tile, spoke. |
| map_raid_dust | 6 × 32×24 | One dust cloud from burst to gone, six frames in a row. |
| map_villager_flee | 4 × 8×12 | A peasant running right, arms up; the game mirrors it. |
| map_ruin_rubble | 30×14 | Drawn in code: stones, charred beams and wet thatch laid over a raided settlement that has no ruin picture yet. |
| map_tree | 20×20 | A broad oak. Trees in a stand vary in size and position. |
| map_find | 16×12 | A small wooden chest and sealed scroll. It disappears once taken. |
| map_quest_seal | 9×12 | The mark of a quest (quests.json): a small round red wax seal with a coil pressed into it, two short dark-red ribbon ends hanging below it, notched at the tips. It floats just above the figure of a site where a step of a quest waits for her, like the sign over a Seer's Hut. Transparent background, anchor bottom middle. Drawn in code until a painted file comes (8 file pixels per unit, like the map's other icons). |
| map_relight | 26×30 | Torchbearers going to light a shrine again (§5.7): two lay brothers, a lit torch, a ladder. They walk the map like a patrol. |
| map_bellows | 30×34 | Bellows Brothers (§5.6): two lay brothers of the Order, one with a little windmill wheel on a tall pole, one with a big leather bellows. They walk the map like a patrol, to dry a mist source. Bottom middle. |
| map_mist_source_oxbowPond | 30×22 | Mist source (§5.6): a small crescent pond left by the river, reeds at both tips. Lies flat, bottom middle. Asleep it gets a faint mist-coloured glow from the game; awake it stands in its own mist. |
| map_mist_source_millDam | 30×20 | Mist source: a small plank-and-clay dam across a stream, water higher behind it. Lies flat, bottom middle. |
| map_mist_source_oldWell | 24×28 | Mist source: an old stone well with a little roof, no bucket. Stands, bottom middle. |
| map_mist_source_sunkenMeadow | 30×20 | Mist source: a wet hollow in a meadow, puddles, a straight drainage ditch. Lies flat, bottom middle. |
| map_mist_source_woodlandSpring | 32×40 | Mist source: an old alder with a spring between its roots and a blank sign nailed to the trunk. Stands, bottom middle. |
| map_bog | 32×24 | A bog (§5.6): a source held long enough, now a way down and up. Murky water, reeds, thick mist. Lies flat, bottom middle; the same picture on the surface and underground. |
| map_fungal_chimney | 24×40 | A fungal chimney (§5.6): a huge hollow pale mushroom stalk grown up from level -1, glowing rim. Stands, bottom middle; the same picture on both maps. |
| map_spore_bed | 20×12 | Spores planted on level -1: a small mound with tiny glowing caps. Lies flat, bottom middle; underground colours. |
| map_passage_down | 32×22 | A Passage seen from the surface: a dark crack in the ground between mossy stones, mist rising out of it. It lies flat; under the ground the same Passage is `map_passage`. |

All: 1 frame, anchor at the feet (bottom middle), transparent background (magenta `#FF00FF` in the GPT image).

### Surface battles: battle_enemy_censerPriest, battle_enemy_brazierBearer, battle_brazier

| | |
|---|---|
| Size | 30×40 (Censer Priest), 28×38 (Brazier Bearer), 16×22 (brazier) px |
| Frames | 1 (the game makes them bob, hop, lunge, swing and stoop) |
| Anchor | feet, at the bottom middle |
| Background | transparent |
| Used in | battles on the surface (GAME_DESIGN.md §6.6) |

Same look, angle and facing as the Order's soldiers above (facing right, gear on the right side).

- **battle_enemy_censerPriest:** a priest in a long cream-white robe with a red stole, tonsured, swinging a bronze censer on a chain, smoke pouring out. While he swings it the game rocks him ±12°.
- **battle_enemy_brazierBearer:** a broad lay brother in a brown habit and leather apron, carrying an iron basket of glowing coals in front of him. Setting it down, the game lowers him 2 px.
- **battle_brazier:** the basket set down on the board: an iron basket of coals on three legs, small flames. Its light and glow shine **16 px above the feet** (32 px in HD; `BRAZIER_LIGHT.flameY` in `src/scenes/BattleScene.ts`). Put out, it tips over and fades.

The incense smoke, the ring of smoke after a swing, the dried ground round a brazier and the gaps they make in the mist are drawn in code and are not art to replace.

## The castle (M7)

The castle of the Eternal Flame and its assault (GAME_DESIGN.md §5.7, §6.6; `src/data/castle.json`). All of it is drawn in code for now (`src/assets/placeholders.ts`, `src/assets/surfacePlaceholders.ts`); prompts are in `docs/ART_PROMPTS.md`, section "M7: zamek Wiecznego Płomienia".

### Castle boards: texture_ground_castleYard_ground, texture_rock_castleYard, texture_ground_cathedral_ground, texture_rock_cathedral

Each part of the assault is fought on its own board (castle.json `parts`, `arena`): The Gate and The Cloister in the castle's yard (`castleYard`), The Cathedral in the cathedral (`cathedral`). They are textures like the biomes' (see "Terrain textures": 96×67 each, a 96×96 square squashed to the camera angle): the board is painted from `texture_ground_<arena>_ground`, its front walls from `texture_rock_<arena>`. Until they come, the boards are made of the placeholder tiles `battle_tile_castleYard_ground` (grey flagstones) and `battle_tile_cathedral_ground` (red carpet on black marble), 42×46 like every battle tile. The castle's yard is outdoors in daylight colours; the cathedral is indoors, lit by fire.

### battle_enemy_grandMaster, battle_eternal_flame

| | |
|---|---|
| Size | 30×44 (Grand Master), 40×56 (the Eternal Flame) px |
| Frames | 1 (the game makes him bob, hop and lunge, and makes the fire flicker) |
| Anchor | feet, at the bottom middle |
| Background | transparent |
| Used in | The Cathedral, the last battle of the assault |

- **battle_enemy_grandMaster:** Grand Master Ignatius Vell, the last boss: very old and straight, a long white robe over gilded plate, a red stole, a tall gold mitre, a gold crozier with a small burning bowl held out in front of him (the game lights it like a Torchbearer's torch, `TORCH_FLAME`: 10 px right of and 32 px above the feet; after the import I move the light onto his flame). Taller than the other soldiers; the manifest gets his size.
- **battle_eternal_flame:** the Eternal Flame, on the hex in the middle of the board's second row: a tall stone pedestal on a step, a bronze bowl, a tall fire. Its light and glow shine **40 px above the feet** (`FLAME_LOOK.fireY` in `src/scenes/battleFlame.ts`). The game makes it sway, shrinks its glow and light as it is smothered, draws a bar of its strength over it and its percent beside it, and tints it dark grey when it is out, with a wisp of smoke. A version with no fire (stone and a cold bowl) could replace the tint later: it would get its own key.

### map_castle_open

| Key | Size | What |
|---|---|---|
| map_castle_open | 56×52 | A raised portcullis with warm light spilling onto the path. |

### dialogue_grandMaster (later)

Grand Master Vell speaks in dialogues (`grandMaster` in `src/data/dialogues.json`) and stands on the right, like Old Mother Toad. He has no portrait yet: his name and words show without one. A painted portrait like the heads' (see `dialogue_<class>`) gets the manifest key `dialogue_grandMaster` and shows with no change in code.

## The Big World (2026-11-07)

Art for a map closer to Songs of Conquest (GAME_DESIGN.md §13, "Mapa bliżej Songs of Conquest"): dense clusters, walls with height, ground patches, big landmarks and a vista for the moment a biome is discovered. One set per biome (`lairSwamp`, `floodedCaves`, `rootTangle`, `oldCrypts`, `saltMines`, `fungalDeeps`; the lair swamp has no vista, it is home). Prompts: `docs/ART_PROMPTS.md`, section "Wielki świat". Until a picture comes, the game goes on without it (the placeholder is empty), so each one can arrive on its own.

Sizes are screen units (the file has twice the pixels in each direction, §13).

| Key | Size | Frames | Anchor | Background | What |
|---|---|---|---|---|---|
| map_props_&lt;biome&gt; | 24×28 per frame | a set: as many as the picture has pieces, up to 12 (the prompt asks for 8) | bottom middle (where it stands) | transparent | small props; the game scatters them in clumps, several to a hex, some mirrored |
| map_patches_&lt;biome&gt; | 40×20 per frame | a set, up to 12 (the prompt asks for 6) | centre | transparent | flat patches painted onto the ground, under everything |
| map_clump_&lt;biome&gt;_&lt;name&gt; | 64×56 | 1 | bottom middle | transparent | a dense group (a stalagmite forest, a reed bed) on 2–3 hexes; the game stands it in chambers and the hydra shows through it |
| texture_wall_&lt;biome&gt; | 96×32 | 1 | – | none: fills the picture | the face of a wall seen from the front; repeated sideways under raised ground and rock |
| map_landmark_&lt;biome&gt; | 88×96 | 1 | bottom middle | transparent | the biome's landmark, about 3 hexes wide; replaces the small `map_place_<landmark>` on the map |
| map_current | 30×14 per frame | a set, up to 12 (the prompt asks for 3) | centre | transparent | foam flecks the game slides along the currents of the Flooded Caves |
| map_corridor | 24×14 per frame | a set, up to 12 (the prompt asks for 4) | centre | transparent | worn slabs, one on each hex of an old corridor of the Old Crypts and the Salt Mines, under everything, some mirrored |
| discovery_&lt;biome&gt; | 640×240 | 1 | – | none: fills the picture | the vista shown across the screen with the biome's name when the hydra first enters it; cropped from the middle of the picture (`cover`) |

- **Sets** (`map_props_`, `map_patches_`, `map_current`, `map_corridor`): the import finds the separate pieces on the picture, top row first, and shrinks them all by one scale, so their sizes stay as drawn relative to each other. A piece smaller than 3% of the biggest joins the nearest one (a glint drawn apart from its lily).
- **Walls** (`texture_wall_`): cut from the middle of the picture to 3:1 and shrunk, not squashed (they are seen from the front).
- **Drawn in code:** the slabs of an old corridor until `map_corridor` has a picture (`map_lane_corridor`), the flecks of a current until `map_current` has a picture (`map_lane_current`), and, with no picture planned, the small life over the map (`map_life_dot` for dust; glows use the light texture) and the spore clouds of the Fungal Deeps (the light texture in a pale shade of the biome's glow, `SPORES` in `MapScene.ts`). All are made in `MapScene.ts` / `mapLife.ts` at twice the density, like the rest of the HD map.

## The Depths

[Art direction and sources](../art/raw/v2/depths/README.md) · [Browse the gallery](https://lucid-academy.github.io/hydra-astra-preview/depths-hd/gallery/)

The first size is the layout box of one frame. The second is the whole PNG on disk, including all frames in a horizontal strip. Each key links to the file the game loads. Map groups and event markers stand on the bottom centre of the hex. Scenery groups and landmarks use 4× density, strips use 6×, other map sprites use 8× and the rest use 2×. The terrain renderer cuts map and battle hexes from the same ground textures. The gallery also includes art reserved for future encounters.

### A · The Discordant

| Key | Layout | PNG pixels | Frames |
| --- | ---: | ---: | ---: |
| [`map_cultists_wakers`](../public/images/map_cultists_wakers.png) | 24×32 | 192×256 | 1 |
| [`map_cultists_ninefold`](../public/images/map_cultists_ninefold.png) | 24×32 | 192×256 | 1 |
| [`map_cultists_oneCoil`](../public/images/map_cultists_oneCoil.png) | 24×32 | 192×256 | 1 |
| [`map_place_wakersPit`](../public/images/map_place_wakersPit.png) | 40×40 | 320×320 | 1 |
| [`map_place_oneCoilShrine`](../public/images/map_place_oneCoilShrine.png) | 36×36 | 288×288 | 1 |
| [`map_place_discordantChoir`](../public/images/map_place_discordantChoir.png) | 48×36 | 384×288 | 1 |
| [`dialogue_waker`](../public/portraits/waker.png) | 192×220 | 384×440 | 1 |
| [`dialogue_ninefold`](../public/portraits/ninefold.png) | 192×220 | 384×440 | 1 |
| [`dialogue_oneCoil`](../public/portraits/oneCoil.png) | 192×220 | 384×440 | 1 |

### B · Between levels

| Key | Layout | PNG pixels | Frames |
| --- | ---: | ---: | ---: |
| [`map_stairs_down`](../public/images/map_stairs_down.png) | 32×36 | 256×288 | 1 |
| [`map_stairs_up`](../public/images/map_stairs_up.png) | 32×36 | 256×288 | 1 |
| [`map_passage_cinderShaft`](../public/images/map_passage_cinderShaft.png) | 40×32 | 320×256 | 1 |
| [`map_passage_cinderShaft_cold`](../public/images/map_passage_cinderShaft_cold.png) | 40×32 | 320×256 | 1 |

### C · Discordant Workings

| Key | Layout | PNG pixels | Frames |
| --- | ---: | ---: | ---: |
| [`texture_ground_cultMines_mud`](../public/images/texture_ground_cultMines_mud.png) | 96×67 | 192×134 | 1 |
| [`texture_ground_cultMines_salt`](../public/images/texture_ground_cultMines_salt.png) | 96×67 | 192×134 | 1 |
| [`texture_ground_cultMines_water`](../public/images/texture_ground_cultMines_water.png) | 96×67 | 192×134 | 1 |
| [`texture_rock_cultMines`](../public/images/texture_rock_cultMines.png) | 96×67 | 192×134 | 1 |
| [`texture_wall_cultMines`](../public/images/texture_wall_cultMines.png) | 96×32 | 192×64 | 1 |
| [`map_props_cultMines`](../public/images/map_props_cultMines.png) | 24×28 | 1152×168 | 8 |
| [`map_patches_cultMines`](../public/images/map_patches_cultMines.png) | 40×20 | 1440×120 | 6 |
| [`map_clump_cultMines_headframe`](../public/images/map_clump_cultMines_headframe.png) | 64×56 | 256×224 | 1 |
| [`map_clump_cultMines_scrawlwall`](../public/images/map_clump_cultMines_scrawlwall.png) | 64×56 | 256×224 | 1 |
| [`map_clump_cultMines_dormitory`](../public/images/map_clump_cultMines_dormitory.png) | 64×56 | 256×224 | 1 |
| [`map_landmark_cultMines`](../public/images/map_landmark_cultMines.png) | 88×96 | 352×384 | 1 |
| [`discovery_cultMines`](../public/images/discovery_cultMines.png) | 640×360 | 1280×720 | 1 |

### D · Ash Veins

| Key | Layout | PNG pixels | Frames |
| --- | ---: | ---: | ---: |
| [`texture_ground_ashVeins_mud`](../public/images/texture_ground_ashVeins_mud.png) | 96×67 | 192×134 | 1 |
| [`texture_ground_ashVeins_water`](../public/images/texture_ground_ashVeins_water.png) | 96×67 | 192×134 | 1 |
| [`texture_ground_ashVeins_salt`](../public/images/texture_ground_ashVeins_salt.png) | 96×67 | 192×134 | 1 |
| [`texture_rock_ashVeins`](../public/images/texture_rock_ashVeins.png) | 96×67 | 192×134 | 1 |
| [`texture_wall_ashVeins`](../public/images/texture_wall_ashVeins.png) | 96×32 | 192×64 | 1 |
| [`map_props_ashVeins`](../public/images/map_props_ashVeins.png) | 24×28 | 1152×168 | 8 |
| [`map_patches_ashVeins`](../public/images/map_patches_ashVeins.png) | 40×20 | 1440×120 | 6 |
| [`map_clump_ashVeins_spires`](../public/images/map_clump_ashVeins_spires.png) | 64×56 | 256×224 | 1 |
| [`map_clump_ashVeins_vents`](../public/images/map_clump_ashVeins_vents.png) | 64×56 | 256×224 | 1 |
| [`map_clump_ashVeins_buriedPipes`](../public/images/map_clump_ashVeins_buriedPipes.png) | 64×56 | 256×224 | 1 |
| [`map_landmark_ashVeins`](../public/images/map_landmark_ashVeins.png) | 88×96 | 352×384 | 1 |
| [`discovery_ashVeins`](../public/images/discovery_ashVeins.png) | 640×360 | 1280×720 | 1 |
| [`map_trace_cinderTunnel`](../public/images/map_trace_cinderTunnel.png) | 40×32 | 320×256 | 1 |
| [`map_trace_shedCarapace`](../public/images/map_trace_shedCarapace.png) | 24×20 | 192×160 | 1 |
| [`map_trace_cinderEggs`](../public/images/map_trace_cinderEggs.png) | 24×20 | 192×160 | 1 |

### E · Hive Cathedrals

| Key | Layout | PNG pixels | Frames |
| --- | ---: | ---: | ---: |
| [`texture_ground_hiveCathedrals_mud`](../public/images/texture_ground_hiveCathedrals_mud.png) | 96×67 | 192×134 | 1 |
| [`texture_ground_hiveCathedrals_water`](../public/images/texture_ground_hiveCathedrals_water.png) | 96×67 | 192×134 | 1 |
| [`texture_rock_hiveCathedrals`](../public/images/texture_rock_hiveCathedrals.png) | 96×67 | 192×134 | 1 |
| [`texture_wall_hiveCathedrals`](../public/images/texture_wall_hiveCathedrals.png) | 96×32 | 192×64 | 1 |
| [`map_props_hiveCathedrals`](../public/images/map_props_hiveCathedrals.png) | 24×28 | 1152×168 | 8 |
| [`map_patches_hiveCathedrals`](../public/images/map_patches_hiveCathedrals.png) | 40×20 | 1440×120 | 6 |
| [`map_clump_hiveCathedrals_spires`](../public/images/map_clump_hiveCathedrals_spires.png) | 64×56 | 256×224 | 1 |
| [`map_clump_hiveCathedrals_nursery`](../public/images/map_clump_hiveCathedrals_nursery.png) | 64×56 | 256×224 | 1 |
| [`map_clump_hiveCathedrals_melted`](../public/images/map_clump_hiveCathedrals_melted.png) | 64×56 | 256×224 | 1 |
| [`map_landmark_hiveCathedrals`](../public/images/map_landmark_hiveCathedrals.png) | 88×96 | 352×384 | 1 |
| [`discovery_hiveCathedrals`](../public/images/discovery_hiveCathedrals.png) | 640×360 | 1280×720 | 1 |
| [`map_cinderkin_drone`](../public/images/map_cinderkin_drone.png) | 28×20 | 224×160 | 1 |
| [`map_cinderkin_wanderer`](../public/images/map_cinderkin_drone.png) | 28×20 | 224×160 | 1 |
| [`map_cinderkin_swarm`](../public/images/map_cinderkin_swarm.png) | 40×28 | 320×224 | 1 |
| [`dialogue_cinderkinQueen`](../public/portraits/cinderkinQueen.png) | 192×220 | 384×440 | 1 |

### F · Hushed Ruins

| Key | Layout | PNG pixels | Frames |
| --- | ---: | ---: | ---: |
| [`texture_ground_hushedRuins_mud`](../public/images/texture_ground_hushedRuins_mud.png) | 96×67 | 192×134 | 1 |
| [`texture_ground_hushedRuins_salt`](../public/images/texture_ground_hushedRuins_salt.png) | 96×67 | 192×134 | 1 |
| [`texture_ground_hushedRuins_water`](../public/images/texture_ground_hushedRuins_water.png) | 96×67 | 192×134 | 1 |
| [`texture_rock_hushedRuins`](../public/images/texture_rock_hushedRuins.png) | 96×67 | 192×134 | 1 |
| [`texture_wall_hushedRuins`](../public/images/texture_wall_hushedRuins.png) | 96×32 | 192×64 | 1 |
| [`map_props_hushedRuins`](../public/images/map_props_hushedRuins.png) | 24×28 | 1152×168 | 8 |
| [`map_patches_hushedRuins`](../public/images/map_patches_hushedRuins.png) | 40×20 | 1440×120 | 6 |
| [`map_clump_hushedRuins_organ`](../public/images/map_clump_hushedRuins_organ.png) | 64×56 | 256×224 | 1 |
| [`map_clump_hushedRuins_aqueduct`](../public/images/map_clump_hushedRuins_aqueduct.png) | 64×56 | 256×224 | 1 |
| [`map_clump_hushedRuins_houses`](../public/images/map_clump_hushedRuins_houses.png) | 64×56 | 256×224 | 1 |
| [`map_landmark_hushedRuins`](../public/images/map_landmark_hushedRuins.png) | 88×96 | 352×384 | 1 |
| [`discovery_hushedRuins`](../public/images/discovery_hushedRuins.png) | 640×360 | 1280×720 | 1 |
| [`map_place_hushedMask`](../public/images/map_place_hushedMask.png) | 24×28 | 192×224 | 1 |
| [`map_place_quietRoom`](../public/images/map_place_quietRoom.png) | 40×36 | 320×288 | 1 |

### G · Codex

| Key | Layout | PNG pixels | Frames |
| --- | ---: | ---: | ---: |
| [`codex_cinderkinAnatomy`](../public/images/codex_cinderkinAnatomy.png) | 384×512 | 768×1024 | 1 |
| [`codex_cinderTunnel`](../public/images/codex_cinderTunnel.png) | 384×512 | 768×1024 | 1 |
| [`codex_hushedMask`](../public/images/codex_hushedMask.png) | 384×512 | 768×1024 | 1 |
| [`codex_discordantScrawl`](../public/images/codex_discordantScrawl.png) | 384×512 | 768×1024 | 1 |
| [`codex_depthsMap`](../public/images/codex_depthsMap.png) | 384×512 | 768×1024 | 1 |
| [`codex_ninefoldProphecy`](../public/images/codex_ninefoldProphecy.png) | 384×512 | 768×1024 | 1 |
| [`codex_oneCoilTract`](../public/images/codex_oneCoilTract.png) | 384×512 | 768×1024 | 1 |

### H · Song Channels and upper chasms

| Key | Layout | PNG pixels | Frames |
| --- | ---: | ---: | ---: |
| [`discovery_songChannels`](../public/images/discovery_songChannels.png) | 640×360 | 1280×720 | 1 |
| [`map_clump_canyon_upper`](../public/images/map_clump_canyon_upper.png) | 64×56 | 256×224 | 1 |
| [`map_clump_rift_upper`](../public/images/map_clump_rift_upper.png) | 64×56 | 256×224 | 1 |
| [`map_clump_songChannels_brokenBridge`](../public/images/map_clump_songChannels_brokenBridge.png) | 64×56 | 256×224 | 1 |
| [`map_clump_songChannels_ledgeHouse`](../public/images/map_clump_songChannels_ledgeHouse.png) | 64×56 | 256×224 | 1 |
| [`map_clump_songChannels_mouth`](../public/images/map_clump_songChannels_mouth.png) | 64×56 | 256×224 | 1 |
| [`map_landmark_songChannels`](../public/images/map_landmark_songChannels.png) | 88×96 | 352×384 | 1 |
| [`map_patches_songChannels`](../public/images/map_patches_songChannels.png) | 40×20 | 1440×120 | 6 |
| [`map_place_humStone`](../public/images/map_place_humStone.png) | 24×28 | 192×224 | 1 |
| [`map_place_overlook`](../public/images/map_place_overlook.png) | 40×32 | 320×256 | 1 |
| [`map_place_songMouth`](../public/images/map_place_songMouth.png) | 36×36 | 288×288 | 1 |
| [`map_props_songChannels`](../public/images/map_props_songChannels.png) | 24×28 | 1152×168 | 8 |
| [`texture_ground_songChannels_mud`](../public/images/texture_ground_songChannels_mud.png) | 96×67 | 192×134 | 1 |
| [`texture_ground_songChannels_salt`](../public/images/texture_ground_songChannels_salt.png) | 96×67 | 192×134 | 1 |
| [`texture_ground_songChannels_water`](../public/images/texture_ground_songChannels_water.png) | 96×67 | 192×134 | 1 |
| [`texture_rock_songChannels`](../public/images/texture_rock_songChannels.png) | 96×67 | 192×134 | 1 |
| [`texture_wall_songChannels`](../public/images/texture_wall_songChannels.png) | 96×32 | 192×64 | 1 |

### I · Map groups and battle sprites

| Key | Layout | PNG pixels | Frames |
| --- | ---: | ---: | ---: |
| [`map_cultists`](../public/images/map_cultists.png) | 26×24 | 208×192 | 1 |
| [`battle_enemy_discordantBrother`](../public/images/battle_enemy_discordantBrother.png) | 26×38 | 52×76 | 1 |
| [`battle_enemy_oneCoilZealot`](../public/images/battle_enemy_oneCoilZealot.png) | 26×38 | 52×76 | 1 |
| [`battle_enemy_cinderMite`](../public/images/battle_enemy_cinderMite.png) | 20×16 | 40×32 | 1 |
| [`battle_enemy_cinderDrone`](../public/images/battle_enemy_cinderDrone.png) | 48×26 | 96×52 | 1 |
| [`map_cinderkin`](../public/images/map_cinderkin.png) | 28×16 | 224×128 | 1 |
| [`map_cinder_shaft`](../public/images/map_cinder_shaft.png) | 30×22 | 240×176 | 1 |

### J · Event markers

| Key | Layout | PNG pixels | Frames |
| --- | ---: | ---: | ---: |
| [`map_event_people`](../public/images/map_event_people.png) | 16×24 | 128×192 | 1 |
| [`map_event_find`](../public/images/map_event_find.png) | 16×24 | 128×192 | 1 |
| [`map_event_omen`](../public/images/map_event_omen.png) | 16×24 | 128×192 | 1 |
| [`map_event_wild`](../public/images/map_event_wild.png) | 16×24 | 128×192 | 1 |
| [`map_event_old`](../public/images/map_event_old.png) | 16×24 | 128×192 | 1 |
| [`map_event_heat`](../public/images/map_event_heat.png) | 16×24 | 128×192 | 1 |

## Life on the map (pack 1)

The [source strips](../art/raw/v2/life/) are transparent PNGs with equal frames in a single row. The importer keeps their margins at the exact sizes below (`npm run art -- map_hydra_walk` for one strip). All frames share a bottom-centre anchor at the feet or the base of the wall. The hydra uses 12 pixels per layout unit and the other strips use 8. See [animation timings and fallbacks](ANIMATIONS.md#mapa).

| Key | One frame (layout units) | Whole PNG (px) | Frames |
|---|---|---|---|
| [`map_hydra_walk`](../public/images/map_hydra_walk.png) | 32×32 | 3072×384 | 8 |
| [`map_cinderkin_walk`](../public/images/map_cinderkin_walk.png) | 28×20 | 1344×160 | 6 |
| [`map_cinderkin_surface`](../public/images/map_cinderkin_surface.png) | 36×36 | 1728×288 | 6 |
| [`map_cinderkin_melt`](../public/images/map_cinderkin_melt.png) | 36×36 | 1728×288 | 6 |
| [`map_cinderkin_dive`](../public/images/map_cinderkin_dive.png) | 36×36 | 1728×288 | 6 |
| [`map_cinder_hole_small`](../public/images/map_cinder_hole_small.png) | 20×18 | 320×144 | 2 |
| [`map_cinderkin_great_surface`](../public/images/map_cinderkin_great_surface.png) | 64×56 | 3072×448 | 6 |
| [`map_cinderkin_great_melt`](../public/images/map_cinderkin_great_melt.png) | 64×56 | 3072×448 | 6 |
| [`map_cinderkin_great_dive`](../public/images/map_cinderkin_great_dive.png) | 64×56 | 3072×448 | 6 |
| [`map_cinder_hole_large`](../public/images/map_cinder_hole_large.png) | 36×32 | 576×256 | 2 |
| [`map_cultists_wakers_idle`](../public/images/map_cultists_wakers_idle.png) | 24×32 | 768×256 | 4 |
| [`map_cultists_ninefold_idle`](../public/images/map_cultists_ninefold_idle.png) | 24×32 | 768×256 | 4 |
| [`map_cultists_oneCoil_idle`](../public/images/map_cultists_oneCoil_idle.png) | 24×32 | 768×256 | 4 |
| [`map_cultists_idle`](../public/images/map_cultists_idle.png) | 26×24 | 832×192 | 4 |

Keep the standing `map_hydra`, `map_cinderkin_wanderer` and `map_cultists*` images available for rest poses and fallbacks. Each wall sequence needs all three strips and its two-state hole. In play, small holes stay on the wall and a great Cinderkin leaves open ground. The two preview URLs show the animations on intact rock.

## Illustrated encounters and notebook pages (Life, pack 2)

[Event originals](../art/raw/v2/life/) fill a 3:1 band above the event title. The importer takes a centred crop. The panel measures the text and choices, then trims the height of the picture if needed. Events without a texture keep the landscape vignette. Run `node scripts/shots.mjs illustration-` after a build to see the fourteen pages.

The [new codex originals](../art/raw/v2/depths/) use the same ink-preserving import as the earlier concept sheets. See [Events](../public/gallery/gallery.js) and Codex in the gallery. The notebook pages wait for the in-game Book and cost no map texture memory.

| Image key | Layout units | File pixels |
|---|---|---|
| [`event_discordantOutskirts`](../public/images/event_discordantOutskirts.png) | 336×112 | 672×224 |
| [`event_overzealousCamp`](../public/images/event_overzealousCamp.png) | 336×112 | 672×224 |
| [`event_oneCoilCheckpoint`](../public/images/event_oneCoilCheckpoint.png) | 336×112 | 672×224 |
| [`event_deafBrother`](../public/images/event_deafBrother.png) | 336×112 | 672×224 |
| [`event_lonelyCinderkin`](../public/images/event_lonelyCinderkin.png) | 336×112 | 672×224 |
| [`event_cinderEggs`](../public/images/event_cinderEggs.png) | 336×112 | 672×224 |
| [`event_meltedTunnel`](../public/images/event_meltedTunnel.png) | 336×112 | 672×224 |
| [`event_hushedFootnote`](../public/images/event_hushedFootnote.png) | 336×112 | 672×224 |
| [`event_channelEdge`](../public/images/event_channelEdge.png) | 336×112 | 672×224 |
| [`event_hushedBalcony`](../public/images/event_hushedBalcony.png) | 336×112 | 672×224 |
| [`event_firstHushedCity`](../public/images/event_firstHushedCity.png) | 336×112 | 672×224 |
| [`event_streetOfInstruments`](../public/images/event_streetOfInstruments.png) | 336×112 | 672×224 |
| [`event_firstHiveCity`](../public/images/event_firstHiveCity.png) | 336×112 | 672×224 |
| [`event_hiveBuilders`](../public/images/event_hiveBuilders.png) | 336×112 | 672×224 |
| [`codex_songChannelSection`](../public/images/codex_songChannelSection.png) | 384×512 | 768×1024 |
| [`codex_tuningForks`](../public/images/codex_tuningForks.png) | 384×512 | 768×1024 |
| [`codex_hushedCityPlan`](../public/images/codex_hushedCityPlan.png) | 384×512 | 768×1024 |
| [`codex_cinderkinLifecycle`](../public/images/codex_cinderkinLifecycle.png) | 384×512 | 768×1024 |
| [`codex_hiveVault`](../public/images/codex_hiveVault.png) | 384×512 | 768×1024 |
| [`codex_orderSurveyMap`](../public/images/codex_orderSurveyMap.png) | 384×512 | 768×1024 |

The [steam corrections](../art/archive/2026-12-27-life-steam/) preserve the original frame sizes. The sulfur vents and the second Ash Veins prop now have their vapour drawn by `depthMotion.ts`. The Hushed engine emits only sound rings and light. The other seven props are unchanged.

## The surface and the assault (Life, pack 3)

All 18 [originals](../art/raw/v2/life/) pass through `npm run art`. The two [earlier castles](../art/archive/2026-12-28-surface/) include their raw and shipped versions. The [surface gallery](../public/gallery/) links to the discovery, castle at night and cathedral battle.

| Key | Units | Pixels per frame | Frames | Placement |
|---|---|---|---|---|
| `texture_rock_surface`, `texture_ground_castleYard_ground`, `texture_rock_castleYard`, `texture_ground_cathedral_ground`, `texture_rock_cathedral` | 96×67 | 192×134 | 1 | repeating terrain |
| `texture_wall_surface` | 96×32 | 192×64 | 1 | repeating limestone face |
| `map_props_surface` | 24×28 | 144×168 | 8 | bottom centre |
| `map_patches_surface` | 40×20 | 240×120 | 6 | centre |
| `map_clump_surface_orchard`, `map_clump_surface_burnedFarm`, `map_clump_surface_standingStones` | 64×56 | 256×224 | 1 | bottom centre |
| `map_landmark_surface` | 88×96 | 352×384 | 1 | bottom centre |
| `discovery_surface` | 640×360 | 1280×720 | 1 | full screen |
| `map_castle`, `map_castle_open` | 56×52 | 224×208 | 1 | gate at bottom centre |
| `battle_enemy_grandMaster` | 30×44 | 60×88 | 1 | feet, facing right |
| `battle_eternal_flame` | 40×56 | 80×112 | 1 | pedestal base |
| `dialogue_grandMaster` | 192×220 | 384×440 | 1 | dialogue portrait |

The scenery planner reserves dry fields and hills for the new pictures. The Charred Oak appears once, with no interaction. The lantern in frame 3 lights up only at night. Frames 4 and 7 (broken cart and beehives) are rare. The settlement, shrine, passage and castle hexes and any lanes stay clear, including the sides of a clump.

## The talent trees (GAME_DESIGN.md §12.1, 2026-12-23)

Astra's art since 2026-12-23 (prompts v2 in `docs/ART_PROMPTS_UI.md`); without a file `src/ui/TalentScreen.ts` paints its own. The node positions in `TalentScreen.ts` (FLESH, SONG) are fitted to these two pictures: a new background needs them moved. The Flesh original had dark crimson corners instead of magenta; `art/raw/v2/ui_talents_flesh.png` is a copy with the corners keyed, the untouched file is `ui_talents_flesh_original.png`.

| Key | Size (units) | File pixels | Anchor | Frames | Background |
|---|---|---|---|---|---|
| `ui_talents_flesh` | 608×326 | 1216×652 | centre, at (320, 185) on screen | 1 | opaque panel, rounded corners on magenta |
| `ui_talents_song` | 608×326 | 1216×652 | centre, at (320, 185); the spiral's middle at 200, 181 from the panel's top left | 1 | opaque panel, rounded corners on magenta |
| `ui_seal_talents` | 20×20 | 40×40 | centre | 1 | magenta |
| `ui_talent_node_song` | 16×16 | 32×32 | centre | 1 | magenta |
| `ui_talent_node_dissonance` | 18×18 | 36×36 | centre | 1 | magenta |
| `ui_talent_node_flesh` | 30×26 | 60×52 | centre | 1 | magenta |
| `talent_<id>` (33: every form and verse) | 32×32 | 64×64 | centre | 1 | magenta; from sheets `talent_sheet_*.png`, prompts in `docs/ART_PROMPTS_UI.md` |
| `talent_branch_<id>` (body, hide, maw, stillness, hearing, voice, dissonance) | 196×84 | 392×168 | top left of the side panel | 1 | opaque |

The [December 28 brief](ART_PROMPTS_UI.md) supplies the order of the icons. Keep each untouched sheet in `art/raw/v2/`. Its grid in [aliases.json](../art/aliases.json) names the individual manifest keys, left to right and top to bottom. Flesh sheets have two columns and three rows, Song sheets have two of each and Dissonance has a single row of three. The importer splits the sheet at the magenta gutters before removing the background. The seven paintings fill their whole frame.

Use `npm run art -- talent_sheet_body` for one sheet, `npm run art -- talent_longBodied` for a single icon, or `npm run art -- talent_branch_body` for the painting. Archive existing artwork before a replacement. The 32-unit icons keep the original cocoon, disc and star as fallbacks. Select a node in `?scene=map&seed=123&talents=flesh` or `?scene=map&seed=123&talents=song` to see its branch painting.

For a redraw of one cell, keep the shared sheet intact for its other icons. An individual `art/raw/v2/<key>.png` takes precedence over that cell on both sheet and single-key imports. [Scenes, pack 4](ART_PROMPTS_SCENES.md) uses this for Thick Hide, Adaptive Strain, Open Ear, Hum, Ear to the Stone, Many Choirs and Chrysalis. The [archive](../art/archive/2026-12-29-sense/) also holds copies of the five shared sheets.

## The Hushed City (Scenes 7)

[Buildings and street details](../art/raw/v2/city/) share the map camera and a common baseline. The [gallery](../public/gallery/) chapter `#hushedCity` links to the discovery vista and all three city plans. The editor uses the same building classes in `depths.json`. The city has a visual biome of its own. Existing saves keep their original terrain, encounters and biome history.

| Key or suffix | Layout | PNG per frame | Frames |
|---|---|---|---|
| `map_clump_hushedCity_` + `tallHouse`, `drumHouse`, `bridgedHouses`, `workshop`, `listeningDome`, `meltedHouse` | 64×56 | 256×224 | 1 |
| `map_landmark_hushedCity` | 88×96 | 352×384 | 1 |
| `map_clump_hushedCity_organHall`, `map_clump_hushedCity_amphitheatre` | 64×56 | 256×224 | 1 |
| `map_clump_songChannels_` + `buriedHouse`, `pipeRun`, `fallenDome` | 64×56 | 256×224 | 1 |
| `map_clump_hushedRuins_` + `buriedStreet`, `brokenTower`, `meltedCorner` | 64×56 | 256×224 | 1 |
| `texture_ground_hushedCity_` + `mud`, `salt`, `water`, and `texture_rock_hushedCity` | 96×67 | 192×134 | 1 |
| `texture_wall_hushedCity` | 96×32 | 192×64 | 1 |
| `map_props_hushedCity` | 24×28 | 144×168 | 8 |
| `map_patches_hushedCity` | 40×20 | 240×120 | 6 |
| `discovery_hushedCity` | 640×360 | 1280×720 | 1 |

## Instruments of the Hushed (Scenes 8)

Each instrument has two separate 64×56 sprites (256×224 px each). Append `Ruin` to the intact key for the same instrument after its collapse. The [originals](../art/raw/v2/city/) use magenta and the same front edge as the houses. Compare the pairs in the [gallery](../public/gallery/#instruments).

| Key suffix after `map_clump_hushedCity_` | Sound path |
|---|---|
| `listeningMirror` | A concave dish focuses distant sound at the seat. |
| `jarWall` | Jars of different volumes resonate at different pitches. |
| `singingFurnace` | Hot mesh excites a column of rising air in each open tube. |
| `speakingExchange` | Flared ends feed voices into pipes that run under the streets. |
| `sandTable` | A horn drives a plate. Sand gathers along its nodal lines. |
| `whisperingVault` | The elliptical shell reflects sound between the two seats. |
| `windHarpGate` | Air moves the strings, which drive the soundbox. |
| `grooveArchive` | A diaphragm moves a stylus across a turning disc. |

The city and editor draw from the same pool on blocks of at least six hexes. The three grand buildings still take priority on the largest blocks. Only those three buildings show through the fog.

## Faction seals, materials and surface mist (Scenes 6)

[Playtest gallery](../public/gallery/) (`#playtest`) and [archived originals](../art/archive/2026-12-29-play/). Sizes below are per frame.

| Key | Layout | PNG |
|---|---|---|
| `codex_seal_order`, `codex_seal_wakers`, `codex_seal_ninefold`, `codex_seal_oneCoil`, `codex_seal_discordant`, `codex_seal_hushed`, `codex_seal_cinderkin` | 48×48 | 96×96 |
| `texture_mist_surface` | 96×67 | 192×134 |
| `map_mist_edge` | 48×24 | 96×48 |
| `map_mist_source_oxbowPond` | 30×22 | 240×176 |
| `map_mist_source_millDam`, `map_mist_source_sunkenMeadow` | 30×20 | 240×160 |
| `map_mist_source_oldWell` | 24×28 | 192×224 |
| `map_mist_source_woodlandSpring` | 32×40 | 256×320 |
| `map_bog` | 32×24 | 256×192 |
| `map_fungal_chimney` | 24×40 | 192×320 |
| `map_spore_bed` | 20×12 | 160×96 |
| `map_bellows` | 30×34 | 240×272 |

Use the ordinary magenta cutout for bronze seals and the nine bottom-centred map objects. Only notebook illustrations listed in `eventScenes.codex` load as book pages. The two mist layers retain partial alpha. The edge points right. The gallery previews both over a field while the surface renderer retains its own drifting mist.

Put tileable source images in [materials](../art/raw/v2/materials/). The importer joins matching edges across both axes for floors, roofs and mist, horizontally for walls. Keep individual objects on separate sprite sheets. To redraw one prop or patch, keep its original shared sheet and add an isolated magenta `<key>_frameN.png` under [scenes](../art/raw/v2/scenes/). Give `npm run art --` the base key. Frames start at 1. The importer fits each replacement to the old bounds after establishing the sheet scale.

## Quest givers and encounters on the road (Scenes 14)

The [source paintings](../art/raw/v2/questsAndRaids/) cover six journal figures and fifteen event scenes. The gallery collects them under `#quests`.

| Keys | Layout | PNG | Placement |
|---|---|---|---|
| `map_quest_precentor`, `map_quest_osgar`, `map_quest_hild`, `map_quest_ledgeBrother`, `map_quest_surveyors`, `map_quest_toad` | 26×30 | 52×60 | Bottom centre on transparent ground. The journal shows the same figure at 30 px. |
| Eight `event_raid*` pictures | 336×112 | 672×224 | The approach to each settlement, before the raid. |
| `event_scarecrowOfTheOrder`, `event_villageWell`, `event_pilgrimsOnTheRoad`, `event_emptyField` | 336×112 | 672×224 | Surface events. |
| `event_surveyStake`, `event_surveyors`, `event_surveyOffice` | 336×112 | 672×224 | Three stages of the survey underground. |

`quests.json` chooses the journal picture for each chain. Named sites use `mapFigure` in the event or quest scene. Old Mother Toad gives her errands in the lair. The listening mirrors reuse the Hushed dish. The Last Lamp shows Sister Hild while the later refuge uses the camp. The wax seal keeps its separate procedural drawing.

## Event scenes and the Book of Places (2026-12-29)

[Scenes, pack 5](ART_PROMPTS_SCENES.md) adds the following opaque, centre-cropped images. The [originals](../art/raw/v2/scenes/) keep the subject and light source near the middle of the event strip. The nest and ceiling fissure sit on opposite sides of the lineage heading.

| Manifest keys | Layout | File | Frames |
|---|---|---|---|
| `event_visitDrownedChapel`, `event_visitSunkenOak`, `event_visitOssuaryCathedral`, `event_visitSaltSaint` | 336×112 | 672×224 | 1 |
| `event_visitMotherCap`, `event_visitSilentBell`, `event_visitHushedStair` | 336×112 | 672×224 | 1 |
| `event_coldMachine`, `event_lastNote`, `event_hushedCarving` | 336×112 | 672×224 | 1 |
| `event_threeNotes`, `event_shedCarapace`, `event_risingDraught` | 336×112 | 672×224 | 1 |
| `scene_generationEnd`, `scene_generationEnd_castle`, `scene_generationEnd_empty` | 640×200 | 1280×400 | 1 |

Use `?scene=generation&seed=123&ancestors=3&eggs=2` to see the lair. Set `eggs=0` for the empty nest and add `&castle=2` for the light from the Eternal Flame. In a normal game the last run determines where the mother died. Missing artwork falls back to the ordinary lair or the original dark screen. The paintings are atmospheric. The cards below them show the actual egg count and inheritance.

Every `event_<id>` picture (336×112 units, 672×224 px) now also opens full screen before its event page (`src/ui/eventScene.ts`), with living light from `src/data/eventScenes.json`: effects in **pixels of the file** (672×224), the same kinds as `mapEffects.json` plus `beam` (a shaft of light from x,y to toX,toY) and `motes` (dust in a box). A new or redrawn picture needs only new numbers there. The Book of Places (`src/scenes/PlacesScene.ts`, from the Book of Lineages) shows every event picture and `codex_*` page the player has found; codex pages load only when the book opens. Brief for new pictures: `docs/ART_PROMPTS_SCENES.md`.

## The physics of the song (pack 10, 2026-12-30)

[Scenes, pack 10](ART_PROMPTS_SCENES.md) shows the song in dust, ash and water, the places of silence and the Counting Square (`GAME_DESIGN.md` §1, §5.1, §10.1). See [the originals](../art/raw/v2/song/) and [the gallery](../public/gallery/#song). The two places and the tower use the existing event markers. The six dust cells are one aligned strip. Keep the gaps between ridges within each cell. The strip is available to the scenery planner but is not scattered automatically.

| Key | Layout | PNG per frame | Frames |
|---|---|---|---|
| `event_chalkTally`, `event_drawingFloor`, `event_twoWheels`, `event_stillLine`, `event_standingWater` | 336×112 | 672×224 | 1 |
| `event_openPipes`, `event_roomWithNoEcho`, `event_countingSquare`, `event_warmShaft`, `event_notOurs` | 336×112 | 672×224 | 1 |
| `map_place_stillLine` | 48×28 | 384×224 | 1 |
| `map_place_feltRoom` | 40×36 | 320×288 | 1 |
| `map_landmark_countingSquare` | 88×96 | 352×384 | 1 |
| `map_patches_stillDust` | 40×20 | 240×120 | 6 |

Map pictures on magenta, bottom middle on the ground, the map camera. `event_countingSquare` is the one picture seen straight down: Astra paints the square blank, and the game draws its 41 × 41 slabs and lamps from the real spiral (`src/scenes/countingSquare.ts`), at the corner and size given in the `countingSquare` effect of `src/data/eventScenes.json` (pixels of the file). Keep that square in the upper 180 px. Where a prompt counts strokes, lines, teeth or pipes, count them before import: the number is part of a puzzle.

## Encounters under the swamp (Scenes 13)

The [twenty upper cave paintings](../art/raw/v2/upperCaves/) use the same event format as the depths. Each `event_<id>` is one opaque 672×224 PNG displayed at 336×112 layout units. Light and particles use file pixels in `src/data/eventScenes.json`. These encounters open on a full-screen scene, then keep the illustration above the choices. Find them in the first two groups of `gallery/#events` or run `npm run shots -- event-scene-nineCandles` after a build.

## World events at the start of a turn (pack 12, 2026-12-30)

The [source paintings](../art/raw/v2/worldEvents/) go through the event importer. Open `gallery/#world` for direct links or run `npm run shots -- world-scene-` after a build. The gallery and screenshot runner share the same starting positions in `public/gallery/worldScenes.js` so events such as a breach have suitable terrain nearby.

[Scenes, pack 12](ART_PROMPTS_SCENES.md) gives each world event (`src/data/worldEvents.json`, `GAME_DESIGN.md` §10) its own picture. The first time an event happens in a run, its picture opens full screen like an event scene (`src/ui/eventScene.ts`), with living light from `src/data/eventScenes.json` under the same key, and its card follows; later times show only the card. The test panel's Happen now (F2, Map, World events) opens the picture every time. An event uses `event_world_<id>` unless its `picture` field names another key. Until a key has a file (`"file": null` in the manifest), the event shows only its card. World-event pictures do not go into the Book of Places.

| Key | Layout | PNG per frame | Frames |
|---|---|---|---|
| `event_world_riverFog`, `event_world_censerProcession`, `event_world_orderBells` (surface) | 336×112 | 672×224 | 1 |
| `event_world_tremor`, `event_world_wallGives`, `event_world_picksInTheRock`, `event_world_highWater`, `event_world_puffball`, `event_world_mushroomGlow` | 336×112 | 672×224 | 1 |
| `event_world_brineSeep`, `event_world_bogBelch`, `event_world_rootsHeave`, `event_world_cryptNiche`, `event_world_farEcho`, `event_world_discordantProcession` | 336×112 | 672×224 | 1 |
| `event_world_hymnThroughRock`, `event_world_distantSermon`, `event_world_candleStubs` | 336×112 | 672×224 | 1 |
| `event_world_ventBreath`, `event_world_ashFall`, `event_world_cinderkinNear`, `event_world_channelSwell`, `event_world_songSwell`, `event_world_hornWakes` | 336×112 | 672×224 | 1 |
| `event_world_ruinSettles`, `event_world_oldGrease`, `event_world_cityWind`, `event_world_hiveShift`, `event_world_hiveHum`, `event_world_heatBloom` | 336×112 | 672×224 | 1 |

Opaque, edge to edge, centre-cropped on import like every `event_*` picture; the subject and its one light source near the middle. Headless shots skip the picture unless the URL has `eventScene=1` (e.g. `?scene=map&eventScene=1&depth=3&worldEvent=ventBreath`).
