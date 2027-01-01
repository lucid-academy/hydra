import sharp from 'sharp';
import { expect, it } from 'vitest';
import { ruleFor } from '../scripts/artImport';
import { artDensity } from '../src/assets/density';
import { optionalPicture } from '../src/assets/placeholders';
import { loadGameData } from '../src/data';
import { eventArt } from '../src/ui/locationArt';

const { eventScenes, events, manifest, mapEffects, quests } = loadGameData();

it.each([
  ['ninthNeck', 'overzealousCamp', 'map_quest_precentor'],
  ['wayDown', 'overzealousCamp', 'map_quest_precentor'],
  ['swampTithe', 'titheAssessment', 'map_quest_osgar'],
  ['lastLamp', 'oasisLastLamp', 'map_quest_hild'],
  ['lettersBelow', 'lettersLedge', 'map_quest_ledgeBrother'],
  ['otherMirror', 'mirrorFirst', 'map_clump_hushedCity_listeningMirror'],
  ['silentSong', 'hushedCarving', 'map_event_old'],
  ['survey', 'surveyors', 'map_quest_surveyors'],
  ['toadsShelf', null, 'map_quest_toad'],
] as const)('shows the giver of %s in the journal and at their site', (chain, site, key) => {
  expect(quests.chains.find(c => c.id === chain)?.picture).toBe(key);
  if (site) expect(events.events.find(e => e.id === site)?.mapFigure).toBe(key);
});

it.each(['precentor', 'osgar', 'hild', 'ledgeBrother', 'surveyors', 'toad'])('stands %s on a transparent journal canvas', async name => {
  const key = 'map_quest_' + name;
  const file = 'images/' + key + '.png';
  expect(manifest.images[key]).toMatchObject({ file, width: 26, height: 30 });
  expect(artDensity(key)).toBe(2);
  expect(optionalPicture(key)).toBe(true);
  expect(ruleFor(key)).toMatchObject({ fit: 'sprite', parts: [{ key, align: 'bottom' }] });
  const image = sharp('public/' + file);
  expect(await image.metadata()).toMatchObject({ width: 52, height: 60, hasAlpha: true });
  expect((await image.stats()).channels[3]).toMatchObject({ min: 0, max: 255 });
});

it('keeps a quest giver on the meeting page without changing other event art', () => {
  const osgar = events.events.find(e => e.id === 'titheAssessment')!;
  expect(eventArt(osgar.id, 'lairSwamp', osgar.mapFigure).figure).toBe('map_quest_osgar');
  expect(eventArt('hushedCarving', 'ashVeins', 'map_event_old').figure).toBe('map_threshold_sealedDoor');
});

it('keeps the Ninefold in the dark until the hydra lights their candles', () => {
  const site = events.events.find(e => e.id === 'ninthNeckCandles');
  expect(site?.mapFigure).toBe('map_cultists_ninefold');
  expect(mapEffects.pictures.map_cultists_ninefold).toBeUndefined();
  expect(mapEffects.pictures.map_quest_precentor).toBeDefined();
});

it('keeps the wax seal as a separate, procedurally drawn map marker', () => {
  expect(manifest.images.map_quest_seal).toMatchObject({ file: null, width: 9, height: 12 });
  expect(optionalPicture('map_quest_seal')).toBe(false);
  expect(artDensity('map_quest_seal')).toBe(8);
});

it.each([
  'raidVillage', 'raidEmptyVillage', 'raidDoubtingVillage', 'raidVillageBlows', 'raidVillageWatch',
  'raidWatchtowerManned', 'raidMill', 'raidWatchtower', 'scarecrowOfTheOrder', 'villageWell',
  'pilgrimsOnTheRoad', 'emptyField', 'surveyStake', 'surveyors', 'surveyOffice',
])('opens %s with its own full-width, lit panorama', async id => {
  const key = 'event_' + id;
  const file = 'images/' + key + '.png';
  expect(eventArt(id, id.startsWith('survey') ? 'lairSwamp' : 'surface').panorama).toBe(key);
  expect(manifest.images[key]).toMatchObject({ file, width: 336, height: 112 });
  expect(await sharp('public/' + file).metadata()).toMatchObject({ width: 672, height: 224 });
  expect(eventScenes.scenes[key]?.length).toBeGreaterThan(0);
});
