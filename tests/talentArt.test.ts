import sharp from 'sharp';
import { expect, it } from 'vitest';
import { artDensity } from '../src/assets/density';
import { loadGameData } from '../src/data';
import aliases from '../art/aliases.json';

const { manifest: { images }, talents } = loadGameData();
const branches = [
  ...talents.flesh.branches.map(b => ({ id: b.id, ids: b.tiers.flat() })),
  ...talents.song.strands.map(b => ({ id: b.id, ids: b.verses.map(v => v.id) })),
  { id: 'dissonance', ids: talents.song.dissonance.verses.map(v => v.id) },
];

it.each(branches)('ships an opaque banner and a complete icon sheet for $id', async ({ id, ids }) => {
  const rows = (aliases as Record<string, unknown>)[`talent_sheet_${id}`] as string[][];
  expect(rows.flat()).toEqual(ids.map(key => `talent_${key}`));
  expect(rows.every(row => row.length === rows[0]!.length)).toBe(true);
  const key = `talent_branch_${id}`;
  expect(images[key]).toMatchObject({ file: 'images/' + key + '.png', width: 196, height: 84 });
  const banner = sharp('public/' + images[key]!.file);
  expect(await banner.metadata()).toMatchObject({ width: 392, height: 168 });
  expect((await banner.stats()).isOpaque).toBe(true);
});

it.each([
  ['ui_talents_flesh', 608, 326],
  ['ui_talents_song', 608, 326],
  ['ui_talent_node_song', 16, 16],
  ['ui_talent_node_flesh', 30, 26],
  ['ui_talent_node_dissonance', 18, 18],
  ['ui_seal_talents', 20, 20],
  ...branches.flatMap(b => b.ids.map(id => [`talent_${id}`, 32, 32] as const)),
] as const)('loads %s at the size of its sockets with transparent corners', async (key, width, height) => {
  const entry = images[key]!;
  expect(entry).toMatchObject({ file: 'images/' + key + '.png', width, height });
  const { data, info } = await sharp('public/' + entry.file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const w = width * artDensity(key), h = height * artDensity(key);
  expect([info.width, info.height]).toEqual([w, h]);
  const alpha = (x: number, y: number) => data[(y * w + x) * 4 + 3];
  for (const x of [0, w - 1]) for (const y of [0, h - 1]) expect(alpha(x, y)).toBe(0);
  expect(alpha(w / 2, h / 2)).toBe(255);
  let magenta = 0, holes = 0;
  const inset = key.startsWith('talent_') ? 12 : 30;
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    if (data[p + 3] && data[p]! > 200 && data[p + 2]! > 200 && data[p + 1]! < 50) magenta++;
    // The gilded edge may have cutouts, the reading slab and the relief may not.
    if (!data[p + 3] && i % w > inset && i % w < w - inset && i >= inset * w && i < (h - inset) * w) holes++;
  }
  expect(magenta).toBe(0);
  if (key.startsWith('ui_talents_') || key.startsWith('talent_')) expect(holes).toBe(0);
});
