import sharp from 'sharp';
import { expect, it } from 'vitest';
import { importArt, ruleFor } from '../scripts/artImport';
import { artDensity } from '../src/assets/density';
import { optionalPicture } from '../src/assets/placeholders';
import { loadGameData } from '../src/data';
import { EVENT_HEIGHT, EVENT_WIDTH, eventArt } from '../src/ui/locationArt';

const { events, manifest } = loadGameData();
const panoramas = [
  'discordantOutskirts', 'overzealousCamp', 'oneCoilCheckpoint', 'deafBrother',
  'lonelyCinderkin', 'cinderEggs', 'meltedTunnel', 'hushedFootnote',
  'channelEdge', 'hushedBalcony', 'firstHushedCity', 'streetOfInstruments',
  'firstHiveCity', 'hiveBuilders',
];
const pages = [
  'songChannelSection', 'tuningForks', 'hushedCityPlan', 'cinderkinLifecycle', 'hiveVault', 'orderSurveyMap',
];

async function checkImage(key: string, width: number, height: number) {
  const file = 'images/' + key + '.png';
  expect(manifest.images[key]).toMatchObject({ file, width, height });
  expect(artDensity(key)).toBe(2);
  expect(await sharp('public/' + file).metadata()).toMatchObject({ width: width * 2, height: height * 2 });
}

it.each(panoramas)('links the %s event to its full-width panorama', async id => {
  const key = 'event_' + id;
  expect(events.events.some(event => event.id === id)).toBe(true);
  expect(eventArt(id, 'cultMines')).toMatchObject({ biome: 'cultMines', panorama: key });
  expect(optionalPicture(key)).toBe(true);
  expect(ruleFor(key)).toEqual({ fit: 'cover', grey: false, parts: [{ key, align: 'center' }] });
  await checkImage(key, 336, 112);
});

it.each(pages)('ships the %s codex page at portrait resolution', async id => {
  await checkImage('codex_' + id, 384, 512);
});

it('keeps the original biome and figure when an event has no panorama texture', () => {
  const art = eventArt('pillarOfSalt', 'saltMines');
  expect(art).toEqual({ biome: 'saltMines', figure: 'map_place_saltSaint', panorama: 'event_pillarOfSalt' });
  expect(manifest.images[art.figure!]!.file).toBeTruthy();
  expect(eventArt('channelEdge', 'songChannels')).toEqual({
    biome: 'songChannels', figure: undefined, panorama: 'event_channelEdge',
  });
});

it.each([[12, 8], [16, 4]])('centre-crops a %i × %i original to the 3:1 event band without stretching', (width, height) => {
  expect([EVENT_WIDTH, EVENT_HEIGHT]).toEqual([336, 112]);
  const key = 'event_channelEdge';
  const data = new Uint8ClampedArray(width * height * 4);
  // Encode source coordinates in red and green so either axis reveals a misplaced crop.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) data.set([x, y, 80, 255], (y * width + x) * 4);
  }
  const entries = { [key]: { file: null, width: 12, height: 4 } };
  const { picture } = importArt([{ width, height, data }], key, entries, null).images[0]!;
  expect([picture.width, picture.height]).toEqual([12, 4]);
  for (let y = 0; y < 4; y++) {
    const start = ((y + (height - 4) / 2) * width + (width - 12) / 2) * 4;
    expect(picture.data.slice(y * 48, (y + 1) * 48)).toEqual(data.slice(start, start + 48));
  }
});

it('changes only the steaming fissure in the eight Ash Veins props', async () => {
  const key = 'map_props_ashVeins';
  const strip = manifest.images[key]!;
  expect(strip.frames).toBe(8);
  const w = strip.width * artDensity(key);
  const h = strip.height * artDensity(key);
  const file = 'public/images/map_props_ashVeins.png';
  const decode = (path: string) => sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const before = await decode('art/archive/2026-12-27-life-steam/' + file);
  const after = await decode(file);
  for (const { info } of [before, after]) expect(info).toMatchObject({ width: w * 8, height: h, channels: 4 });
  const changed = new Set<number>();
  for (let y = 0; y < h; y++) {
    for (let frame = 0; frame < 8; frame++) {
      const start = (y * 8 + frame) * w * 4;
      const end = start + w * 4;
      if (!before.data.subarray(start, end).equals(after.data.subarray(start, end))) changed.add(frame + 1);
    }
  }
  expect([...changed]).toEqual([2]);
});
