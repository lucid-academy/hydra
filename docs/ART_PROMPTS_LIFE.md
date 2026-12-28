# Prompty dla Astry: ruch na mapie, ilustracje wydarzeń, poziom 0

Zamówienie Piotra z 2026-12-24 (wieczór): lista grafik z głębin jest zamknięta, więc Astra ma teraz ożywić to, co już jest. Trzy paczki, w tej kolejności:

| Paczka | Co | Ile obrazków | Po co |
|---|---|---|---|
| 1. Ruch na mapie | chód hydry; Cinderkin, który wynurza się ze skały, przetapia ją i znika, zostawiając otwór; kultyści przy swoich obozach | 2 chody + 3 sceny Cinderkin + 3 sceny dużego Cinderkin + 2 otwory + 4 kultyści (14 pasków) | hydrę widać przez całą grę, a robal ma dziś jeden obrazek |
| 2. Ilustracje wydarzeń i strony kodeksu | 14 malowanych scen do najważniejszych spotkań w głębinach, 6 nowych stron kodeksu | 20 | najmocniej niesie lore, które jest główną osią gry |
| 3. Poziom 0: powierzchnia i zamek | skała, ściana i dekoracje powierzchni, okładka powierzchni, nowy zamek, plansze szturmu, Wielki Mistrz i Wieczny Płomień | 18 | powierzchni prawie nie ruszaliśmy: dziś to trawa, drzewa i kamyki |

Poza zakresem (decyzja z tej samej rozmowy): siedem głów hydry do bitwy i ludzie Zakonu do bitwy. Model walki ma się zmienić, więc ta praca mogłaby pójść do kosza. Wyjątek: Wielki Mistrz i Wieczny Płomień z paczki 3, bo bez nich nie ma finału.

**Stan na 2026-12-26:** paczka 1 jest zrobiona i jest w v2 (PR 90), z poprawkami niżej („Poprawki do paczki 1”). Regułę z 1.3 i 1.4 (kiedy robal przebija ścianę, tunel wielkiego robala, zapis otworów) dopisał Claude w `src/sim/turn/breakthroughs.ts`. Paczka 2 i poprawki pary są w v2 (PR 96, 2026-12-28). Paczka 3 (powierzchnia, zamek) i ikony talentów są w v2 (PR 100, 2026-12-28). Wszystkie trzy paczki zrobione.

**Dla Piotra:** wystarczy dać Astrze link do tego pliku. Wszystko, czego potrzebuje, jest tutaj albo w plikach, do których ten plik odsyła.

---

## Brief for Astra

You are adding life to the game that already exists, on the v2 branch `claude/project-thread-v6w5j1` (work on `astra-v2`, one pull request per pack into the v2 branch, never `main`). Three packs, in order: 1, 2, 3. Finish and open the pull request for one pack before you start the next, so Piotr can play each one.

**Read first:** `AGENTS.md` (world rules), `CLAUDE.md` (architecture, art pipeline, secrets), `GAME_DESIGN.md` §1, §5.1, §5.6, §5.7, §13, §14. Then the "Brief for Astra" in `docs/ART_PROMPTS_DEPTHS.md`: its eight picture rules (same set as your v2 map art, layout units × `artDensity(key)`, kinds of picture, darker the deeper, Hushed look, Cinderkin look, no text, check in game) apply to every picture here too. They are not repeated below. Where this file and `GAME_DESIGN.md` disagree, the design document wins: follow it and say what you changed.

**Rules for this job:**

1. **Code first, frames second** (`CLAUDE.md`, "Animacje"). Everything that can be done by moving, bending, tinting or fading a single picture stays in code. Draw frames only for what code cannot fake: legs stepping, a body pushing out of rock, rock melting. Write every new animation into `docs/ANIMATIONS.md` (name, code or frames, frame count, size, fps, anchor, directions).
2. **Strips.** An animation is one horizontal strip with a `"frames"` count in the manifest (`docs/ASSETS.md`, "Animations"). All frames share one box and one anchor (the feet, bottom centre, unless a prompt says otherwise), so nothing jumps between frames. A strip may also be drawn as separate `_frame1.png`, `_frame2.png`... files; the importer joins them.
3. **Fallbacks stay.** Each new key adds to an existing picture, it does not replace it in code: when its file is missing the game must look exactly as it does today (the single picture moved in code). `tests/data.test.ts` checks that every key with `"file": null` has a placeholder.
4. **Never delete or overwrite art.** Before you redraw an existing key (`map_castle`, `map_castle_open` in pack 3), move the old raw file, any concept copy and the `public/images/` copy to `art/archive/<date>-<reason>/`.
5. **Game rules stay in `sim/`, numbers stay in `src/data/`.** Pack 1 adds one small rule (the great Cinderkin's tunnel, 1.4). It goes into `src/sim/` with the seeded RNG only (no `Math.random()`, no clock), its numbers into `src/data/depths.json` with a `TODO(design)` note, and a test into `tests/`. Do not change anything else about movement, sight, battles or events.
6. **Texts in English**, deadpan and short (`GAME_DESIGN.md` §14). Mark every new line `TODO(design)` in its data note so Piotr can rewrite it.
7. **Before each pull request:** `npm run typecheck`, `npm test`, `npm run build`, then screenshots (`npm run shots` or `node scripts/shots.mjs <names>`) of every new thing in the game. Look at them yourself and check them against `AGENTS.md`. List new keys with sizes in `docs/ASSETS.md`, credit the art in `CREDITS.md`.

---

## Paczka 1: ruch na mapie

Piotr's picture of it: *the hydra walks along, and suddenly, somewhere in a corner, a Cinderkin surfaces for a moment, melts through the rock and goes back down, leaving a hole: not always big enough to move through.*

**Piotr's decision (2026-12-24, written to `GAME_DESIGN.md` §5.1):** an ordinary Cinderkin is smaller than the hydra, so its hole is **never** big enough for her. A way through comes only from a rare random event: a **great Cinderkin** surfaces and melts a passage large enough for the hydra (1.4).

### 1.1 `map_hydra_walk`: the hydra's heavy walk (8 frames, 32×32 each)

Today the map hydra (`map_hydra`, your 3-headed `map_hydra_beast.png`) walks by code alone: `src/scenes/hydraGait.ts` cuts the lower legs out of the single picture and lifts them in pairs (`src/data/hydraWalk.json`, 500 ms a hex since Piotr found faster walks too quick). It works, but the legs only slide up and down. Frames give real steps.

```text
Request: an 8-frame walk cycle of the game's map hydra, as one horizontal strip of 8 equal frames on flat magenta, or as 8 separate pictures. Attached is the current map hydra (map_hydra_beast.png): this is the SAME creature in the SAME pose, size, colours, outline and three-quarter view, facing right. Only the legs and the weight of the body change from frame to frame; the three heads and necks keep their exact place and shape in every frame (the game moves them in code).
Subject: a slow, heavy, four-legged walk of a huge swamp beast, a lizard-crocodile gait with diagonal pairs: frames 1-4 the front-left and hind-right legs lift, swing forward and plant; frames 5-8 the other pair. The body sags a pixel or two when a foot lands and rises as a pair swings; the belly almost drags; the tail sways the opposite way. Claws spread when a foot lands. Feet stay on one ground line at the bottom centre in every frame. No dust, no prints, no shadow (the game adds them).
Size: each frame is the same box as map_hydra, 32 by 32 layout units (384 by 384 pixels at the game's density of 12), the hydra's feet at the bottom centre.
```

Wiring: while she walks, play the strip so that one full cycle (8 frames) covers two hexes, timed from `hydraWalk.json` (add `framesPerHex: 4`). Standing still shows `map_hydra` as today. Keep the head life, the head nod and the body tint (`palette.json hydraMapTint`) from code. Memory: `src/scenes/mapHydra.ts` keeps one canvas because a 96-frame atlas at this density would cost 84 MiB; 8 frames are about 5 MiB, which is fine, but do not add more.

### 1.2 `map_cinderkin_walk`: a Cinderkin crawling (6 frames, 28×20 each)

`map_cinderkin_wanderer` is today one picture (the drone) that `src/scenes/mapWorms.ts` slides from hex to hex with a little hop.

```text
Request: a 6-frame crawl cycle as one horizontal strip on flat magenta (or 6 separate pictures). Attached is the game's Cinderkin drone (map_cinderkin_drone.png): the SAME creature, the same size, colours, outline and three-quarter view, facing right.
Subject: a low, wide beetle of cracked basalt plates with molten light in every crack, walking with many short legs in waves from back to front, like a millipede that is also a stove. The body barely rises; the plates shift a little against each other and the cracks pulse brighter on frames 2 and 5. A drop of lava falls from the jaws on frame 4 and is gone by frame 6. Feet on one line at the bottom centre in every frame.
Size: each frame 28 by 20 layout units, the same box as map_cinderkin_wanderer.
```

### 1.3 A Cinderkin breaks through: `map_cinderkin_surface`, `map_cinderkin_melt`, `map_cinderkin_dive`, `map_cinder_hole_small`

The scene, on the map: a Cinderkin comes out of a rock hex at the edge of what the hydra sees, melts a hole into the rock, and goes back. It never comes towards her and it never fights. All three strips share one box, **36×36 layout units**, drawn on a piece of rock seen from the front at the game's angle, with the anchor at the bottom centre where the rock meets the floor. The rock itself is not drawn (the game paints the cave wall); only the creature, the glow, the cracks and the molten rock are on the magenta.

```text
Request: a 6-frame strip on flat magenta, all frames the same box: the moment a Cinderkin breaks OUT of a cave wall. The wall itself is not drawn, only what happens on its face. Same creature, colours and outline as the attached map_cinderkin_drone.png, three-quarter view, facing the viewer and a little right.
Subject: frame 1, a small patch of the wall glows dull red; 2, the glow grows orange and cracks spread from it like a web; 3, the cracks burst and a blunt head of basalt plates with molten eyes pushes out, chips of rock flying; 4, the head and the first pair of legs are out, lava runs from the edges of the hole down the wall; 5 and 6, it hangs half out of the wall, plates steaming, looking around slowly.
Size: each frame 36 by 36 layout units, the creature's chest at about the middle, the bottom of the hole at the bottom centre.
```

```text
Request: a 6-frame strip on flat magenta, the same box and creature as the previous strip (map_cinderkin_surface), continuing from its last frame.
Subject: the Cinderkin, half out of the wall, presses its jaws to the rock beside it and EATS THE HEAT out of it while melting it: frame 1, its plates glow brighter; 2, the rock round its jaws turns orange; 3, yellow-white; 4, the rock sags and runs like wax, a drip of lava down to the floor; 5, a round opening has been melted through, its rim glassy and glowing; 6, the creature's cracks dim to dull orange, it is full.
Size: each frame 36 by 36 layout units.
```

```text
Request: a 6-frame strip on flat magenta, the same box and creature, continuing from the previous strip.
Subject: the Cinderkin goes back into the wall: it pulls its head in, the plates of its back slide past in the hole, the last legs and a short spiked tail vanish, a puff of steam, and on the last frame only the hole remains with its rim still glowing orange and a thin lava drip below it.
Size: each frame 36 by 36 layout units.
```

```text
Request: two frames side by side on flat magenta (one strip of 2): a hole melted into a cave wall, seen from the front at the game's angle. The wall itself is not drawn, only the hole and its rim, so the game can put it on any wall. Frame 1, fresh: the rim glowing orange, molten drips below, a wisp of steam. Frame 2, cooled: the rim black glass with a faint red line deep inside, the drips set hard.
Subject: map_cinder_hole_small: a round hole about the size of a barrel, far too small for the hydra; dark inside, a few glassy cracks around it.
Size: each frame 20 by 18 layout units, the bottom of the rim at the bottom centre.
```


Wiring (pack 1 code):

- **Where and when** (`src/sim/`, seeded): at the end of the world turn, on levels -3 to -6 (where Cinderkin roam, `depths.json cinderkin`), with a small chance a turn, pick a rock hex that is in sight, touches known open ground and is at least 4 hexes from the hydra. Numbers in `depths.json` as a new `cinderkinBreakthrough` entry per level: `chancePerTurn`, `minDistance`, both `TODO(design)`; start with about 0.08 and 4.
- **What it leaves:** the small hole only, as scenery: the rock hex stays rock, nobody walks or sees through it. The hole stays on the map, cooled, saved with the level.
- **On screen** (`src/scenes/mapWorms.ts` or a new file next to it): surface, melt, dive at about 8 fps (about 2.5 s in all), the orange light of the glow lit by the existing map light. The hydra's heads all turn towards it for the length of the scene (code: the same neck sway as the head life, aimed). The camera does not move. The first time on each level, one short line in the toast, e.g. *"Something came out of the wall, ate a hole in it, and left. The heads agree it was rude."* (`TODO(design)`). No battle, no event panel.
- **Test URL** like the existing ones: `?near=cinderBreakthrough` starts the scene in view on the next turn; a shot for each strip's middle frame and for the hole.

### 1.4 The great Cinderkin opens a way: `map_cinderkin_great_surface`, `map_cinderkin_great_melt`, `map_cinderkin_great_dive`, `map_cinder_hole_large`

The rare random event. A Cinderkin far bigger than the ones that roam (bigger than the hydra: an old one, a queen's consort, nobody knows) comes out of the rock, melts a tunnel the hydra could walk through, and goes back. Same three-step scene as 1.3, but larger, slower and heavier: the ground shakes. All three strips share one box, **64×56 layout units**, the same rules as in 1.3 (the wall is not drawn, the anchor at the bottom centre).

```text
Request: a 6-frame strip on flat magenta, all frames the same box: a GREAT Cinderkin breaking out of a cave wall. Same kind of creature as the attached map_cinderkin_drone.png (dark cracked basalt plates, molten light in every crack, many legs), but far bigger and older: plates thick as paving stones, overgrown with cooled lava like barnacles, spikes worn blunt, the molten light deep orange-red and slow. The wall itself is not drawn. Three-quarter view, facing the viewer and a little right.
Subject: frame 1, a wide patch of the wall glows dull red; 2, the whole patch cracks, chunks of rock fall; 3, a head as wide as a gate shoulders out, lava pouring from the edges; 4, the head and two pairs of legs are out, braced on the floor; 5 and 6, it hangs out of the wall, steaming, its many eyes turning slowly, unbothered.
Size: each frame 64 by 56 layout units, the bottom of the opening at the bottom centre.
```

```text
Request: a 6-frame strip on flat magenta, the same box and creature as map_cinderkin_great_surface, continuing from its last frame.
Subject: the great Cinderkin turns sideways and pushes INTO the rock beside it, melting it as it goes: the rock glows orange, then yellow-white, and runs like wax round its body; by frame 6 it has bored a round tunnel big enough for a hydra and only its back plates and tail show in the mouth.
Size: each frame 64 by 56 layout units.
```

```text
Request: a 6-frame strip on flat magenta, the same box and creature, continuing from the previous strip.
Subject: the great Cinderkin slides away down its new tunnel: the tail plates disappear into the dark, a long breath of steam rolls out, and on the last frame only the tunnel mouth remains, its rim glowing, lava drips running down.
Size: each frame 64 by 56 layout units.
```

```text
Same request as map_cinder_hole_small, for map_cinder_hole_large: a perfectly round tunnel mouth melted through the wall, big enough for the hydra to squeeze through, its inside walls run to black glass and going back into darkness; the floor of the tunnel continues the cave floor. Frame 1 fresh and glowing, frame 2 cooled.
Size: each frame 36 by 32 layout units, the tunnel floor at the bottom centre.
```

Wiring:

- **Event** (`src/sim/`, seeded, the same place as 1.3): on levels -3 to -6, a much rarer chance a turn, on a rock hex in sight that has known open ground on two sides (so the tunnel joins two places) and is at least 4 hexes from the hydra. Numbers in `depths.json` as `greatCinderkin` per level: `chancePerTurn`, `minDistance`, `oncePerLevel` (true = at most one per level per run), all `TODO(design)`; start with about 0.01, 4 and true.
- **What it leaves:** `map_cinder_hole_large`, and that rock hex becomes open ground the hydra can walk through (a tunnel), saved with the level; check how chasms (`src/sim/map/chasms.ts`) mark hexes and follow the same pattern. Sight passes the tunnel like open ground.
- **On screen:** the three strips at about 6 fps, a small camera shake while it breaks out, heads turned towards it as in 1.3. Each time, a toast line, e.g. *"A Cinderkin the size of a chapel came through the wall, left a corridor, and did not apologise. The heads would like to use the corridor."* (`TODO(design)`). No battle.
- **Test URL:** `?near=greatCinderkin`; shots of the middle frames and the tunnel.

### 1.5 The Discordant at their camps: `map_cultists_wakers_idle`, `map_cultists_ninefold_idle`, `map_cultists_oneCoil_idle`, `map_cultists_idle`

The cultists do not walk the map: they stand at their event sites (`events.json mapFigure`). So they get short idle loops in place, not walk cycles. Each strip is 4 frames in the box of the picture it brings to life, the same figures, colours and outline as your current picture under the key without `_idle`, which stays as the still and the fallback.

```text
Request: a 4-frame idle loop as one horizontal strip on flat magenta, the same figures, size, colours and view as the attached picture (map_cultists_wakers.png). The figures stay on the spot; only small movements change. The loop must run 1-2-3-4-1 without a jump.
Subject: the three Wakers at work: the leader swings his pick down into the ground and lifts it again (frames 1-4), the second rings his hand bell (the bell tilts on 2 and 4), the lantern of the third sways and its yellow-green flame flickers. No horns or sound devices.
Size: each frame 24 by 32 layout units.
```

```text
Same request for map_cultists_ninefold_idle, from map_cultists_ninefold.png: the Ninefold pilgrims bow low together on frames 2-3 and straighten on 4-1, their nine-knotted belts swinging; one of them peeks up, nervously, on frame 3. Size: each frame 24 by 32 layout units.
```

```text
Same request for map_cultists_oneCoil_idle, from map_cultists_oneCoil.png: the One Coil stand guard; the leader taps the single coiled rope on his shoulder, the others shift their weight, a hook on a chain swings slowly. Stern, still, a little bored. Size: each frame 24 by 32 layout units.
```

```text
Same request for map_cultists_idle, from map_cultists.png (the generic Discordant camp): a figure by the tent rocks and hums, the cloth of the tent stirs, a candle flickers. Size: each frame 26 by 24 layout units.
```

Wiring: wherever the map shows `map_cultists…`, play its `_idle` strip at about 4 fps when it exists, each site starting on a different frame. Keep the code sway they have today only when there is no strip.

---

## Poprawki do paczki 1 (Piotr, 2026-12-26)

Piotr after playing pack 1: too much steam; painted (static) steam sits next to animated steam and clashes; pipes may steam, but **the Hushed horns and tubes carried the song, never steam**. Claude already changed the code (`src/scenes/depthMotion.ts`): steam is lighter and rarer (`STEAM`), Hushed horns give off faint turquoise rings of sound (`song()`), and the animated steam is off where the picture has steam painted in. Please redraw these three pictures **without any painted steam or smoke** (archive the old ones first, rule 4), same keys, size and composition, so the code can animate them:

| Key | What to remove |
|---|---|
| `map_clump_ashVeins_vents` | the four grey plumes rising from the vents; keep the glowing crater and the sulphur rims |
| `map_props_ashVeins` | the pink-grey wisp over prop 2 (the glowing fissure); the other seven props stay as they are |
| `map_landmark_hushedRuins` | the turquoise wisp over the small chimney at top left |

When a redrawn picture is in, give it animated steam again in `src/data/mapEffects.json` (positions live there, not in code) (vents and the fissure only; the Hushed landmark gets none: its horns already sing). Do not add steam to any horn, bell-mouth or trumpet shape, in any biome.

## Paczka 2: ilustracje wydarzeń i strony kodeksu

### 2.1 Event illustrations: `event_<eventId>` (14 pictures)

Today an event's page in `src/ui/PlacePanel.ts` shows a vignette of its biome's discovery vista with a small map figure (`src/ui/locationArt.ts`). The important meetings of the depths deserve their own picture.

**Format:** a wide band, **336×112 layout units** (3:1, file 672×224 px at density 2), the same width as the event page, shown at its top in place of the vignette, the title and text under it. Everything important sits in the middle third; the left and right ends may fade into dark. Same set as your discovery vistas (pixel art on the exact grid, not painterly), but closer and more intimate: a single moment, one subject.

Wiring: in `locationArt.ts` / `PlacePanel.ts`, an event whose `event_<id>` picture exists shows it at the top of its page; the rest keep today's vignette. The page must still fit on a 640×360 screen with its longest text and four choices: if it does not, shrink the band's height on screen, never the text. Add a shot of `channelEdge` and `firstHiveCity` with their pictures.

Shared block (put it under the v2 style block in every prompt of 2.1):

```text
Request: a wide scene for the top of an event page, 3:1, filling the picture edge to edge (no magenta). The game's three-quarter view from above, about 45 degrees; the important things in the middle third, the far left and right falling into darkness. One moment, one subject, read at a glance. The hydra is NOT in the picture (the player is her; at most the tip of one snout or a shadow at the bottom edge). No text, no lettering.
Size: 336 by 112 layout units (672 by 224 pixels).
```

then one of (the event's text in `src/data/events.json` is the brief; read it before you draw):

| Key | Level | Subject |
|---|---|---|
| `event_discordantOutskirts` | -1 | Tents of sackcloth at the end of a gallery; people in robes with scales sewn on, rocking and humming, cloth round their ears, a single lantern. They have not noticed anything. |
| `event_overzealousCamp` | -2 | A whole Ninefold camp waiting for the hydra: bunting of nine knotted ropes, a choir with open hymn sheets, a banner with nine necks of which several are painted in a lighter colour; offerings of fish heads in a bowl. Half of them kneel in joy, a few at the back clearly terrified. |
| `event_oneCoilCheckpoint` | -2 | A barricade of salt blocks across a mine gallery; behind it shaved-headed men each with ONE coiled rope over the shoulder, the leader with a raised hand, stern. Hooks and chains on the barricade. |
| `event_deafBrother` | -2 | A cultist sitting peacefully on a crate, ears stuffed with candle wax, eyes closed, a key on a string round his neck; around him the walls covered in chalk spirals. |
| `event_lonelyCinderkin` | -3 | The first Cinderkin: one creature the length of three boats, grazing on a glowing seam in the rock, its cracks lighting the cave orange; it does not care. |
| `event_cinderEggs` | -3 | Eggs the size of a head, half sunk in grey ash, glowing faintly from inside, in a hollow melted into the rock. Warm, guarded by no one, for now. |
| `event_meltedTunnel` | -3 | A perfectly round tunnel melted through the rock, walls run to black glass that reflects a faint orange, going away in an unnaturally straight line. |
| `event_hushedFootnote` | -3 | High in a cave wall, a square, careful door, far older than any digging around it, with no handle: only a slot shaped like a mouth and a line of tiny carved marks under it. Turquoise rune-light very faint. |
| `event_channelEdge` | -4 | The tunnel ends in air: a shaft so wide its far side is a rumour; steps cut down the walls for feet that were not quite feet; far below, rows of small square lights, patient, in lines no cave ever made. Vast scale. |
| `event_hushedBalcony` | -4 | A balcony carved in the cliff of the channel, a worn stone bench facing the void, a small brass tuning fork lying on it as if put down a moment ago. |
| `event_firstHushedCity` | -5 | Streets under a rock roof so high it has its own haze: houses with doors at the wrong height, towers shaped like tuning forks, bridges and dry fountains; utterly silent, turquoise rune-light here and there. Destroyed in parts. |
| `event_streetOfInstruments` | -5 | A street of open workshops: benches with tuning forks of every size, from a needle to a bridge, sorted in rows; brass horns hanging like hams; dust over everything. |
| `event_firstHiveCity` | -6 | Vaults of cooled black lava rising in rows like a cathedral that keeps opening, lit from inside by heat that makes the air shake, and on every rib and pillar, Cinderkin, millions, small with distance, building and eating. |
| `event_hiveBuilders` | -6 | A column of Cinderkin carrying drops of molten rock up a wall in their mouths, one drop each, setting it in place; the wall goes up out of the picture. |

Lore checks for 2.1: no horns, machines or cities with the Discordant (-1, -2); the Hushed only as places, carvings and objects, never a clear figure; the Great Serpent's head never shown.

### 2.2 New codex pages (6 pictures)

Same format and style as your existing codex pages (`codex_cinderkinAnatomy` and the rest): da Vinci notebook pages, painted, not pixel art, 3:4 portrait, key `codex_<id>`, 384×512 layout units (768×1024 px), `art/raw/v2/depths/`. Use the shared codex block from part G of `docs/ART_PROMPTS_DEPTHS.md`, then one of:

1. `codex_songChannelSection`: *a cross-section of a song channel: a vast vertical shaft cut through strata, steps and balconies on its walls, small arrows of sound rising, measured angles; at the very bottom only a hatched darkness with tiny rows of lights.*
2. `codex_tuningForks`: *studies of Hushed tuning forks and bell-mouths: a needle-thin fork, a fork the size of a tower beside a tiny figure for scale, a fork in profile showing its inner channels, notes on vibration.*
3. `codex_hushedCityPlan`: *a plan of part of a Hushed city seen from above: streets in spirals round a central tower, bridges over a channel, some quarters crossed out and hatched as destroyed, coiled-serpent knots as the only ornament.*
4. `codex_cinderkinLifecycle`: *the life of a Cinderkin in four drawings joined by arrows: a glowing egg in ash, a mite the size of a grain of rice, a drone the length of three boats, a queen too large for the page; notes on heat.*
5. `codex_hiveVault`: *an architectural study of a Cinderkin hive vault: ribs and buttresses of cooled lava, a section through one rib showing layers like tree rings, tiny Cinderkin on the scaffolding for scale.*
6. `codex_orderSurveyMap`: *a page from the Order's official survey of the underworld, neat and wrong: careful ruled lines, a compass rose, seals in wax, a tidy cave plan with a cross where "the beast" should be, and someone's frantic correction sketched over it in another ink. Deadpan, no readable text.*

Wiring: none yet; the codex pages wait for the Book screen that will show them (a separate stage). Import them under their keys so they are ready.

---

## Paczka 3: poziom 0, powierzchnia i zamek

The surface (`GAME_DESIGN.md` §5.6, §5.7, §9.1) is the warm world of the Order above the cold caves: fields, forest, hills, a river, villages, mills, watchtowers, camps, five Flame Shrines and the castle with the cathedral of the Eternal Flame on a hill on the far side. The hydra can only walk where there is Mist. Today the map shows grass, dark trees and pebbles, so it looks empty; the castle (`map_castle`) is a bright white fairy-tale castle that does not belong in this world.

Colours for the surface: plain daylight on an overcast day (the game darkens it at night), a grey, damp countryside, muted and a little cold: grass green #66763a, dark wood green #324a26, dry hill brown #7e7250, grey-blue water #3a5a68, grey stone #6a6258; the Order's red, gold and fire stay as in the style block. Match your four `texture_ground_surface_*` textures and `key_art_surface.png`.

### 3.1 Surface rock and walls (2 pictures)

- `texture_rock_surface.png` (96×67, like the other rock textures): *seen straight from above, flat, seamless: grey weathered limestone outcrops with lichen in pale green and ochre, thin cracks with grass in them; even detail, low contrast.* Today it borrows the lair's mossy rock.
- `texture_wall_surface.png` (96×32, like the other `texture_wall_` strips): *the front face of a low limestone scarp seen from the game's angle, repeating sideways: layered grey rock, tufts of grass hanging over the top edge, a few roots, a darker damp foot.*

### 3.2 Surface scenery (6 pictures)

Same kinds and sizes as every biome's scenery (`docs/ASSETS.md`, Big World table; prompts like part C of `docs/ART_PROMPTS_DEPTHS.md`):

- `map_props_surface` (8 props, 24×28 each): *1 a haystack; 2 a broken wooden fence section; 3 a wayside post with a small iron lantern of the Order (unlit by day); 4 a cart with a broken wheel; 5 a thorn bush; 6 a lone boulder with lichen; 7 three straw beehives on a plank; 8 a scatter of field stones.* Mark 3 as glowing (`glowingProps`), 4 and 7 as rare.
- `map_patches_surface` (6 patches, 40×20 each): *wildflowers; deep cart ruts in mud; a scorched black circle where the Order burned something; stubble of a harvested field; a puddle reflecting the sky; a strip of old cobbled road.*
- `map_clump_surface_orchard` (64×56): *a small walled orchard of crooked apple trees, a ladder against one.*
- `map_clump_surface_burnedFarm` (64×56): *a farmstead burned to the beams, chimney still standing, a notice of the Order nailed to the gatepost.*
- `map_clump_surface_standingStones` (64×56): *a ring of old standing stones the Order has fenced off with rope and red ribbons, a warning board, one stone toppled.* No serpent or Hushed symbols on them: what they meant is unknown.

and one landmark:

- `map_landmark_surface` (88×96): *the Charred Oak: a vast dead oak, burnt black, on a low rise; the Order's chains still round its trunk and a ring of iron stakes at its foot, where it once burned something it was afraid of. Crows. Grim, quiet.*

Wiring: the scenery planner (`src/scenes/sceneryPlan.ts`, `mapScenery.ts`) today dresses only the underground; the surface gets trees on forest hexes and a few loose decorations (`MapScene.ts`, "On the surface"). Give `biomes.json surface` a `scenery` entry like the cave biomes and let the planner dress the surface too, with the trees kept as they are. No clump or prop may stand on a settlement, a shrine, the castle or a road hex. Screenshots `surface-start` and `surface-world` before and after.

### 3.3 `discovery_surface`: the surface's cover (1 picture)

A 16:9 cover like your depth covers (640×360 layout units, file 1280×720), shown when a hydra first climbs out (`src/scenes/landCard.ts`); the bottom third stays quiet and darker under the text.

```text
Request: a wide, 16:9 cover that fills the picture edge to edge (no magenta), the important things in the middle and upper two thirds, the bottom third calm and darker for text.
Subject: the first sight of the world above, from the mouth of a cave on a hillside at dusk: a grey damp countryside of fields, a river, dark woods, a village with a mill; five small warm points of fire scattered across the land (the Flame Shrines); and on a hill on the far horizon the dark castle of the Order with a tall cathedral spire, the Eternal Flame burning on top, its orange glow on the low clouds. Pale greenish-grey mist creeping out of the cave mouth at the bottom left. The sky is huge and overcast. Beautiful and hostile.
Size: 640 by 360 layout units (1280 by 720 pixels).
```

### 3.4 The castle on the map: `map_castle`, `map_castle_open` (redraw, 2 pictures)

Archive the old pair first (rule 4). Same keys, same box (56×52 layout units, density 4), the same anchor (bottom centre).

```text
Request: one map object on flat magenta, the game's three-quarter view from above, light from the upper left, a contact shadow at its foot.
Subject: the castle of the Order of the Eternal Flame on its hill: a dark, heavy fortress of grey-black stone, square towers with red banners, a gatehouse with a shut iron portcullis at the front, and rising above the walls the cathedral of the Eternal Flame with a tall spire; at the top of the spire, in an iron basket, the Eternal Flame burns orange-gold, the brightest thing in the picture. Warm light in a few narrow windows. Severe, joyless, very sure of itself. Not a fairy-tale castle: no white walls, no pointy pink roofs.
Size: 56 by 52 layout units, the gate at the bottom centre.
```

`map_castle_open`: *the same castle, same everything, the portcullis raised and the gate gaping, a scorch mark and fallen banners before it, the Flame still burning.*

### 3.5 The assault: arenas, Grand Master, Eternal Flame (6 pictures)

The assault is three battles (`src/data/castle.json`): the gate and the yard (`castleYard`), then the cathedral with the Eternal Flame. The old prompts are in `docs/ART_PROMPTS.md`, section "M7: zamek Wiecznego Płomienia": use their **Subject and Size** lines, with your v2 style instead of their old style block. Keys:

- `texture_ground_castleYard_ground`, `texture_rock_castleYard`, `texture_ground_cathedral_ground`, `texture_rock_cathedral` (96×67 each; the battle tiles `battle_tile_castleYard_ground`, `battle_tile_cathedral_ground` are cut from them by the game).
- `battle_enemy_grandMaster` (30×44): Grand Master Ignatius Vell, as in the old prompt (very old, very straight, white robe over gilded plate, red stole with gold flames, tall gold mitre, long white beard, a gold crozier topped with a small burning bowl held out towards the enemy, facing right). Match the style of the Order's battle sprites that are in the game now.
- `battle_eternal_flame` (40×56): the Eternal Flame on its pedestal in the cathedral, as in the old prompt. The game makes it flicker and shrink in code, so one picture is enough.

### 3.6 `dialogue_grandMaster`: his painted portrait (1 picture)

Painted like your Discordant portraits (`dialogue_waker` and the rest, 192×220 layout units, cut out of its background): *Grand Master Ignatius Vell, head and shoulders, turned a little to the right: a very old man with a long white beard, a tall gold mitre with a red flame on it, a red stole embroidered with gold flames over gilded plate; firelight from below; a face of total, calm certainty, as if declaring a swamp kindling were routine paperwork.* His line is in `GAME_DESIGN.md` §14: *"By the Eternal Flame, this swamp is hereby declared kindling."*

Wiring for 3.4-3.6: none beyond import; the castle, its battles and the boss already use these keys and show placeholders until the files exist. Screenshots `surface-castle-night`, `castle-battle-gate`, `castle-battle-cathedral`.

---

## Po każdej paczce (dla Piotra)

Astra otwiera pull request do gałęzi v2. Claude go przegląda (lore, testy, zrzuty), a po Twoim OK wprowadza do podglądu https://lucid-academy.github.io/hydra/v2/.
