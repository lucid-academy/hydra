# AGENTS.md: rules for every AI agent working on Hydra

Codex (GPT Astra) reads this file automatically. Claude reads `CLAUDE.md`; the rules there apply to you too, especially the parts on architecture, art (`art/raw/` originals are never edited) and secrets. This file adds what you need to know about the world.

## Read before you draw or write anything

1. `GAME_DESIGN.md` §1 "Świat" (the world and its peoples), §5.1 "Poziomy głębokości" (the six depth levels), §13 (visual style) and §14 (humour). The document is in Polish; it is the source of truth. If a prompt, brief or picture you are given contradicts it, the document wins: follow the document and say what you changed.
2. The prompt file for the job (for example `docs/ART_PROMPTS_DEPTHS.md`). A prompt describes a picture; it does not change the lore.
3. Piotr's reference sketches in `art/concept/codex/`.

## World rules that are easy to get wrong

These are Piotr's decisions. Check every picture and every line of text against them before you commit.

- **The Great Serpent** sleeps coiled round the core of the planet. Its body fills a large part of the planet. **Its head is never shown**, not even in codex drawings.
- **The Discordant** (cultists: miners, grave-diggers, people with a predisposition) **hear** the Serpent's song and scraps of its thoughts. They do not understand them; they only know it is the Serpent, and it drives them mad. They know nothing about the power of the voice or how to steer it, so **they do not use horns, trumpets or sound machines, and they do not build cities**. Their things are what poor, obsessed miners would have: picks, timber, rope, chains, candles, lanterns, chalk and paint, scars, serpent-scale patterns on cloth and skin.
- **The hydra is no god to the cultists.** For most of them it is an abomination of the Great Serpent. Only a few, the Ninefold, believe it is a manifestation of the Serpent and are well disposed to it: some of them fear it, some want to worship it (an overzealous Ninefold camp may kneel and bring offerings). Nobody outside the Ninefold worships the hydra. Some cultists dress like serpents without knowing why. The Wakers worship the Serpent itself and want to wake it. The One Coil hunt the hydra because "there is only one serpent".
- **The Hushed** are a separate, vanished race, not cultists. They built the cities and the sound-and-steam machines (horns, pipes, pressure drums), and they were the ones who dealt with the voice. They are only ever hinted at: engravings, ruins, masks with closed eyes and no mouth. Never show one clearly.
- **The Cinderkin** are insects of hot rock that eat heat. Heat is life to them, so their main cities (hives, cathedrals of cooled lava) lie closest to the planet's core.
- **Six levels, from the core upward:** the core (wrapped in the Serpent's body), Cinderkin hives (-6), Hushed cities (-5), the song channels (-4: huge shafts, cliffs, fragments of Hushed buildings on slopes, something vast glimpsed far below with no way down), traces of the Hushed and single Cinderkin (-3), the cultists' mines (-2), the hydra's swamp (-1). The cities are a distant endgame: the player earns them slowly, and only ever sees a fragment (the Hushed cities are destroyed, the hives too hot and dangerous).
- **The song had to get out**, so canyons, rifts, cliffs and empty caverns cut through every level, mostly as scenery; on the upper levels they are the mouths of the song channels.
- **The Order of the Eternal Flame** grows weaker with depth (`GAME_DESIGN.md` §5.1).

## Physical sense (Piotr, 2026-12-29)

A picture can look good and still be wrong. Before drawing, answer: what is this thing for, who put it here, what would really happen in this moment.
- **Every object has a purpose.** No rows or piles of identical objects as decoration (forty tuning forks on a bench). One tool in use tells more than a shop display.
- **Cause and effect hold.** An arrow that bounces off scales draws no blood. Fire lights and warms, water reflects, dust falls down, steam comes from heat.
- **Few people, no mouth motifs.** The game has few humans. No rings or walls of human mouths and teeth as ornament. The Hushed masks have no mouth at all.
- **Anatomy is real.** Snakes and the hydra have no outer ears. Cinderkin are insects of rock. Nothing gets wings, horns or frills it does not have.
- **No rails, sleepers or rail tracks anywhere, wood or iron.** Miners use wooden wheelbarrows, sledges, hand carts on plank walkways, baskets on ropes, windlasses and ladders.
- **Ground, rock and wall textures hold only material (mud, stone, salt, water, cracks, pebbles), never tools, planks, bones or other objects.** Put objects in props and patches, which the game places one by one.
- **Hydra eggs are pale cream-white**, including their light and reflections.
- **Hushed devices obey acoustics (Piotr, 2026-12-30).** Every Hushed machine or building catches, carries, amplifies, shows or records sound by a principle that really works: horns, concave mirrors, pipes and speaking tubes, tuned resonator jars, heat-driven singing tubes, vibrating plates with sand, whispering vaults, wind-strung harps, spiral grooves cut by a stylus. Shapes may be strange and serpentine, scale and light may be a little magical, but how the thing works must be believable at a glance, never just pretty.

## The hydra's body

ONE heavy, low body (a swamp crocodile crossed with a toad) on four short clawed legs, a thick tail, and from its shoulders several long serpent necks with python-like heads: flat skull, small amber eyes, no horns, no ears, no frills, no wings, only a short ragged crest of spines. Scales of old olive bronze in a black net, cream belly plates, moss. **Not a dragon, not several snakes**: the necks always join one visible body. Prompt block: `docs/ART_PROMPTS_SCENES.md`.

## Phaser 4 skills

The official Phaser agent skills for the Phaser version in `package.json` are in `.agents/skills/` (a link to `.claude/skills/`). Load the matching skill before you write scene, camera, filter, texture or tween code: models often mix Phaser 3 and 4 APIs. After a Phaser upgrade, run `npm run skills`.

## Art workflow

- Never delete or overwrite a picture that is already in the repository. Before you replace one, move the old file (raw source, concept and `public/` copy) to `art/archive/<date>-<reason>/` and keep it there.
- Each picture goes through a manifest key (`src/assets/manifest.json`) and the importer (`npm run art`). Sizes and densities: `docs/ASSETS.md`, `src/assets/density.ts`.
- Animated light, heat, steam and song over the depth scenery: positions go in `src/data/mapEffects.json` (pixels of the shipped PNG, per strip frame), never as numbers in `src/scenes/depthMotion.ts`. The code only says how an effect looks.
- Before you open a pull request, look at your own screenshots and check them against the world rules above, not only against the prompt.
