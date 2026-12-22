import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { artDensity, HD_DENSITY } from '../src/assets/density';
import { MAX_HD_SCALE } from '../src/scaling';
import { loadGameData } from '../src/data';

describe('map artwork', () => {
  it('keeps enough source pixels for the hero at full wheel zoom', () => {
    expect(artDensity('map_hydra')).toBeGreaterThanOrEqual(MAX_HD_SCALE * 3);
    expect(artDensity('discovery_rootTangle')).toBe(HD_DENSITY);
  });

  it('ships every map file at the resolution and frame count expected by the loader', async () => {
    for (const [key, entry] of Object.entries(loadGameData().manifest.images)) {
      if (!key.startsWith('map_') || !entry.file) continue;
      const image = await sharp('public/' + entry.file).metadata();
      const density = artDensity(key);
      expect(image.width, key).toBe(entry.width * density * (entry.frames ?? 1));
      expect(image.height, key).toBe(entry.height * density);
      expect(image.width, key).toBeLessThanOrEqual(2048);
    }
  });
});
