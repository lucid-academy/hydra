# Prompty dla Astry: sceny miejsc, śmierć pokolenia i poprawki „fizycznego sensu”

**Dla Piotra:** wystarczy dać Astrze link do tego pliku. Paczka 4 to poprawki obrazków, które wyglądają dobrze, ale nie mają sensu. Paczka 5 to nowe kadry w stylu „Hushed Footnote”: miejsca na mapie, ważne wydarzenia głębin i ekran śmierci pokolenia. Najpierw paczka 4, potem 5.

**Stan na 2026-12-29:** paczki 4 i 5 są w v2 (PR 106 i 107). Gra już pokazuje każdy kadr `event_<id>` jako scenę na cały ekran z żywym światłem (`src/data/eventScenes.json`) i odkłada go do Księgi miejsc, więc każdy nowy obraz od razu tam trafi.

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

## Po każdej paczce (dla Piotra)

Zajrzyj do PR-a: Astra wypisze przy każdym obrazku „po co to jest i co by się naprawdę stało”. Jeśli coś dalej nie ma sensu, napisz który klucz, a dopiszę go do tabeli.
