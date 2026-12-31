import type * as Phaser from 'phaser';
import { expect, it } from 'vitest';
import { compile } from '../src/scenes/depthMotion';
import { loadGameData } from '../src/data';

const { eventScenes, events, manifest, worldEvents } = loadGameData();
const eventIds = new Set(events.events.map((e) => e.id));
// World events (pack 12) light their pictures under event_world_<id>.
const worldEventIds = new Set(worldEvents.events.map((e) => e.id));
const lightsAnEvent = (key: string) =>
  key.startsWith('event_world_') ? worldEventIds.has(key.slice('event_world_'.length)) : eventIds.has(key.slice('event_'.length));

it('lights only pictures that exist, with finite marks that move', () => {
  for (const [key, effects] of Object.entries(eventScenes.scenes)) {
    expect(manifest.images[key], key).toBeDefined();
    expect(lightsAnEvent(key), key).toBe(true);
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

it('finds every codex page through an event that exists', () => {
  for (const [key, page] of Object.entries(eventScenes.codex)) {
    expect(manifest.images[key], key).toBeDefined();
    expect(eventIds.has(page.event), `${key} -> ${page.event}`).toBe(true);
  }
});
