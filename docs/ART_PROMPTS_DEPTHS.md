# Prompty do grafik: Głębiny (poziomy -1 do -6)

Prompty dla Astry do etapu „Głębiny” (`GAME_DESIGN.md` §1, §4, §5.1, §15; decyzje Piotra z 2026-12-22): kultyści The Discordant, ślady The Hushed, Cinderkin (robale) i cztery nowe biomy głębszych poziomów. Grafiki trafiają najpierw do podglądu v2, tak jak reszta pracy Astry.

## Do narysowania od nowa (poprawki lore z 2026-12-22)

Część pierwszej serii Astry przeczyła światu gry (częściowo przez moje pierwsze prompty): kultyści z trąbami i maszynami dźwiękowymi, hydra czczona przez kultystów, głowa Węża na kuli świata. Piotr to wyprostował (`GAME_DESIGN.md` §1 i §5.1, skrót w `AGENTS.md`). Stare pliki leżą w `art/archive/2026-12-22-lore/`, a gra do czasu nowych pokazuje zastępniki. Prompty niżej są już poprawione:

| Klucz | Co było źle | Nowy prompt |
|---|---|---|
| `map_cultists_wakers` | lider z trąbą | część A |
| `map_place_wakersPit` (było `map_place_wakersHorn`) | wielka trąba kultystów | część A |
| `map_clump_cultMines_scrawlwall` (było `hornarray`) | rząd trąb kultystów | część C |
| `map_landmark_cultMines` | maszyna z trąbami | część C |
| `discovery_cultMines` | trąby w kopalni | część C |
| `codex_discordantScrawl` (było `codex_listeningEngine`) | maszyna kultystów | część G |
| `codex_oneCoilTract` (nowa strona) | brakowało głosu większości: hydra jako abominacja | część G |
| `codex_depthsMap` | widać głowę Węża, zła kolejność warstw | część G |

Strona `codex_ninefoldProphecy` (kultyści klęczą przed hydrą) zostaje: Piotr dopuścił nadgorliwy obóz Ninefold, który hydrę czci.

Dwie grafiki poprawił Claude ręcznie (oryginały też w archiwum): z arkusza `map_props_cultMines` zniknęła trąbka na słupie (został hak), a z `map_place_discordantChoir` trąbka leżąca na ziemi.

**Poziomów jest teraz sześć** (decyzja Piotra z 2026-12-22, wieczór): -3 ślady, **-4 kanały pieśni (nowy, część H)**, -5 ruiny miast The Hushed, -6 ule-katedry Cinderkin najbliżej jądra. Miasta mają być odległym endgame. Grafiki miast i uli zostają, zmienia się tylko poziom, na którym stoją.

Co tu jest, w kolejności robienia:

| Część | Poziom | Ile obrazków | Po co najpierw |
|---|---|---|---|
| A. The Discordant | -1, -2 | 6 mapa + 3 portrety | kultyści są pierwszym nowym wątkiem i pojawiają się już na -1 |
| B. Przejścia między poziomami | wszystkie | 4 | bez nich nie da się zejść ani wrócić |
| C. Biom -2: kopalnie kultystów | -2 | 12 | pierwszy nowy poziom |
| D. Biom -3: popielne żyły i ślady Cinderkin | -3 | 12 + 3 ślady | |
| E. Biom -6: ule-katedry i Cinderkin | -6 | 11 + 3 Cinderkin | |
| F. Biom -5: ruiny miast The Hushed | -5 | 12 + 2 | |
| H. Biom -4: kanały pieśni i rozpadliny wyżej | -4 (i wyloty na -1 do -3) | 12 + 5 | nowy poziom, zanim gracz dotrze do miast |
| I. Okładki krain z głębin (jak na -1) | -2 do -6 | 5 | Piotr chce, żeby wejście w krainę było wydarzeniem |
| G. Strony kodeksu (styl notatnika da Vinci) | wszystkie | 6 | nagroda za znaleziska; można robić w dowolnej chwili |
| J. Znaczniki wydarzeń | wszystkie | 6 | gracz od razu widzi, jakiego rodzaju wydarzenie czeka; małe i szybkie |

Szkice Piotra z 2026-12-21 (kultyści przy Wężu, kula świata, maszyny dźwiękowo-parowe, miasto, postać Hushed, render robala z lawą) leżą w `art/concept/codex/` i są wzorem wyglądu dla części A, E, F i G.

Rzeczy jeszcze nierozstrzygnięte (`TODO(design)` w `GAME_DESIGN.md`): angielskie nazwy nowych biomów, wygląd jednostek kultystów w bitwie i to, czy Cinderkin walczą. Dlatego:
- nazwy plików nowych biomów są robocze (`cultMines`, `ashVeins`, `hiveCathedrals`, `hushedRuins`); gdy Piotr wybierze nazwy, wystarczy wpis w `art/aliases.json`, bez rysowania od nowa;
- tu są tylko grafiki mapy, portrety do dialogów i strony kodeksu, bez sprite'ów bitewnych.

---

## Nowe klucze z budowy poziomów (2026-12-22)

Wątek budujący poziomy dodał klucze, których jeszcze nie ma w promptach wyżej. Ich wymiary i opis są w `docs/ASSETS.md`; prompty pisz według zasad z briefu i `AGENTS.md`: `map_cultists` (obóz albo grupa Discordant na mapie), `map_cinderkin` (samotny robal), `map_cinder_shaft` (szyb), sprite'y bitewne `battle_enemy_discordantBrother`, `battle_enemy_oneCoilZealot`, `battle_enemy_cinderMite`, `battle_enemy_cinderDrone` oraz kafle `map_ground_`, `map_rock_` i `battle_tile_` dla `songChannels`. Kultyści w bitwie też nie mają trąb.

## Brief for Astra

You are drawing for the stage "Głębiny" (the depths): six underground levels, -1 to -6, each its own generated map. **Read `AGENTS.md` first** (the world rules that are easy to get wrong), then `GAME_DESIGN.md` §1 ("Świat") and §5.1 ("Poziomy głębokości"). If anything in this file seems to contradict them, they win. This file only describes pictures: building the levels themselves is a separate stage that waits for Piotr's OK, so do not change game code for it. Add the pictures and their manifest entries the way you did for the v2 map art (`art/raw/v2/MAP.md`), so that each appears in the game as soon as the code that uses it exists; a key nothing reads yet is fine.

Rules for every picture here:

1. **Same set as your v2 map art.** Match `map_hydra_beast.png`, `key_art_map_objects.png` and the v2 biome art: the same three-quarter strategy view about 45° above the ground, light from the upper left, crisp clustered pixels on a regular grid, 4–6 flat tones per material, cool teal shadows, warm highlights, a one-pixel dark outline (near-black teal, never pure black), no anti-aliasing, blur or soft gradients. Never painterly (except the portraits and codex pages, which say so), never a 3D render, never cute.
2. **Sizes are layout units.** A size below like "24×28" is the box in the game's layout units; the file has `artDensity(key)` pixels per unit (`src/assets/density.ts`: 4 for `map_clump_` and `map_landmark_`, 6 for `map_props_` and `map_patches_`, 8 for other `map_` keys, 2 for everything else). Textures follow the existing `texture_ground_…` / `texture_rock_…` / `texture_wall_…` sizes. New files must pass `tests/density.test.ts`.
3. **Kinds of picture** follow the Big World table in `docs/ASSETS.md`: sheets of props and patches with clear gaps between pieces, clumps on 2–3 hexes, a landmark about 3 hexes wide, a wall strip that repeats sideways, flat seamless top-down ground textures, a wide discovery vista with everything important in the middle band. Transparent background for sprites and sheets; textures, walls and vistas fill the picture edge to edge.
4. **Darker the deeper.** Each level is darker and stranger than the one above. The Order's warm colours almost vanish below -2 (it grows weaker with depth). The light down there belongs to the new things: cultist lamps on -1/-2, ember glow on -3, molten orange of the Cinderkin on -4, cold turquoise of the Hushed runes on -5. Keep the ground low in contrast so the hydra and objects read on top.
5. **Hushed look** (shared by C–G): dark bronze and verdigris machinery, brass horns and bell mouths like gramophones, pipes, pressure drums, arcades and bridges, serpent spirals and coiled-snake knots as their only ornament, turquoise runes. Their statues and masks have closed eyes, a long narrow nose and **no mouth** (like the Sealed Door you drew). The Hushed themselves are only ever hinted: tall robed figures with long serpent-like heads, seen from afar or as carvings, never a clear close-up (`GAME_DESIGN.md` §13).
6. **Cinderkin look** (D, E): insects of hot rock that eat heat, after Piotr's render `art/concept/codex/cinderkin_render.png`: a low, wide, many-legged beetle body of dark cracked basalt plates with spikes, molten orange-yellow lava glowing in every crack, lava dripping from the jaws. Redo it as pixel art in our set; do not copy the render's 3D look. Their hives are cathedrals of cooled black lava.
7. **No text** on any map picture. Codex pages may have illegible pseudo-handwriting only.
8. After importing, check each picture in the game (screenshots) the same way as the v2 art, and list new keys with sizes in `docs/ASSETS.md`.

---

## A. The Discordant: kultyści (-1, -2)

Ludzie (górnicy, grabarze), którzy słyszą pieśń Węża i strzępki jego myśli, nie rozumieją ich i od tego wariują. Nic nie wiedzą o mocy głosu: **nie używają trąb ani maszyn dźwiękowych i nie budują miast** (to Hushed). Hydra nie jest bogiem kultystów: dla większości to abominacja Węża. Tylko nieliczni Ninefold widzą w niej jego manifestację: część się jej boi, część chce ją czcić (np. nadgorliwy obóz). Trzy odłamy z §1: **Wakers** wyznają Węża i chcą go obudzić, **the Ninefold** widzą w hydrze manifestację Węża i są jej przychylni, **the One Coil** atakują ją jako aberrację („wąż jest tylko jeden”). Jedni Węża wyznają, inni tylko się do niego upodabniają i nie wiedzą dlaczego. Na mapie chodzą małymi grupami.

### `map_cultists_wakers.png`: Wakers na mapie (24×32)

```text
One isolated map unit for the strategy map: a small band of THREE Wakers, cultists of the Discordant who worship the sleeping Great Serpent and want to wake it. Former miners in patched, earth-brown hooded robes over mining leathers, one with a dented miner's helmet, all three facing slightly right in a tight staggered group, three clearly separate heads. The leader carries a heavy pick over his shoulder (they dig down towards the Serpent); the second carries a hand bell on a stick; the third a lantern with a sickly yellow-green flame. Thin strips of cloth wound round their ears against the noise only they hear, a coiled-snake spiral daubed in white on one robe. No horns, trumpets or any sound device. Wild, sleepless, devoted, not evil-looking. Feet on one line at the bottom middle. Readable at 24 by 32 units.
```

### `map_cultists_ninefold.png`: Ninefold na mapie (24×32)

```text
One isolated map unit: a small band of THREE Ninefold, cultists of the Discordant who believe the hydra is a manifestation of the Great Serpent (they are well disposed to it, a little afraid of it). Grave-diggers and swamp folk in mossy green-grey hooded robes, facing slightly right in a tight staggered group, three clearly separate heads. The front one carries a tall pole with a ragged green banner showing nine little serpent heads on long necks in pale cream; the others wear crude carved wooden masks shaped like serpent heads pushed up on their foreheads, one carries a coil of rope and a shovel. Nobody kneels or prays. Hopeful, a little ridiculous, earnest. Feet on one line at the bottom middle. Readable at 24 by 32 units.
```

### `map_cultists_oneCoil.png`: One Coil na mapie (24×32)

```text
One isolated map unit: a small band of THREE One Coil, the Discordant zealots who hunt the hydra as an abomination because "there is only one serpent". Gaunt figures in tight grey-black wrappings bound round and round their bodies like a single coiling rope, heads shaved and scarred with spiral cuts, facing slightly right in a tight staggered group, three clearly separate heads. They carry long iron hooks and a coil of heavy chain; the leader holds up a dark disc with ONE single coiled-serpent spiral on it in dull bronze. No fire, no Order colours. Menacing, quiet, disciplined. Feet on one line at the bottom middle. Readable at 24 by 32 units.
```

### `map_place_wakersPit.png`: miejsce Wakers, szyb w dół do Węża (40×40)

```text
One isolated map place: a Wakers' pit. A ragged hole dug by hand straight down into the cave floor, as deep as they could go, towards the Serpent they hear below. A rickety timber ladder going down into darkness, a winch with a rope and a bucket of spoil, heaps of dug-out rubble around the rim, worn-out picks thrown aside, a sleeping mat, a ring of melted candles with tiny yellow-green flames, tally marks of days scratched on a stone, a white spiral painted on a timber. Obsessive, exhausted, hopeful. No horns, trumpets or sound devices. Base at the bottom middle, about two hexes wide.
```

### `map_place_oneCoilShrine.png`: miejsce One Coil (36×36)

```text
One isolated map place: a One Coil shrine. A single standing stone wrapped tightly from bottom to top in one long rusted chain, ending in a hook at the top; at its foot a ring of small stones, a few severed carved wooden serpent heads (from the Ninefold's masks) thrown in a heap, and a flat slab with ONE carved spiral. Grim and tidy, no fire, no glow except a faint cold pale light on the chain. Base at the bottom middle.
```

### `map_place_discordantChoir.png`: zbiórka kultystów przy szczelinie (48×36)

```text
One isolated map place, low and wide: a Discordant gathering spot at a crack in the cave floor where the Serpent's song can be heard. A long dark fissure with faint concentric rings of pale light rising from it (sound made visible), around it a half-circle of seven small empty kneeling cushions and stubby candles, chalk spirals and circles drawn on the rock floor like the rite in the codex sketch. No people. Base at the bottom middle, about two and a half hexes wide.
```

### Portrety do dialogów (malowane, nie pixel art)

Każda postać, która mówi w dialogu, ma malowany portret (§13), jak głowy i Old Mother Toad: mocne kontury, płaskie plamy koloru, ostre światło, przezroczyste tło, postać patrzy w prawo, popiersie do pasa. Pliki do `art/concept/portraits/` i `public/portraits/` (jak `oldMotherToad`), klucze `dialogue_<id>`. Wzór stylu: `art/concept/portraits/` i okładka.

```text
Painted character portrait for the dialogue screen of "Hydra", matching the attached head portraits and Old Mother Toad: bold dark contour lines, flat areas of colour, hard dramatic light from the upper left, cold teal shadows, in the spirit of Hades. Waist-up, the character faces right, transparent background, no frame, no text.
```

then add one of:

- `dialogue_waker.png`: *"Brother Aldous, a Waker of the Discordant: a gaunt former miner in his fifties, earth-brown hooded robe over a leather mining apron, a miner's pick on his back, strips of cloth wound round one ear, sleepless red-rimmed eyes wide with joy, chalk spiral drawn on his forehead, holding a hand bell. Deeply sincere and slightly unhinged."*
- `dialogue_ninefold.png`: *"Sister Maud, a Ninefold cultist who believes the hydra is the Great Serpent made flesh: a stout grave-digger woman in a mossy green-grey robe, a carved wooden serpent-head mask pushed up on her head, nine tiny painted serpent heads on a necklace, a shovel on her shoulder, a candle stub in her other hand, a hopeful, earnest face. She is not praying or offering anything."*
- `dialogue_oneCoil.png`: *"Warden Thessaly of the One Coil: a tall shaven-headed figure bound from neck to waist in one grey-black wrapping coiled round and round, spiral scars on the scalp, a long iron hook held upright, a dark disc with one coiled serpent on a chain at the chest, calm, cold, absolutely certain."*

(Imiona są robocze, `TODO(design)`: Piotr może je zmienić przed wejściem do gry.)

---

## B. Przejścia między poziomami

Gra ma już klucze schodów `map_stairs_down` i `map_stairs_up` (na razie pożyczają obrazki Passage). Do tego skrót przez Cinder Scar.

### `map_stairs_down.png`: zejście na niższy poziom (32×36)

```text
One isolated map object: the way down to the next, deeper level. Worn stone steps spiralling down into a dark round opening in the cave floor, a broken iron railing on one side, a faint glow from below in the colour of the level beneath (keep it a dim warm-orange glow, the game may tint it). Clearly a way DOWN, deep and a little frightening. Base at the bottom middle.
```

### `map_stairs_up.png`: droga na wyższy poziom (32×36)

```text
One isolated map object: the way back up to the level above. A steep ramp of rough-cut stone steps climbing into a dark opening in a rock face, a rope hand-line pegged along one side, the top of the steps catching a faint pale-green glow from the swamp level above (not sunlight, it is still underground). Clearly a way UP, the opposite of the passage down. Base at the bottom middle.
```

### `map_passage_cinderShaft.png`: skrót Cinder Scar, przetopiony szyb w dół (40×32)

```text
One isolated map object, low and wide: a round shaft melted straight down through the rock by a Cinderkin swarm. A ragged circular hole two hexes wide, its rim of glassy black obsidian that ran like wax and froze in drips, the inner walls glowing deep orange to dark red deeper down, faint heat shimmer drawn as a few wavy pixels above it, a few cooling cinders scattered round the rim. Dangerous and inviting. Base at the bottom middle.
```

### `map_passage_cinderShaft_cold.png`: ten sam szyb po wystygnięciu (40×32)

```text
The same melted shaft as the attached picture, many turns later: the glow is gone, the rim is cold black glass with grey ash in the drips, only one faint ember deep inside. Same size, shape and position, so the game can swap the two.
```

---

## Wspólny początek promptów biomów (C–F)

Każdy biom ma ten sam zestaw co biomy Wielkiego świata (`docs/ART_PROMPTS.md`, „Wielki świat”, i `docs/ASSETS.md`, „The Big World”):

| Plik | Rozmiar (jednostki) | Co to jest |
|---|---|---|
| `texture_ground_<biom>_<mud\|salt\|water>` | jak obecne tekstury | rodzaje podłoża, płasko z góry, bez szwów; gra zna tylko `water`, `mud`, `roots`, `salt` (`src/data/biomes.json`), więc pliki muszą mieć te końcówki |
| `texture_rock_<biom>` | jak obecne | wierzch litej skały |
| `texture_wall_<biom>` | 96×32 | ściana uskoku z przodu, powtarzana w bok |
| `map_props_<biom>` | 24×28 na sztukę | arkusz 8 drobiazgów |
| `map_patches_<biom>` | 40×20 na sztukę | arkusz 6 płaskich plam |
| `map_clump_<biom>_<nazwa>` ×3 | 64×56 | gęsta grupa na 2–3 heksy |
| `map_landmark_<biom>` | 88×96 | punkt orientacyjny na ok. 3 heksy |
| `discovery_<biom>` | 640×240 | widok krainy przy odkryciu |

Na początku każdego promptu biomu dopisz to zdanie, a resztę formy (arkusz, kępa, tekstura) weź z odpowiadającego promptu Flooded Caves w `docs/ART_PROMPTS.md`:

```text
This picture belongs to a deeper underground level of "Hydra", below the hydra's swamp: same style, camera and pixel grid as the attached map art, but darker and stranger, with the light coming only from the sources named below.
```

---

## C. Biom -2: kopalnie kultystów (`cultMines`)

Stare kopalnie, które kultyści zajęli, bo w głębi lepiej słychać pieśń, i kopią dalej w dół, w stronę Węża. Drewno, tory, łańcuchy, kreda i farba, spirale i łuski malowane na ścianach, ślady życia ludzi, którzy przestali wychodzić na górę. Bez trąb i maszyn. Zazębia się z Salt Mines i Fungal Deeps (§5.1), więc ma kolor pośredni: szarobrązowe drewno i skała, żółtozielone lampki kultystów, gdzieniegdzie sól. Zasada biomu na mapie: `TODO(design)`.

- `texture_ground_cultMines_mud.png` (60% podłoża): *packed dark grey-brown mine floor with old cart ruts, crushed stone, splinters of timber, a few dropped iron nails; low contrast.*
- `texture_ground_cultMines_salt.png` (25%, ciężki teren): *loose dark grey spoil and slag from digging mixed with dirty salt crust, rough and uneven, a few rusty glints; should look slow to cross.*
- `texture_ground_cultMines_water.png` (15%): *still, rust-brown mine water flooding old galleries, a faint oily sheen, nothing lying in it (textures hold no objects).*
- `texture_rock_cultMines.png`: *dark grey shale with pick marks in rows and thin rust-red seams, one solid mass.*
- `texture_wall_cultMines.png`: *a mine face shored with old timber props and crossbeams every so often, pick-scarred shale between them, a rope and a hook here and there, a stripe of chalk spirals scrawled along it; repeats sideways.*
- `map_props_cultMines.png`, eight props: *1. a mine timber prop with a crossbeam (tallest); 2. a tipped-over ore cart; 3. a one-wheeled wooden wheelbarrow; 4. a cultist's lantern on a hook with a yellow-green flame (#c6e04a); 5. a timber post with an iron hook; 6. a pick and shovel leaning together; 7. a pile of chalk-scribbled stones; 8. a single sleeping mat with a tin cup (smallest).*
- `map_patches_cultMines.png`, six patches: *1. a spill of dark slag; 2. a heap of spoil with a woven basket; 3. a pale crust of salt; 4. chalk spirals drawn on the floor; 5. a puddle of rusty water; 6. scattered candle stubs and wax drips.*
- `map_clump_cultMines_headframe.png`: *a timber mine headframe over a dark shaft, with a winch wheel, ropes and a hanging bucket, a lantern on a beam.*
- `map_clump_cultMines_scrawlwall.png`: *a stretch of rough mine wall and fallen blocks covered floor to ceiling in scratched and painted spirals, serpent scales and tally marks in white and ochre, candles on every ledge, a rickety ladder, a cultist's handprints in paint. Obsessive and beautiful in its way.*
- `map_clump_cultMines_dormitory.png`: *a cramped cultist camp in a side gallery: patched tents and hammocks strung between mine props, a cookpot over a small fire, laundry on a line, a hand-painted spiral banner.*
- `map_landmark_cultMines.png`, **The Coil Pit**: *the cultists' great work: a huge open pit dug by hand in a widening spiral, its ramp winding down and down into darkness towards the Serpent they hear, timber props and ladders along the ramp, dozens of yellow-green lanterns marking the spiral, a winch tower of timber at the rim, the walls painted with serpent scales. Ambitious, ramshackle and obsessive. No horns or machines.*
- `discovery_cultMines.png`: *a deep mine gallery receding into darkness, timber props in a long row, a trodden path rutted by wheelbarrows, hundreds of tiny yellow-green lanterns along ledges, walls painted with spirals and serpent scales, a spiral pit winding down in the distance, faint rings of sound-light rising from a crack in the floor. No horns, trumpets or machines.*

---

## D. Biom -3: popielne żyły (`ashVeins`) i pierwsze ślady Cinderkin

Gorąca skała, popiół, ciemny bazalt z żyłami żaru. Tu gracz znajduje pierwsze tunele Cinderkin, jeszcze bez kontaktu, i pierwsze ślady The Hushed. Światło: żar z pęknięć, pomarańczowy i ciemnoczerwony, przygaszony. Zasada biomu: `TODO(design)`.

- `texture_ground_ashVeins_mud.png` (75%): *soft grey-black volcanic ash with faint footprint dimples and a few dull embers, low contrast.*
- `texture_ground_ashVeins_water.png` (10%): *dark, steaming hot spring water over black stone, mineral crust in pale yellow rings at the edges, faint warm glints.*
- `texture_ground_ashVeins_salt.png` (15%, ciężki teren): *cracked black basalt crust with thin glowing orange veins in the cracks (#e0702a to #9e2323), dim; should look hot to walk on.*
- `texture_rock_ashVeins.png`: *dark grey-black basalt with rusty streaks and a few dim ember seams.*
- `texture_wall_ashVeins.png`: *a wall of layered basalt and ash strata, a few glowing seams running sideways, soot stains above them.*
- `map_props_ashVeins.png`: *1. a basalt spire (tallest); 2. a crack venting a thin wisp of heat; 3. a lump of glassy obsidian; 4. a charred bone; 5. a small heap of cinders glowing; 6. a broken piece of bronze pipe with a spiral boss (a Hushed trace); 7. a melted puddle of black glass; 8. three ash-covered pebbles (smallest).*
- `map_patches_ashVeins.png`: *1. a drift of pale ash; 2. a web of glowing cracks; 3. black glass slick; 4. scorched ring; 5. scattered cinders; 6. a faint turquoise spiral rune half-buried in ash (Hushed).*
- `map_clump_ashVeins_spires.png`: *a dense group of basalt spires and broken columns, glowing seams at their feet.*
- `map_clump_ashVeins_vents.png`: *a field of small vents and fumaroles, crusts of yellow sulphur, heat haze pixels, one vent glowing.*
- `map_clump_ashVeins_buriedPipes.png`: *great bronze pipes of the Hushed sticking out of the ash at angles like the ribs of a buried beast, green with verdigris, one ending in a horn bell, a faint turquoise rune on one of them.*
- `map_landmark_ashVeins`, **The Shed Husk**: *the empty shed shell of a giant Cinderkin, the size of a house, lying on its side half-buried in ash: cracked basalt plates, hollow leg casings, the split along its back where the creature climbed out, cold, a faint red glow still deep inside. The first sign that something enormous lives below.*
- `discovery_ashVeins.png`: *a vast dark cavern of ash dunes and basalt spires, rivers of dim ember light running through cracks in the floor, perfectly round tunnel mouths of melted glass in the far walls, and half-buried bronze pipes of an unknown builder.*

### Ślady Cinderkin do zbadania (znaleziska na mapie)

- `map_trace_cinderTunnel.png` (40×32): *the mouth of a perfectly round tunnel melted into a rock face, its rim of rippled black glass, cold now, a trail of scorch marks leading into it, too round to be dug by anything with hands.*
- `map_trace_shedCarapace.png` (24×20): *one shed leg casing and a few back plates of a Cinderkin lying in the ash, dark basalt, hollow, a faint ember inside.*
- `map_trace_cinderEggs.png` (24×20): *a clutch of five smooth egg-shaped stones nestled in warm ash, black with thin glowing orange cracks, one already split open and empty.*

---

## E. Biom -6: ule-katedry (`hiveCathedrals`) i Cinderkin

Ule Cinderkin to katedry z zastygłej lawy (§1): łuki, iglice i nawy, które nikt nie zaprojektował, bo rój je wylał. Najniższy poziom, najbliżej jądra: zejście tu ma być wydarzeniem, ogrom ma przytłaczać, a gracz widzi tylko fragment, bo jest za gorąco i zbyt niebezpiecznie. Pojedyncze robale spotyka już wyżej. Światło: mocny roztopiony pomarańcz w szczelinach, reszta czarna. Zasada biomu: `TODO(design)`.

- `texture_ground_hiveCathedrals_mud.png` (85%): *black ropy pahoehoe lava, coiled and folded, here and there a patch of honeycomb-like cells of cooled black glass (uneven and organic, not a grid, no hexagons), dim orange light in a few creases.*
- `texture_ground_hiveCathedrals_water.png` (15%): *a still pool of black water over cooled lava, thin wisps of steam drawn as a few pale pixels, orange glow reflected from below.*
- `texture_rock_hiveCathedrals.png`: *black glassy lava rock with orange glints.*
- `texture_wall_hiveCathedrals.png`: *a wall of poured black lava formed into crude ribbed arches and dripping columns, as if a gothic cathedral had been made of candle wax, orange light inside the recesses.*
- `map_props_hiveCathedrals.png`: *1. a dripping lava spire like a gothic pinnacle (tallest); 2. a small ember-cell with something curled inside; 3. a lava drip frozen mid-fall; 4. a cluster of glowing larva-shaped stones; 5. a melted Order helmet half-sunk in black glass; 6. a broken rib of a lava arch; 7. a pool of molten orange; 8. three glowing cinders (smallest).*
- `map_patches_hiveCathedrals.png`: *1. a skin of cooling lava; 2. glowing cell-pattern; 3. black glass slick; 4. a scorch trail of many legs; 5. drift of red-grey ash; 6. orange pool edge.*
- `map_clump_hiveCathedrals_spires.png`: *a dense group of tall dripping lava spires like a cathedral roof, glowing at the bases.*
- `map_clump_hiveCathedrals_nursery.png`: *banks of glowing egg-cells in black glass walls, warm orange light, a few small Cinderkin larvae curled inside.*
- `map_clump_hiveCathedrals_melted.png`: *the remains of a Hushed bronze machine half-swallowed by poured lava, its horn mouth and pipes sticking out of black glass, eaten for its heat.*
- `map_landmark_hiveCathedrals`, **The Queen's Nave**: *the heart of a hive: a towering cathedral of poured black lava with a pointed façade, buttresses like insect legs, a great round window of glowing orange cells, molten light pouring out of its doorway, Cinderkin crawling on its walls as tiny glowing dots.*
- `discovery_hiveCathedrals.png`: *an immense cavern filled with lava cathedrals rising from a lake of black glass, their windows glowing orange, swarms of tiny ember-lights in the air like sparks, the darkness above pierced by dripping lava spires.*

### Cinderkin na mapie i w dialogu

- `map_cinderkin_drone.png` (28×20): *ONE Cinderkin, a low wide beetle of hot rock after the attached render, redone as pixel art: dark cracked basalt plates, a row of back spikes, six thick legs, molten orange-yellow glowing in every crack, lava dripping from the jaws, facing right. Feet on one line at the bottom middle.*
- `map_cinderkin_swarm.png` (40×28): *a tight swarm of FIVE Cinderkin of different sizes crawling over each other to the right, the same design as the drone, their glow pooling together. One compact silhouette.*
- `dialogue_cinderkinQueen.png` (malowany portret, jak w części A): *the Cinderkin Queen, a colossal insect of black basalt and molten rock, seen from the front-right, a crown-like crest of spikes, many-faceted eyes glowing white-hot, mandibles dripping lava, her body fading into darkness below the frame. Alien, ancient, not evil, simply hungry.* (Czy Cinderkin mówią i jak: `TODO(design)`; portret przyda się też do eventu.)

---

## F. Biom -5: ruiny miast The Hushed (`hushedRuins`)

Pierwsze fragmenty zaginionych miast (§5.1). Zejście tu ma być wydarzeniem: ogrom zniszczonej cywilizacji ma przytłaczać, a gracz widzi tylko fragment. Wzór: szkice Piotra (`art/concept/codex/hushed_city_two.png`, `hushed_engines_three.png`, `hushed_horns_and_hall.png`), luźno Dwemerowie z Morrowind. Miasto jest martwe i ciche: zimny brąz, zielona patyna, mosiężne rogi, mosty i akwedukty nad przepaścią, para, która już nie bucha. Jedyne światło to turkusowe runy (#3fb8a6 do #9ff0e0) i czasem resztka ciepła w maszynie. Zasada biomu: `TODO(design)`.

- `texture_ground_hushedRuins_mud.png` (50%): *worn flagstones of dark green-grey stone with thin inlaid bronze lines forming spirals, dust and fallen grit, a few faint turquoise rune glints.*
- `texture_ground_hushedRuins_salt.png` (30%, ciężki teren): *fallen masonry and rubble over paving: broken dressed blocks, bent bronze strips, a toppled column drum, grit; should look slow to cross.*
- `texture_ground_hushedRuins_water.png` (20%): *a still, shallow sheet of dark water over paving, condensed steam, reflecting faint turquoise light.*
- `texture_rock_hushedRuins.png`: *dressed dark stone blocks fused with the cave rock, verdigris streaks.*
- `texture_wall_hushedRuins.png`: *the front of a Hushed terrace: an arcade of tall narrow arches with serpent-knot keystones, bronze pipes running along it, one horn mouth every few arches, turquoise runes, dark empty windows.*
- `map_props_hushedRuins.png`: *1. a tall broken bronze pipe ending in a horn bell (tallest); 2. a statue of a robed serpent-headed figure, mask with closed eyes and no mouth; 3. a fallen pressure gauge; 4. a small brass bell on a stand; 5. a coiled-serpent knot ornament on a plinth; 6. a valve wheel; 7. a cracked glass vial with a dried turquoise residue; 8. a handful of bronze cogs (smallest).*
- `map_patches_hushedRuins.png`: *1. inlaid bronze spiral in the floor; 2. scattered tesserae; 3. verdigris stain; 4. a shallow pool of condensate; 5. fallen pipe fragments; 6. a faint ring of turquoise runes.*
- `map_clump_hushedRuins_organ.png`: *a forest of tall bronze organ pipes and horn mouths rising from one base, some bent and broken, verdigris, a faint turquoise hum line at the base.*
- `map_clump_hushedRuins_aqueduct.png`: *two or three spans of a broken arched bridge or aqueduct with a big pipe on top, ending in mid-air.*
- `map_clump_hushedRuins_houses.png`: *a cluster of tall narrow domed houses of dark stone with bronze roofs and round windows, stacked on terraces, empty.*
- `map_landmark_hushedRuins`, **The Great Resonator**: *after Piotr's sketches: a colossal sound-steam machine, a great spherical pressure drum with a spiral face, towers of pipes and chimneys around it, a fan of enormous horn mouths, walkways and stairs climbing it, everything cold and silent, a single turquoise rune glowing on the drum, a thin thread of steam from one valve: the only thing still alive.*
- `discovery_hushedRuins.png`: *a lost underground city across a chasm: terraces of domed towers, arched bridges and aqueducts, giant horn machines and pipes, everything bronze and stone, silent, faint turquoise runes, mist from below, no living soul.*

### Spotkania z The Hushed (tylko ślady)

- `map_place_hushedMask.png` (24×28): *a huge stone mask of a Hushed fallen face-up in the rubble, long narrow face, closed eyes, long nose, smooth chin with no mouth, turquoise runes round the edge, like the Sealed Door you drew.*
- `map_place_quietRoom.png` (40×36): *a small round domed chamber of the Hushed, its door ajar, inside a ring of empty stone seats facing a single bronze horn in the middle, absolute stillness, one faint turquoise glow.*

---

## H. Biom -4: kanały pieśni (`songChannels`) i rozpadliny na wyższych poziomach

Pieśń musiała którędyś wychodzić na zewnątrz. Hushed wykuli dla niej ogromne kanały: pionowe szyby, rozpadliny i puste przestrzenie przez całą skorupę. Na -4 gracz chodzi po ich krawędziach: urwiska, półki skalne, fragmenty budowli Hushed przyklejone do zboczy, mosty urwane w pół drogi. Widać, że ktoś to zbudował, ale miast jeszcze nie ma. Z krawędzi widać w dole coś wielkiego, do czego nie ma jak zejść. To ma być zapowiedź, nie nagroda: miasta przychodzą dopiero na -5. Światło: blade, zimne, z dołu; mgła w przepaściach; pojedyncze turkusowe runy. Pojedyncze Cinderkin tu bywają. Nazwa biomu i zasada na mapie: `TODO(design)`.

- `texture_ground_songChannels_mud.png` (półki skalne): *a ledge of pale grey stone, smoothed as if by wind or sound, fine parallel grooves running in one direction, grit in the grooves, low contrast.*
- `texture_ground_songChannels_salt.png` (ciężki teren): *broken scree and fallen dressed blocks of the Hushed on a steep slope, sharp edges, a bronze strip here and there.*
- `texture_ground_songChannels_water.png`: *a thin sheet of water running over smooth stone towards an edge, pale ripples all in one direction.*
- `texture_rock_songChannels.png`: *pale grey stone with long smooth vertical grooves, cut rather than natural.*
- `texture_wall_songChannels.png`: *a sheer cliff face dropping into darkness: smooth grooved stone, a carved serpent-knot ledge every so often, a bronze pipe running down it, mist at the bottom edge.*
- `map_props_songChannels.png`: *1. a slender carved stone pillar standing at an edge (tallest); 2. a bronze ring bolted into the rock; 3. a fallen carved block with a spiral; 4. a broken bronze railing post; 5. a small cairn left by someone who came before; 6. a cracked bronze bell lying on its side; 7. a Cinderkin scorch mark with a cooling cinder; 8. two pebbles (smallest).*
- `map_patches_songChannels.png`: *1. parallel wind-grooves in stone; 2. a drift of pale grit; 3. a carved spiral worn almost smooth; 4. a thin trickle of water; 5. scattered fallen tesserae; 6. a crack with mist rising from it.*
- `map_clump_songChannels_ledgeHouse.png`: *a fragment of a Hushed building clinging to a cliff slope: a narrow tower and two arches built straight into the rock, half of it already fallen away, a bronze horn mouth pointing out over the void.*
- `map_clump_songChannels_brokenBridge.png`: *a high arched stone bridge of the Hushed that ends in mid-air, a pipe running along its top, the far half gone into the abyss.*
- `map_clump_songChannels_mouth.png`: *the round mouth of a great carved channel opening in a rock face, its rim ringed with serpent knots and dead turquoise runes, darkness and a faint cold draught inside.*
- `map_landmark_songChannels`, **The Throat**: *a vast vertical shaft dropping out of sight, its walls lined with tiers of Hushed galleries, stairways and horn mouths spiralling down into mist, a single thin bridge across the top. Far below, barely visible, the tops of domed towers. Overwhelming scale.*
- `discovery_songChannels.png`: *standing on a ledge at the edge of an immense chasm: cliffs falling away on both sides, fragments of carved buildings clinging to the slopes, broken bridges, giant round channel mouths in the far wall, mist filling the depths, and very far below a faint turquoise glow and the shapes of something enormous that cannot be reached.*

### Miejsca na -4

- `map_place_overlook.png` (40×32): *a carved stone balcony of the Hushed jutting out over the void, its railing broken, one stone seat facing outwards, nothing beyond but mist and a faint glow far below.*
- `map_place_songMouth.png` (36×36): *a huge bronze horn mouth of the Hushed set into the cliff, aimed up towards the levels above, cold and green with verdigris, dust in its throat.*

### Rozpadliny na wyższych poziomach (-1 do -3)

Wyloty kanałów pieśni, głównie do oglądania. Uważny gracz skojarzy je dopiero na -4. Rysuj je w kolorach poziomu, na którym stoją, ale z tym samym gładkim, rowkowanym kamieniem w głębi.

- `map_clump_rift_upper.png` (64×56): *a deep narrow rift opening in a cave floor, ragged at the top, but deeper down its walls turn smooth and finely grooved as if cut, a faint cold draught rising (a few pale pixels), darkness below.*
- `map_clump_canyon_upper.png` (64×56): *the edge of a wide underground canyon: a crumbling lip of rock, the far wall dimly visible, smooth grooved stone deep in the walls, mist at the bottom.*
- `map_place_humStone.png` (24×28): *a smooth grooved boulder at the edge of a rift, oddly regular, as if shaped by sound, a faint turquoise line deep in one groove.*

## I. Okładki krain z głębin (`discovery_<biom>`, 2026-12-23)

Okładka to obraz, który gra pokazuje przy pierwszym wejściu do krainy, z jej nazwą (jak Fungal Deeps czy Salt Mines na -1). Piotr chce, żeby okładki z głębin były tak efektowne jak te z -1. Te z pierwszej serii Astry (1280×480) są płaskie i puste w porównaniu z -1 (1280×720): mało pierwszego planu, brak głębi, mało do oglądania. Dlatego wszystkie pięć jest tu od nowa, w formacie i układzie okładek z -1.

| Kraina | Poziom | Plik teraz | Co zrobić |
|---|---|---|---|
| Discordant Workings (`cultMines`) | -2 | brak (wycofana: trąby) | narysować |
| Ash Veins (`ashVeins`) | -3 | 1280×480 | narysować od nowa, stary plik do archiwum |
| Song Channels (`songChannels`) | -4 | brak | narysować |
| Hushed Ruins (`hushedRuins`) | -5 | 1280×480 | narysować od nowa, stary plik do archiwum |
| Hive Cathedrals (`hiveCathedrals`) | -6 | 1280×480 | narysować od nowa, stary plik do archiwum |

Kolejność: od góry, bo gracz wchodzi w tej kolejności. Głębiej znaczy bardziej przytłaczająco: -2 to jeszcze ludzki obłęd, -4 obcy ogrom widziany z krawędzi, -5 i -6 cywilizacje, których gracz nigdy nie zobaczy w całości.

### Wspólny początek każdego promptu okładki

```text
A title-card illustration for a newly discovered land in "Hydra", in exactly the style of the attached cover pictures of Fungal Deeps and Salt Mines (use them as the style reference, not for their subjects): rich, detailed HD pixel art, crisp clustered pixels, no blur or smooth gradients, glows drawn with pixels and dithering.
Composition, as in the references: a landscape picture, 16:9, filled edge to edge, no text, no frame. Big, dark, detailed foreground shapes framing the left and right edges; a path or ledge leading the eye from the bottom into the picture; the land's landmark in the middle distance, a little off centre; layer after layer of the land fading into haze and darkness behind it, with its own coloured light. The game shows the picture full screen and darkens the bottom third under the land's name and text: keep the landmark and everything important in the centre and the upper two thirds, and let the bottom third be quiet, darker ground (the path may start there). Deep, atmospheric, a sense of scale and of arriving somewhere nobody should be. No people in the foreground; at most a few tiny figures far away.
```

### `discovery_cultMines.png`: Discordant Workings (-2)

```text
[wspólny początek]

The Discordant Workings: old mines taken over by cultists who hear the Serpent's song and dig towards it. Foreground: heavy timber mine props and a winch on the left, a heap of spoil with a dropped pick and a guttering lantern on the right, a trodden path rutted by wheelbarrows leading in. Middle: a vast gallery whose walls are covered floor to ceiling in painted white and ochre spirals and serpent scales, patched tents and hammocks on ledges, hundreds of tiny sour yellow-green lanterns. Landmark: the Coil Pit, a huge spiral ramp dug by hand winding down into darkness, lanterns marking the turns. Background: pale salt seams and patches of purple glowing fungus where the mines meet older caves. Mood: human obsession, ramshackle and sad. No horns, trumpets or machines of any kind.
```

### `discovery_ashVeins.png`: Ash Veins (-3)

```text
[wspólny początek]

The Ash Veins: a hot, dark world of ash and basalt. Foreground: on the left a giant shed Cinderkin husk lying on its side, hollow basalt plates with a dim red glow inside; on the right black basalt spires with glowing seams at their feet; a trail of many-legged scorch marks leading in across grey ash. Middle: ash dunes cut by thin rivers of dim orange ember light, perfectly round tunnels melted into the cliffs, their rims of rippled black glass. Background: smoke-red haze, far basalt cliffs, and, very small and half-buried, the green bronze pipe of something built long ago (just a hint). Mood: something enormous passed through here and is still somewhere below.
```

### `discovery_songChannels.png`: Song Channels (-4)

```text
[wspólny początek]

The Song Channels: standing at the edge of an immense chasm cut to carry a sound upwards. Foreground: a pale grey stone ledge smoothed into long grooves, a broken carved railing on the left, a fallen carved block with a spiral on the right; the ledge ends in nothing. Middle: sheer cliffs falling away on both sides, fragments of carved stone buildings clinging to the slopes, arched bridges broken off in mid-air, giant round channel mouths ringed with serpent knots in the far wall, a few dead turquoise runes. Landmark: the Throat, a vast vertical shaft lined with tiers of galleries and stairways spiralling down into mist. Background: mist filling the depths, and very far below a faint turquoise glow and the tops of domed towers that cannot be reached. Mood: awe and vertigo; somebody built this, and they were not human.
```

### `discovery_hushedRuins.png`: Hushed Ruins (-5)

```text
[wspólny początek]

The Hushed Ruins: arriving at last in a lost city of the Hushed. Foreground: a huge fallen stone mask on the left, long narrow face with closed eyes and no mouth; on the right the base of a giant bronze horn green with verdigris; worn flagstones with inlaid bronze spirals leading in through a broken gate. Middle: terraces of tall narrow domed towers, arcades, aqueducts and bridges over a chasm, bronze pipes running everywhere, all cold and silent, condensed steam lying in still pools. Landmark: the Great Resonator, a colossal spherical pressure drum with a spiral face, towers of pipes and a fan of enormous horn mouths around it, one turquoise rune still glowing on it. Background: the city going on and on into darkness, more domes and bridges than can be counted, cold turquoise light. Mood: overwhelming, empty, dignified; the player sees only a fragment of something too big to know.
```

### `discovery_hiveCathedrals.png`: Hive Cathedrals (-6)

```text
[wspólny początek]

The Hive Cathedrals, nearest the core of the world: the main cities of the Cinderkin, seen from the last place where it is cool enough to stand. Foreground: a ledge of cooled black glass on the left with a half-melted bronze machine of the Hushed sticking out of it; on the right dripping lava spires like gothic pinnacles; heat haze drawn as wavering pixels. Middle: a lake of black glass and molten orange channels, and rising from it cathedral after cathedral of poured black lava, ribbed arches, buttresses like insect legs, great round windows of glowing orange cells, thousands of Cinderkin crawling on them as tiny ember dots. Landmark: the Queen's Nave, the tallest of them, its doorway pouring molten light. Background: far below and beyond, coils of something unimaginably vast glowing faintly in the heat, so large they read as landscape; no head anywhere. Mood: alien, hot, unapproachable; you can look but you cannot go in.
```

Pliki jak zawsze przez import (`npm run art`), stare okładki do `art/archive/<data>-covers/` (zasada z `AGENTS.md`). Format uzgodniony z ekranem wejścia (2026-12-23): 16:9, plik 1280×720, obraz na cały ekran, dolna trzecia przyciemniona pod nazwę i tekst krainy. Kraina bez okładki ma zastępczy obraz z jej kolorów.

## G. Strony kodeksu (styl notatnika da Vinci)

Szkice Piotra są stronami kodeksu i ekranami odkrycia, nie grafikami mapy (§5.1). Znalezienie strzępu notatek jest nagrodą. To nie pixel art: malowane w stylu załączonych szkiców. Pliki do `art/concept/codex/<id>.png`, jedna strona na obrazek, pionowo (3:4). Jak i gdzie gra je pokaże, ustali wątek budowy „Głębin”.

```text
One single page from an old explorer's codex, in the exact style of the attached sketches: sepia ink drawing on aged, stained, torn-edged parchment, in the manner of Leonardo da Vinci's notebooks, with construction lines, measurement scales, circles and small diagrams around the main drawing, and illegible handwritten notes in an unknown script. No readable text. Portrait page, 3:4.
```

then one of:

1. `codex_cinderkinAnatomy`: *a dissection study of a Cinderkin: the beetle from the side and from above, one plate lifted to show the glowing inner channels, a leg in detail, notes on heat.*
2. `codex_cinderTunnel`: *a cross-section through rock showing a perfectly round melted tunnel descending through strata, a tiny swarm drawn at its end, and a measured circle showing its diameter.*
3. `codex_hushedMask`: *studies of a Hushed mask from the front and in profile: closed eyes, long nose, no mouth, the inside showing small tubes like an instrument.*
4. `codex_discordantScrawl`: *a page torn from a mine ledger and filled by a Discordant cultist: frantic spirals drawn over and over, serpent scales, half-crossed-out lines of tally marks, a crude drawing of a miner with cloth round his ears digging downwards, ink blots. The hand of someone who hears something he cannot understand. No horns or machines.*
5. `codex_depthsMap`: *a cutaway of the planet as a sphere: the coils of the Great Serpent's body fill a large part of the inside, wrapped round a glowing core; no head is visible anywhere. Six layers from the surface down: a swamp, mines, ash with round tunnels, a layer cut by huge vertical shafts and chasms, a buried city of domes and horns, and deepest, nearest the core and among the coils, cathedrals of lava with glowing hives. Small icons in each layer.*
6. `codex_oneCoilTract`: *a One Coil tract: one great single coiled serpent drawn in heavy strokes at the top, below it a many-headed beast struck through with thick crossing lines, chains and hooks drawn around it, stern ruled lines of illegible text. A warning, not worship.*

---

## J. Znaczniki wydarzeń (`map_event_<rodzaj>`, 2026-12-23)

Piotr: każde losowe wydarzenie wyglądało na mapie tak samo (menhir ze spiralą), a w środku za każdym razem było coś innego. Teraz miejsce wydarzenia pokazuje **rodzaj** tego, co tam czeka (`events.json` → `markers`), a dokładne wydarzenie gra losuje dopiero na miejscu. Do czasu tych obrazków gra pokazuje zastępniki: menhir ze spiralą (`map_event`), skrzynię (`map_find`), złamaną kolumnę (`map_deco_brokenPillar`) i wylinkę Cinderkin (`map_trace_shedCarapace`).

Zasady dla wszystkich sześciu: zasady 1–3 i 7 z briefu wyżej. Każdy obrazek to **jeden mały obiekt na ziemi 16×24 jednostek** (plik 128×192, gęstość 8), stopy na dole pośrodku, przezroczyste tło. Ma być czytelny z daleka jako „tu coś jest” i różnić się od pozostałych sylwetką, nie tylko kolorem. Żadnych ludzi ani stworów, które wyglądają jak wróg do walki (to nie są spotkania). Gra sama doda wokół miękką poświatę, więc obrazek ma nie mieć własnej aury.

| Klucz | Rodzaj | Co tam bywa |
|---|---|---|
| `map_event_people` | ludzie | nowicjusze Zakonu, pielgrzymi, kultyści, mierniczy, handlarz |
| `map_event_find` | znalezisko | relikwia, skarbonka, czaszka, puste jajo, księga, sarkofag |
| `map_event_omen` | znak, głos | jęcząca skała, świece, odbicie w wodzie, dzwon, trzy nuty |
| `map_event_wild` | dzika natura | krąg grzybów, legowisko, strąki, komunia zarodników, solanka |
| `map_event_old` | coś starego | rzeźba, zimna maszyna, ostatnia nuta, szklane tropy |
| `map_event_heat` | ciepło z głębi | ciepła szczelina, Cinderkin, ciepły popiół |

### `map_event_people.png` (16×24)

```text
One small isolated map marker on the ground: signs that people are near, without showing them. A small travellers' camp: a leaning walking staff with a cloth bundle tied to it, a tin cup and a little cooking fire of three sticks with a thin curl of smoke, footprints in the mud leading away. Warm small firelight, everything else in cool cave tones. Readable as "somebody is here" from far away. Feet at the bottom middle, transparent background, 16 by 24 units.
```

### `map_event_find.png` (16×24)

```text
One small isolated map marker on the ground: something lying here worth picking up. A half-buried old satchel spilling a rolled scroll and a glint of metal, with a small mound of disturbed earth beside it and one bone sticking out. A single bright highlight on the metal catches the eye. Feet at the bottom middle, transparent background, 16 by 24 units.
```

### `map_event_omen.png` (16×24)

```text
One small isolated map marker on the ground: an omen. A short weathered standing stone with a coiled-serpent spiral carved into it, the spiral holding a faint pale-teal light, three small stones laid in a row before it and a wisp of mist round its foot. Quiet and uncanny, not a shrine and not a building. Feet at the bottom middle, transparent background, 16 by 24 units.
```

### `map_event_wild.png` (16×24)

```text
One small isolated map marker on the ground: wild life doing something strange. A small fairy ring of pale glowing mushrooms round a mossy hollow, a thin thread of spores rising from the middle, roots curling up out of the ground at the edge. Feels alive and a little psychedelic, soft violet and pale green glow. Feet at the bottom middle, transparent background, 16 by 24 units.
```

### `map_event_old.png` (16×24)

```text
One small isolated map marker on the ground: something very old that nobody can explain. A broken fragment of dark green-bronze metalwork half sunk in the rock, a curved plate with a few rivets and one small spiral engraved on it, crusted with verdigris and lime; a thin crack in the rock beside it. No faces, no masks, no runes that glow, no clear machine: it must not tell the player who made it. Feet at the bottom middle, transparent background, 16 by 24 units.
```

### `map_event_heat.png` (16×24)

```text
One small isolated map marker on the ground: heat from below. A small crack in black rock breathing out warm air, its edges glowing dull orange, a ring of ash round it and a heat shimmer drawn as two wavy pixel lines above it, one scorched pebble beside it. No creature visible. Feet at the bottom middle, transparent background, 16 by 24 units.
```
