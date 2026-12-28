import type * as Phaser from 'phaser';
import { expect, it } from 'vitest';
import { depthMotion } from '../src/scenes/depthMotion';
import { loadGameData } from '../src/data';

const { biomes, mapEffects, manifest } = loadGameData();

it.each(['cultMines', 'ashVeins', 'songChannels', 'hushedRuins', 'hiveCathedrals'])('animates the scenery and individual frames of %s', id => {
  const keys = biomes.biomes[id]!.scenery!.clumps.map(name => 'map_clump_' + id + '_' + name);
  keys.push('map_landmark_' + id);
  const frames = keys.map(key => depthMotion(mapEffects, key, 0));
  for (const [prefix, count] of [['map_props_', 8], ['map_patches_', 6]] as const) {
    const sheet = Array.from({ length: count }, (_, frame) => depthMotion(mapEffects, prefix + id, frame)).filter(Boolean);
    expect(sheet.length).toBeGreaterThan(0);
    expect(sheet.length).toBeLessThan(count);
    frames.push(...sheet);
  }
  for (const draw of frames) {
    expect(draw).toBeDefined();
    const poses = new Set<string>();
    for (const f of [0, 3, 7, 11]) {
      const marks: number[][] = [];
      const record = (...args: number[]) => { marks.push(args); return ink; };
      const ink = { fillStyle: record, fillRect: record, fillCircle: record, fillEllipse: record, lineStyle: record, beginPath: record, arc: record, strokePath: record } as unknown as Phaser.GameObjects.Graphics;
      draw!(ink, f);
      expect(marks.flat().every(Number.isFinite)).toBe(true);
      poses.add(JSON.stringify(marks));
    }
    expect(poses.size).toBeGreaterThan(1);
  }
});

it('places effects only on pictures that exist', () => {
  for (const key of [...Object.keys(mapEffects.pictures), ...Object.keys(mapEffects.strips)]) {
    expect(manifest.images[key], key).toBeDefined();
  }
});
