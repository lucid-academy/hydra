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

## Drzewka talentów: The Flesh i The Song (2026-12-23)

Dwa ekrany drzewek (GAME_DESIGN.md §12.1, klawisz T albo spiralna pieczęć obok Menu). Gra rysuje je teraz w kodzie: tło, węzły i linie. Od Astry potrzebne są tylko **tła** obu stron i mała pieczęć. Węzły (bąble mięsa, gwiazdy i kółka pieśni) i napisy gra rysuje sama na wierzchu, więc tło nie może mieć napisów ani wyraźnych kształtów w miejscach węzłów.

Po przyjściu plików: dopisać klucze do `src/assets/manifest.json` (rozmiary z tabeli). `plate()` w `src/ui/metalwork.ts` pokaże wtedy obrazek zamiast rysunku z kodu, bez innych zmian.

| Plik | W grze (jednostki ekranu) | Płótno | Co to jest |
|---|---|---|---|
| `ui_talents_flesh.png` | 608×326 | 1536×824 | Tło strony The Flesh: żywe mięso z żyłami |
| `ui_talents_song.png` | 608×326 | 1536×824 | Tło strony The Song: fioletowa noc ze świecącą spiralą |
| `ui_seal_talents.png` | 20×20 | 1024×1024 | Mała pieczęć otwierająca drzewka: rozgałęzione drzewko |

Wspólny blok dla obu teł (zamiast `[blok pieczęci]`):

```text
Interface background, not a map object: seen straight on, flat, no perspective, no ground and no cast shadow; ignore the camera angle of the style block. A wide rounded-rectangle panel that fills the whole canvas edge to edge (no magenta margin inside the rounded corners except at the four corners themselves). No text, no letters, no symbols, no frame ornaments on the left two thirds, because the game draws its own nodes and words on top; keep the left two thirds calm and dark in the middle, and let detail gather at the edges and in the right third.
```

### `ui_talents_flesh.png`

```text
[stały blok stylu v2]
[wspólny blok tła drzewek]
Raw living flesh seen up close, like the inside of a great serpent-beast in a dark swamp: deep wet crimson and maroon meat (#2a0b12 to #4a1620) with darker veins (#5a1a28) branching up from the bottom edge like roots, fine pores and flecks of pale fat, a slick wet sheen from the upper left. Three thicker sinews rise from the bottom edge at about one sixth, one half and five sixths of the left two thirds of the panel, fading out before the top. A thin rim of dark scaly hide (bronze-green, #3a2a14) along the panel's edge. Grotesque and organic, like the evolution chambers of an insect-swarm, but dark and quiet, not gory: no blood splashes, no eyes, no teeth.
```

### `ui_talents_song.png`

```text
[stały blok stylu v2]
[wspólny blok tła drzewek]
A deep violet night (#0d0a18) with a faint glowing coil of sound in it: a thin Archimedean spiral of pale lavender light (#c9b8ff), three and a bit turns, wound around a point one third of the way in from the left edge and a little below the middle. The spiral glows softly, like breath on cold glass, brightest at its centre. Tiny motes of pale light drift in the dark like dust in a sunbeam. In the far right third, very faint carvings of the Hushed: long thin figures with open mouths standing round a coiled shape, almost invisible, like a fresco in the dark. Mystical, calm, cold; no bright colours other than the lavender glow.
```

### `ui_seal_talents.png`

```text
[stały blok stylu v2]
[blok pieczęci]
A small round button seal, on a 1024 by 1024 canvas. The glyph fills about half of the disc: a small branching tree of three stems rising from one trunk, each ending in a round bud, half plant and half vein (not a spiral: the Meditate seal has the spiral).
```
