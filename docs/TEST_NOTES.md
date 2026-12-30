# Test panel and Piotr's notes

The test panel (`src/ui/TestPanel.ts`, asked for by Piotr 2026-12-30) opens on the map from the menu's
**Test panel** button or with **F2**. `balance.json` → `testTools.panel: false` hides it for a real release.

Pages:
- **Run**: moves without a limit (`testTools.unlimitedMoves` points, refilled after every move), quiet heads and quiet
  Serpent (their dialogues pass as if read, with no answer picked; Old Mother Toad, mothers and the Grand Master always
  speak), go to level 0 … lowest, add 10 Muck / Moisture / Bones / Resonance, the Fraying down / empty / up, heal,
  reveal map (no fog of war: the whole map in sight, with whoever is there, until turned off), calm the Order (Alert to its lowest). The switches stay on in the browser between visits
  (`save/testSettings.ts`).
- **Heads**: tap a head to cut it off (the last one stays), grow a head of any class (up to the head limit).
- **Map**: show biomes (every hex of the level coloured by its biome, known or not; rock fainter) with each biome's
  share of the level (the rock outside the world not counted) and its share of the walkable hexes; reveal map too.
- **Notes**: *Mark a spot*, then drag over (or tap) a part of the screen and write a note. *Send to Claude* shares
  (on a phone) or downloads one file `hydra-notes-YYYY-MM-DD-HHMM.json`. Notes wait in the browser until sent or cleared.

The commands are in `src/sim/turn/testTools.ts` (tested in `tests/testTools.test.ts`).

## Reading a notes file

Piotr puts the file in the chat; it lands in `/mnt/project-files/uploads/hearth/`. It is JSON:

```
{ "game": "hydra", "kind": "testNotes", "format": 1, "made": "<ISO time>", "notes": [ ... ] }
```

Each note:
- `text`: his words. `at`: when. `build`: `v2` (the preview) or `main`.
- `seed`, `generation`, `turn`, `level` (0 = surface, -1 = the lair's level, …), `hydraAt` (axial q, r).
- `marked`: the marked part in screen units (640 × 360).
- `spot`: what lies under the middle of the marked part on the map: `hex`, `known` (visible / remembered / unknown),
  `biome`, `terrain`, `object` (the map object as the sim has it) and `objectPicture`; `pictures`: every manifest
  picture drawn in the marked part, with the frame of a sheet after `#` (e.g. `map_props_lairSwamp#6`).
- `picture`: the marked part as a JPEG data URL; `screen`: the whole screen, smaller, with the part framed in pink.

To look at the pictures, decode the data URLs to files, e.g.:

```
python3 -c "import json,base64,sys; f=json.load(open(sys.argv[1]))
for i,n in enumerate(f['notes']):
  for k in ('picture','screen'):
    if n.get(k): open(f'/tmp/note{i}-{k}.jpg','wb').write(base64.b64decode(n[k].split(',')[1]))
  print(i, n['text'], n['level'], n['spot'] and n['spot'].get('pictures'))" FILE
```
