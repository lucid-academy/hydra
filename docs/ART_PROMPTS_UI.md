# Prompty do interfejsu: okrągłe pieczęcie (dla Astry)

Interfejs na mapie jest okrągły jak stara pieczęć: przyciski akcji, End Turn, Menu, zoom i licznik głów. Na razie gra rysuje je w kodzie. Gdy przyjdzie obrazek pod tym samym kluczem, gra pokaże obrazek zamiast rysunku, bez zmian w kodzie.

Klimat: starożytna pieczęć z Ameryki Południowej i Mezoameryki (rzeźbiony kamień z Chavín, złoto Moche, schodkowy meander, schodkowy krzyż Inków, pierzasty wąż), ale w barwach Hydry: zielononiebieska emalia jak jadeit, stare złoto, obsydian, bladozielona poświata.

## Jak z nich korzystać

1. Nowa rozmowa w ChatGPT. Wklej **Prompt startowy v2** z `docs/ART_PROMPTS_V2.md` i dołącz zrzut ekranu z gry z obecnym paskiem (zdjęcie dołączy Claude).
2. Najpierw **arkusz stylu UI** (`ui_style_sheet.png`), potem dołączaj go do każdego kolejnego promptu.
3. Jeden prompt na wiadomość. W każdym prompcie `[stały blok stylu v2]` zamień na blok z `docs/ART_PROMPTS_V2.md`, a `[blok pieczęci]` na blok niżej.
4. Pliki z dokładnie takimi nazwami jak w nagłówkach wrzucaj do `art/raw/v2/` na gałęzi v2. Skrypt wytnie magentę i zmniejszy je do rozmiaru z tabeli.

| Plik | W grze (jednostki ekranu) | Co to jest |
|---|---|---|
| `ui_seal_goOn.png` | 32×32 | Go on: idź dalej zaznaczoną trasą |
| `ui_seal_wait.png` | 32×32 | Wait: oko tuż nad wodą |
| `ui_seal_meditate.png` | 32×32 | Meditate: zwinięty wąż, spirala |
| `ui_seal_lair.png` | 32×32 | Lair: jama w błocie z dwoma jajami |
| `ui_seal_find.png` | 32×32 | Find: trzy szyje z jednego ciała |
| `ui_seal_endTurn.png` | 54×54 | End Turn: duża pieczęć, środek pusty (gra pisze tam END TURN) |
| `ui_seal_menu.png` | 26×26 | Menu: trzy poziome kreski |
| `ui_seal_zoomIn.png` / `ui_seal_zoomOut.png` | 28×28 | Lupa z plusem / z minusem |
| `ui_serpent.png` | 208×36 | Wąż, na którym wiszą pieczęcie |
| `ui_headcounter.png` | 62×62 | Tarcza licznika głów |
| `ui_headcounter_neck.png` | 8×12 | Jedna szyja z głową, w szarościach (gra ją koloruje) |
| `ui_headcounter_boss.png` | 18×18 | Mały środek licznika (gra pisze w nim liczbę głów) |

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

## Pieczęcie akcji (32×32 w grze, płótno 1024×1024)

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

## `ui_seal_endTurn.png` (54×54 w grze, płótno 1024×1024)

```text
[stały blok stylu v2]
[blok pieczęci]
The largest seal of the interface, on a 1024 by 1024 canvas: a wide gold rim with a deep band of stepped fret meander all around, and inside it a gold serpent biting its own tail (an ouroboros) forming a ring close to the rim, its head at the top. The middle of the disc, inside the serpent ring, stays plain dark teal enamel with nothing on it: the game writes the words END TURN there. Slightly more ornate and important than the other seals, like the great seal of a temple.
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

## `ui_serpent.png` (208×36 w grze, płótno 1536×264)

```text
[stały blok stylu v2]
[blok pieczęci]
A long, thin serpent body lying horizontally across a 1536 by 264 canvas, for a row of round buttons to hang on: bronze and old gold scales (#f0c36e highlights, #9a5a24 mid, #3a1f0e shadow), weaving gently up and down in a low wave, thickest at the right and tapering to a thin tail at the left. The tail curls round a small cluster of three glowing swamp mushrooms with pale yellow-green caps. At the right end a serpent head in profile facing right, jaws slightly open, a small green-glowing eye, two short horns swept back; the head may be partly hidden in the game, so keep it compact. Seen straight on, like a carved relief on a temple lintel; no ground.
```

## Licznik głów

Gra pokazuje wszystkie miejsca na głowy hydry (do 9). Szyje wychodzą z środka tarczy jak promienie. Głowy, które hydra ma, mają kolor swojej klasy, przypalone kikuty są zwęglone, a puste miejsca wyszarzone. Kolory nakłada gra, dlatego szyja musi być w szarościach.

### `ui_headcounter.png` (62×62 w grze, płótno 1024×1024)
```text
[stały blok stylu v2]
[blok pieczęci]
A round seal on a 1024 by 1024 canvas, the rim thinner and without the fret band: the face of a counter for the heads of a hydra. The enamel is darker than on the buttons (#061415 to #123937), with very faint carved lines radiating from the middle like nine spokes or nine necks, and in the very middle a small round recess. Nothing else on it: the game draws the heads and the number on top.
```
### `ui_headcounter_neck.png` (8×12 w grze, płótno 512×768)
```text
[stały blok stylu v2]
[blok pieczęci]
A single small serpent neck with its head on top, pointing straight up, on a 512 by 768 canvas: the neck rises from the bottom middle edge of the canvas, leaning very slightly, and ends in a head seen from the front with jaws a little open and two eye dots. Drawn ONLY in shades of light grey and white (from #ffffff to #8a8a8a), with black eye dots and a thin dark outline: the game tints it to each head's colour, so no other colour at all.
```
### `ui_headcounter_boss.png` (18×18 w grze, płótno 512×512)
```text
[stały blok stylu v2]
[blok pieczęci]
A tiny round boss on a 512 by 512 canvas: a near-black obsidian disc (#05090a) with a thin old gold rim, smooth and empty in the middle: the game writes the number of heads on it.
```
