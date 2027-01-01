import type * as Phaser from 'phaser';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { compile } from '../src/scenes/depthMotion';
import { loadGameData } from '../src/data';
import { worldEventPicture } from '../src/data/worldEventRules';

const { eventScenes, events, manifest, worldEvents } = loadGameData();
const eventIds = new Set(events.events.map((e) => e.id));
const worldPictures = new Set(worldEvents.events.map(e => e.picture ?? worldEventPicture(e.id)));

it('lights only pictures that exist, with finite marks that move', () => {
  for (const [key, effects] of Object.entries(eventScenes.scenes)) {
    expect(manifest.images[key], key).toBeDefined();
    expect(eventIds.has(key.slice('event_'.length)) || worldPictures.has(key), key).toBe(true);
    const draw = compile(effects);
    const poses = new Set<string>();
    for (const f of [0, 5, 13, 29]) {
      const marks: number[][] = [];
      const ink = new Proxy({}, { get: () => (...args: number[]) => { marks.push(args); return ink; } }) as unknown as Phaser.GameObjects.Graphics;
      draw(ink, f);
      expect(marks.flat().every(Number.isFinite), key).toBe(true);
      poses.add(JSON.stringify(marks));
    }
    expect(poses.size, key).toBeGreaterThan(1);
  }
});

it('lifts dust off a ledge and blows loose particles along the draught', () => {
  const marks: [number, number][] = [];
  const ink = {
    fillStyle() { return this; },
    fillRect(x: number, y: number) { marks.push([x, y]); },
  } as unknown as Phaser.GameObjects.Graphics;
  const dust = { effect: 'motes', x: 100, y: 80, width: 1, height: 1, count: 1, colour: '#eeeedd' } as const;
  const hop = compile([{ ...dust, jump: 10 }]);
  for (const f of [0, 4, 8, 15]) hop(ink, f);
  expect(marks).toEqual([[100, 80], [100, 70], [100, 76]]);
  const gust = compile([{ ...dust, drift: -80, rise: -20 }]);
  gust(ink, 20);
  expect(marks.at(-1)?.[0]).toBeLessThan(70);
  expect(marks.at(-1)?.[1]).toBe(90);
});

const upperCaves = [
  'noviceChecklist', 'certifiedRelic', 'groaningRock', 'theDrummer', 'nineCandles',
  'chalkWarning', 'warmCrack', 'titheBox', 'lostPilgrim', 'pillarOfSalt',
  'oldSkull', 'emptyEgg', 'deadLetterBox', 'stillPool', 'regulationFortyOne',
  'pedlarOfWrongNotes', 'paleRing', 'oldWallow', 'reflectionWithHeads', 'mushroomPickers',
].map(id => 'event_' + id);

it.each([...worldPictures, ...upperCaves])('ships %s as a full-width scene with light', async key => {
  const file = 'images/' + key + '.png';
  expect(manifest.images[key]).toMatchObject({ file, width: 336, height: 112 });
  expect(await sharp('public/' + file).metadata()).toMatchObject({ format: 'png', width: 672, height: 224 });
  expect(eventScenes.scenes[key]?.length).toBeGreaterThan(0);
});

it('finds every codex page through an event that exists', () => {
  for (const [key, page] of Object.entries(eventScenes.codex)) {
    expect(manifest.images[key], key).toBeDefined();
    expect(eventIds.has(page.event), `${key} -> ${page.event}`).toBe(true);
  }
});
