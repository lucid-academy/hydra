import { describe, expect, it } from 'vitest';
import {
  formatManifest,
  ImportError,
  importArt,
  removeMagenta,
  ruleFor,
  shrink,
  toGrey,
  toPalette,
} from '../scripts/artImport';
import type { ManifestEntry, Picture } from '../scripts/artImport';
import manifestJson from '../src/assets/manifest.json';

type Rgba = [number, number, number, number];
const MAGENTA: Rgba = [255, 0, 255, 255];
const GREEN: Rgba = [40, 90, 40, 255];

function picture(width: number, height: number, paint: (x: number, y: number) => Rgba): Picture {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) data.set(paint(x, y), (y * width + x) * 4);
  return { width, height, data };
}

const at = (p: Picture, x: number, y: number) => [...p.data.slice((y * p.width + x) * 4, (y * p.width + x) * 4 + 4)];

it('keeps the standing canvas and the gaps around fragments when importing a raid', () => {
  for (const [key, frames] of [['map_settlement_village_drowned', 1], ['map_raid_dust', 6]] as const) {
    const sheet = picture(12 * frames, 10, (x, y) => y === 3 && x % 12 === 2 ? GREEN : MAGENTA);
    const entries = { [key]: { width: 12, height: 10, frames, file: null } };
    const imported = importArt([sheet], key, entries, null).images[0]!.picture;
    for (let frame = 0; frame < frames; frame++) {
      expect(at(imported, 12 * frame + 2, 3)).toEqual(GREEN);
      expect(at(imported, 12 * frame + 2, 9)[3]).toBe(0);
    }
    expect(() => importArt([picture(5, 6, () => GREEN)], key, entries, null)).toThrow(/aligned/);
  }
});

const inside = (x: number, y: number, x0: number, y0: number, x1: number, y1: number) => x >= x0 && x < x1 && y >= y0 && y < y1;
const opaqueBox = (p: Picture) => {
  let [minX, minY, maxX, maxY] = [p.width, p.height, -1, -1];
  for (let y = 0; y < p.height; y++) {
    for (let x = 0; x < p.width; x++) {
      if (at(p, x, y)[3] === 0) continue;
      [minX, minY, maxX, maxY] = [Math.min(minX, x), Math.min(minY, y), Math.max(maxX, x), Math.max(maxY, y)];
    }
  }
  return { minX, minY, maxX, maxY };
};

describe('removing the magenta background', () => {
  it('clears magenta even when GPT got it slightly wrong, and the soft edge around the figure', () => {
    const src = picture(20, 20, (x, y) => {
      if (inside(x, y, 6, 6, 14, 14)) return GREEN;
      if (inside(x, y, 5, 5, 15, 15)) return [148, 45, 148, 255]; // half magenta, half green: a soft edge
      return x < 10 ? MAGENTA : [236, 24, 228, 255];
    });
    const out = removeMagenta(src);
    expect(at(out, 0, 0)[3]).toBe(0);
    expect(at(out, 19, 19)[3]).toBe(0);
    expect(at(out, 5, 5)[3]).toBe(0);
    expect(at(out, 10, 10)).toEqual(GREEN);
  });

  it('keeps purple inside a figure that the background does not touch', () => {
    const purple: Rgba = [198, 91, 214, 255];
    const src = picture(20, 20, (x, y) => (inside(x, y, 8, 8, 12, 12) ? purple : inside(x, y, 4, 4, 16, 16) ? GREEN : MAGENTA));
    expect(at(removeMagenta(src), 10, 10)).toEqual(purple);
  });

  it('keeps a purple figure that touches the background, but not its soft edge', () => {
    // A glowing mushroom cap straight on the magenta, with a ring of half-and-half pixels around it.
    const purple: Rgba = [192, 64, 208, 255];
    const src = picture(20, 20, (x, y) => (inside(x, y, 6, 6, 14, 14) ? purple : inside(x, y, 5, 5, 15, 15) ? [224, 32, 232, 255] : MAGENTA));
    const out = removeMagenta(src);
    expect(at(out, 10, 10)).toEqual(purple);
    expect(at(out, 6, 6)).toEqual(purple);
    expect(at(out, 5, 5)[3]).toBe(0);
    expect(at(out, 0, 0)[3]).toBe(0);
  });

  it('clears magenta in shadow and the reddish edge around a warm figure', () => {
    const brown: Rgba = [112, 60, 30, 255];
    const src = picture(30, 20, (x, y) => {
      if (inside(x, y, 6, 6, 14, 14)) return brown;
      if (inside(x, y, 5, 5, 15, 15)) return [200, 40, 160, 255]; // the background bleeding into the brown
      if (inside(x, y, 18, 4, 28, 16)) return [120, 4, 122, 255]; // a shadow GPT painted on the background
      return MAGENTA;
    });
    const out = removeMagenta(src);
    expect(at(out, 10, 10)).toEqual(brown);
    expect(at(out, 5, 9)[3]).toBe(0);
    expect(at(out, 22, 10)[3]).toBe(0);
  });
});

describe('shrinking', () => {
  it('keeps clusters of bright pixels on the map hydra without bringing back isolated specks', () => {
    const bronze: Rgba = [234, 162, 46, 255];
    const dark: Rgba = [13, 10, 7, 255];
    const source = picture(20, 10, (x, y) => (x < 3 || (x === 15 && y === 5) ? bronze : dark));
    for (const key of ['map_hydra', 'map_event']) {
      const { images } = importArt([source], key, { [key]: { width: 2, height: 1, file: null } }, null);
      expect(at(images[0]!.picture, 0, 0)).toEqual(key === 'map_hydra' ? bronze : dark);
      expect(at(images[0]!.picture, 1, 0)).toEqual(dark);
    }
  });

  it('gives each new pixel the most common colour of its block, not a blur', () => {
    const src = picture(10, 10, (x, y) => (x + y * 10 < 60 ? [200, 0, 0, 255] : [0, 0, 200, 255]));
    const out = shrink(src, { x: 0, y: 0, width: 10, height: 10 }, 1, 1);
    expect(at(out, 0, 0)).toEqual([200, 0, 0, 255]);
  });

  it('leaves a pixel see-through when most of its block is', () => {
    const src = picture(4, 4, (x, y) => (x === 0 && y === 0 ? GREEN : [0, 0, 0, 0]));
    expect(at(shrink(src, { x: 0, y: 0, width: 4, height: 4 }, 1, 1), 0, 0)[3]).toBe(0);
  });
});

describe('importing pictures', () => {
  const entries = manifestJson.images as Record<string, ManifestEntry>;

  it('squashes a square texture to the game size', () => {
    const src = picture(200, 200, (x) => (x < 100 ? GREEN : [90, 70, 50, 255]));
    const { images } = importArt([src], 'texture_ground_lairSwamp_mud', entries, null);
    expect(images).toHaveLength(1);
    expect([images[0]!.picture.width, images[0]!.picture.height]).toEqual([96, 67]);
    expect(at(images[0]!.picture, 10, 30)).toEqual(GREEN);
    expect(at(images[0]!.picture, 90, 30)).toEqual([90, 70, 50, 255]);
  });

  it('warns when GPT drew a background where it should not have, or none where it should', () => {
    const texture = picture(100, 100, (x) => (x < 50 ? MAGENTA : GREEN));
    expect(importArt([texture], 'texture_ground_lairSwamp_mud', entries, null).notes.join()).toMatch(/has magenta/);
    const sprite = picture(100, 100, (x) => (x === 0 ? MAGENTA : GREEN));
    expect(importArt([sprite], 'battle_body', entries, null).notes.join()).toMatch(/almost nothing was removed/);
  });

  it('trims a sprite, fits it into its box and stands it on the bottom edge', () => {
    // A wide figure (2:1, wider than the body's box) in the middle of a big magenta picture.
    const src = picture(400, 400, (x, y) => (inside(x, y, 100, 150, 300, 250) ? GREEN : MAGENTA));
    const { images } = importArt([src], 'battle_body', entries, null);
    const body = images[0]!.picture;
    const { width, height } = entries.battle_body!;
    expect([body.width, body.height]).toEqual([width, height]);
    const box = opaqueBox(body);
    expect([box.minX, box.maxX]).toEqual([0, width - 1]); // as wide as it can be
    expect(box.maxY).toBe(height - 1); // feet on the bottom edge
    expect(box.maxY - box.minY + 1).toBe(width / 2); // and the shape kept (2:1)
  });

  it('drops stray specks GPT leaves on the background', () => {
    const src = picture(400, 400, (x, y) => (inside(x, y, 100, 150, 300, 250) || inside(x, y, 5, 5, 7, 7) ? GREEN : MAGENTA));
    const box = opaqueBox(importArt([src], 'battle_body', entries, null).images[0]!.picture);
    expect(box.minX).toBe(0); // the speck in the corner did not stretch the trimmed box
    expect(box.maxY - box.minY + 1).toBe(entries.battle_body!.width / 2);
  });

  it('splits the head and its jaw, at one scale, and greys them for tinting', () => {
    const src = picture(300, 120, (x, y) => {
      if (inside(x, y, 10, 10, 150, 110)) return [200, 210, 200, 255]; // head: 140×100
      if (inside(x, y, 190, 40, 260, 60)) return [120, 120, 120, 255]; // jaw: 70×20, apart from the head
      return MAGENTA;
    });
    // Sizes of its own, so the test does not change when the game's head size is tuned.
    const sized = { ...entries, battle_head: { file: null, width: 20, height: 14 }, battle_head_jaw: { file: null, width: 20, height: 7 } };
    const { images } = importArt([src], 'battle_head', sized, null);
    expect(images.map((i) => i.key)).toEqual(['battle_head', 'battle_head_jaw']);
    const [head, jaw] = images.map((i) => i.picture);
    expect([head!.width, head!.height, jaw!.width, jaw!.height]).toEqual([20, 14, 20, 7]);
    const headBox = opaqueBox(head!);
    const jawBox = opaqueBox(jaw!);
    expect(headBox.maxY).toBe(13); // the head sits on its bottom edge...
    expect([jawBox.minY, jawBox.maxX]).toEqual([0, 19]); // ...the jaw hangs from the top, tip on the right
    // Same scale: the jaw is half as long as the head, as drawn.
    expect(jawBox.maxX - jawBox.minX + 1).toBe(Math.round((headBox.maxX - headBox.minX + 1) / 2));
    const [r, g, b] = at(head!, 10, 10);
    expect(r).toBe(g);
    expect(g).toBe(b);
    expect(r).toBe(255); // the brightest grey becomes white
  });

  it("splits a class's own head and jaw the same way, but keeps their colours", () => {
    const src = picture(300, 120, (x, y) => {
      if (inside(x, y, 10, 10, 150, 110)) return [150, 110, 50, 255]; // bronze head: 140×100
      if (inside(x, y, 190, 40, 260, 60)) return [190, 175, 140, 255]; // cream jaw: 70×20
      return MAGENTA;
    });
    const sized = { ...entries, battle_head_biter: { file: null, width: 20, height: 14 }, battle_head_biter_jaw: { file: null, width: 20, height: 7 } };
    const { images } = importArt([src], 'battle_head_biter', sized, null);
    expect(images.map((i) => i.key)).toEqual(['battle_head_biter', 'battle_head_biter_jaw']);
    const [head, jaw] = images.map((i) => i.picture);
    expect(opaqueBox(head!).maxY).toBe(13);
    expect([opaqueBox(jaw!).minY, opaqueBox(jaw!).maxX]).toEqual([0, 19]);
    expect(at(head!, 10, 10)).toEqual([150, 110, 50, 255]);
  });

  it('says what is wrong when the head and jaw touch', () => {
    const src = picture(300, 120, (x, y) => (inside(x, y, 10, 10, 260, 110) ? [200, 200, 200, 255] : MAGENTA));
    expect(() => importArt([src], 'battle_head', entries, null)).toThrow(ImportError);
    expect(() => importArt([src], 'battle_head', entries, null)).toThrow(/2 separate pieces, found 1/);
  });

  it('crops frames of an animation by one common box, so the figure does not jump', () => {
    const frame = (dx: number) => picture(200, 200, (x, y) => (inside(x, y, 50 + dx, 40, 90 + dx, 160) ? GREEN : MAGENTA));
    const { images } = importArt([frame(0), frame(40)], 'battle_enemy_manAtArms', entries, null);
    const strip = images[0]!.picture;
    expect(images[0]!.frames).toBe(2);
    expect([strip.width, strip.height]).toEqual([52, 38]);
    // The figure fills the left half of the common box in frame 1 and the right half in frame 2, as drawn.
    const columns = (from: number) => [...Array(26).keys()].filter((x) => [...Array(38).keys()].some((y) => at(strip, from + x, y)[3] === 255));
    expect(Math.max(...columns(0))).toBeLessThan(13);
    expect(Math.min(...columns(26))).toBeGreaterThanOrEqual(12);
  });

  it('makes a set of props into as many frames as there are pieces, top row first, at one common scale', () => {
    // Two rows: a tall piece and a small one on top, three small ones below (GPT rarely draws the count asked for).
    const boxes = [[20, 10, 60, 90], [120, 60, 140, 90], [20, 150, 40, 170], [80, 150, 100, 170], [140, 150, 160, 170]] as const;
    const src = picture(200, 200, (x, y) => (boxes.some(([x0, y0, x1, y1]) => inside(x, y, x0, y0, x1, y1)) ? GREEN : MAGENTA));
    const { images, notes } = importArt([src], 'map_props_floodedCaves', entries, null);
    expect(images[0]!.frames).toBe(5);
    expect(notes.join(' ')).toMatch(/5 pieces found/);
    const { width, height } = entries['map_props_floodedCaves']!;
    expect([images[0]!.picture.width, images[0]!.picture.height]).toEqual([width * 5, height]);
    // The first frame is the tall piece, filling the frame's height; the small ones keep their size next to it.
    const tall = opaqueBox({ ...images[0]!.picture, data: images[0]!.picture.data }).maxY;
    expect(tall).toBe(height - 1);
  });

  it('cuts a wall strip to its shape without squashing it', () => {
    const src = picture(300, 200, (x, y) => (y < 100 ? [90, 90, 90, 255] : [30, 30, 30, 255]));
    const { images } = importArt([src], 'texture_wall_floodedCaves', entries, null);
    const { width, height } = entries['texture_wall_floodedCaves']!;
    expect([images[0]!.picture.width, images[0]!.picture.height]).toEqual([width, height]);
  });

  it('matches colours to the palette when there is one', () => {
    const src = picture(2, 1, (x) => (x === 0 ? [250, 10, 10, 255] : [10, 10, 240, 255]));
    const out = toPalette(src, [[255, 0, 0], [0, 0, 255], [0, 0, 0]]);
    expect(at(out, 0, 0)).toEqual([255, 0, 0, 255]);
    expect(at(out, 1, 0)).toEqual([0, 0, 255, 255]);
  });

  it('turns colours to grey', () => {
    const out = toGrey(picture(1, 1, () => [200, 100, 50, 255]));
    expect(at(out, 0, 0).slice(0, 3)).toEqual([255, 255, 255]);
  });

  it('knows how each kind of image is imported', () => {
    expect(ruleFor('texture_rock_saltMines').fit).toBe('texture');
    expect(ruleFor('title_background').fit).toBe('cover');
    expect(ruleFor('battle_enemy_headhunter').parts[0]!.align).toBe('bottom');
    expect(ruleFor('battle_head').parts).toHaveLength(2);
    expect(ruleFor('battle_head_biter')).toEqual({
      fit: 'sprite',
      grey: false,
      parts: [{ key: 'battle_head_biter', align: 'bottom' }, { key: 'battle_head_biter_jaw', align: 'top-right' }],
    });
    expect(ruleFor('battle_head_biter_jaw')).toEqual({ fit: 'sprite', grey: false, parts: [{ key: 'battle_head_biter_jaw', align: 'top-right' }] });
    expect(ruleFor('battle_head_jaw').grey).toBe(true);
    expect(ruleFor('map_place_sunkenOak').parts[0]!.align).toBe('bottom');
    expect(ruleFor('map_muck_rich').parts[0]!.align).toBe('bottom');
    for (const key of [
      'map_event', 'map_patrol', 'map_messenger', 'map_expedition', 'map_great_burning', 'map_broodling',
      'map_settlement_mill', 'map_settlement_watchtower', 'map_castle', 'map_castle_open', 'map_flame_shrine',
      'map_flame_shrine_out', 'map_relight', 'map_passage_down', 'map_find', 'map_tree',
    ]) {
      expect(ruleFor(key).parts[0]!.align).toBe('bottom');
    }
    expect(ruleFor('map_threshold_saltPlug').parts[0]!.align).toBe('bottom');
    expect(ruleFor('map_threshold_saltPlug_open').parts[0]!.align).toBe('center');
    expect(ruleFor('map_threshold_oldWorkings_open').parts[0]!.align).toBe('bottom');
  });
});

describe('the manifest', () => {
  it('is written back exactly as it is laid out by hand', async () => {
    const text = (await import('../src/assets/manifest.json?raw')).default;
    expect(formatManifest(JSON.parse(text))).toBe(text);
  });
});
