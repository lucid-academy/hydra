# Prompty do grafik v2 (mocniejszy model GPT)

Druga wersja promptów, do nowego modelu obrazków w ChatGPT. Grafiki z nich trafiają najpierw tylko do podglądu v2 (https://lucid-academy.github.io/hydra/v2/), a gra pod zwykłym linkiem zostaje bez zmian, dopóki Piotr nie zdecyduje inaczej. Stare prompty są w `docs/ART_PROMPTS.md` i dalej działają.

## Co się zmienia względem v1

- **Dokładna siatka pikseli.** Słabszy model rysował „mniej więcej pixel art” i skrypt musiał zgadywać, jak go zmniejszyć, więc część szczegółów się rozmywała. Mocniejszy model umie trzymać siatkę: każdy piksel gry to kwadrat 8×8 pikseli obrazka. Wtedy zmniejszenie jest bezstratne, a obrazek w grze wygląda dokładnie tak jak w ChatGPT.
- **Więcej tonów i światła, jak w Songs of Conquest.** v1 prosił o 2–4 tony na materiał, żeby słaby model nie robił bałaganu. v2 prosi o 4–6 tonów, chłodne cienie i ciepłe światła, cień kontaktowy tam, gdzie rzecz dotyka ziemi, i jasną krawędź od światła. To daje głębię bez rozmazywania.
- **Obrazki-wzory w każdej rozmowie.** Najpierw jeden arkusz stylu (próbka materiałów), potem każdy kolejny obrazek z tym arkuszem w załączniku. To najmocniejszy sposób na jeden styl w całym zestawie.
- Nazwy plików i tło magenta `#FF00FF` zostają jak w v1, więc skrypt importu działa bez zmian.

## Jak z nich korzystać

1. Nowa rozmowa w ChatGPT (najlepiej w projekcie ChatGPT „Hydra v2”). Wklej **Prompt startowy v2** i dołącz 2–3 obrazki z gry, które Ci się najbardziej podobają.
2. Pierwszy obrazek: **arkusz stylu** (`style_sheet_v2.png`). Jeśli wyjdzie dobrze, dołączaj go do każdego następnego promptu.
3. Potem prompty z wybranego wariantu, po jednym na wiadomość.
4. Pliki wrzucaj do `art/raw/v2/` na gałęzi v2 (Claude poda link do folderu na GitHubie) albo wyślij w wątku. Po wrzuceniu podgląd v2 sam się przebuduje w kilka minut.

## Stały blok stylu v2

```text
Pixel art game asset for "Hydra", a dark fantasy roguelite about a hydra from an underground swamp, in the look of a modern hand-crafted HD pixel art strategy game (in the spirit of Songs of Conquest): rich, detailed and atmospheric, yet every pixel deliberate.
Pixel grid: strict pixel art on an exact grid. Every art pixel is a solid square block of 8 by 8 image pixels of one flat colour, aligned to the canvas, so the picture can be scaled down 8 times with no loss. No anti-aliasing, no blur, no soft gradients, no airbrush haze: shading by flat tones and ordered dithering only. No text, no signature, no frame, no border.
Colours: a cold, dark underground of near-black #05090a, deep teal #0e3b3f, swamp green #2f4a2a and sickly yellow-green bioluminescence #c6e04a; the Order of the Eternal Flame brings warm gold #d9a93b, orange #e0702a, banner red #9e2323 and fire #ffcf5c; mist is pale greenish grey #a9b8a8. Muted and dark overall, only glows and fire are bright. Four to six tones per material, shadows shifted towards cold teal, lights towards warm, a one-pixel bright rim where light catches an edge, a dark contact shadow where things meet the ground.
Camera: one angle for the whole game, a three-quarter view from above, about 45 degrees above the ground; light from the upper left.
Background: one flat, solid magenta #FF00FF everywhere around the subject, with no shadow, gradient or floor on it, unless the request below says the image is a texture that fills the whole picture.
```

## Prompt startowy v2 (pierwsza wiadomość w rozmowie)

```txt
For the rest of this conversation you are the lead pixel artist for "Hydra", my browser game. Every image you make belongs to one set: the map, places, people and creatures of a single world, shown side by side on the same screen. Keeping the set consistent matters more than anything else.

Do not draw anything for this message. Read the rules, reply only "Ready", and wait for my first prompt.

Every prompt I send starts with this fixed style block:

Pixel art game asset for "Hydra", a dark fantasy roguelite about a hydra from an underground swamp, in the look of a modern hand-crafted HD pixel art strategy game (in the spirit of Songs of Conquest): rich, detailed and atmospheric, yet every pixel deliberate.
Pixel grid: strict pixel art on an exact grid. Every art pixel is a solid square block of 8 by 8 image pixels of one flat colour, aligned to the canvas, so the picture can be scaled down 8 times with no loss. No anti-aliasing, no blur, no soft gradients, no airbrush haze: shading by flat tones and ordered dithering only. No text, no signature, no frame, no border.
Colours: a cold, dark underground of near-black #05090a, deep teal #0e3b3f, swamp green #2f4a2a and sickly yellow-green bioluminescence #c6e04a; the Order of the Eternal Flame brings warm gold #d9a93b, orange #e0702a, banner red #9e2323 and fire #ffcf5c; mist is pale greenish grey #a9b8a8. Muted and dark overall, only glows and fire are bright. Four to six tones per material, shadows shifted towards cold teal, lights towards warm, a one-pixel bright rim where light catches an edge, a dark contact shadow where things meet the ground.
Camera: one angle for the whole game, a three-quarter view from above, about 45 degrees above the ground; light from the upper left.
Background: one flat, solid magenta #FF00FF everywhere around the subject, with no shadow, gradient or floor on it, unless the request below says the image is a texture that fills the whole picture.

After the block, each prompt has a Request (what kind of image and how it is laid out), a Subject (what is in it) and a Size (how big it is in the game, in art pixels).

Rules for every image in this conversation:
1. One look for the whole set: the same 8-by-8 pixel grid, the same tones, a one-pixel dark outline around things that stand up (near-black teal, never pure black; lighter where the light hits), the same three-quarter camera, light always from the upper left.
2. Size in the prompt = size in art pixels. Make the subject that many art pixels across, so nothing important is smaller than one art pixel.
3. Dark and muted overall. Only bioluminescence, fire and the Order's gold are bright. Glows are drawn with pixels and dithering.
4. Sprites stand on flat solid magenta #FF00FF with nothing else around them: no floor, no cast shadow, no frame, no labels. Textures, walls and wide views fill the picture edge to edge, with no magenta. Never draw hexagons or a tile grid: the game cuts its own tiles.
5. Never painterly, never a 3D render, never photo-like, never cute or cartoonish. Humour lives in the game's words, not in the pictures.
6. Exactly one image per prompt. If I paste several prompts at once, draw only the first and wait for "next". Do not ask questions: when something is unclear, choose what fits the set.
7. Attached pictures are the style reference: match their pixel size, outline, shading and colours, not their subjects. The style sheet, once made, is the main reference.
8. When I send a short fix, redo the last image with only that change.
```

## Na start: arkusz stylu

### `style_sheet_v2.png`: próbka materiałów (wzór do wszystkich kolejnych)

```text
[stały blok stylu v2]

Request: a style reference sheet, not a game asset. On the flat magenta background, nine separate swatches in a 3 by 3 grid with wide magenta gaps, each swatch a small rounded block of material seen from the game's angle, about 24 by 24 art pixels, lit from the upper left.
Subject, the nine materials: 1. dark swamp water with a glowing spore; 2. wet olive mud with a pebble; 3. dark teal cave rock with a wet highlight; 4. moss with a tiny glowing mushroom; 5. old bronze hydra scales in a black net; 6. cream belly plates; 7. banner-red cloth with a gold flame; 8. steel helmet plate; 9. a burning torch flame.
Size: the whole sheet about 100 by 100 art pixels.
```

W każdym prompcie niżej `[stały blok stylu v2]` zamień na blok z sekcji wyżej (strona z przyciskiem „Kopiuj” zrobi to sama, gdy plan będzie zatwierdzony).

## Wariant A: ziemia i ściany (próba na Lair Swamp)

### `texture_ground_lairSwamp_water.png`

```text
[stały blok stylu v2]

Request: a seamless square ground texture that fills the whole picture edge to edge (no magenta, no border). Seen straight from above, completely flat: no perspective, ignore the camera angle for this one. It must tile without visible seams on all four sides.
Subject: murky still water around the hydra's lair. Very dark teal-green water (around #12393a) in four or five tones, slow pale ripples, drifting green scum and duckweed, a few faint yellow-green spore glints. Even detail over the whole square, nothing big in the middle, low contrast so creatures stay readable on top.
Size: 128 by 128 art pixels (the whole canvas).
```

### `texture_ground_lairSwamp_mud.png`

```text
[stały blok stylu v2]

Request: a seamless square ground texture that fills the whole picture edge to edge (no magenta, no border). Seen straight from above, completely flat: no perspective. It must tile without visible seams on all four sides.
Subject: soft, wet mud floor of an underground swamp. Dark olive mud (around #2c3420) with greener mossy patches (#3f5a2c), small dark puddles with a one-pixel wet highlight, pebbles with contact shadows, bits of rotten reed, an old bone fragment here and there. Even detail, nothing big in the middle, low contrast.
Size: 128 by 128 art pixels (the whole canvas).
```

### `texture_wall_lairSwamp.png`

```text
[stały blok stylu v2]

Request: a texture that fills the whole picture edge to edge (no magenta, no border), a wide landscape picture: the face of a cliff seen straight from the front, where a raised floor drops to a lower one. Top edge = mossy lip of the upper floor, bottom edge = where it meets the swamp. It must repeat seamlessly left to right, with even lighting across.
Subject: a bank of dark wet earth and stone (#3a3129, #2c3420) in layered strata, roots and hanging moss poking out, a few pale embedded stones with bright rims, a wet dark band of slime along the bottom, tiny glowing drips.
Size: 192 by 64 art pixels.
```

### `map_props_lairSwamp.png` (arkusz 8)

```text
[stały blok stylu v2]

Request: a sheet of eight separate small props on the flat magenta background, two rows of four, with wide magenta gaps: no prop may touch another. Each prop stands on its own invisible ground line, seen from the game's angle, at true sizes relative to each other. Each prop is one solid connected shape, with a small dark contact shadow drawn as part of it at its base. No floor, no hexagon, no labels.
Subject: 1. swamp reeds with two cattails (tallest); 2. mud mound with glowing slime mould (#c6e04a); 3. glowing frog spawn in a puddle; 4. half-sunk old bone; 5. swelling bubble of swamp gas; 6. pale mushrooms on thin stalks; 7. mossy rotten stump; 8. three dark pebbles (smallest).
Size: the biggest prop about 48 by 56 art pixels, the smallest 10 to 14 art pixels across.
```

## Wariant B: postacie na mapie

### `map_hydra_v2.png`

Poniższy prompt opisuje pierwszą wersję. Obecna Hydra ma trzy głowy, wspólny tułów i masywne łapy. [Aktualne źródła i prompty](../art/raw/v2/MAP.md) obejmują też złoża, budowle i powierzchnię. Polecenie `npm run art -- map_hydra` wybiera plik `map_hydra_beast.png` zgodnie z wpisem w `art/aliases.json`.

```text
[stały blok stylu v2]

Draw one centred map sprite of the swamp hydra from the attached cover. Use three long S-shaped necks, with open space between them. The middle head rises highest, facing right. The outer heads turn away from each other. Give each head a swept-back crest of black spines, a bright amber eye, open jaws and ivory fangs. Dark bronze scales, cream throat plates and strands of olive moss. The necks fill the upper two thirds, with one heavy coil at the bottom middle.
Use a bold silhouette that reads at 64 by 70 art pixels. Keep the background transparent.
```

### `map_patrol.png`

```text
[stały blok stylu v2]

Request: one game sprite, centred, on the flat magenta background, matching the attached soldier marker from the map.
Subject: a patrol of the Order of the Eternal Flame on the march: two soldiers in banner-red tabards (#9e2323) with small gold flames, steel helmets with a cold rim light, one behind the other, facing a little to the right. The front one carries a pole with a lit lantern hanging from it at the top right (warm fire #ffcf5c). No banner. Feet on the bottom edge.
Size: 52 by 60 art pixels, one clear silhouette, the lantern easy to spot.
```

## Wariant C: interfejs

Ramki, przyciski i pasek u góry w stylu oprawionej księgi. Prompty powstaną, gdy Piotr wybierze ten wariant: interfejs wymaga też zmian w kodzie (ramki rozciągane do dowolnego rozmiaru), więc to więcej pracy po stronie Claude niż po stronie GPT.
