import sharp from 'sharp';
import { expect, it } from 'vitest';
import { ruleFor } from '../scripts/artImport';
import { optionalPicture } from '../src/assets/placeholders';
import { loadGameData } from '../src/data';
import { eventArt } from '../src/ui/locationArt';

const { eventScenes, events, manifest, mapEffects } = loadGameData();

it.each([
  ['lostPatrolAsh', 'lostPatrol', 26, 30],
  ['lostPatrolChannels', 'ropedPatrol', 26, 30],
  ['lostPatrolQuarters', 'outpostNine', 30, 30],
  ['lostPatrolCity', 'measuringKnight', 26, 30],
  ['lastKnight', 'lastKnight', 26, 30],
  ['lampRefuge', 'refuge', 32, 26],
  ['oasisQuietChapel', 'refugeChapel', 32, 30],
] as const)('shows the right company at %s', async (id, name, width, height) => {
  const key = 'map_order_' + name;
  expect(events.events.find(e => e.id === id)?.mapFigure).toBe(key);
  expect(optionalPicture(key)).toBe(true);
  expect(ruleFor(key).parts[0]?.align).toBe('bottom');
  const file = 'images/' + key + '.png';
  expect(manifest.images[key]).toMatchObject({ file, width, height });
  expect(await sharp('public/' + file).metadata()).toMatchObject({ width: width * 8, height: height * 8, hasAlpha: true });
  if (['lostPatrolAsh', 'lostPatrolChannels', 'lostPatrolCity', 'oasisQuietChapel'].includes(id)) {
    expect(eventArt(id, 'ashVeins').figure).toBe(key);
  }
});

it.each(['oasisLastLamp', 'lostPatrolQuarters', 'lastKnight'])('lights the panorama at %s', async id => {
  const panorama = eventArt(id, 'ashVeins').panorama!;
  expect(eventScenes.scenes[panorama]?.length).toBeGreaterThan(0);
  expect(await sharp('public/' + manifest.images[panorama]!.file).metadata()).toMatchObject({ width: 672, height: 224 });
});

it('leaves the dead torch on the ledge unlit', () => {
  expect(mapEffects.pictures.map_order_ropedPatrol).toBeUndefined();
});
