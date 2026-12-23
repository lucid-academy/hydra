# Prompty do interfejsu: okrągłe pieczęcie (dla Astry)

Interfejs na mapie jest okrągły jak stara pieczęć. End Turn to duża pieczęć w prawym dolnym rogu, a pozostałe przyciski leżą na łuku wokół niej, zwarcie, jak w Heroes VII. Obok rząd małych portretów głów: aktywne podświetlone, pozostałe wyszarzone.

Zmiany z 2026-12-23 po uwagach Piotra: zamiast węża pod przyciskami jest pierścień `ui_ring.png` wokół End Turn; End Turn dostał małą klepsydrę; licznik głów to teraz małe portrety (z obecnych portretów głów) w ramce `ui_head_frame.png`, a szyja, tarcza i środek licznika odpadły. Na razie gra rysuje je w kodzie. Gdy przyjdzie obrazek pod tym samym kluczem, gra pokaże obrazek zamiast rysunku, bez zmian w kodzie.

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
| `ui_seal_endTurn.png` | 54×54 | End Turn: duża pieczęć z małą klepsydrą, pod nią miejsce na napis END TURN |
| `ui_seal_menu.png` | 26×26 | Menu: trzy poziome kreski |
| `ui_seal_zoomIn.png` / `ui_seal_zoomOut.png` | 28×28 | Lupa z plusem / z minusem |
| `ui_ring.png` | 136×136 | Pierścień zwiniętego węża wokół End Turn, na którym leżą pieczęcie |
| `ui_head_frame.png` | 22×22 | Mała złota ramka portretu głowy (środek pusty) |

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

## Licznik głów

Gra pokazuje wszystkie miejsca na głowy hydry (do 9) jako rząd małych okrągłych portretów, ciasno obok siebie. Portrety bierze z obecnych portretów głów (`portraits/<klasa>.png`), więc nowe obrazki nie są konieczne. Głowy, które hydra ma, są w kolorze i podświetlone, kikuty przyciemnione na czerwono, puste miejsca szare. Kliknięcie głowy pokazuje jej imię, klasę, poziom i HP.

### `ui_head_frame.png` (22×22 w grze, płótno 512×512)
```text
[stały blok stylu v2]
[blok pieczęci]
A small round cameo frame on a 512 by 512 canvas: a ring of old gold about one tenth of the canvas wide, with tiny stepped frets and a small serpent-scale notch at the top. The whole inside of the ring is flat magenta (a hole: a portrait shows through it), and so is everything outside.
```

### Opcjonalnie później: `ui_head_<klasa>.png` (18×18 w grze, płótno 512×512)

Jeśli portrety okażą się za drobne w tak małym kółku, Astra może narysować osobne małe głowy, po jednej na klasę (biter, acidSpitter, mistBreather, screamer, glutton, spare, strangler, tender, lantern), na podstawie portretu tej klasy dołączonego do promptu:

```text
[stały blok stylu v2]
[blok pieczęci]
A tiny round icon on a 512 by 512 canvas: the head of the attached hydra head portrait, seen from the front and a little from the side, filling a circle, bold and readable at a very small size, its signature features exaggerated; dark teal enamel behind it inside the circle, magenta outside the circle.
```
