# Prompty dla Astry: sceny miejsc, śmierć pokolenia i poprawki „fizycznego sensu”

**Dla Piotra:** wystarczy dać Astrze link do tego pliku. Paczka 4 to poprawki obrazków, które wyglądają dobrze, ale nie mają sensu. Paczka 5 to nowe kadry w stylu „Hushed Footnote”: miejsca na mapie, ważne wydarzenia głębin i ekran śmierci pokolenia. Najpierw paczka 4, potem 5.

**Stan na 2027-01-02 (19:10 UTC):** paczki 4–14 i poprawione `event_reflectionWithHeads` są w v2. Czekają paczka 15 (26 zdarzeń krain pierwszego poziomu) i paczka 16 (24 znaleziska).

**Stan paczki 12** — wszystkie 30 zdarzeń świata ma ilustracje 672×224 i animowane światło. Do pierwszych 18 obrazów zaimportowanych przez Claude’a z folderu Codexa doszła purchawka z wyraźnym trzonem i 11 scen z głębin. W galerii `gallery/#world` przycisk „Play scene” otwiera wybrane zdarzenie. Zdarzenia świata nie trafiają do Księgi miejsc.

---

## Brief for Astra

Work on `astra-v2`, one pull request per pack into the v2 branch `claude/project-thread-v6w5j1`, never `main`. Read `AGENTS.md` first, especially the new section **"Physical sense"** and **"The hydra's body"**: Piotr's main note on the last packs is that some pictures look good but make no sense. Everything below follows from that.

Rules from `docs/ART_PROMPTS_LIFE.md` (brief, rules 1-7) still apply: archive before you redraw (`art/archive/<date>-<reason>/`), same keys and sizes, fallbacks stay, texts `TODO(design)`, typecheck + tests + build + screenshots before each pull request, and look at your own screenshots against `AGENTS.md`.

**Before you draw any picture, answer three questions in one line each in the pull request:** what is this thing *for* in the world, who made or put it there, and what would really happen in this moment (does a bounced arrow bleed? does a snake have ears?). If you cannot answer, change the picture until you can.

### The hydra block (paste into every prompt that shows the hydra or a part of her)

```text
The hydra: ONE heavy, low body like a giant swamp crocodile crossed with a toad, on four short clawed legs, a thick tail behind. From the front of that one body rise several long serpent necks (the number given below), each ending in a python-like head: flat skull, small amber eyes, no horns, no ears, no frills, no beard, no wings, only a short ragged crest of spines along the neck. Scales of old olive bronze in a black net, cream belly plates, dark moss hanging from her. She is NOT a dragon and NOT several snakes: the necks join the body at the shoulders, and the body is always visible or clearly implied.
```

---

## Paczka 4: poprawki (redraw, same keys, same sizes)

Archive each old file first to `art/archive/2026-12-29-sense/`. Use the same style block you used for the original picture, add the hydra block where she appears, then the subject below.

### 4.1 Talent icons (32×32 layout units, 64×64 px, same frames as the rest of the set)

| Key | What is wrong | Subject now |
|---|---|---|
| `talent_thickHide` | An arrow bounces off the scales and still bleeds. A bounced arrow draws no blood. | Two crossbow bolts glancing off thick bronze scales: one bent, one snapped, a small spark where they hit, **no blood, no wound**. |
| `talent_adaptiveStrain` | Bleeding arrow stuck in scales says "hurt", not "learns". | A crossbow bolt being pushed out of the hide by a new, thicker scale growing under it; old scar plates around it in rings, the newest ring brightest. No fresh blood. |
| `talent_openEar` | A human ear. Snakes have no outer ears, and the hydra is a serpent. | A hydra head pressed flat against glowing mycelium, its jaw resting on the threads, eyes half closed, faint rings of sound coming up through the threads into the jaw. |
| `talent_hum` | A horned, frilled, dragon-like head. | A python-like hydra head (hydra block) with closed mouth, throat swollen with a held note, faint violet rings leaving the throat, not the mouth. |
| `talent_earToTheStone` | Same dragon head, with an ear-frill. | The same python-like head laid sideways on a rock, cheek to the stone, cracks in the stone glowing faintly where the echo runs. |
| `talent_manyChoirs` | A ring of open mouths with teeth; the game has few people and no mouth-creatures. | A cluster of mushroom caps seen from below, their gills trembling, each gill line lit violet like a vibrating string; the cluster seems to sing without any mouth. |
| `talent_chrysalis` | A cross on the cocoon: a cross means nothing in this world. | A cocoon of her own shed, dried skin, half buried in mud, split at the top, one small new head pushing out, wet and pale. |

### 4.2 Branch paintings (196×84 layout units, 392×168 px)

All seven `talent_branch_*` show a dragon or several snakes. Redraw all seven with the hydra block, keeping each one's mood and colours:

| Key | Necks | Subject |
|---|---|---|
| `talent_branch_body` | 3 | Her whole body crossing a swamp channel, legs pushing through mud, tail behind, the three necks low and forward: movement. |
| `talent_branch_hide` | 3 | Her body curled on a mud bank, scales thick as roof tiles, two broken bolts lying in the mud beside her, an empty eggshell at the edge. |
| `talent_branch_maw` | 4 | Seen from the front and low: the four heads fanning out from one chest, two jaws open on fish bones, one swallowing, one watching. Dark red mood stays. |
| `talent_branch_hearing` | 3 | Her body lying still on mycelium in a dark cave, all three heads lowered to the ground, listening; faint violet lines running through the threads towards her. |
| `talent_branch_voice` | 3 | Her body on a ridge, the three necks raised, throats swollen, violet rings going out over a dark valley where a camp of the Order sleeps by a dying fire. |
| `talent_branch_stillness` | 3 | Her body coiled tight with the heads tucked against it, eyes closed, perfectly still water around her reflecting a violet spiral in the cave roof. |
| `talent_branch_dissonance` | 3 | The same body, one neck twisted wrong, its head turned back at the others, green cracks of light in the cave around; unease, not a monster from a myth. |

### 4.3 Event and codex pictures

| Key | What is wrong | Subject now |
|---|---|---|
| `event_streetOfInstruments` | Rows of identical tuning forks on a bench, like a shop display. Nobody needs forty forks in a row. (Claude's own prompt asked for it; his mistake.) | One Hushed workshop open to the street: a single tall fork clamped in a stone vice, half-filed; a workbench with tools for tuning (files, a mallet wrapped in leather, a measuring rod with notches); one bell-mouth on a stand being fitted to a pipe that runs into the wall. Dust, an unfinished job abandoned in a hurry. Destroyed street behind. |
| `event_hushedBalcony` | Fine, keep it. One fork on a bench is a story. | No change. |
| `codex_ninefoldProphecy` | A horn at the bottom of a Ninefold page. The Discordant never use horns (`AGENTS.md`). | Same page, the horn replaced by a cultist's prayer rope with nine knots and a bowl of fish heads. |

Keep `event_hushedFootnote` exactly as it is: Piotr calls it brilliant. It is the model for the next pack.

---

## Paczka 5: nowe kadry w stylu „Hushed Footnote”

**Why this picture works** (copy this thinking): one strange object with an obvious purpose nobody explains (a door with a mouth instead of a handle); the human traces around it are small, ordinary and make sense (mine timbers, rubble); one source of light tells you where to look; large dark areas; no figures.

**Format:** event band, **336×112 layout units, 672×224 px**, the same as `docs/ART_PROMPTS_LIFE.md` 2.1 (use its shared block). In the game it now opens full screen with living light, then shrinks onto the event page. Keep the light source clear and in one place, because the game animates it: say in the pull request where each light, beam, flame or water surface is, in pixels, and add those positions to `src/data/eventScenes.json` (see the entries for `event_hushedFootnote` and `event_channelEdge` there).

Add this to the shared block for every picture of pack 5:

```text
Like a still from a slow film: one strange thing with a clear purpose, small ordinary traces of people around it that make sense, one light source, deep darkness at the edges. Every object must have a reason to be there and must behave as it would in reality. No crowds, no rows of identical objects, no human mouths or teeth as decoration.
```

### 5.1 Places on the map (7 pictures)

Shown when the hydra visits a named place (`visit*` events in `src/data/events.json`; read the event's text before you draw).

| Key | Subject |
|---|---|
| `event_visitDrownedChapel` | A chapel of the Order drowned up to its bell tower in black water; only the top of the tower above the surface, the bell still in it; pale light from a crack above falls on the water. |
| `event_visitSunkenOak` | A whole oak hanging upside down from the cave roof where it fell through, its crown in the floor's mud, roots in the air holding a patch of daylight sky through the hole. |
| `event_visitOssuaryCathedral` | A small cathedral built of bones in a crypt: skull bricks, thighbone ribs, a round window of shoulder blades; one candle inside. |
| `event_visitSaltSaint` | A miner turned to salt mid-swing, pickaxe raised, in a narrow pink salt gallery; offerings at his feet (a tin cup, a candle stub, a child's carved pick). |
| `event_visitMotherCap` | A single mushroom as tall as a tower, its cap glowing soft purple from inside like a lamp, spores drifting down slowly through still air. |
| `event_visitSilentBell` | A huge Hushed resonator (a bell without a clapper) hanging from a stone frame no hand could lift, overgrown with fungus; dust trembling on the floor under it. |
| `event_visitHushedStair` | Stairs going down into dark, behind an open stone door with no handle on this side; faint turquoise lines on the steps. |

### 5.2 Moments of the depths (6 pictures)

| Key | Level | Subject |
|---|---|---|
| `event_coldMachine` | -3 | A brass-and-stone machine taller than the hydra, grown over with moss, its pipes running into the rock; one small valve still dripping. Everything clearly built to move air or sound, nothing decorative. |
| `event_lastNote` | -3 | A round chamber with walls too smooth for tools; in the middle on the floor, a mask with closed eyes and no mouth, face up, a thin line of dust around it. |
| `event_hushedCarving` | -3 | A carving in the rock: tall, long figures (never clear) standing around a coiled shape; water has worn half of it away; a miner's chalk mark beside it. |
| `event_threeNotes` | -2 | Three chalk marks for notes on a mine wall, crossed out and redrawn many times by different hands; a stub of chalk on the floor, a candle burned to the end. |
| `event_shedCarapace` | -3 | An empty Cinderkin shell of black glassy rock as long as the tunnel is wide, split along the back where it climbed out; heat shimmer still rising from it. |
| `event_risingDraught` | -4 | A cold wind coming up a channel: a miner's ribbon tied to a stake at the edge, blown straight up, dust lifting, the void below. |

### 5.3 The death of a generation (1 picture + 1 optional)

The screen after a hydra dies (`src/scenes/GenerationScene.ts`, heading "From the Book of Lineages"). Today it is text on dark.

| Key | Size | Subject |
|---|---|---|
| `scene_generationEnd` | 640×200 layout units, 1280×400 px, edge to edge | The lair at night: the swamp, the empty nest where she hatched, her last eggs in the mud glowing faintly green, her mist settling low over the water. No body, no blood: the lair waits for the next one. |
| `scene_generationEnd_castle` (optional) | the same | The same lair, but far above, through a crack in the roof, the glow of the Eternal Flame. For a hydra who died at the castle. |

Wiring for 5.3: `GenerationScene.ts` shows the picture at the top behind the heading when the key exists, with a fade into the dark under it; without it, today's screen. Add a shot.

---

## Paczka 6: poprawki po graniu Piotra (2026-12-29)

Piotr played v2 and asked for these. Same rules as pack 4: archive first (`art/archive/2026-12-29-play/`), same keys, same sizes and frame counts, the three questions in the pull request. Positions of effects you move go into `src/data/eventScenes.json` / `src/data/mapEffects.json`.

### 6.1 Two fixes from pack 5

| Key | What is wrong | Subject now |
|---|---|---|
| `event_coldMachine` | A household kitchen tap with a cross handle on a Hushed machine. | Same machine; the dripping outlet is a short stone-and-brass spout with a plain wheel valve, worn smooth, shaped like the rest of the machine (no kitchen tap). Keep the drip at the same place, or move the `waterDrop` in `eventScenes.json`. |
| `scene_generationEnd`, `scene_generationEnd_castle` | The eggs are green. **Piotr: the eggs are pale (white) everywhere**, like the egg cards on the same screen. | Same paintings; the eggs pale, cream-white with a faint warm glow from inside, not green. Their reflection in the water pale too. `scene_generationEnd_empty` stays. |

### 6.2 No rails (Piotr: the world is roughly medieval, there were no railways)

Mines here use what a medieval mine had: wooden wheelbarrows, sledges, hand carts on plank walkways, baskets on ropes, windlasses, ladders. **No rails, sleepers or rail tracks anywhere, wood or iron.** Add this line to the "Physical sense" section of `AGENTS.md`.

| Key | What is wrong | Subject now |
|---|---|---|
| `map_props_cultMines` 3rd frame from the left | A piece of rail track (switched off in the game for now). | A one-wheeled wooden wheelbarrow. |
| `map_patches_cultMines` 2nd frame from the left | Old rail ties half buried (switched off in the game for now). | A heap of spoil with a woven basket beside it. |
| `discovery_cultMines` | A rail track in the foreground. | Same picture, the track replaced by a trodden path rutted by wheelbarrows, a tipped wooden wheelbarrow beside it. Everything else unchanged. (The prompt in `docs/ART_PROMPTS_DEPTHS.md` is already corrected.) |

Check every other picture you have drawn for rails and list in the pull request any you found and fixed.

### 6.3 Textures carry no objects (Piotr: hammers scattered, too large, the same layout repeating)

A ground texture repeats across the whole map, so anything drawn in it repeats in the same pattern and at the wrong size. **Ground, rock and wall textures hold only material (mud, stone, salt, water, cracks, pebbles), never tools, planks, bones or other objects.** Objects belong in props and patches, which the game places one by one. Add this line to `AGENTS.md` too.

| Key | What is wrong | Subject now |
|---|---|---|
| `texture_ground_cultMines_mud` | Pickaxes and planks in the texture, much too big, repeating (the game has painted them out for now). | Dark trampled mud with small stones and boot-churned ridges only. Same size, seamless. |
| `texture_ground_cultMines_water` | Planks floating in the texture, repeating. | Dark still water with a faint rust sheen only. Same size, seamless. |
| `texture_ground_cultMines_salt` | Wood splinters in the texture. | Grey salt crust on dark rock only. |
| `texture_ground_hushedRuins_mud` | A large spiral drawn in the texture: it repeats in a grid. | Worn mud and cracked paving fragments only; spirals belong in patches. |
| `texture_ground_hushedRuins_salt` | Fallen columns in the texture: they repeat in a grid. | Salt-crusted paving and grit only; columns belong in props. |

Look through all other `texture_*` files and list any with objects in them; redraw those the same way.

### 6.4 Art useful whatever the next designs are

Piotr is designing two things in other threads: **mist on the surface** (the hydra moves hidden in her own mist; fire burns it away) and **a codex of who is who** (factions, what we know about the Hushed). These pictures fit any version of them. Import them under their keys; the game will use them later.

**Faction seals** (for the codex), 48×48 layout units (96×96 px), on magenta, one per faction, in the style of the game's round UI seals (`ui_seal_*`): a disc of old bronze with a single emblem, no text.

| Key | Emblem |
|---|---|
| `codex_seal_order` | The Order of the Eternal Flame: a flame in a square frame. |
| `codex_seal_wakers` | The Wakers: an open eye over a coiled serpent. |
| `codex_seal_ninefold` | The Ninefold: a rope with nine knots in a ring. |
| `codex_seal_oneCoil` | The One Coil: a single rope coil, one knot. |
| `codex_seal_discordant` | The Discordant (all cultists): a hand pressing an ear shut, spiral behind it. |
| `codex_seal_hushed` | The Hushed: a long mask with closed eyes and no mouth. |
| `codex_seal_cinderkin` | The Cinderkin: a basalt plate with a glowing crack. |

**Surface mist**, for the map: `texture_mist_surface`, 96×67 layout units (192×134 px), seamless, **transparent background** (not magenta): pale green-grey, half-transparent, soft swirls, denser in patches; the hydra's mist (`GAME_DESIGN.md` §13: "blada, zielonkawoszara, półprzezroczysta"). And `map_mist_edge`, 48×24 (96×48 px), transparent: a tongue of the same mist curling at its edge, for the border of a misty area, facing right (the game rotates it).

### 6.5 Mist sources on the surface (9 pictures, prompts elsewhere)

The surface mist mechanic is in the game with code placeholders. Its nine prompts live in `docs/ART_PROMPTS.md`, section **"Mgła na powierzchni (2026-12-29)"**; sizes and anchors in `docs/ASSETS.md`. Keys: `map_mist_source_oxbowPond`, `map_mist_source_millDam`, `map_mist_source_oldWell`, `map_mist_source_sunkenMeadow`, `map_mist_source_woodlandSpring`, `map_bog`, `map_fungal_chimney`, `map_spore_bed`, `map_bellows`. Any order. Apply "Physical sense" here too: mist rises from cold water and wet ground, not from dry stone; the Order's lay brothers in `map_bellows` push mist away with a real leather bellows and a little wind wheel on a pole, both of a size two men can carry. If 6.4's `texture_mist_surface` and `map_mist_edge` and these pictures disagree in colour, match the mist in these.

## Paczka 7: miasto Hushed i to, co z niego zostało wyżej (2026-12-29)

**Order:** first finish pack 6 (it includes the 9 surface mist pictures, 6.5), then this pack.

Piotr's picture of the descent: on the upper levels (Ash Veins, Song Channels) only **fragments** of the Hushed: pipes, bell-mouths, pieces of instruments. Lower, more of them, then **parts of buildings, broken and half buried**. Then **quarters**: buildings closer together, something huge glimpsed far off. The deepest Hushed level is **one whole city**, destroyed, the entire level a city. The player should feel they are uncovering a vast civilisation, its buildings and its culture. Today's map shows the same few pictures scattered without order; this pack gives the city its own building blocks.

The city's plan is drawn by the game (streets, rings, squares, gates), so draw **pieces that fit any plan**, never a whole city in one picture.

**The Hushed look, for every picture here** (with `AGENTS.md`): pale grey-green stone, fitted without mortar, edges worn round by time; bronze gone green; doors and windows **taller and narrower than human ones**, set a little too high; stairs with low, deep steps; ornament only coiled-serpent knots and spiral grooves; faint turquoise rune-light in a few cracks. **Every building was made for listening:** bell-mouths on roofs, resonating chambers, long pipes from house to house, no fireplaces, no chimneys. **Destroyed**: roofs fallen in, dust and rubble in doorways, a few walls melted and glassy where the Cinderkin came for the heat. **Silent and empty**: no figures, no bodies, no lights in windows. Physical sense: rubble lies where it fell (under the broken part), pipes connect to something, stairs lead to doors.

Keys, sizes and how the game uses them come from the city's code (level "The Hushed City", `depths.json`; `hushedCity` becomes its own biome when this art arrives); widths in layout units, files at the density of `src/assets/density.ts`, magenta background unless said otherwise.

### 7.1 Houses on the city blocks: `map_clump_hushedCity_<name>` (6 pictures)

Each block of the city between streets gets one building, which the game scales to the block's width (about 1.4 to 2 times the box). **64 × 56 layout units**, the building's **base flat across the full width at the bottom** (its feet stand on the block's front edge), **no ground around it**, the game's three-quarter view from above. Six different houses of one street, so neighbours can stand side by side:

1. `map_clump_hushedCity_tallHouse`: a narrow tall house with one tall door up three deep steps and a bell-mouth on the roof ridge.
2. `map_clump_hushedCity_drumHouse`: a wide low house, roof half fallen in, a resonating chamber like a bronze drum in its side wall.
3. `map_clump_hushedCity_bridgedHouses`: two houses joined by a covered bridge at the upper floor, a pipe running along it.
4. `map_clump_hushedCity_workshop`: an open front with a stone bench inside, a bronze pipe leaving through the back wall.
5. `map_clump_hushedCity_listeningDome`: a house with a round listening room on top (a dome with slits), one slit glowing faintly turquoise.
6. `map_clump_hushedCity_meltedHouse`: a house half melted at one corner into black glass where the Cinderkin ate its heat, the rest intact.

### 7.2 Grand buildings, seen from afar (3 pictures)

The only buildings shown from far away as dark outlines, so **the silhouette must read at a glance**. Base flat across the full width, no ground.

1. `map_landmark_hushedCity`, **88 × 96**: a tower-instrument, a tall spire of stacked resonating rings narrowing upwards, a great bell-mouth at the top turned down over the city.
2. `map_clump_hushedCity_organHall`, **64 × 56**, as tall a silhouette as the box allows: a long hall whose roof is a row of upright pipes of different heights, the tallest in the middle, some broken off.
3. `map_clump_hushedCity_amphitheatre`, **64 × 56**: tiered stone seats in a half-circle around a single tall stone fork in the middle, half of the tiers collapsed.

### 7.3 City ground, roofs and facades (5 pictures, seamless squares)

Same format as every `texture_*` (pack 6 rule: **material only, no objects**). Seamless on all four sides.

| Key | Size | Subject |
|---|---|---|
| `texture_ground_hushedCity_mud` | 96 × 67 | Large worn flagstones of pale grey-green stone, fitted without mortar, dust in the joints. |
| `texture_ground_hushedCity_salt` | 96 × 67 | Pale cut paving in squares, salt-white dust in the joints. |
| `texture_ground_hushedCity_water` | 96 × 67 | Shallow still water over flagstones, the joints visible under it. |
| `texture_rock_hushedCity` | 96 × 67 | Roofs seen from above: grey stone slabs and green-bronze ridges, here and there a hole fallen in to the dark. |
| `texture_wall_hushedCity` | 96 × 32 | A strip of house fronts seen from the street, tiling left-right: tall narrow doors set a little high, slit windows, one bell-mouth, a pipe along the top. Dark doorways, no light. |

### 7.4 Buried and broken buildings for the levels above (6 pictures)

Ordinary scenery clumps, **64 × 56**, magenta, half sunk in rubble or rock, so the player meets the Hushed in pieces before the city.

| Key | Level | Subject |
|---|---|---|
| `map_clump_songChannels_buriedHouse` | Song Channels | The top floor and roof of a Hushed house sticking out of the channel's rubble slope, one tall window just above the rubble. |
| `map_clump_songChannels_pipeRun` | Song Channels | A long bronze pipe coming out of the rock, running a few steps and going back in, a small bell-mouth halfway along. |
| `map_clump_songChannels_fallenDome` | Song Channels | A listening dome broken in half and lying on its side, its slits now facing the ground. |
| `map_clump_hushedRuins_buriedStreet` | Hushed Quarters | Two facing house fronts with a strip of paving between them, the rest still under rock: a street half dug out by time. |
| `map_clump_hushedRuins_brokenTower` | Hushed Quarters | The lower half of a tower-instrument, its rings cracked, the top lying beside it in pieces. |
| `map_clump_hushedRuins_meltedCorner` | Hushed Quarters | A street corner where the Cinderkin came: walls slumped into black glass, a melted bell-mouth like wax. |

### 7.6 Street things: `map_props_hushedCity` (8 frames, 24 × 28) and `map_patches_hushedCity` (6 frames, 40 × 20)

Props, tallest to smallest: 1. a fallen bell-mouth on its side; 2. a street pipe standing up from the paving with a small valve wheel; 3. a stone bench facing a wall; 4. a broken stone fork the height of a door; 5. a dry basin on a plinth; 6. a pile of fallen roof slabs; 7. a bronze grille over a drain; 8. a single cracked tile (smallest).
Patches: 1. rubble spilled from a fallen front; 2. a spiral groove worn into the paving; 3. a black glass puddle where stone melted; 4. dust drifted against a step; 5. a dark crack with faint turquoise light; 6. scattered green-bronze fragments.

### 7.5 Optional, only if there is time

`discovery_hushedCity` (640 × 360, 16:9, edge to edge): the first sight of the whole city from a high gate: streets in rings, dark towers, total silence, turquoise light in a few windows far away. Same style as the other discovery pictures.

## Paczka 8: instrumenty miasta Hushed, całe i zrujnowane (2026-12-30)

**Order:** after pack 7. Same keys family as pack 7 (`map_clump_hushedCity_<name>`), so the city and the city editor can use them at once. Nothing here repeats pack 7 (no houses, no organ hall, no amphitheatre, no ring tower, no listening dome).

**What Piotr wants:** more structures of the Hushed city, each in two versions, **whole** and **ruined by time**, so the city can mix working-looking streets with rubble. And above all, **physics**: the Hushed studied sound and built tools to catch, carry, amplify and record the song. Every structure below works by a real acoustic principle that people have also used (named in brackets, for you, not for the picture). The Hushed are not human, so the shapes may be stranger, larger and more serpentine than ours, with a little magic in the light, but the way each thing works must be believable at a glance.

**Style references (open these files first):** for the look of the objects, `public/images/map_place_songMouth.png`, `map_place_humStone.png`, `map_place_hushedMask.png`, `map_place_overlook.png`, `map_event_old.png`, `map_clump_hushedRuins_aqueduct.png`, `map_clump_songChannels_brokenBridge.png`, `map_clump_songChannels_mouth.png`, `map_clump_hiveCathedrals_melted.png`. Same palette and finish: weathered grey-green stone with soft round edges, green-bronze (verdigris) metal with gilded bands of coiled-serpent knots, a few turquoise rune-lights, clean dark outlines, the usual three-quarter map camera. **Make them different from these, not copies.** For the mood (light and emptiness), `event_hushedFootnote.png` (Piotr's favourite), `event_channelEdge`, `event_firstHushedCity`, `event_hushedBalcony`, `event_hushedCarving`, `event_lastNote`: deep teal dark, one shaft of pale turquoise light, vast and silent.

**Format, every picture:** **64 × 56** layout units, files at the density of `src/assets/density.ts`, magenta background, the **base flat across the full width** at the bottom (the game scales it to a city block and stands it on the block's front edge), no ground around it, no figures.

**Ruined versions (`…Ruin`):** the same structure, still recognisable by its outline, after a very long time: parts fallen and lying **where they would fall** (under the break), roofs gone, dust and rubble drifted against it and half burying the lower part, bronze darker and flaking, no rune-light or only one weak spark. Not melted (Cinderkin damage is pack 7's `meltedHouse`). The base stays flat across the full width.

### 8.1 The Listening Mirror: `map_clump_hushedCity_listeningMirror` + `…Ruin`
*(acoustic mirror: a concave dish focuses faint far sound onto one point; 1920s coastal "listening ears")*
A huge concave dish of smooth fitted stone, upright, tilted down towards the deep, on a stepped base. At its focus, on a bronze arm, a small stone seat with a curved ear-rest for one listener. Fine spiral grooves around the rim. **Ruin:** the dish split down the middle, the upper half fallen forwards in big curved slabs, the arm bent, the seat buried to its armrests.

### 8.2 The Jar Wall: `map_clump_hushedCity_jarWall` + `…Ruin`
*(Helmholtz resonators: jars set into walls, each tuned to one pitch; "echea" in Greek theatres)*
A thick curved wall facing a square, with niches holding bronze jars **of graded sizes, from large at one end to small at the other**, mouths facing out, each niche shaped to its jar. Each jar is tuned to one note of the song, so the sizes have a purpose (not decoration). **Ruin:** the top of the wall fallen, half the jars rolled out and cracked at its foot, empty niches dark.

### 8.3 The Singing Furnace: `map_clump_hushedCity_singingFurnace` + `…Ruin`
*(thermoacoustics: heat at the lower end of a tube makes it sing on its own, the Rijke tube)*
A low round stone hearth set over a crack in the floor that once breathed deep heat, a bronze grate on it, and above it a cluster of tall upright bronze tubes of different lengths, open at both ends, a glowing mesh visible inside the lower part of each. Heat made the tubes sing; the Hushed used the deep heat to make the song louder. A faint warm haze above the longest tube only. **Ruin:** cold and grey, the crack choked with ash, two tubes toppled across the hearth, the rest leaning.

### 8.4 The Speaking Exchange: `map_clump_hushedCity_speakingExchange` + `…Ruin`
*(speaking tubes and waveguides: sound travels far inside a pipe)*
A round stone kiosk where many bronze pipes arrive from all sides, low along the ground and on short arches, and end in flared mouths at listening height around a central column, each mouth with a small carved sign above it. The pipes connect the kiosk to the rest of the city (they leave the picture at its sides). **Ruin:** the kiosk roof fallen in, pipes broken off short, open ends choked with dust, one mouth lying on the ground.

### 8.5 The Sand Table: `map_clump_hushedCity_sandTable` + `…Ruin`
*(Chladni figures: sand on a vibrating plate gathers into patterns that show the sound)*
A wide round bronze plate on a central stone pillar under a small open canopy, a bell-mouthed horn below it pointing up at its centre, fine pale sand on the plate gathered into a clear star-and-ring pattern, low stone steps around it for observers. This is how the Hushed *saw* the song. **Ruin:** the canopy fallen, the plate tilted and half slid off the pillar, the sand spilled in a pale fan on the ground.

### 8.6 The Whispering Vault: `map_clump_hushedCity_whisperingVault` + `…Ruin`
*(whispering gallery: an elliptical vault carries a whisper from one focus to the other)*
A long half-elliptical stone vault, open on the front like a shell, with one stone seat at each end, both facing the curved wall, far apart. Smooth inner surface, one serpent-knot band along its edge. **Ruin:** the middle of the vault collapsed into a heap of curved stones, the two seats still facing each other across the rubble.

### 8.7 The Wind Harp Gate: `map_clump_hushedCity_windHarpGate` + `…Ruin`
*(aeolian harp: a draught makes long strings sing)*
A tall narrow gate in a passage where the deep air always moves, with long bronze strings stretched top to bottom across an empty frame beside the doorway, over a long wooden-and-bronze sounding box at the bottom. A soft blur on two strings shows them moving. **Ruin:** most strings snapped and hanging in curls, the frame leaning, the doorway half filled with drifted dust.

### 8.8 The Groove Archive: `map_clump_hushedCity_grooveArchive` + `…Ruin`
*(recording: a stylus cuts sound into a spiral groove; the phonautograph and the gramophone)*
A squat round hall with an open front showing a great stone disc lying flat on a turning pedestal, a single fine spiral groove over its whole face, a bronze arm with a needle resting in the groove and a small horn on the arm. Two more discs stand on edge in slots in the back wall. This is where the Hushed kept the song (it explains the spiral grooves everywhere). **Ruin:** the roof gone, the big disc broken in three wedges, the arm snapped, discs in the back slots cracked.

## Paczka 9: najazd na wieś, młyn i wieżę, etapami do animacji (2026-12-30)

**Order:** before packs 7 and 8 if Piotr asks for it first; it is small (13 pictures plus 3 small sheets). These replace the three old ruin prompts in `docs/ART_PROMPTS.md`.

**Why:** the hydra can raid a village, a mill or a watchtower on the surface (`src/data/deeds.json` raids), and Piotr finds it flat: you click and the building just turns into a dark copy. He wants the player to feel the destruction. The game will animate it in code (shake, collapse, flying debris, dust, smoke, fire, fleeing people), so you draw **the stages of the same building**, and the code cross-fades between them.

**The one hard rule: the stages must lie exactly on top of each other.** Open the standing sprite (`public/images/map_settlement_village.png`, `map_settlement_mill.png`, `map_settlement_watchtower.png`) and draw each stage **over it**: same canvas size, same camera, same position of every wall that is still standing, same bottom-middle point where it touches the ground, same pixel size, outline and colours. A wall that survives stays pixel for pixel where it was; only what breaks changes. The ground and the water are the game's, so no ground, no floor, no shadow; magenta background. Physical sense as in `AGENTS.md`: what breaks falls down and lies under where it broke, thatch and boards scatter, stone stays heavy, water lies flat.

How it plays: standing → **damaged** (during the raid) → either **trampled ruin** (the hydra smashed it) or **drowned** (the hydra sank it into her bog; mist stays). A village whose people fled before the hydra came is **emptied** (whole, but abandoned).

### 9.1 Damaged, during the raid (3 pictures)

| Key | Size | Subject |
|---|---|---|
| `map_settlement_village_damaged` | 38 × 28 | The same village in the middle of the raid: half of one thatched roof caved in with straw hanging into the room, the fence pushed over, a shutter torn off, a crack up the church wall, the steeple leaning slightly. Lit windows still lit. No fire drawn (the game adds fire and smoke). |
| `map_settlement_mill_damaged` | 32 × 32 | The same watermill: the wheel knocked askew on its axle with two paddles broken off, a hole in the roof tiles, the chimney top fallen. |
| `map_settlement_watchtower_damaged` | 18 × 38 | The same watchtower: one leg cracked and bent so the whole tower leans a little, two rails of the platform broken, the pennant torn, the roof missing a few tiles. Still standing. |

### 9.2 Trampled ruin, after (3 pictures)

| Key | Size | Subject |
|---|---|---|
| `map_settlement_village_ruin` | 38 × 28 | The same village flattened by something huge: cottage roofs collapsed into their walls, thatch spread around, charred rafters sticking up, the fence flat, the church roof fallen in and its steeple lying broken beside it, only the lower walls left standing. Damp, a while after; no fire, no people. |
| `map_settlement_mill_ruin` | 32 × 32 | The same watermill smashed: the wheel torn off its axle and lying broken against the stone base, the roof caved in, the chimney a stump, timber frame snapped. Its lowest pixels touch the bottom (the game draws the water). |
| `map_settlement_watchtower_ruin` | **24 × 22** | The watchtower pulled down: legs snapped at the stone feet, the roofed platform lying on its side on the ground, the bell fallen out, the red pennant trampled, a broken ladder. Low and wide now. Bottom middle at the same point as the standing tower's feet. |

### 9.3 Drowned in the bog (3 pictures)

The hydra breaks the ground and the swamp comes up: the building **sinks**, it does not fall. Same canvas size as the standing building, everything below a flat waterline gone under dark bog water.

| Key | Size | Subject |
|---|---|---|
| `map_settlement_village_drowned` | 38 × 28 | The same village sunk to the windowsills in flat black-green bog water: roofs and the church still above it, tilted a little as the ground gave way, reeds already in the water, a floating cart wheel. Low pale mist on the water. |
| `map_settlement_mill_drowned` | 32 × 32 | The same mill sunk to its upper windows, the wheel half under water and still upright, slime on the stones. |
| `map_settlement_watchtower_drowned` | 18 × 38 | The same tower sunk to the platform, leaning in the bog, the ladder sticking out of the water, mist round it. |

### 9.4 Emptied village (1 picture)

`map_settlement_village_emptied`, 38 × 28: the same village whole and unharmed, but abandoned: doors open, windows dark (no light), no smoke from chimneys, a cart left in the lane with a bundle fallen off, a gate swinging open.

### 9.5 Pieces for the animation (3 small sheets)

Separate pieces in **one row**, evenly spaced, each centred in its cell, magenta between them.

| Key | Cells | Subject |
|---|---|---|
| `map_raid_debris` | 6 × (8 × 8) | Things that fly when a building breaks, same style as the buildings: 1. a clump of straw thatch, 2. a broken plank, 3. a charred beam end, 4. a stone, 5. a red roof tile, 6. a cart-wheel spoke. |
| `map_raid_dust` | 6 frames of 32 × 24 | One cloud of grey-brown dust and splinters, from the burst (small, dense, low) through billowing (biggest) to thinning out and almost gone. Soft pixel clusters, no smooth gradient. |
| `map_villager_flee` | 4 frames of 8 × 12 | A peasant running to the side (facing right), arms up, a simple run cycle; plain grey-brown clothes, no weapon. The game mirrors it for the other side. |

## Paczka 10: fizyka pieśni, cisza i liczenie (2026-12-30)

**Why:** Piotr decided on 2026-12-30 that the song counts: it pulses in groups of 2, 3, 5, 7, 11, 13 (never 4, 6, 8 or 9), and the Serpent is the one counting (`GAME_DESIGN.md` §1 "Pieśń liczy", §5.1, §10.1). Its waves can be seen in dust, ash and water, and where its waves cancel there is silence, the first places below -1 where the Fraying falls. The game already plays all of this (`src/data/events.json`: `chalkTally`, `drawingFloor`, `twoWheels`, `stillLine`, `standingWater`, `openPipes`, `roomWithNoEcho`, `countingSquare`, `warmShaft`, `notOurs`) with stand-ins. Every picture shows a real physical effect, named in brackets: that is for you, not for the picture. Read each event's text before drawing: **the picture must show what the text says.** Nothing here repeats packs 7 and 8.

**The counting rule:** image models miscount. Where a prompt gives a number of strokes, lines, teeth or pipes, that number is part of a puzzle: count them in your picture before you open the pull request, and redraw if it is wrong. Where exact positions matter (the Counting Square), you paint an empty surface and the game draws the pattern.

**Formats:** event scenes (`event_*`) as pack 5: 336×112 layout units, 672×224 px, the `docs/ART_PROMPTS_LIFE.md` 2.1 shared block plus the pack 5 line above, and their light in `src/data/eventScenes.json`. Map pictures: magenta background, the usual map camera, bottom middle on the ground. Patches: 40×20 per frame. No figures, no hydra, no text or digits anywhere. On -1 and -2 nothing may look Hushed (no horns, no bronze, no serpent knots).

The keys are already in `src/assets/manifest.json` with `"file": null`: set the file, keep the size.

### 10.1 `event_chalkTally` (level -1, the Discordant)

(people keeping count of a rhythm they feel, with tally marks)
A mine gallery wall of rough rock lit by one candle in a niche. On the wall, in white chalk, rows of short vertical strokes in clearly separated groups. The top row, left to right: exactly 2 strokes, a gap, 3, a gap, 5, a gap, 7. More rows below, smaller and less legible; the lowest row fresh and bright, the top rows faded. A stub of chalk and a miner's pick leaning below. No horns, no machines (the Discordant have none).

### 10.2 `event_drawingFloor` (level -3, Ash Veins)

(Chladni figures: dust on a vibrating plate gathers on the lines that do not move)
A thin flat slab of dark rock, as wide as a cart, bridging a black hollow, its upper face covered with pale grey ash. The ash has jumped into one clean figure: exactly 5 straight lines crossing near the middle like a star of ten wedges, and one ring around them, bare dark rock between the lines. A few ash grains in the air above the slab, mid-jump. Faint orange glow from cracks in the cave walls. Nothing made by hand.

### 10.3 `event_twoWheels` (level -3)

(two meshed gears with 7 and 11 teeth: their marked teeth meet only once in every 77 teeth)
A niche cut into a rock wall with Hushed precision (rounded edges, a band of coiled-serpent knots). In it, two meshed green-bronze cogwheels: the small one with exactly 7 teeth, the big one with exactly 11. One tooth on each is inlaid with turquoise stone; the two marked teeth are far apart. Behind them a thin bronze vane in a slot where a draught rises from below, dust motes streaming up past it. A small closed hatch beside the niche. One turquoise rune-light.

### 10.4 `event_stillLine` + `map_place_stillLine` (levels -3 to -6)

(destructive interference: the same sound from two sides cancels halfway between; dust settles where the air and the stone stand still, as in Kundt's tube)
Scene: a wide channel floor between two dark round tunnel mouths facing each other from left and right (the song pours out of both; show it only as fine dust streaming, no drawn waves). Exactly halfway between them, one straight pale ridge of fine spores or ash runs across the floor from wall to wall, like a line drawn with a rule. The floor on both sides of the ridge is swept bare and clean, with faint ripple marks parallel to it. Cold teal light from above.
Map place, **48×28** layout units, lies low: the same from the map camera: two small dark tunnel mouths in rock facing each other, a pale straight ridge on a bare floor between them.

### 10.5 `map_patches_stillDust` (6 frames, 40×20 each)

(the same principle: dust settles in lines where the song stands still)
Flat patches of pale ridges of fine dust in evenly spaced parallel lines across a bare swept floor: frames 1-2 purple-grey spores, frames 3-4 grey ash, frame 5 salt-white dust, frame 6 a single short ridge. Material only, no objects. (The game does not strew these yet: once they exist, Claude puts them round the Still Lines.)

### 10.6 `event_standingWater` (levels -4 and -5)

(Faraday waves: a vibrating pool stands in a lattice of little peaks, often hexagonal)
A still underground pool in a Song Channels cave. Its whole surface stands in a regular lattice of small peaks arranged in hexagonal cells, like hammered metal, catching one pale turquoise shaft of light. The stone rim is perfectly calm; a few drops hang just above the surface. Nothing else.

### 10.7 `event_openPipes` (level -5)

(harmonic series: pipes 1, 1/2, 1/3 ... as long as the first play its harmonics; only pipes whose note cannot be made from the others are left open)
Against a Hushed wall, a row of exactly 13 upright green-bronze pipes, open at the top. Each is shorter than the one before, its length a fraction of the first (1, 1/2, 1/3 ... 1/13), so their tops form a smooth falling curve; the first is as tall as the wall. Counted from the tallest, pipes 4, 6, 8, 9, 10 and 12 are stopped at the mouth with plugs of grey felt; pipes 1, 2, 3, 5, 7, 11 and 13 are open, each with a small carved mark under it. Dust, one turquoise rune-light.

### 10.8 `event_roomWithNoEcho` + `map_place_feltRoom` (levels -5 and -6)

(an anechoic room: walls of soft wedges swallow every echo; grown mycelium is a real sound absorber)
Scene: inside a small round Hushed room. Walls and ceiling are covered with thousands of wedge-shaped blocks of grey-green fungal felt, every wedge pointing at the centre. A heavy stone door stands half open, a thick felt seal on its edge. A low stone bench in the middle, one weak turquoise light. Soft, dense, dead quiet. No horn, no instrument, nothing that makes sound.
Map place, **40×36** layout units: a small squat round Hushed building with very thick walls, no windows, a heavy door with a felt seal, grey felt wedges visible through the door. This is NOT `map_place_quietRoom`: that one is a listening room with a horn; keep it as it is.

### 10.9 `map_landmark_countingSquare` + `event_countingSquare` (level -6, rare)

(Ulam spiral: numbers laid out in a spiral, lights only on the primes; the game computes the pattern)
Map landmark, **88×96**, base flat across the full width: a slender Hushed viewing tower with a balcony at the top, at one corner of a square plaza paved in plain grey stone. At the plaza's centre one slightly raised slab. The tower is the point: the square is meant to be read from up there.
Scene, an exception to the slanted view: looking straight down from the top of that tower. The stone parapet runs along the bottom edge; the square lies far below in the middle third; dark rooftops of the dead city around it in deep teal. Paint the square as one even, plain, dark grey stone surface, perfectly square, with nothing on it: no slabs, no lines, no lamps. The game draws the 41 × 41 slabs and lights the lamps itself, then runs the line of forty across it. Keep the whole square in the upper 180 px of the 224 px file (the scene fades the bottom into the night), and write its top-left corner and side, in pixels of the file, into the `countingSquare` effect of `event_countingSquare` in `src/data/eventScenes.json`. The stand-in drawn by the game now shows where it sits.

### 10.10 `event_warmShaft` (level -4, Song Channels)

(snakes hear ground vibration through the lower jaw; here the count rises from below and no machine is anywhere near)
A natural round shaft in a Song Channels cave, wider than a house, dropping straight down into darkness. No stairs, no pipes, no carving, no mark of any hand anywhere in the picture. The rock of its lip is worn smooth and glassy and is darker than the rest of the cave. On the polished rim, fine grit stands in a few neat concentric rings around the shaft. Cold teal light from above; far below, at the very bottom of sight, the faintest warm amber glow that shows nothing.

### 10.11 `event_notOurs` (level -5)

(a record-keeper's correction: a reading tablet sits at its readers' eye height)
A tall tablet of dark grey stone set flush into a Hushed wall at the eye height of a tall standing figure, framed by a plain band of coiled-serpent knots. Its face is covered from top to bottom with rows of small, neat, carefully cut abstract marks (not letters, no readable text, no digits). The last row at the bottom was cut later: deeper, rougher and slightly crooked, by a less steady hand. Fine dust in the cuts, one turquoise rune-light beside the tablet. Nothing else on the wall.

## Paczka 11: zagubieni ludzie Zakonu w głębinach (2026-12-30)

(Paczka 10, fizyka pieśni, jest wyżej.)

**Why:** Piotr decided on 2026-12-30 that the Order lives only on the surface, -1 and -2. Deeper there are only its **lost** people: patrols that went too far down and small refuges where they stayed. The game already plays these events (`src/data/events.json`, PR 159) with stand-in pictures (`map_patrol`, `map_settlement_camp`). Read each event's text before drawing: **the picture must show what the text says.**

The look: men and women of the Order of the Eternal Flame (same style, colours and pixel size as `public/images/map_patrol.png`), but worn out: tabards ragged, sooty and faded, armour dull, no fresh red. Few figures, nobody fighting, nobody marching. Magenta background, bottom middle on the ground, no ground drawn, the usual map camera. Physical sense as in `AGENTS.md`: a torch that is out gives no light, a lamp that burns lights only what is near it.

### 11.1 Map figures (5 pictures)

| Key | Size | Event(s) | Subject |
|---|---|---|---|
| `map_order_lostPatrol` | 26 × 30 | `lostPatrolAsh` | Four men-at-arms in sooty tabards standing in a tight circle round an unrolled map, the sergeant pointing at it with certainty, one torch guttering low. |
| `map_order_ropedPatrol` | 26 × 30 | `lostPatrolChannels` | Three men of the Order sitting close on a narrow ledge, roped together at the waist, a dead torch laid beside them, one holding a candle stub. |
| `map_order_outpostNine` | 30 × 30 | `lostPatrolQuarters` | A round Hushed doorway (pale grey-green stone, too tall and narrow) with a crooked plank nailed over it, painted with a flame and a few rough letters, a sergeant sitting on the step writing on a sheet of paper. Do not try to write readable text; a few dark strokes are enough. |
| `map_order_measuringKnight` | 26 × 30 | `lostPatrolCity` | One very thin knight walking, a long knotted rope uncoiling behind him on the paving, a thick book under his arm. |
| `map_order_lastKnight` | 26 × 30 | `lastKnight` | One knight sitting on a black rib of cooled lava, his armour sagging and dull from the heat, his helmet in his lap, faint red glow in the cracks under him. |

### 11.2 Refuges (2 pictures)

| Key | Size | Event | Subject |
|---|---|---|---|
| `map_order_refuge` | 32 × 26 | `oasisLastLamp` | A small camp of the lost: lean-tos of old tabards on sticks round one lamp on a stone (the only light, warm and small), a patch of pale mushrooms in tidy rows, a cupboard-sized wooden chapel with a painted flame on its door. Two or three seated figures at most. |
| `map_order_refugeChapel` | 32 × 30 | `oasisQuietChapel` | A round Hushed house (as in pack 7, its tall narrow door) with a flame painted on its curved wall beside the door, a street bench carried in front of it, a bronze bell that is plainly not the Order's hanging from a crooked post. One kneeling brother. |

### 11.3 Optional event bands (3 pictures, 3:1 like pack 2)

`event_oasisLastLamp` (the camp at night round the one lamp, the dark huge around it), `event_lastKnight` (the knight on the lava rib, seen close, a field of slow red light behind), `event_lostPatrolQuarters` (the OUTPOST NINE plank over a round Hushed doorway, a candle inside, a stack of reports on a stone). Same format and light rules as the other `event_*` pictures; add their light to `src/data/eventScenes.json`.

**Wiring (Astra):** add the keys to `src/assets/manifest.json` and set `mapFigure` of each event in `src/data/events.json` to its picture from the tables (`lostPatrolAsh` → `map_order_lostPatrol`, `lostPatrolChannels` → `map_order_ropedPatrol`, `lostPatrolQuarters` → `map_order_outpostNine`, `lostPatrolCity` → `map_order_measuringKnight`, `lastKnight` → `map_order_lastKnight`, `oasisLastLamp` → `map_order_refuge`, `oasisQuietChapel` → `map_order_refugeChapel`).

## Paczka 12: zdarzenia świata na początku tury (2026-12-30)

**Why:** Piotr asked on 2026-12-30 for pictures for the world events: the things the world does by itself as a turn begins (`src/data/worldEvents.json`, 30 events, `GAME_DESIGN.md` §10 "Zdarzenia świata"), as good as the event scenes of the depths. The game is ready for them: the first time an event happens in a run, its picture opens full screen with living light, its title under it, and its card with the text comes after; later times show only the card. Until a picture exists, only the card shows. **Read each event's `text` (and `warning.text`, the turn before) in `src/data/worldEvents.json` before you draw: the picture shows the moment the text describes**, nothing more.

**Physical sense for this pack:** nobody does these things, the world does, so cause and effect carry the picture. Dust and grit fall down and settle; water stays level and calm unless the text says it swells; heat shows as shimmer and glow, never as white steam (Piotr: painted steam clashes with the game's animated steam); gas bubbles up and bursts. Sound is never drawn (no waves, no notes, no rings in the air): show only what it moves, dust jumping on a ledge, grit trickling from a crack, ripples on a puddle, cobwebs blown out of a horn. No rails anywhere, no hydra eggs, and Hushed devices obey acoustics (`AGENTS.md`).

**Events on several levels** (`tremor`, `wallGives`, `farEcho`, `cinderkinNear`) must fit all of them: natural rock only, nothing built or carved, so nothing looks Hushed on -1 and -2 and nothing looks like a mine on -4. On -1 and -2 nothing may look Hushed at all (no horns, no bronze, no serpent knots); the Discordant have candles, chalk, rope and cloth, no instruments. People appear only where the text has them, few and small; the Hushed never as figures, only their buildings and things; Cinderkin as in `event_lonelyCinderkin` and `map_cinderkin`. No hydra (at most a shadow at the bottom edge), no text or digits.

**Format:** as pack 5: event band **336×112 layout units, 672×224 px**, the `docs/ART_PROMPTS_LIFE.md` 2.1 shared block plus the pack 5 line, one light source in one place, its light in `src/data/eventScenes.json` under the picture's key (pixels of the file). The keys `event_world_<id>` are already in `src/assets/manifest.json` with `"file": null`: set the file, keep the size. To see a picture in the game: F2 test panel, Map, World events, pick the event, **Happen now** (from the panel it opens every time). For a headless shot add `eventScene=1` to the URL, e.g. `?scene=map&eventScene=1&depth=3&worldEvent=ventBreath`.

### 12.1 The surface, -1 and -2 (18 pictures, draw these first)

| Key | Level | Subject |
|---|---|---|
| `event_world_riverFog` | 0 | Dusk over farmland: a slow river in a shallow valley, thick white fog rising off the water and lying low over the fields, hedges and a lane; only the tops of a few willows and the roof of one farmhouse with a lit window stand above it. The fog pools in the low ground and thins on the higher field edges, as real fog does. Match the surface mist pictures of pack 6.5. |
| `event_world_censerProcession` | 0 | A country road in mist; a short procession of the Order of the Eternal Flame (three or four brothers in red and white, the first with a lantern on a pole) walking and singing, two swinging smoking censers on chains, embers glowing inside. Round them the mist has drawn back in a clear ring, the road and grass sharp inside it, the wall of mist standing beyond. |
| `event_world_orderBells` | 0, -1 | Night at the edge of a village of the Order: a small stone bell tower, its bell swinging hard, the rope still moving; at its foot four men-at-arms in red and white tabards lighting lanterns, the sergeant unrolling a long list and reading from it. The patrol is about to set off; nobody looks at the viewer. |
| `event_world_tremor` | -1 to -4 | A narrow tunnel of natural rock whose roof has just come down: a heap of broken rock and grit fills it nearly to the top, one big slab tilted against the wall, a few stones still rolling down the heap, dust hanging in the air and slowly settling. At the top of the heap, a small dark gap where the way went on (a heap can be dug). Pale light from the near side. No timbers, no tools. |
| `event_world_wallGives` | -1 to -3 | A thin rock wall between two caves has just fallen in: a ragged hole as tall as a house, broken slabs on the floor, dust settling on the sill. Our side is dark and damp; through the hole lies a different cave with its own colour and light (a pale grey-blue water light), plainly a place that never knew ours. |
| `event_world_picksInTheRock` | -2 | A fresh rough hole knocked through a mine gallery wall at head height, chips of rock fallen on our side; in the hole, lit from below by the candle he holds, the startled face of a Discordant miner with cloth tied over his ears, one hand raised in a blessing of his own; the tip of his pick resting on the lip of the hole. The rest is dark. |
| `event_world_highWater` | -1 (Flooded Caves, Old Crypts, Lair Swamp) | Low ground in a cave quietly going under: flat black water spreading over the mud between stones and clumps of pale fungus, perfectly calm, the feet of the stones already gone; thin trickles running out of cracks in the rock into it; one cold light from a crack in the roof reflected in the still surface. Nothing splashes. |
| `event_world_puffball` | -1, -2 (Fungal Deeps) | A giant puffball fungus the size of a cart among smaller mushrooms, its round skin just split at the top; a thick brown cloud of spores bursting up out of the split and rolling outwards, the air already soft and brown at the edges of the picture, the mushrooms' violet light dimmed by it. |
| `event_world_mushroomGlow` | -1, -2 (Fungal Deeps) | A dark floor of the Fungal Deeps: small mushrooms lighting up soft violet one after another in a wide ring round the near ground (where she stands, out of the picture), the ring running away into the dark; the nearest bright, the far ones only just lighting, black cave between them. |
| `event_world_brineSeep` | -1, -2 (Salt Mines) | A wall of pink and white rock salt with one seam sweating beads of brine that run down in thin wet streaks; at its foot, small clear pools of brine in hollows of the floor, white salt crust forming at their rims. Light from a crack above glints on the wet seam. No tools, no miners. |
| `event_world_bogBelch` | -1 (Lair Swamp, Flooded Caves) | A pool of black swamp water among reeds and moss: a huge gas bubble bursting at its surface, a slick of glossy black Muck spreading out from it in rings, a faint yellow-green haze of foul gas rising and drifting. Low light from glowing moss on the bank. |
| `event_world_rootsHeave` | -1 (Root Tangle) | Thick old tree roots coming down from the cave roof and through the floor have shifted: a slab of earth lifted and tilted, soil still falling from the roots; in the torn ground, old brown bones (a ribcage, an arm), the hand still closed round a small leather purse. A thin shaft of daylight comes down through the roots from far above. |
| `event_world_cryptNiche` | -1 (Old Crypts) | An old crypt wall of stone burial niches; the seal of one niche has cracked and lies in pieces at its foot; inside, a skeleton lying very neatly on its back, hands folded, under a fine grey blanket of dust and cobweb. Pale light from a crack in the vault falls into the niche. |
| `event_world_farEcho` | -1 to -7 | A long natural tunnel running away from us into the dark; at its far end it opens into a much larger space, only hinted: the pale edge of a far floor, the foot of a great rock pillar, a breath of light. In the near ground, the dust on a flat stone trembles up in fine lines as the sound comes back. |
| `event_world_discordantProcession` | -1, -2 | Far down a long gallery, a long line of small candle flames held still: a procession of the Discordant, too far to see faces, dark robes with scale patterns, cloth round their ears, all turned to a niche in the wall. The near half of the gallery dark and empty. They hum; no instruments. |
| `event_world_hymnThroughRock` | -2 | A rough mine gallery wall with one long crack glowing faintly warm from candles on the far side; round the crack, fine grit shivers off the rock and trickles down in three thin streams; at the foot, a puddle ringed with tiny ripples. Nobody in sight. |
| `event_world_distantSermon` | -1, -2 | Far down a gallery, in a pool of lantern light: a Discordant preacher standing on an upturned crate, one hand raised, the other pointing firmly at the floor; four or five listeners sitting on the ground, one asleep against the wall, one with his ear pressed to the floor. The rest of the picture dark. |
| `event_world_candleStubs` | -2 (Discordant Workings) | A small wayside shrine in a mine gallery: a niche with a serpent spiral drawn round it in chalk, a crude wooden serpent figure inside; on the ledge below, candles burned down to stubs and puddles of tallow that ran over the edge and hardened in long drips down the rock; one last wick still burning, a thin thread of smoke. |

### 12.2 From -3 down (12 pictures)

| Key | Level | Subject |
|---|---|---|
| `event_world_ventBreath` | -3 (Ash Veins) | A vent in the cave floor: a dark crack rimmed with pale yellow mineral crust, breathing out a long column of hot air; the rock behind it wavers in heat shimmer, flakes of ash lift and spin in it, a dull orange glow deep in the crack. Shimmer only, no white steam. |
| `event_world_ashFall` | -3 (Ash Veins) | Fine grey ash sifting down in thin straight curtains from cracks in a cave roof, lit from below by a dull orange glow, settling in soft even heaps on the floor and the ledges. Still air. |
| `event_world_cinderkinNear` | -3 to -7 | An ordinary Cinderkin, smaller than the hydra (its holes are too narrow for her), pushing up out of the cave floor: the rock round it softened and glowing, a puff of hot grit thrown up, its head turned to look about, unhurried. Natural rock round it. |
| `event_world_channelSwell` | -4 (Song Channels) | A wide water channel between banks of worn stone: one long, smooth, slow swell rolling along it and spilling over the bank in a thin sheet, the bank stones wet and shining where it has been; teal light from above. One heavy wave, no foam, no spray. |
| `event_world_songSwell` | -4 to -6 | Looking out from a ledge into a vast dark space: for a moment the dust on every far ledge, arch and pillar jumps at once and catches a faint teal light, so the outline of a great hall shows in thin pale lines in the dark; on the near ledge the dust lifts too. |
| `event_world_hornWakes` | -5, -6 | A great horn of the Hushed set into a ruined wall: a long green-bronze pipe coming out of the rock and opening into a wide flared bell, its rim worked with coiled-serpent knots; as it sounds, old dust, flakes of verdigris and torn cobwebs blow out of its mouth all one way, the air shivering in front of it. One turquoise rune-light. |
| `event_world_ruinSettles` | -5, -6 | Across a dark street of the Hushed, a tall narrow house (door too tall and narrow, as in pack 7) finishing its fall: its upper half sliding down in a slow cascade of blocks, a wall of grey dust rolling into the street, the door frame left standing alone. Turquoise rune-light on the near corner. |
| `event_world_oldGrease` | -5, -6 | High on a Hushed wall, a big cracked bronze vat (a grease tank for the great machines, a pipe running from it into the wall) tilted over the edge of its ledge; a slow, thick rope of black grease pouring down the wall and spreading in a glossy pool on the paving below. Slow: no splash, no flying drops. |
| `event_world_cityWind` | -6 (Hushed City) | A Hushed street sloping down away from us between tall narrow houses; a draught coming up it: dust streaming up the paving towards us, cobwebs in the doorways all blown the same way, an old strip of cloth lifted from a sill; at the street's far lower end, a glimpse of open space and the pale glint of old water in a square. |
| `event_world_hiveShift` | -7 (Hive Cathedrals) | Inside a hive of cooled black lava: a wall of honeycomb cells has just slumped and split open into a new passage, fresh cracks running up into the dark, loose cells tumbling, warm orange glow from beyond. Do not show what turned over: only the wall it moved. |
| `event_world_hiveHum` | -7 | The dark of the hive, and for a moment every cell wall glows dull orange at once: tiers of galleries and cells revealed far and wide, and below, a great hall full of Cinderkin asleep in their cells, curled and softly glowing. Vast scale, all in one pulse of light. |
| `event_world_heatBloom` | -7 | Close to a hive wall of black lava honeycomb glowing dull red from inside, heat shimmer rising off it; in the nearest open cell, one Cinderkin curled asleep like a cat. Warm, still, comfortable. |

## Paczka 13: najczęstsze zdarzenia pierwszego poziomu (2026-12-31)

**Why:** 162 of the 202 events in `src/data/events.json` still show only text, and 104 of them are on the first level (-1), where the player spends most of every run. Piotr agreed on 2026-12-31 to fill the ones the player meets most often first. The 16 events below have no biome condition, so they turn up anywhere on -1; the last 4 cover several biomes each. The game is ready: an `event_<id>` picture opens the event full screen with living light, then sits at the top of the event page, and goes into the Book of Places. **Read each event's `title` and `text` before drawing: the picture shows the moment the text describes, nothing more.**

**Rules for this pack:** the deadpan humour is in the text, never in the picture: draw it straight and serious, the joke lands when the player reads. The Order of the Eternal Flame wears red and white (as `map_patrol` and `event_lostPatrolQuarters`); the Discordant have candles, chalk, rope and cloth, never instruments; nothing on -1 looks Hushed (no horns, no bronze, no serpent knots). Events without a biome must fit any -1 biome, so keep the rock neutral (dark wet stone, a little mud), no biome's own plants or salt unless the text has them. People only where the text has them, few and small, faces simple. No hydra (at most a shadow or one neck at the bottom edge), hydra eggs are pale, no rails, no readable text or digits (a plaque or sign is a few dark strokes). Physical sense as in `AGENTS.md`.

**Format:** as pack 12: event band **336×112 layout units, 672×224 px**, the `docs/ART_PROMPTS_LIFE.md` 2.1 shared block plus the pack 5 line, one light source in one place. Add each key to `src/assets/manifest.json` (`{ "file": "images/event_<id>.png", "width": 336, "height": 112 }`) and its light to `src/data/eventScenes.json` (pixels of the file). To see one: `?scene=map&eventScene=1&event=<id>`.

### 13.1 Anywhere on -1 (16 pictures)

| Key | Subject |
|---|---|
| `event_noviceChecklist` | A young novice of the Order, alone in a cave, a long paper checklist unrolled down to his boots, patting his habit for a pencil, a small lantern on a rock beside him. |
| `event_certifiedRelic` | A small wooden box on a rock ledge, sealed with red wax, its lid ajar; inside on straw a single small grey bone and a folded certificate with a big wax seal. One candle stub beside it. |
| `event_groaningRock` | A low cave, the ceiling cracked across, a thin trickle of grit and pebbles falling from the crack onto a little heap; one big slab above sagging a finger's width, nothing fallen yet. |
| `event_theDrummer` | A ragged man-at-arms sitting on a stone in the dark, beating a round shield laid flat across his knees with a bone, his helmet beside him, a guttering torch stuck in a crack. |
| `event_nineCandles` | On the floor a circle of nine unlit candles round a clay bowl of fish heads, a scrap of paper weighted with a pebble; one thin shaft of light from a hole above. |
| `event_chalkWarning` | A smooth rock wall with a big chalk drawing: a one-headed serpent, and next to it a many-headed shape crossed out with heavy strokes; a line of chalk capitals below as strokes only; fresh chalk dust and a dropped chalk stub on the floor. |
| `event_warmCrack` | A crack in the rock glowing faint dull red inside, the stone round it dry where the rest of the cave is wet; heat shimmer, no steam. (Cinderkin eat heat, but none is seen.) |
| `event_titheBox` | A heavy iron box bolted to the rock with four bolts, a slot in its lid and a padlock, a short row of embossed letters on the lid as strokes; a lamp niche above it, empty. |
| `event_lostPilgrim` | A thin pilgrim of the Order in a dirty white robe sitting against the wall, holding the last candle stub, a few wick ends at his feet; he looks up the dark tunnel. |
| `event_pillarOfSalt` | A man in a monk's habit made entirely of white-grey salt, caught mid-step, holding a salt lantern; a small plaque at his feet; salt crust round his feet on the floor. |
| `event_oldSkull` | A huge skull half sunk in black mud, with more than two eye sockets in a row and long serpent teeth; not human, not a dragon; water standing in one socket. |
| `event_emptyEgg` | Half of an enormous pale eggshell, big as a cauldron, lying open in dry mud, the other half in pieces; old claw marks in the mud leading away. Pale, never green. |
| `event_deadLetterBox` | A wooden post where three tunnels meet, a box nailed to it so stuffed with letters that the lid won't shut, letters fallen into the mud below, cobwebs across the slot. |
| `event_stillPool` | A perfectly still black pool in a quiet cave, one drop hanging from a stalactite above it, the reflection of the cave roof exact in the water. Nothing else. |
| `event_regulationFortyOne` | A wooden pit prop with a notice nailed to it, stamped with three red wax seals; behind it a narrow wooden footbridge over a dark gap. No people. |
| `event_pedlarOfWrongNotes` | A pedlar with a two-wheeled handcart piled with junk (pots, a birdcage, rope, a mirror), tin scraps hanging from his wide hat, a small bell on the cart; a lantern on a pole. |

### 13.2 Several biomes (4 pictures)

| Key | Biomes | Subject |
|---|---|---|
| `event_paleRing` | Fungal Deeps, Root Tangle, Flooded Caves | A perfect ring of pale mushrooms on a dark floor; inside the ring the dust is smooth and untouched, outside it is scuffed; faint cold light from the caps. |
| `event_oldWallow` | Flooded Caves, Root Tangle, Fungal Deeps | A wide hollow of black mud gone soft and glossy as velvet, its rim worn smooth, a huge body-shaped dent in it, old scrape marks on the walls at shoulder height of something big. |
| `event_reflectionWithHeads` | Flooded Caves, Lair Swamp | Still black water in the foreground; in it the reflection of several hydra heads on long necks rising from one body, seen from behind the real ones at the bottom edge, which are fewer. Only the reflection is clear. |
| `event_mushroomPickers` | Fungal Deeps, Root Tangle | Two novices of the Order picking mushrooms with long wooden tongs, many wicker baskets with paper labels round them, one short list on a board. |

## Paczka 14: zleceniodawcy zadań, napady na wioski i powierzchnia (2026-12-31)

**Why:** the quest journal (`src/data/quests.json`, `GAME_DESIGN.md` §10.4) shows each chain's giver as a picture, and most givers borrow other figures (`map_patrol`, `map_cultists_ninefold`, `map_event_old`). Village raids (`deeds.json`, `GAME_DESIGN.md` §5.6) and the surface events still show only text, and Piotr wants raids to feel like real destruction. Read each event's text and each chain's `//` note before drawing.

### 14.1 Quest givers (6 map figures)

Same look and format as pack 11.1: **26×30 layout units** (52×60 px), magenta background, bottom middle on the ground, no ground drawn, the usual map camera, same pixel size as `public/images/map_patrol.png`. One figure each, clear at small size: it also shows at 30 px in the journal.

| Key | Chain(s) | Subject |
|---|---|---|
| `map_quest_precentor` | `ninthNeck`, `wayDown` | The Precentor of the Ninefold: a tall cultist in layered grey-green cloth, a rope belt with nine knots, holding a long staff with a small painted banner of nine necks. Candles, no instruments. |
| `map_quest_osgar` | `swampTithe` | Brother Osgar, Collector of Tithes: a stout brother of the Order in red and white, a ledger under one arm, an iron strongbox at his feet, a quill behind his ear. |
| `map_quest_hild` | `lastLamp` | Sister Hild of the Last Lamp: a worn sister of the Order in a faded, sooty habit holding up one small oil lamp, the only light. |
| `map_quest_ledgeBrother` | `lettersBelow` | A lost brother sitting on a narrow rock ledge, legs dangling, writing a letter on his knee, a bundle of letters tied with string beside him, a candle stub. |
| `map_quest_surveyors` | `survey` | Three surveyors of the Order round a lantern on the ground, one holding a big map, one a measuring chain, one a red-painted stake. |
| `map_quest_toad` | `toadsShelf` | Old Mother Toad (look at `public/images/portrait_oldMotherToad.png`) sitting beside a crooked wooden shelf of jars and odd found things. |

**Wiring (Astra):** add the keys to the manifest, set each chain's `picture` in `src/data/quests.json`, and where the chain's first event stands on the map, set that event's `mapFigure` in `src/data/events.json` too. Chains with a giver that already has art: `otherMirror` → `map_clump_hushedCity_listeningMirror`, `silentSong` → keep `map_event_old` unless a carving figure looks better.

### 14.2 Village raids (8 event bands)

Format and light rules as pack 13 (672×224, `eventScenes.json`). The moment **before** the hydra strikes, seen from her side: the village or tower ahead, at most a shadow or one neck at the bottom edge. The surface is roughly medieval: thatch, timber, stone, no glass windows, no rails. Match the map pictures of `public/images/map_raid_*` and the village art.

| Key | Subject |
|---|---|
| `event_raidVillage` | A village of thatched cottages round a well at dusk, a bell on a post nobody rings, shutters closed, a thin line of candlelight through one shutter. |
| `event_raidEmptyVillage` | The same kind of village empty by day: doors open, cold hearths, a spoon in a pot on a table seen through a door; at the mist's edge a goat tied to a post beside three loaves and a slate. |
| `event_raidDoubtingVillage` | Villagers standing in the lane with arms folded, one man in front explaining to them with his back to the viewer, gesturing. |
| `event_raidVillageBlows` | A village seen from a hilltop, people shutting shutters, gates and a henhouse in a hurry; the bell on its post tilting a little in the wind. |
| `event_raidVillageWatch` | A village lane with two men-at-arms of the Order, pikes crossed, a frightened boy with a torch behind them, faces at the windows. |
| `event_raidWatchtowerManned` | A timber watchtower on a hill, a crossbowman leaning over the rail and shouting, a man-at-arms at the foot of the ladder. |
| `event_raidMill` | A watermill by a river, the wheel turning in the current, sacks by the door, the miller asleep on a sack. (A watermill has a wheel, not sails.) |
| `event_raidWatchtower` | An empty timber watchtower on its hill, the ladder pulled up inside, a notice nailed to the post. |

### 14.3 Surface events and the survey (7 event bands)

| Key | Subject |
|---|---|
| `event_scarecrowOfTheOrder` | A scarecrow in a red and white tabard in a ploughed field, a stern face painted on its sack head, crows sitting on its arms. |
| `event_villageWell` | A stone well at a village edge, a wooden bucket on a rope, a painted board nailed to it (strokes only). |
| `event_pilgrimsOnTheRoad` | Three pilgrims in white with lanterns walking a country road toward a small stone shrine with a flame, singing. |
| `event_emptyField` | A ploughed field under a wide open sky, nothing else; the emptiness is the point. |
| `event_surveyStake` | A red-painted wooden stake in a cave floor, a measuring chain lying from it into the dark, a small sign on it. |
| `event_surveyors` | Three surveyors of the Order round a lantern, arguing over a big map held upside down; one looks up and writes. |
| `event_surveyOffice` | A camp table alone in the dark: inkpot, sealing wax, a seal, a stack of forms, a small sign; one candle. |

## Paczka 15: zdarzenia krain pierwszego poziomu (2027-01-01)

**Why:** after pack 13 the events of -1 that still show only text are mostly the ones tied to one land. Each land should make the player curious about what comes next (Piotr, 2026-12-29), and these pictures are what the player meets on entering it. Same rules as pack 13: read each event's `title` and `text` in `src/data/events.json` first, draw the moment the text describes, straight and serious (the joke is in the words), the Order in red and white, nothing Hushed on -1, no readable text (signs and notices are dark strokes), no hydra except at most a shadow or a neck at the bottom edge, no rails, physical sense as in `AGENTS.md`. **Each land has its own look: match that land's textures and landmark already in the game** (`public/images/texture_ground_<land>_*`, `map_landmark_<land>`, its discovery card), so the player knows where they are from the picture alone. Sound is never drawn: show what it moves.

**Format:** as pack 13: event band **336×112 layout units, 672×224 px**, the `docs/ART_PROMPTS_LIFE.md` 2.1 shared block plus the pack 5 line, one light source, key in `src/assets/manifest.json`, light in `src/data/eventScenes.json`. To see one: `?scene=map&eventScene=1&event=<id>`.

### 15.1 Flooded Caves (3)

| Key | Subject |
|---|---|
| `event_drownedBell` | Clear green water in a flooded gallery seen half above, half below the surface; under the water a bronze bell of the Order hanging from a sunken beam, tilted by the current, a trail of fine silt drifting off it. |
| `event_eelsInSession` | Shallow dark water over pale stones, about forty eels lying in a neat ring with their heads inward, one in the middle raised a little above the water. |
| `event_floatingLedger` | A fat swollen ledger with a leather cover floating on slow black water between rocks, pages fanned and wavy, a thin line of foam behind it showing the current. |

### 15.2 Root Tangle (3)

| Key | Subject |
|---|---|
| `event_rootConfessional` | A young novice in a red and white habit wedged into a knot of thick roots, kneeling, hands together, a thin root curling round the side of his head. |
| `event_hangingPods` | Thick roots overhead, fat seed pods hanging from them on stalks, each the size of a head and a different muted colour (ochre, plum, moss, rust), one pod with a faint glow inside. |
| `event_knottedPrayers` | A root tunnel leading away, red and white ribbons of the Order tied to the roots every few yards, getting fewer further in, the last one far off in the dark. |

### 15.3 Old Crypts (4)

| Key | Subject |
|---|---|
| `event_ossuaryAudit` | A crypt wall of stacked skulls and long bones in neat rows; in front of it a friar of the Order on a stool with an abacus on his knee and a thick ledger, a candle on a skull. |
| `event_epitaphsForSale` | A gravedigger asleep sitting against a pile of blank headstones, a chisel still in his hand, a mallet on the ground, one stone with a few fresh strokes. |
| `event_sealedSarcophagus` | A stone sarcophagus in a niche, its lid bound with heavy chains and a padlock, a wax-sealed notice on the lid; small scratches round the lid's edge. |
| `event_unmarkedGrave` | A small grave with a plain stone and no name, very tidy: fresh flowers, a swept step, a little sign on a stick; the crypt round it dusty and untouched. |

### 15.4 Salt Mines (7)

| Key | Subject |
|---|---|
| `event_strangeSalt` | A vein of salt glittering blue-green across a grey-white wall, one stretch of it licked glassy smooth; a sign of the Order nailed beside it. |
| `event_saltExcise` | A clerk of the Order at a folding desk in the middle of a salt gallery, a sign on a stand beside him, a stack of forms, scales for weighing salt. |
| `event_brineSpring` | Clear water welling up through a crack in a white salt floor, a small round pool with salt crust at its rim, a thin string of bubbles rising in it. |
| `event_lastShift` | The end of an old gallery, a thin miner on his knees scraping at the salt face with bare hands, a broken pick handle on the floor, a lamp nearly out. |
| `event_theSaltCount` | A clerk of the Order at a folding desk in the dark, a small heap of salt, picking up one grain with tweezers, a huge ledger open, stacks of filled ledgers round him. |
| `event_saltLick` | A block of salt on a worn floor, licked into a smooth shape that is almost a face with several long snouts; tongue marks in the salt. |
| `event_echoShaft` | An old square shaft dropping into the salt, a wooden rim, a frayed rope hanging into the black; grains of salt trickling from the edge, nothing else. |

### 15.5 Fungal Deeps (4)

| Key | Subject |
|---|---|
| `event_sporeCommunion` | A hollow filled with soft blue light where spores hang so thick they turn in slow spirals, tall pale mushrooms round the edge. No sound drawn, only the spirals of spores. |
| `event_capThatTrades` | A mushroom as tall as a man with a broad striped cap like a shop awning, small trinkets and shells hanging from the cap's rim on threads. No face, no mouth. |
| `event_slowKnight` | A knight of the Order in full armour walking, one foot lifted, pale fungal threads growing out of his visor and gauntlets, a trail of mushrooms sprouting in his footprints behind him. |
| `event_sleepingCap` | A huge mushroom as tall as a cart breathing out a slow soft puff of spores from under its cap, the gills rising and falling, a carpet of spores on the ground round it. |

### 15.6 Several lands and anywhere (5)

| Key | Lands | Subject |
|---|---|---|
| `event_choirOfOne` | Old Crypts, Salt Mines | A skeleton in a faded choir robe standing in a burial niche, jaw open, dust blowing through the niche past it (the moving air is what sings). |
| `event_litLamp` | Salt Mines, Old Crypts | A miner's oil lamp burning on a peg in an empty gallery, a small oil can on the floor below it, fresh drips on the rock, nobody. |
| `event_ninefoldGardener` | Root Tangle, Flooded Caves, Fungal Deeps | A thin old woman in grey-green cloth with shears, training living roots into a tall shape with nine long necks, a rope belt with nine knots. |
| `event_cinderSwarm` | anywhere on -1 | A swarm of tiny glowing insects of hot rock, each a grain of rice, seeping out of a crack and settling on the wall in a patch of dull orange dots; heat shimmer, no steam, no flames. |
| `event_oneCoilRegards` | anywhere on -1 | A rope stretched across a tunnel with a single knot in it; hanging from it a long shed snake skin with several necks, all cut off but one; a note pinned to the rope. |

## Paczka 16: znaleziska (2027-01-02)

**Why:** the finds ("curios", `src/data/curios.json`, `GAME_DESIGN.md` §10) are small glowing things on the map that the player clicks often; each opens an event (`curio<Name>` in `src/data/events.json`) that still shows only text. **The map already shows each find as one frame of its land's prop sheet** (`curios.json` `picture` = frame number of `public/images/map_props_<biome>.png`): look at that frame first and draw the same object seen close, so the player recognises what they clicked. Then read the event's `text` and draw exactly that moment.

**Rules:** as packs 13 and 15 (straight and serious, no readable text, no hydra but a shadow or a neck at the bottom edge, physical sense as in `AGENTS.md`). The land's look from its textures and landmark. One object is the subject: close, in the middle, lit by one light; the land around it dim. Nothing Hushed above -3; below it the Hushed appear only as their things, never as figures. Cinderkin things as in `event_lonelyCinderkin`. No rails anywhere (the spilled cart is a wooden hand cart with wheels, its ruts in the floor). Hydra eggs are pale, but `curioOldSpawn` is **somebody else's** egg, so it is green, and must not look like the hydra's.

**Format:** as pack 13: event band **336×112 layout units, 672×224 px**, one light source, key `event_curio<Name>` in `src/assets/manifest.json`, light in `src/data/eventScenes.json`. To see one: `?scene=map&eventScene=1&event=curio<Name>&depth=<level>`.

| Key | Land (level) | Subject |
|---|---|---|
| `event_curioOldSpawn` | Lair Swamp (-1) | One green egg the size of a head half sunk in swamp mud, its shell slightly translucent, a dark shape curled inside. |
| `event_curioDrownedHelmet` | Flooded Caves (-1) | A knight's helmet half sunk in shallow water, the plume rotted to a bare stalk, a small crab looking out of the visor. |
| `event_curioLampLilies` | Flooded Caves (-1) | Lilies giving off soft light on black water; under the leaves pale fish hanging still, lit from above. |
| `event_curioGiantAcorn` | Root Tangle (-1) | A cracked acorn the size of a barrel among roots, lined inside with warm brown fur like a nest. |
| `event_curioRootAmber` | Root Tangle (-1) | A root with a bead of amber as big as an egg, light through it showing a tiny armoured figure caught inside. |
| `event_curioBeetleHeap` | Root Tangle (-1) | A heap of black beetles asleep, backs shining like wet slate, in a hollow between roots. |
| `event_curioFuneralUrn` | Old Crypts (-1) | A tall urn with a wax-sealed lid on a crypt shelf, a painted band round its belly of small figures in a line handing a bright thing on, the last to a snake. |
| `event_curioUnreadStone` | Old Crypts (-1) | A worn gravestone leaning toward the dark, its old lines smoothed away, one line freshly and crookedly re-cut (strokes only). |
| `event_curioOpenCoffin` | Old Crypts (-1) | A stone coffin with its lid slid half off, empty inside; on the underside of the lid a faint scratched map of passages. |
| `event_curioSpilledCart` | Salt Mines (-1) | A wooden hand cart on its side, a fan of pink salt across the floor, its wheel ruts ending a hand's width before it. |
| `event_curioSaltSacks` | Salt Mines (-1) | Three tied sacks of salt with paper labels, leaning against the gallery wall. |
| `event_curioStuckPick` | Salt Mines (-1) | A pickaxe sunk to the eye in a vein of pink salt, its handle worn smooth and dark by hands. |
| `event_curioPuffball` | Fungal Deeps (-1) | A puffball as big as a sheep on a short thick stalk, taut, a thin smoke of spores leaking from a split in its top, the air round it tinted. |
| `event_curioCrackedPod` | Fungal Deeps (-1) | A seed pod split open, packed with small green lights like eggs in a nest. |
| `event_curioLichenStone` | Fungal Deeps (-1) | A boulder covered in yellow lichen growing in spirals and lattices. |
| `event_curioBedroll` | Cult Mines (-2) | A bedroll on bare rock, a tin cup beside it with a drop on its rim, scales clumsily embroidered on the blanket. |
| `event_curioMarkedStones` | Cult Mines (-2) | A cairn of flat stones, each scratched with a coil sign, some with a line through, one with a ring of small eyes. |
| `event_curioHushedPipe` | Ash Veins (-3) | A length of green-bronze pipe lying in grey ash, too fine for human work, a row of small dials along it, each needle at a different angle. |
| `event_curioBreathingVent` | Ash Veins (-3) | A crack in the floor breathing warm air, the ash round it set in many fine concentric rings; heat shimmer, no steam. |
| `event_curioMeltedHelmet` | Hive Cathedrals (-7) | A knight's helmet slumped like wax into glassy black rock, visor fused shut, a faint red glow in the rock under it. |
| `event_curioLarvaClutch` | Hive Cathedrals (-7) | Fat glowing orange larvae, each the size of a loaf, in a cradle of glassy rock, heat shimmer above them. |
| `event_curioCoilIdol` | Hushed Ruins (-5) | A headless stone serpent coiled nine times on a plinth worn smooth by hands, seen from the one side where the coils make a perfect spiral. |
| `event_curioStopperedBottle` | Hushed Ruins (-5) | A bottle of clouded glass, stoppered and wax-sealed, lying on rubble, a soft shape inside caught mid-movement. |
| `event_curioGauge` | Hushed Ruins (-5) | A brass gauge on a stub of pipe, glass whole, needle near the end of the scale at a mark shaped like a small closed eye. |

## Po każdej paczce (dla Piotra)

Zajrzyj do PR-a: Astra wypisze przy każdym obrazku „po co to jest i co by się naprawdę stało”. Jeśli coś dalej nie ma sensu, napisz który klucz, a dopiszę go do tabeli.
