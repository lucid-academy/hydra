# Prompty do interfejsu: okrągłe pieczęcie (dla Astry)

Interfejs na mapie jest okrągły jak stara pieczęć. End Turn to duża pieczęć w prawym dolnym rogu, a pozostałe przyciski leżą na łuku wokół niej, zwarcie, jak w Heroes VII. Obok rząd małych portretów głów: aktywne podświetlone, pozostałe wyszarzone.

Zmiany z 2026-12-23 po uwagach Piotra: zamiast węża pod przyciskami jest pierścień `ui_ring.png` wokół End Turn; End Turn dostał małą klepsydrę; licznik głów to grupa portretów głów (opis niżej, bez ramek). Na razie gra rysuje je w kodzie. Gdy przyjdzie obrazek pod tym samym kluczem, gra pokaże obrazek zamiast rysunku, bez zmian w kodzie.

Klimat: starożytna pieczęć z Ameryki Południowej i Mezoameryki (rzeźbiony kamień z Chavín, złoto Moche, schodkowy meander, schodkowy krzyż Inków, pierzasty wąż), ale w barwach Hydry: zielononiebieska emalia jak jadeit, stare złoto, obsydian, bladozielona poświata.

## Jak z nich korzystać

1. Nowa rozmowa w ChatGPT. Wklej **Prompt startowy v2** z `docs/ART_PROMPTS_V2.md` i dołącz zrzut ekranu z gry z obecnym paskiem (zdjęcie dołączy Claude).
2. Najpierw **arkusz stylu UI** (`ui_style_sheet.png`), potem dołączaj go do każdego kolejnego promptu.
3. Jeden prompt na wiadomość. W każdym prompcie `[stały blok stylu v2]` zamień na blok z `docs/ART_PROMPTS_V2.md`, a `[blok pieczęci]` na blok niżej.
4. Pliki z dokładnie takimi nazwami jak w nagłówkach wrzucaj do `art/raw/v2/` na gałęzi v2. Skrypt wytnie magentę i zmniejszy je do rozmiaru z tabeli.

| Plik | W grze (jednostki ekranu) | Co to jest |
|---|---|---|
| `ui_seal_goOn.png` | 30×30 | Go on: idź dalej zaznaczoną trasą |
| `ui_seal_wait.png` | 30×30 | Wait: oko tuż nad wodą |
| `ui_seal_meditate.png` | 30×30 | Meditate: zwinięty wąż, spirala |
| `ui_seal_lair.png` | 30×30 | Lair: jama w błocie z dwoma jajami |
| `ui_seal_find.png` | 30×30 | Find: trzy szyje z jednego ciała |
| `ui_seal_endTurn.png` | 58×58 | End Turn: duża pieczęć z małą klepsydrą, pod nią miejsce na napis END TURN |
| `ui_seal_menu.png` | 26×26 | Menu: trzy poziome kreski |
| `ui_seal_zoomIn.png` / `ui_seal_zoomOut.png` | 28×28 | Lupa z plusem / z minusem |
| `ui_ring.png` | 136×136 | Pierścień zwiniętego węża wokół End Turn, na którym leżą pieczęcie |

## Blok pieczęci

```text
Interface piece, not a map object: seen straight on, flat front view, no perspective, no ground and no cast shadow below it; ignore the camera angle of the style block. Look of an ancient carved seal from pre-Columbian South and Central America, made for a dark swamp-serpent cult: a round disc of polished jade-like teal enamel (#123937 to #2c6a5f) set in a rim of old hammered gold (#d9a93b with dark bronze #6b3a16 in the recesses), with a band of stepped fret meander (greca) cut into the rim like the friezes of Mitla and Chavín de Huántar; small scale-shaped notches, like serpent scales, where the rim meets the enamel. Any symbol on the seal is carved and inlaid in pale gold that glows faintly sickly green (#c6e04a) at its edges, as if lit from inside; bold, simple and readable at a tiny size, like a glyph. Gold is worn and darkened at the edges, never shiny chrome. Perfectly circular, centred, filling the canvas with a small margin of magenta.
```

## Na start: arkusz stylu UI

### `ui_style_sheet.png`

```text
[stały blok stylu v2]
[blok pieczęci]
A style sheet for the game's interface, on a 1536 by 1024 canvas: three round seals of different sizes in a row (large, medium, small), each with a different glyph (a serpent biting its tail, a spiral, an eye above water lines), plus below them a short straight section of a bronze-scaled serpent body and a strip of the stepped fret rim pattern on its own. All pieces separate, with magenta between them.
```

## Pieczęcie akcji (30×30 w grze, płótno 1024×1024)

Wspólny początek dla pięciu promptów:

```text
[stały blok stylu v2]
[blok pieczęci]
A small round button seal, on a 1024 by 1024 canvas. The glyph fills about half of the disc:
```

…i na końcu jedno z poniższych:

### `ui_seal_goOn.png`
```text
three round dots in a gently curving line leading to an arrowhead pointing right, like a path marked across a map.
```
### `ui_seal_wait.png`
```text
a serpent's eye with a vertical slit pupil, its lower half sunk below two wavy water lines: something lurking just under the surface of a swamp.
```
### `ui_seal_meditate.png`
```text
a serpent coiled into a tight spiral, its small head resting at the outer end of the coil, calm and still.
```
### `ui_seal_lair.png`
```text
a low cave arch over a hollow in the mud, with two round eggs inside, glowing faintly.
```
### `ui_seal_find.png`
```text
three serpent necks rising from one body, like a trident, each ending in a small head: the hydra seen from the front.
```

## `ui_seal_endTurn.png` (58×58 w grze, płótno 1024×1024)

```text
[stały blok stylu v2]
[blok pieczęci]
The largest seal of the interface, on a 1024 by 1024 canvas: a wide gold rim with a deep band of stepped fret meander all around, and inside it a gold serpent biting its own tail (an ouroboros) forming a ring close to the rim, its head at the top. Inside the serpent ring, in the upper half of the disc, a small hourglass of gold and jade with glowing green sand running down. The lower half of the disc, below the hourglass, stays plain dark teal enamel with nothing on it: the game writes the words END TURN there. Slightly more ornate and important than the other seals, like the great seal of a temple.
```

## Małe pieczęcie (Menu 26×26, zoom 28×28, płótno 1024×1024)

### `ui_seal_menu.png`
```text
[stały blok stylu v2]
[blok pieczęci]
A small round seal on a 1024 by 1024 canvas, the rim thinner and without the fret band; the glyph: three short horizontal bars stacked, like a carved stone tablet of a menu.
```
### `ui_seal_zoomIn.png`
```text
[stały blok stylu v2]
[blok pieczęci]
A small round seal on a 1024 by 1024 canvas, the rim thinner and without the fret band; the glyph: a round magnifying lens made of a jade ring with a short handle to the lower right, a plus sign inside the lens.
```
### `ui_seal_zoomOut.png`
```text
[stały blok stylu v2]
[blok pieczęci]
The same seal as the zoom-in one, identical in every way, except the lens holds a minus sign instead of a plus.
```

## `ui_ring.png` (136×136 w grze, płótno 1024×1024)

Gra kładzie go środkiem na End Turn. Widać głównie jego lewą górną ćwiartkę, bo reszta wychodzi poza ekran, a na nim leżą małe pieczęcie.

```text
[stały blok stylu v2]
[blok pieczęci]
A large round frame on a 1024 by 1024 canvas, for a cluster of round buttons laid around a central seal: a thick bronze-and-gold serpent coiled into a full circle, its body a ring about one eighth of the canvas wide, centred, with the stepped fret meander carved along its back. The serpent's scales are old bronze and gold (#f0c36e highlights, #9a5a24 mid, #3a1f0e shadow); its head rests on its own tail at the top right, small, eye glowing green. Wisps of pale mist (#a9b8a8) curl over the coil, and a few small glowing swamp mushrooms with pale yellow-green caps grow from it at the left. The whole middle inside the ring is flat magenta (it is a hole: the big seal sits there), and so is everything outside the ring. Seen straight on, like a carved relief; no ground.
```

## Licznik głów (zmiana z 2026-12-23, wieczór)

Piotr pokazał wzór: wszystkie 9 głów jako jedna ciasna grupa wyrastająca z jednego miejsca, bez ramek. Gra składa ją sama z portretów głów (`dialogue_<klasa>`, przezroczyste tło): miejsce, wielkość i odbicie każdej głowy są w `src/data/headPages.json` (`cluster`). Głowy, które hydra ma, są w pełnych kolorach, reszta przyćmiona (szarość + ciemniej). Kliknięcie głowy otwiera jej stronę (portret, mocne i słabe strony, umiejętności, combo, stan, nawyk) w kolorze tej głowy (`accent`).

Nowe obrazki nie są do tego potrzebne. Ramka `ui_head_frame` odpadła. Jeśli kiedyś Astra narysuje lepsze portrety głów, wystarczy podmienić pliki `dialogue_<klasa>`; wzór od Piotra leży w `art/concept/heads/hydra-heads-cluster-gemini.jpeg`.

## Reszta interfejsu w stylu pieczęci (2026-12-23, wieczór)

Piotr chciał menu, górny pasek i minimapę w stylu pieczęci Astry. Zrobione bez nowych obrazków:

- **Górny pasek**: ciemna turkusowa emalia (kod) i pod nią złoty pas z meandrem `ui_band_greca`, wycięty z arkusza stylu Astry (`art/raw/v2/ui_band_greca.png`, 10 powtórzeń wzoru, powtarza się bez szwu).
- **Menu**: panel z emalii w złotej krawędzi (kod), pod tytułem ten sam pas z meandrem, przyciski w złotych oprawach.
- **Minimapa**: okrągła, w złotej ramce Astry (dawne `ui_head_frame.png`, teraz klucz `ui_minimap_frame`, 108×108).
- **Pierścień przy End Turn** stoi teraz cały na ekranie. Grzyby i mgła są po stronie rogu ekranu, z dala od pieczęci: `art/raw/v2/ui_ring_corner.png` to kopia pierścienia Astry, z której skrypt zdjął grzyby i mgłę z lewej strony i postawił grzyby po prawej. Oryginał `ui_ring.png` leży nietknięty.

Gdy Astra wróci, warto dorobić te obrazki (każdy zaczyna się od stałego bloku stylu v2 i bloku pieczęci):

### `ui_ring.png` na nowo (136×136 w grze, płótno 1024×1024)
```text
[stały blok stylu v2]
[blok pieczęci]
The same bronze serpent ring as before, coiled into a full circle, head resting on its tail at the upper right, carved with stepped frets. Glowing yellow-green mushrooms grow ONLY on the lower right part of the coil, and a thin wisp of pale green mist curls ONLY round the lower right. The left half and the top of the ring stay clean: small round buttons will sit there. Inside and outside the ring flat magenta.
```

### `ui_menu_panel.png` (220×190 w grze, płótno 1024×896; po przyjściu trzeba go podpiąć w `GameMenu.ts`, bo menu ma kilka wysokości)
```text
[stały blok stylu v2]
[blok pieczęci]
A flat rectangular stone tablet seen straight on, its corners cut at 45 degrees: dark teal enamel face, a thick old-gold rim carved with stepped frets, a small serpent head carved at the top middle of the rim, a tiny stepped fret in each corner. The face is empty (text goes on it). Flat magenta around it.
```

### `ui_topbar.png` (640×16 w grze, płótno 2048×64, powtarzalny w poziomie)
```text
[stały blok stylu v2]
A long horizontal strip of dark teal enamel, faintly lit from above, with a thin old-gold edge along the bottom. Seamless: the left and right ends must join without a visible seam. Nothing else on it.
```

## Drzewka talentów: The Flesh i The Song (wersja 2, 2026-12-23 wieczór)

Zastępuje pierwsze prompty na tła drzewek (są w historii gita). Piotr chce, żeby oba ekrany były mistyczne i klimatyczne, z estetyką trochę z menu (pieczęć: jadeitowa emalia, stare złoto, schodkowy meander), ale wyraźnie różne:

- **The Song**: zwinięty wąż w środku, dookoła mistyczne znaki pieśni. Wielki Wąż nigdy nie pokazuje głowy (GAME_DESIGN §1), więc na obrazku jest tylko jego ciało: sploty, które giną w ciemności poza kadrem. Cztery sploty to cztery pierścienie głębokości, a wersy leżą na splotach.
- **The Flesh**: hydra. Jedno ciało na dole, trzy szyje rosną do góry, a każda szyja to jedna gałąź (Body, Hide, Maw). Formy wiszą po obu stronach szyi jak narośle. Dookoła łuski, kokony, ścięgna, coś, co rośnie i się zmienia.

Węzły i napisy gra nadal rysuje sama na wierzchu. Obrazek ma dać kształt (sploty, szyje), a miejsca na węzły i napisy zostawić spokojne. Dla Astry są dwa obrazki-ściągi z dokładnymi miejscami: `docs/guides/talents_song_layout.png` i `docs/guides/talents_flesh_layout.png` (białe kółka to węzły, żółte prostokąty to napisy gry, prawa ramka to panel z opisem). Dołącz je do promptu. Jeśli Astra narysuje coś trochę inaczej, przesunę węzły w kodzie pod obrazek; nie trzeba trafiać co do piksela.

**Kolejność:** 1) `ui_talents_song.png`, 2) `ui_talents_flesh.png`, 3) trzy węzły (`ui_talent_node_song.png`, `ui_talent_node_dissonance.png`, `ui_talent_node_flesh.png`), 4) `ui_seal_talents.png`. Każdy w osobnej wiadomości, w tej samej rozmowie, żeby trzymała styl. Do 1) i 2) dołącz arkusz stylu UI (`ui_style_sheet.png`) albo zrzut menu oraz odpowiednią ściągę.

Po przyjściu plików: dopisuję klucze do `src/assets/manifest.json`, węzły podpinam w `TalentScreen.ts` (gra je zabarwi według stanu: kupione, dostępne, zamknięte) i dopasowuję pozycje węzłów do obrazka.

| Plik | W grze (jednostki ekranu) | Płótno | Co to jest |
|---|---|---|---|
| `ui_talents_song.png` | 608×326 | 1536×824 | Tło The Song: zwinięte ciało węża, znaki pieśni dookoła |
| `ui_talents_flesh.png` | 608×326 | 1536×824 | Tło The Flesh: hydra z trzema szyjami, łuski, narośle |
| `ui_talent_node_song.png` | 16×16 | 1024×1024 | Węzeł wersu: mały złoty krążek z glifem dźwięku |
| `ui_talent_node_dissonance.png` | 18×18 | 1024×1024 | Węzeł Dissonance: pęknięty, zielonkawy znak |
| `ui_talent_node_flesh.png` | 30×26 | 1024×1024 | Węzeł formy: narośl, kokon w łuskach |
| `ui_seal_talents.png` | 20×20 | 1024×1024 | Mała pieczęć otwierająca drzewka |

Wspólny blok dla obu teł (wklej zamiast `[blok tła drzewek]`):

```text
Interface background, not a map object: seen straight on, flat front view, no perspective, no ground and no cast shadow; ignore the camera angle of the style block. A wide panel 1536 by 824 that fills the whole canvas edge to edge, with slightly rounded corners (magenta only in the four corner cut-outs). Same family as the game's seal interface: old hammered gold (#d9a93b, dark bronze #6b3a16 in recesses) and a thin stepped fret meander (greca) border round the panel, like the friezes of Mitla and Chavín de Huántar. The attached layout guide shows where the game will draw its own round nodes (white circles) and its own words (yellow boxes): keep those spots calm, dark and free of detail, and never draw circles, buttons, frames, letters, numbers or readable runes there. The framed area on the right third is a reading panel for game text: make it a plain dark recessed slab with only a faint texture. No text anywhere in the picture.
```

### 1. `ui_talents_song.png`

```text
[stały blok stylu v2]
[blok tła drzewek]
The Song: a mystical, cold, quiet picture. On a deep violet night (#0d0a18 to #1d1533) lies the body of a vast serpent seen from straight above, coiled in a flat spiral of four loose turns around a point one third of the way in from the left edge and a little below the middle (see the layout guide: the four purple rings are the four coils, the nodes sit on top of the coils). Only its body is shown, never its head: the outermost coil runs out past the bottom-left edge of the panel into darkness, and the innermost coil narrows to the tip of its tail at the centre, where a small pale glowing point marks the first note. The body is carved like an ancient relief in dark jade and obsidian scales (#123937 to #2c6a5f) with inlaid lines of pale gold, and each coil glows faintly lavender (#c9b8ff) along its back, as if the song runs through it; the glow is brightest near the centre and fades outward. Around the coils, floating in the dark, a sparse ring of mystical signs of the song: concentric sound ripples, open mouths drawn as single lines, an ear spiral, wavy lines of chant, tiny stepped glyphs like musical notation of a lost people, all in faint pale gold or lavender, half dissolved in the dark. Three of those signs, at the places of the green circles in the guide, are cracked and tinted a sickly pale green (#9fe6c0): a wrong note in the choir. Fine motes of light drift like dust in a sunbeam. On the right, on the reading slab, at most a very faint fresco of long thin figures with open mouths standing round a coil.
```

### 2. `ui_talents_flesh.png`

```text
[stały blok stylu v2]
[blok tła drzewek]
The Flesh: an organic, unsettling, warm picture, the opposite of the cold Song. A dark hydra rendered like a living anatomical relief, seen straight on: one heavy body at the bottom edge, half sunk in black swamp mud, and three long necks rising from it, one under each of the three columns of nodes in the layout guide (the red lines). Each neck climbs straight up between its pairs of nodes and ends just under the top words in a small, dim, closed-eyed serpent head bowed slightly, so the heads never cover the words. The hide is bronze-green scales (#3a2a14 to #6b5a24) splitting open in places to show wet crimson flesh (#4a1620, #8a2a3a) beneath: the body is changing. Beside each neck, at the places of the white circles, the flesh swells into soft dark pockets where the game will put its growths; keep those pockets plain and shadowed. Between and around the necks: shed scales, translucent cocoon husks, tendons stretched like roots, veins that branch from the body upward, small pale pustules and fat flecks, all dark and quiet. Grotesque and alive like the evolution chambers of an insect swarm, but never gory: no blood splashes, no open eyes, no teeth showing. Background behind the hydra: a deep maroon-black (#1a070c to #2a0b12) membrane with faint veins, like the inside of an egg.
```

### 3. Węzły

Każdy osobno, na płótnie 1024×1024 z tłem magenta. Gra przyciemni je albo rozjaśni w zależności od stanu, więc rysujemy jeden, „neutralny”, średnio jasny wariant.

#### `ui_talent_node_song.png`

```text
[stały blok stylu v2]
[blok pieczęci]
A tiny round node for a skill tree, on a 1024 by 1024 canvas, about two thirds of the canvas wide: a small disc of dark violet enamel (#1d1533) in a thin rim of old gold, with one simple glyph of sound carved in its middle (three short curved lines like a ripple from a mouth), glowing faint lavender (#c9b8ff). Must read clearly at 16 by 16 pixels: bold shapes, no fine detail.
```

#### `ui_talent_node_dissonance.png`

```text
[stały blok stylu v2]
[blok pieczęci]
A tiny node for a skill tree, on a 1024 by 1024 canvas, about two thirds of the canvas wide: a five-pointed jagged star of dark green-black stone (#0f1f18) with a thin crack running across it, its edges lit sickly pale green (#9fe6c0), like a wrong note. Same size and gold rim weight as the round song node, but clearly not round. Must read at 18 by 18 pixels.
```

#### `ui_talent_node_flesh.png`

```text
[stały blok stylu v2]
A tiny node for a skill tree, seen straight on, no ground, no cast shadow, on a 1024 by 1024 canvas, about two thirds of the canvas wide and a bit wider than tall: a swollen growth of living flesh, a soft crimson pustule (#8a2a3a) half wrapped in overlapping bronze-green scales (#6b5a24), with a wet highlight at the upper left and a faint pink glow from inside, like a cocoon about to open. Must read clearly at 30 by 26 pixels: one bold silhouette, no fine detail.
```

### 4. `ui_seal_talents.png`

```text
[stały blok stylu v2]
[blok pieczęci]
A small round button seal, on a 1024 by 1024 canvas. The glyph fills about half of the disc and joins both trees: on the left half a single scaled hydra neck rising, on the right half a curl of serpent coil with a sound ripple above it, meeting at the bottom in one shared root. Bold and simple, readable at 20 by 20 pixels (not a plain spiral: the Meditate seal has the spiral).
```

## Ikony talentów i obrazy gałęzi (2026-12-28)

Piotr: ikony wszystkich talentów są takie same, trudno je odróżnić; podobają mu się ekrany talentów z World of Warcraft, gdzie każdy talent ma własną ikonkę, a gałąź ma duży obraz. Gra ma już na to miejsce (klucze dopiszę do `src/assets/manifest.json`, gdy przyjdą pliki):

- **ikona talentu** `talent_<id>` (32×32 w grze, plik 64×64): zastępuje kokon albo krążek w węźle; gra ją przyciemnia według stanu (twoje / do wzięcia / później / zamknięte), więc rysujemy jeden jasny wariant;
- **obraz gałęzi** `talent_branch_<id>` (196×84 w grze): duży obraz na górze panelu po prawej, gdy wybierzesz talent z tej gałęzi, jak karty specjalizacji w WoW.

Dopóki obrazków nie ma, gra pokazuje to, co teraz.

**Kolejność:** 1) arkusz Body, 2) Hide, 3) Maw, 4) Stillness, 5) Hearing, 6) Voice, 7) Dissonance, potem 8) siedem obrazów gałęzi. Jedna rozmowa (żeby styl był wspólny), jeden prompt na wiadomość. Do pierwszej wiadomości dołącz `ui_talent_node_flesh.png` i `ui_talent_node_song.png` z `art/raw/v2/` jako wzór ramek. Arkusze wrzuć do `art/raw/v2/` pod nazwami z nagłówków; potnę je na pojedyncze ikony.

Wspólny blok ikon (zamiast `[blok ikon]`):

```text
A sheet of skill-tree icons for a dark fantasy game, seen straight on, flat front view, no perspective, no ground and no cast shadow; ignore the camera angle of the style block. Every icon is a separate square tile of the same size with an even margin of flat magenta between tiles and round the edge, arranged in the grid described below, in the order given (left to right, then top to bottom). Inside each frame one bold, simple subject, big and centred, readable at 32 by 32 pixels: strong silhouette, 4 to 6 tones, a rim light from the upper left. No text, no letters, no numbers. The world: a hydra from an underground swamp; the great Serpent whose song she hears is never shown with a head.
```

Ramka Flesh (wklej do arkuszy 1–3): `Each icon sits in a rounded-square frame of overlapping bronze-green scales (#3a2a14 to #6b5a24) with a thin rim of old gold; inside, wet crimson flesh (#2a0b12 to #8a2a3a) as the background, the subject in bone, pale scale-green and blood tones.`

Ramka Song (wklej do arkuszy 4–6): `Each icon is a round medallion: a rim of old hammered gold with a tiny stepped meander, an enamel of deep violet (#1d1533) inside, the subject drawn in glowing lavender (#c9b8ff) and pale gold light, like a glyph that is also a small painting.`

Ramka Dissonance (wklej do arkusza 7): `Each icon is a round medallion like the song ones but cracked: a rim of dark green stone with a thin gold edge, split by a lightning-like crack lit sickly green (#9fe6c0); inside, green-black (#0f1f18) with the subject in pale poisonous green light.`

### 1. `talent_sheet_body.png` (2 kolumny × 3 rzędy, płótno 1024×1536)

```text
[stały blok stylu v2]
[blok ikon]
[ramka Flesh]
Row 1: Long-bodied (an absurdly long scaled body looping in from one side of the frame and out of the other, more of it than seems possible); Eel-Spined (a spine rippling like an eel's through dark water).
Row 2: Root-Slither (a scaled body sliding between gnarled roots, eyes shut in concentration); Salt-Crusted Belly (a belly plated with white salt crystals, sliding like a sledge on a salt pan).
Row 3: Burrower (a clawed snout bursting through a cracked rock wall, rubble flying); Coiled Spring (a body coiled tight like a steel spring, slightly plump).
```

### 2. `talent_sheet_hide.png` (2 × 3, 1024×1536)

```text
[stały blok stylu v2]
[blok ikon]
[ramka Flesh]
Row 1: Thick Hide (thick, cracked, leathery hide like an old boot left in the rain, a broken arrow bouncing off it); Slow Blood (a single dark, heavy drop of blood that has not finished falling).
Row 2: Bog-scented (a reptile eye peering out of swamp reeds, wavy lines of smell rising); Mud-Mimic (a mound of swamp mud shaped like a crouching hydra, only two eyes showing).
Row 3: Chrysalis (a split leathery cocoon, a small hydra head peeking out, cross); Scar Tissue (a cauterised neck stump ringed with ridged, shiny scars).
```

### 3. `talent_sheet_maw.png` (2 × 3, 1024×1536)

```text
[stały blok stylu v2]
[blok ikon]
[ramka Flesh]
Row 1: Many-mouthed (a crowded bunch of small hydra heads on thin necks, all talking); Thick-necked (two short, enormously thick muscular necks, smug heads).
Row 2: Quick Regrowth (a fresh glistening head sprouting from a stump); Grafting (a mismatched head stitched onto a neck with coarse sinew stitches, looking opinionated).
Row 3: Devourer (wide-open jaws full of teeth with bones tumbling in); Adaptive Strain (one big scale with a crossbow bolt stuck in it, the scale grown thicker round the wound).
```

### 4. `talent_sheet_stillness.png` (2 × 2, 1024×1024)

```text
[stały blok stylu v2]
[blok ikon]
[ramka Song]
Row 1: Still Water (perfectly calm water with a single ring spreading); Deep Breath (a coiled body seen from above, swelling with one slow breath, breath lines rising).
Row 2: Coiled Sleep (a serpent body coiled asleep in a tight spiral, a few drifting sleepy motes of light); Bliss (a coil wrapped in a halo of soft light, as if the song were finally in tune).
```

### 5. `talent_sheet_hearing.png` (2 × 2, 1024×1024)

```text
[stały blok stylu v2]
[blok ikon]
[ramka Song]
Row 1: Ear to the Stone (a hydra head pressed sideways against a rock wall, rings of sound in the stone); Song Lines (glowing threads of light running through layers of rock).
Row 2: Seeing Sound (an eye among mushroom caps, ripples of sound visible in the air); The Hushed Measure (a carved stone tablet of stepped Hushed notation, one line of it lit as if being read).
```

### 6. `talent_sheet_voice.png` (2 × 2, 1024×1024)

```text
[stały blok stylu v2]
[blok ikon]
[ramka Song]
Row 1: Hum (a closed reptile mouth with a soft ripple of sound leaving it); Lullaby (an Order of Eternal Fire helmet lying on its side, a crescent moon above, peaceful).
Row 2: Counter-melody (two waves of sound twined together, a calm one smoothing a jagged one); The Serpent Answers (stone stairs going down into a glowing spiral of light; no serpent head).
```

### 7. `talent_sheet_dissonance.png` (3 × 1, 1536×640)

```text
[stały blok stylu v2]
[blok ikon]
[ramka Dissonance]
In one row: The Other Hum (an eye whose iris is fractured into green shards); Many Choirs (a ring of many small open mouths, all singing different notes); Open Ear (an ear grown out of pale mycelium threads).
```

### 8. Obrazy gałęzi `talent_branch_<id>.png` (196×84 w grze, płótno 1536×658, bez magenty)

Siedem obrazów, każdy w osobnej wiadomości. Wspólny początek:

```text
[stały blok stylu v2]
A wide painted banner for a skill branch, 1536 by 658, filling the whole canvas edge to edge (no magenta, no frame, no text). Dramatic, atmospheric, like the specialisation cards of a big fantasy game, but in this game's pixel-painted style and palette. The subject fills the middle; the edges fall off into darkness so the game can frame it.
```

- `talent_branch_body.png`: `The hydra's long body pouring through a winding tunnel, coils everywhere, roots and rock giving way.`
- `talent_branch_hide.png`: `The hydra half sunk in the swamp, hide scarred and crusted, crossbow bolts sticking out of it harmlessly, a split cocoon nearby.`
- `talent_branch_maw.png`: `Many hydra heads rising together out of the dark, jaws open, one fresh head still glistening.`
- `talent_branch_stillness.png`: `The hydra coiled in meditation on still black water, a soft violet spiral of light above her, everything quiet.`
- `talent_branch_hearing.png`: `The hydra with one head pressed to a cave wall, glowing threads of song running through the rock towards her.`
- `talent_branch_voice.png`: `The hydra humming in a dark cavern, rings of lavender sound spreading, Order soldiers in the distance lying down asleep.`
- `talent_branch_dissonance.png`: `A mycelium cavern glowing sickly green, threads of fungus everywhere, the hydra listening with a strained look; the light is a little wrong.`
