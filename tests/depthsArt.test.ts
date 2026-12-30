import sharp from 'sharp';
import { expect, it } from 'vitest';
import { artDensity } from '../src/assets/density';
import { loadGameData } from '../src/data';

const { manifest, biomes, depths } = loadGameData();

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

it.each(['cultMines', 'ashVeins', 'songChannels', 'hushedRuins', 'hiveCathedrals'])('has complete scenery and a discovery vista for %s', async id => {
  const biome = biomes.biomes[id]!;
  for (const kind of Object.keys(biome.ground)) await check(`texture_ground_${id}_${kind}`, 96, 67);
  await check('texture_rock_' + id, 96, 67);
  await check('texture_wall_' + id, 96, 32);
  await check('map_props_' + id, 24, 28, 8);
  await check('map_patches_' + id, 40, 20, 6);
  expect(new Set(biome.scenery?.clumps).size).toBe(['songChannels', 'hushedRuins'].includes(id) ? 6 : 3);
  for (const clump of biome.scenery!.clumps) await check(`map_clump_${id}_${clump}`, 64, 56);
  await check('map_landmark_' + id, 88, 96);
  await check('discovery_' + id, 640, 360);
});

it('gives every plan of the Hushed City a street kit and buildings at the right density', async () => {
  const city = depths.levels.find(l => l.city)?.city!;
  expect(city.versions.map(v => v.id)).toEqual(['spokes', 'canals', 'longStreets']);
  const classes = city.buildings;
  expect(classes.filter(c => c.far).flatMap(c => c.images).sort()).toEqual([
    'map_clump_hushedCity_amphitheatre', 'map_clump_hushedCity_organHall', 'map_landmark_hushedCity',
  ]);
  const keys = new Set(classes.flatMap(c => c.images));
  expect(keys.size).toBe(25);
  const ruins = [...keys].filter(k => k.endsWith('Ruin'));
  expect(ruins).toHaveLength(8);
  for (const ruin of ruins) {
    const intact = ruin.slice(0, -'Ruin'.length);
    expect(classes.some(c => !c.far && c.images.includes(intact) && c.images.includes(ruin)), ruin).toBe(true);
  }
  for (const key of keys) {
    if (key === 'map_landmark_hushedCity') await check(key, 88, 96);
    else await check(key, 64, 56);
  }
  for (const terrain of Object.keys(biomes.cityBiome.ground)) await check('texture_ground_hushedCity_' + terrain, 96, 67);
  await check('texture_rock_hushedCity', 96, 67);
  await check('texture_wall_hushedCity', 96, 32);
  await check('map_props_hushedCity', 24, 28, 8);
  await check('map_patches_hushedCity', 40, 20, 6);
  await check('discovery_hushedCity', 640, 360);
});

it('provides six event markers and the mouths of the channels', async () => {
  for (const id of ['people', 'find', 'omen', 'wild', 'old', 'heat']) await check('map_event_' + id, 16, 24);
  for (const id of ['rift', 'canyon']) await check('map_clump_' + id + '_upper', 64, 56);
  await check('map_place_songMouth', 36, 36);
  await check('map_place_overlook', 40, 32);
  await check('map_place_humStone', 24, 28);
});

it('provides the Discordant and Cinderkin on the map and in battle', async () => {
  await check('map_cultists_wakers', 24, 32);
  await check('map_place_wakersPit', 40, 40);
  await check('map_cultists', 26, 24);
  await check('map_cinderkin', 28, 16);
  await check('map_cinder_shaft', 30, 22);
  await check('battle_enemy_discordantBrother', 26, 38);
  await check('battle_enemy_oneCoilZealot', 26, 38);
  await check('battle_enemy_cinderMite', 20, 16);
  await check('battle_enemy_cinderDrone', 48, 26);
});

it('provides both directions and both states of the shaft in matching boxes', async () => {
  for (const direction of ['down', 'up']) await check('map_stairs_' + direction, 32, 36);
  for (const suffix of ['', '_cold']) await check('map_passage_cinderShaft' + suffix, 40, 32);
});

it('ships the dialogue portraits and codex pages at panel resolution', async () => {
  for (const id of ['waker', 'ninefold', 'oneCoil', 'cinderkinQueen']) await check('dialogue_' + id, 192, 220);
  for (const id of ['cinderkinAnatomy', 'cinderTunnel', 'hushedMask', 'discordantScrawl', 'depthsMap', 'oneCoilTract', 'ninefoldProphecy']) {
    await check('codex_' + id, 384, 512);
  }
});
