import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { artDensity, isLifeStrip } from '../src/assets/density';
import { optionalPicture } from '../src/assets/placeholders';
import { loadGameData } from '../src/data';
import { wallFrame, wallSpot } from '../src/scenes/wallSequence';
import type { Size } from '../src/scenes/wallSequence';
import { hex, hexKey } from '../src/sim/hex';
import type { Hex } from '../src/sim/hex';
import type { LayerMap, Tile, Visibility } from '../src/sim/map';
import { Rng } from '../src/sim/rng';

const { images } = loadGameData().manifest;
const strips: [string, number, number, number][] = [
  ['map_hydra_walk', 32, 32, 8],
  ['map_cinderkin_walk', 28, 20, 6],
  ['map_cinderkin_surface', 36, 36, 6],
  ['map_cinderkin_melt', 36, 36, 6],
  ['map_cinderkin_dive', 36, 36, 6],
  ['map_cinderkin_great_surface', 64, 56, 6],
  ['map_cinderkin_great_melt', 64, 56, 6],
  ['map_cinderkin_great_dive', 64, 56, 6],
  ['map_cinder_hole_small', 20, 18, 2],
  ['map_cinder_hole_large', 36, 32, 2],
  ['map_cultists_wakers_idle', 24, 32, 4],
  ['map_cultists_ninefold_idle', 24, 32, 4],
  ['map_cultists_oneCoil_idle', 24, 32, 4],
  ['map_cultists_idle', 26, 24, 4],
];

it.each(strips)('ships distinct transparent frames for %s with a still fallback', async (key, width, height, frames) => {
  const file = 'images/' + key + '.png';
  expect(images[key]).toMatchObject({ file, width, height, frames });
  expect(isLifeStrip(key)).toBe(true);
  expect(optionalPicture(key)).toBe(true);
  const density = key === 'map_hydra_walk' ? 12 : 8;
  expect(artDensity(key)).toBe(density);
  const w = width * density;
  const h = height * density;
  const dims = { width: w * frames, height: h };
  expect(await sharp('art/raw/v2/life/' + key + '.png').metadata()).toMatchObject({ ...dims, hasAlpha: true });
  const { data, info } = await sharp('public/' + file).raw().toBuffer({ resolveWithObject: true });
  expect(info).toMatchObject({ ...dims, channels: 4 });

  const poses: Uint8Array[] = [];
  for (let frame = 0; frame < frames; frame++) {
    const pose = new Uint8Array(w * h * 4);
    for (let y = 0; y < h; y++) {
      const start = (y * info.width + frame * w) * 4;
      pose.set(data.subarray(start, start + w * 4), y * w * 4);
    }
    let clear = false;
    let solid = false;
    for (let i = 3; i < pose.length; i += 4) {
      if (pose[i] === 0) {
        clear = true;
        // Invisible RGB differences do not count as animation.
        pose[i - 3] = pose[i - 2] = pose[i - 1] = 0;
      }
      if (pose[i]! >= 128) solid = true;
    }
    expect(clear && solid, 'alpha in frame ' + frame).toBe(true);
    expect(poses.some(other => other.every((byte, i) => byte === pose[i])), 'duplicate frame ' + frame).toBe(false);
    poses.push(pose);
  }
});

describe('Cinderkin in the walls', () => {
  it.each(['small', 'great'] as const)('plays all three %s strips in order and lets the hole cool', size => {
    const fps = size === 'small' ? 8 : 6;
    const prefix = size === 'small' ? 'map_cinderkin_' : 'map_cinderkin_great_';
    const hole = size === 'small' ? 'map_cinder_hole_small' : 'map_cinder_hole_large';
    for (const [phase, part] of ['surface', 'melt', 'dive'].entries()) {
      for (let i = 0; i < 6; i++) {
        const start = Math.ceil((phase * 6 + i) * 1000 / fps);
        expect(wallFrame(size, start)).toEqual([prefix + part, i]);
      }
    }
    const end = 18000 / fps;
    expect(wallFrame(size, end - 1)).toEqual([prefix + 'dive', 5]);
    expect(wallFrame(size, end)).toEqual([hole, 0]);
    expect(wallFrame(size, end + 1299)).toEqual([hole, 0]);
    expect(wallFrame(size, end + 1300)).toEqual([hole, 1]);
  });

  function cave() {
    const map: LayerMap = { radius: 8, tiles: new Map() };
    const sight: Visibility = new Map();
    const holes = new Map<string, Size>();
    function add(at: Hex, fields: Partial<Tile> = {}) {
      const key = hexKey(at);
      map.tiles.set(key, { hex: at, biome: 'ashVeins', ring: 1, region: 'ring', terrain: 'rock', object: null, ...fields });
      sight.set(key, 'visible');
      return key;
    }
    const pick = (distance = 3, seed = 0) => wallSpot(map, sight, hex(0, 0), holes, distance, new Rng(seed));
    return { add, pick, sight, holes };
  }

  it('requires a visible wall at least the minimum distance away, clear of existing holes', () => {
    const { add, pick, sight, holes } = cave();
    const wall = hex(3, 0);
    const key = add(wall);
    add(hex(3, 1), { terrain: 'mud' });
    expect(pick(3)).toEqual(wall);
    expect(pick(4)).toBeUndefined();
    sight.set(key, 'remembered');
    expect(pick()).toBeUndefined();
    sight.set(key, 'visible');
    holes.set(key, 'great');
    expect(pick()).toBeUndefined();
  });

  it('skips chasms, the outer boundary and hidden thresholds', () => {
    const { add, pick } = cave();
    add(hex(4, 0), { terrain: 'mud' });
    add(hex(3, 0), { chasm: true });
    add(hex(5, 0), { region: 'outside' });
    add(hex(4, -1), {
      object: { kind: 'threshold', thresholdId: 'gate', state: 'hidden', border: 1, floor: 'mud', dug: 0, digsNeeded: 2 },
    });
    expect(pick()).toBeUndefined();
  });

  it('uses only known ground and prefers walls with a floor below over side walls', () => {
    const { add, pick, sight } = cave();
    const front = hex(4, 0);
    const side = hex(-4, 0);
    add(front);
    const floor = add(hex(4, 1), { terrain: 'mud' });
    sight.delete(floor);
    expect(pick()).toBeUndefined();
    add(side);
    add(hex(-5, 0), { terrain: 'mud' });
    expect(pick()).toEqual(side);
    sight.set(floor, 'remembered');
    for (const seed of [0, 1, 2]) expect(pick(3, seed)).toEqual(front);
  });
});
