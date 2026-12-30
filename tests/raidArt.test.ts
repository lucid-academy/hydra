import sharp from 'sharp';
import { expect, it } from 'vitest';
import { artDensity } from '../src/assets/density';
import { loadGameData } from '../src/data';

const { manifest, raidShow } = loadGameData();

async function pixels(key: string) {
  const entry = manifest.images[key]!;
  const { data, info } = await sharp('public/' + entry.file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const density = artDensity(key);
  expect(info.width, key).toBe(entry.width * (entry.frames ?? 1) * density);
  expect(info.height, key).toBe(entry.height * density);
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

// Compare the actual shipped pixels, including the offset of the wider fallen tower.
it.each([
  { place: 'village', foot: [150, 201], roof: [98, 105] },
  { place: 'mill', foot: [50, 210], roof: [129, 83] },
  { place: 'watchtower', foot: [73, 292], roof: [63, 91] },
])('registers the $place paintings at the same ground point', async ({ place, foot, roof }) => {
  const base = 'map_settlement_' + place;
  const standing = await pixels(base);
  const variants = ['damaged', 'ruin', 'drowned'];
  if (place === 'village') variants.push('emptied');
  for (const stage of variants) {
    const key = base + '_' + stage;
    const sprite = await pixels(key);
    const dx = (sprite.width - standing.width) / 2;
    const dy = sprite.height - standing.height;
    const [x, y] = stage === 'damaged' || stage === 'ruin' ? foot : roof;
    // A surviving area of stone, timber or thatch must not change in the cross-fade.
    for (let row = y!; row < y! + 4; row++) {
      const a = (row * standing.width + x!) * 4;
      const b = ((row + dy) * sprite.width + x! + dx) * 4;
      expect(standing.data[a + 3], key).toBe(255);
      expect(sprite.data.subarray(b, b + 16), key).toEqual(standing.data.subarray(a, a + 16));
    }
    if (stage === 'drowned') {
      const line = raidShow.drowned.waterlines[key]!;
      expect(line).toBeGreaterThan(0);
      expect(line).toBeLessThan(standing.height);
      const below = sprite.data.subarray((line + artDensity(key)) * sprite.width * 4);
      expect(below.some((v, i) => i % 4 === 3 && v !== 0), key).toBe(false);
    }
  }
});

it('keeps every debris, dust and running frame visible and distinct', async () => {
  for (const [key, count] of [['map_raid_debris', 6], ['map_raid_dust', 6], ['map_villager_flee', 4]] as const) {
    const sheet = await pixels(key);
    const cells = new Set<string>();
    const width = sheet.width / count;
    for (let n = 0; n < count; n++) {
      const alpha = [];
      for (let y = 0; y < sheet.height; y++) {
        for (let x = n * width; x < (n + 1) * width; x++) alpha.push(sheet.data[(y * sheet.width + x) * 4 + 3]!);
      }
      expect(alpha, key).toContain(255);
      expect(alpha, key).toContain(0);
      cells.add(alpha.join(','));
    }
    expect(cells.size, key).toBe(count);
  }
});
