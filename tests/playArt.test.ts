import sharp from 'sharp';
import { expect, it } from 'vitest';
import { artDensity } from '../src/assets/density';
import { loadGameData } from '../src/data';
import { ruleFor } from '../scripts/artImport';

const { images } = loadGameData().manifest;
const archive = 'art/archive/2026-12-29-play/';
const seals = ['order', 'wakers', 'ninefold', 'oneCoil', 'discordant', 'hushed', 'cinderkin'];

it.each([
  'map_mist_source_oxbowPond', 'map_mist_source_millDam', 'map_mist_source_oldWell',
  'map_mist_source_sunkenMeadow', 'map_mist_source_woodlandSpring',
  'map_bog', 'map_fungal_chimney', 'map_spore_bed', 'map_bellows',
])('grounds %s on its original baseline', async key => {
  const { data, width, height } = await pixels(key);
  expect(ruleFor(key).parts[0]?.align).toBe('bottom');
  expect(data.subarray((height - 2) * width * 4).some((v: number, i: number) => i % 4 === 3 && v > 0)).toBe(true);
  expect(data[3]).toBe(0);
});

async function pixels(key: string, root = '') {
  const entry = images[key]!;
  expect(entry.file, key).toBe(`images/${key}.png`);
  const { data, info } = await sharp(root + 'public/' + entry.file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const width = entry.width * artDensity(key);
  const height = entry.height * artDensity(key);
  const frames = entry.frames ?? 1;
  expect(info, key).toMatchObject({ width: width * frames, height, channels: 4 });
  return { data, width, height, frames };
}

it.each(seals)('cuts out the %s faction seal with a solid disc and a contrasting emblem', async id => {
  const key = 'codex_seal_' + id;
  const { data, width, height } = await pixels(key);
  expect(images[key]).toMatchObject({ width: 48, height: 48 });
  expect([width, height]).toEqual([96, 96]);
  let low = 255, high = 0, magenta = 0, holes = 0;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!, a = data[i + 3]!;
      if (a && r > 200 && g < 50 && b > 200) magenta++;
      // Check the emblem itself, without the bronze rim.
      if (Math.hypot(x - 47.5, y - 47.5) < 28) {
        const light = (r + 2 * g + b) / 4;
        if (a !== 255) holes++;
        low = Math.min(low, light);
        high = Math.max(high, light);
      }
    }
  }
  for (const x of [0, width - 1]) for (const y of [0, height - 1]) expect(data[(y * width + x) * 4 + 3]).toBe(0);
  expect(holes).toBe(0);
  expect(magenta).toBe(0);
  expect(high - low).toBeGreaterThan(50);
});

it.each([
  ['texture_mist_surface', 96, 67],
  ['map_mist_edge', 48, 24],
] as const)('preserves varying translucent coverage in %s', async (key, width, height) => {
  const image = await pixels(key);
  expect(images[key]).toMatchObject({ width, height });
  expect([image.width, image.height]).toEqual([width * 2, height * 2]);
  const levels = new Set<number>();
  let translucent = 0;
  for (let i = 3; i < image.data.length; i += 4) {
    const alpha = image.data[i]!;
    if (alpha > 0 && alpha < 255) {
      levels.add(alpha);
      translucent++;
    }
  }
  // A solid sprite with antialiased edges alone is not a translucent bank of mist.
  expect(translucent).toBeGreaterThan(image.width * image.height * 0.1);
  expect(levels.size).toBeGreaterThan(8);
});

it.each([
  { key: 'map_props_cultMines', frames: 8, changed: [3] },
  { key: 'map_patches_cultMines', frames: 6, changed: [1, 2] },
  { key: 'map_patches_saltMines', frames: 6, changed: [3] },
])('changes only the rail frames in $key', async ({ key, frames, changed }) => {
  const before = await pixels(key, archive);
  const { data, width, height } = await pixels(key);
  expect(before.frames).toBe(frames);
  const differences: number[] = [];
  for (let frame = 0; frame < frames; frame++) {
    for (let y = 0; y < height; y++) {
      const start = (y * frames + frame) * width * 4;
      const end = start + width * 4;
      if (!data.subarray(start, end).equals(before.data.subarray(start, end))) {
        differences.push(frame + 1);
        break;
      }
    }
  }
  expect(differences).toEqual(changed);
});

it.each([
  'event_coldMachine', 'scene_generationEnd', 'scene_generationEnd_castle',
  'map_threshold_oldWorkings_open', 'map_clump_cultMines_headframe', 'discovery_cultMines',
  'texture_ground_cultMines_mud', 'texture_ground_cultMines_water', 'texture_ground_cultMines_salt',
  'texture_ground_saltMines_mud', 'texture_ground_hushedRuins_mud', 'texture_ground_hushedRuins_salt',
  'texture_ground_cathedral_ground', 'texture_wall_cultMines', 'texture_wall_oldCrypts',
  'texture_wall_fungalDeeps', 'texture_wall_hushedRuins', 'texture_wall_songChannels',
])('replaces %s in its original box and keeps the previous image', async key => {
  const before = await pixels(key, archive);
  const after = await pixels(key);
  expect(after.data.equals(before.data)).toBe(false);
  if (key.startsWith('texture_')) {
    expect(after.data.every((byte: number, i: number) => i % 4 !== 3 || byte === 255)).toBe(true);
  }
});
