import sharp from 'sharp';
import { expect, it } from 'vitest';
import { artDensity } from '../src/assets/density';
import { loadGameData } from '../src/data';

const { manifest, biomes } = loadGameData();

async function check(key: string, width: number, height: number, frames = 1) {
  const entry = manifest.images[key];
  expect(entry?.file, key).toBeTruthy();
  expect([entry!.width, entry!.height, entry!.frames ?? 1], key).toEqual([width, height, frames]);
  const image = sharp('public/' + entry!.file);
  const density = artDensity(key);
  const { data, info } = await image.ensureAlpha().extractChannel('alpha').raw().toBuffer({ resolveWithObject: true });
  const w = width * density;
  expect([info.width, info.height], key).toEqual([w * frames, height * density]);
  if (/^(texture|discovery)_/.test(key)) {
    expect(data.every((a: number) => a === 255), key).toBe(true);
  } else if (!key.startsWith('codex_')) {
    for (let frame = 0; frame < frames; frame++) {
      let opaque = 0;
      for (let y = 0; y < info.height; y++) {
        const start = y * info.width + frame * w;
        for (let i = start; i < start + w; i++) if (data[i]! >= 128) opaque++;
      }
      expect(opaque, key + ' frame ' + frame).toBeGreaterThan(0);
      expect(opaque, key + ' frame ' + frame).toBeLessThan(w * info.height);
    }
  }
}

it.each(['cultMines', 'ashVeins', 'hiveCathedrals', 'hushedRuins'])('has complete scenery and a discovery vista for %s', async id => {
  const biome = biomes.biomes[id]!;
  for (const kind of Object.keys(biome.ground)) await check(`texture_ground_${id}_${kind}`, 96, 67);
  await check('texture_rock_' + id, 96, 67);
  await check('texture_wall_' + id, 96, 32);
  await check('map_props_' + id, 24, 28, 8);
  await check('map_patches_' + id, 40, 20, 6);
  expect(new Set(biome.scenery?.clumps).size).toBe(3);
  for (const clump of biome.scenery!.clumps) await check(`map_clump_${id}_${clump}`, 64, 56);
  await check('map_landmark_' + id, 88, 96);
  await check('discovery_' + id, 640, 240);
});

it('provides both directions and both states of the shaft in matching boxes', async () => {
  for (const direction of ['down', 'up']) await check('map_stairs_' + direction, 32, 36);
  for (const suffix of ['', '_cold']) await check('map_passage_cinderShaft' + suffix, 40, 32);
});

it('ships the dialogue portraits and codex pages at panel resolution', async () => {
  for (const id of ['waker', 'ninefold', 'oneCoil', 'cinderkinQueen']) await check('dialogue_' + id, 192, 220);
  for (const id of ['cinderkinAnatomy', 'cinderTunnel', 'hushedMask', 'listeningEngine', 'depthsMap', 'ninefoldProphecy']) {
    await check('codex_' + id, 384, 512);
  }
});
