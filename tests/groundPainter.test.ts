import { describe, expect, it } from 'vitest';
import { GROUND_DETAIL, GroundPainter, HexGrid } from '../src/assets/groundPainter';
import type { GroundTexture } from '../src/assets/groundPainter';
import type { Pixels } from '../src/assets/terrain';
import { hexesInRange, hexToPixel } from '../src/sim/hex';
import type { Hex } from '../src/sim/hex';

const LAYOUT = { columnWidth: 30, rowHeight: 18, originX: 0, originY: 0 };
const DENSITY = 2;
const LIFT = 12;
const RADIUS = 3;
const ORIGIN = { x: -130, y: -110 };
const SIZE = { width: 520, height: 420 };

function flat(red: number, green: number, blue: number, kind: GroundTexture['kind'], size = 4): GroundTexture {
  const data = new Uint8ClampedArray(size * size * 4);
  for (let i = 0; i < data.length; i += 4) data.set([red, green, blue, 255], i);
  return { kind, pixels: { width: size, height: size, data } };
}

function stripedWall(): Pixels {
  const wall = flat(65, 80, 95, 'rock', 64).pixels;
  for (let i = 0; i < wall.data.length; i += 4) wall.data[i] = (i / 4) % wall.width;
  return wall;
}

const GROUND = 0;
const MOSS = 1;
const WATER = 2;
const ROCK = 3;
const TEXTURES = [
  flat(120, 100, 70, 'ground'),
  { ...flat(60, 110, 50, 'ground'), shoreTint: 0xc6e04a },
  { ...flat(40, 80, 110, 'water'), shoreTint: 0x7fd0e0 },
  flat(90, 90, 95, 'rock'),
];

/** A small map: moss everywhere, a rock in the middle, a ground hex and a water hex beside it. Known: what `known` says. */
function makePainter(known: (h: Hex) => boolean, seed = 7, wall?: Pixels): { painter: GroundPainter; grid: HexGrid } {
  const grid = new HexGrid(RADIUS + 3);
  for (const h of hexesInRange({ q: 0, r: 0 }, RADIUS)) {
    const texture = h.q === 0 && h.r === 0 ? ROCK : h.q === 1 && h.r === 0 ? GROUND : h.q === -1 && h.r === 1 ? WATER : MOSS;
    grid.setLook(h.q, h.r, { texture, rock: texture === ROCK });
    grid.setKnown(h.q, h.r, known(h));
  }
  const painter = new GroundPainter(
    { layout: LAYOUT, density: DENSITY, lift: LIFT, originX: ORIGIN.x, originY: ORIGIN.y, width: SIZE.width, height: SIZE.height, seed },
    grid,
    TEXTURES.map((t) => (t.kind === 'rock' && wall ? { ...t, wall } : t)),
  );
  return { painter, grid };
}

function paintAll(painter: GroundPainter, only = -1): Pixels {
  const out = { width: SIZE.width, height: SIZE.height, data: new Uint8ClampedArray(SIZE.width * SIZE.height * 4) };
  painter.paint({ x0: 0, y0: 0, x1: SIZE.width, y1: SIZE.height }, out, 0, 0, only);
  return out;
}

/** The ground pixel at a point of the world. */
function pixelOf(x: number, y: number): [number, number] {
  return [Math.floor((x - ORIGIN.x) * DENSITY), Math.floor((y - ORIGIN.y) * DENSITY)];
}

const alphaAt = (p: Pixels, x: number, y: number): number => p.data[(y * p.width + x) * 4 + 3]!;

/** How many values differ between two pictures of the same size (quicker than comparing them with toEqual). */
function differences(a: Uint8ClampedArray, b: Uint8ClampedArray): number {
  let count = 0;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) count++;
  return count + Math.abs(a.length - b.length);
}

describe('painting the map ground', () => {
  it('resolves details from the wall strip but keeps the same silhouette on a chunk and its sorted rock', () => {
    const { painter, grid } = makePainter((h) => h.r >= 0, 7, stripedWall());
    const rock = grid.index(0, 0);
    const ground = paintAll(painter);
    const block = paintAll(painter, rock);
    const scale = GROUND_DETAIL;
    const detail = (source: Pixels, x: number, y: number, w: number, h: number) => {
      const width = w * scale, height = h * scale;
      const pixels = { width, height, data: new Uint8ClampedArray(width * height * 4) };
      painter.detail(pixels, x, y, source, x, y);
      return pixels;
    };
    const x = 225, y = 175;
    const enlarged = detail(ground, x, y, 80, 90);
    const sorted = detail(block, x, y, 80, 90);
    const right = detail(ground, x + 40, y, 40, 90);
    let incorrect = 0, finer = 0, seen = 0;
    for (let row = 0; row < enlarged.height; row++) {
      for (let col = 0; col < enlarged.width; col++) {
        const o = 4 * (row * enlarged.width + col);
        const sx = x + Math.floor(col / scale), sy = y + Math.floor(row / scale);
        if (alphaAt(enlarged, col, row) !== alphaAt(ground, sx, sy)) incorrect++;
        if (alphaAt(sorted, col, row) !== alphaAt(block, sx, sy)) incorrect++;
        if (alphaAt(sorted, col, row)) {
          seen++;
          for (let c = 0; c < 4; c++) if (sorted.data[o + c] !== enlarged.data[o + c]) incorrect++;
          if (col % scale && enlarged.data[o] !== enlarged.data[o - 4]) finer++;
        }
        if (col >= right.width) {
          const j = 4 * (row * right.width + col - right.width);
          for (let c = 0; c < 4; c++) if (right.data[j + c] !== enlarged.data[o + c]) incorrect++;
        }
      }
    }
    expect(incorrect).toBe(0);
    expect(finer).toBeGreaterThan(100);
    expect(seen).toBeGreaterThan(1000);
  });

  it('paints nothing the hydra does not know', () => {
    const { painter } = makePainter(() => false);
    const pixels = paintAll(painter);
    expect(pixels.data.every((value) => value === 0)).toBe(true);
  });

  it('paints exactly the pixels whose hex is known', () => {
    const near = (h: Hex): boolean => Math.abs(h.q) + Math.abs(h.r) + Math.abs(h.q + h.r) <= 2;
    const { painter, grid } = makePainter(near);
    const pixels = paintAll(painter);
    let painted = 0;
    let wrong = 0;
    for (let y = 0; y < SIZE.height; y++) {
      for (let x = 0; x < SIZE.width; x++) {
        const owner = painter.ownerAt(x, y);
        const shown = owner >= 0 && grid.known[owner] === 1;
        if (alphaAt(pixels, x, y) !== (shown ? 255 : 0)) wrong++;
        if (shown) painted++;
      }
    }
    expect(wrong).toBe(0);
    expect(painted).toBeGreaterThan(10000);
    // The middle of a known hex is painted, the middle of an unknown one is not.
    const known = hexToPixel(LAYOUT, { q: 1, r: -1 });
    const unknown = hexToPixel(LAYOUT, { q: 3, r: -1 });
    expect(alphaAt(pixels, ...pixelOf(known.x, known.y + 4))).toBe(255);
    expect(alphaAt(pixels, ...pixelOf(unknown.x, unknown.y + 4))).toBe(0);
  });

  it('raises known rock: its top shows above its place, a cliff below it, ground in front', () => {
    const { painter, grid } = makePainter(() => true);
    const rock = grid.index(0, 0);
    expect(painter.ownerAt(...pixelOf(0, -LIFT))).toBe(rock);
    expect(painter.ownerAt(...pixelOf(0, 6))).toBe(rock);
    const inFront = painter.ownerAt(...pixelOf(0, 24));
    expect(inFront).toBeGreaterThanOrEqual(0);
    expect(grid.rock[inFront]).toBe(0);
  });

  it('shows the ground behind rock the hydra does not know yet', () => {
    const { painter, grid } = makePainter((h) => !(h.q === 0 && h.r === 0));
    // Where known rock would show its top, the hex behind it shows instead.
    const behind = painter.ownerAt(...pixelOf(0, -LIFT - 4));
    expect(grid.rock[behind]).toBe(0);
    expect(grid.known[behind]).toBe(1);
  });

  it('lights the lip of a textured wall and cools its contact shadow', () => {
    const { painter, grid } = makePainter(() => true, 7, flat(80, 80, 80, 'rock', 64).pixels);
    const picture = paintAll(painter);
    const [x, centre] = pixelOf(0, 0);
    let foot = centre;
    while (painter.idAt(x, foot + 1) === grid.index(0, 0)) foot++;
    const channel = (up: number, c: number) => picture.data[((foot - up) * picture.width + x) * 4 + c]!;
    const middle = channel((LIFT * DENSITY) / 2, 1);
    expect(channel(LIFT * DENSITY - 1, 1)).toBeGreaterThan(middle);
    expect(channel(0, 1)).toBeLessThan(middle);
    expect(channel(0, 2)).toBeGreaterThan(channel(0, 0));
  });

  it('fades only the outer silhouette of a raised rock and restores its rim as the ground ahead is revealed', () => {
    const { painter, grid } = makePainter((h) => h.q === 0 && h.r === 0, 7, stripedWall());
    const rock = grid.index(0, 0);
    const picture = paintAll(painter, rock);
    const [x, centre] = pixelOf(0, 0);
    const rgb = (p: Pixels, y: number) => {
      const offset = (y * SIZE.width + x) * 4;
      return [...p.data.slice(offset, offset + 3)];
    };
    let top = centre, foot = centre;
    while (alphaAt(picture, x, top - 1)) top--;
    while (alphaAt(picture, x, foot + 1)) foot++;
    // Both the elevated top and the cliff meet the background without revealing the floor.
    expect(rgb(picture, top)).toEqual([5, 9, 10]);
    expect(rgb(picture, foot)).toEqual([5, 9, 10]);
    expect(rgb(picture, top + 3)[1]!).toBeLessThan(rgb(picture, top + 12)[1]!);
    // A hidden cliff beside it must have no effect, even when painting from a chunk seam.
    grid.setLook(1, 0, { texture: ROCK, rock: true });
    const split = paintAll(painter);
    const right = { x0: x, y0: 0, x1: SIZE.width, y1: SIZE.height };
    painter.paint(right, split, 0, 0);
    expect(differences(split.data, picture.data)).toBe(0);
    grid.setLook(1, 0, { texture: GROUND, rock: false });
    const full = paintAll(makePainter(() => true, 7, stripedWall()).painter);
    const middle = Math.floor((top + foot) / 2);
    expect(rgb(picture, middle)).toEqual(rgb(full, middle));

    for (const h of hexesInRange({ q: 0, r: 0 }, 1)) {
      if (h.r === 0 && h.q === 0) continue;
      grid.setKnown(h.q, h.r, true);
      painter.paint(painter.changedRect(h.q, h.r), picture, 0, 0, rock);
      expect(differences(picture.data, paintAll(painter, rock).data)).toBe(0);
    }
    expect(rgb(picture, foot)).toEqual(rgb(full, foot));
    expect(rgb(picture, foot)).not.toEqual([5, 9, 10]);
  });

  it('drops isolated specks when shrinking the wall without blending away its colours', () => {
    const wall = flat(80, 80, 80, 'rock', 3 * LIFT * DENSITY).pixels;
    const clean = paintAll(makePainter(() => true, 7, wall).painter);
    // Alternate bright and dark outliers so the picture's overall contrast adjustment stays the same.
    for (let y = 0; y < wall.height; y += 3) {
      for (let x = 0; x < wall.width; x += 3) {
        const speck = x % 6 === 0 ? 160 : 0;
        wall.data.set([speck, speck, speck], ((y + 1) * wall.width + x + 1) * 4);
      }
    }
    expect(differences(clean.data, paintAll(makePainter(() => true, 7, wall).painter).data)).toBe(0);
  });

  it('keeps textured cliffs hidden until revealed and repaints them seamlessly', () => {
    const known = (h: Hex) => h.q !== 0 || h.r !== 0;
    const { painter, grid } = makePainter(known, 7, stripedWall());
    const picture = paintAll(painter);
    expect(differences(picture.data, paintAll(makePainter(known).painter).data)).toBe(0);
    grid.setKnown(0, 0, true);
    painter.paint(painter.changedRect(0, 0), picture, 0, 0);
    expect(differences(picture.data, paintAll(painter).data)).toBe(0);
  });

  it('only adds bank shadows and reflected light once the shore is known', () => {
    const { painter, grid } = makePainter((h) => h.q === -1 && h.r === 1);
    const water = grid.index(-1, 1);
    const alone = paintAll(painter);
    // Reveal the moss immediately in front of the water and repaint just the affected region.
    grid.setKnown(-1, 2, true);
    const revealed = paintAll(painter);
    const partial = { ...alone, data: alone.data.slice() };
    painter.paint(painter.changedRect(-1, 2), partial, 0, 0);
    expect(differences(partial.data, revealed.data)).toBe(0);

    let darker = 0;
    let lighter = 0;
    for (let i = 0; i < SIZE.width * SIZE.height; i++) {
      if (painter.idAt(i % SIZE.width, Math.floor(i / SIZE.width)) !== water) continue;
      const green = i * 4 + 1;
      const change = revealed.data[green]! - alone.data[green]!;
      if (change < -20) darker++;
      if (change > 20) lighter++;
    }
    expect(darker).toBeGreaterThan(0);
    expect(lighter).toBeGreaterThan(0);
  });

  it('always paints the same map the same way, and another seed differently', () => {
    const first = paintAll(makePainter(() => true).painter);
    const again = paintAll(makePainter(() => true).painter);
    const other = paintAll(makePainter(() => true, 8).painter);
    expect(differences(again.data, first.data)).toBe(0);
    expect(differences(other.data, first.data)).toBeGreaterThan(0);
  });

  it.each([undefined, stripedWall()])('paints shores and cliffs the same in pieces as all at once (%#)', (wall) => {
    const { painter } = makePainter(() => true, 7, wall);
    const whole = paintAll(painter);
    const pieces = { width: SIZE.width, height: SIZE.height, data: new Uint8ClampedArray(SIZE.width * SIZE.height * 4) };
    for (const [x0, y0, x1, y1] of [
      [0, 0, 250, 250],
      [250, 0, SIZE.width, 250],
      [0, 250, 250, SIZE.height],
      [250, 250, SIZE.width, SIZE.height],
    ] as const) {
      // Each piece painted into its own small picture, then copied in, like the chunks on the map.
      const part = { width: x1 - x0, height: y1 - y0, data: new Uint8ClampedArray((x1 - x0) * (y1 - y0) * 4) };
      painter.paint({ x0, y0, x1, y1 }, part, x0, y0);
      for (let y = y0; y < y1; y++) pieces.data.set(part.data.subarray((y - y0) * part.width * 4, (y - y0 + 1) * part.width * 4), (y * SIZE.width + x0) * 4);
    }
    expect(differences(pieces.data, whole.data)).toBe(0);
  });

  it('draws a terrace where higher ground meets lower: a darker face along its front, its top a little lighter', () => {
    const { painter, grid } = makePainter(() => true);
    const flatPicture = paintAll(painter);
    const raised = { q: -2, r: 0 };
    grid.setLook(raised.q, raised.r, { texture: MOSS, rock: false, level: 1 });
    const terraced = paintAll(painter);
    const brightness = (p: Pixels, x: number, y: number): number => {
      const i = (y * p.width + x) * 4;
      return p.data[i]! + p.data[i + 1]! + p.data[i + 2]!;
    };
    const middle = hexToPixel(LAYOUT, raised);
    expect(brightness(terraced, ...pixelOf(middle.x, middle.y))).toBeGreaterThan(brightness(flatPicture, ...pixelOf(middle.x, middle.y)));
    // The face: pixels of the raised hex, in its lower half, much darker than before.
    let face = 0;
    for (let y = 0; y < SIZE.height; y++) {
      for (let x = 0; x < SIZE.width; x++) {
        if (painter.ownerAt(x, y) !== grid.index(raised.q, raised.r)) continue;
        if (y > pixelOf(middle.x, middle.y)[1] && brightness(terraced, x, y) < brightness(flatPicture, x, y) * 0.8) face++;
      }
    }
    expect(face).toBeGreaterThan(100);
    // Same ground everywhere else but near it.
    const farAway = hexToPixel(LAYOUT, { q: 2, r: 1 });
    expect(brightness(terraced, ...pixelOf(farAway.x, farAway.y))).toBe(brightness(flatPicture, ...pixelOf(farAway.x, farAway.y)));
  });

  it('paints terraces the same in pieces as all at once', () => {
    const { painter, grid } = makePainter(() => true);
    for (const [q, r, level] of [[-2, 0, 1], [-1, -1, 2], [1, 1, 1], [2, -1, 2]] as const) grid.setLook(q, r, { texture: MOSS, rock: false, level });
    const whole = paintAll(painter);
    const pieces = { width: SIZE.width, height: SIZE.height, data: new Uint8ClampedArray(SIZE.width * SIZE.height * 4) };
    for (const [x0, y0, x1, y1] of [
      [0, 0, 260, 210],
      [260, 0, SIZE.width, 210],
      [0, 210, 260, SIZE.height],
      [260, 210, SIZE.width, SIZE.height],
    ] as const) {
      const part = { width: x1 - x0, height: y1 - y0, data: new Uint8ClampedArray((x1 - x0) * (y1 - y0) * 4) };
      painter.paint({ x0, y0, x1, y1 }, part, x0, y0);
      for (let y = y0; y < y1; y++) pieces.data.set(part.data.subarray((y - y0) * part.width * 4, (y - y0 + 1) * part.width * 4), (y * SIZE.width + x0) * 4);
    }
    expect(differences(pieces.data, whole.data)).toBe(0);
  });

  it.each([undefined, flat(65, 80, 95, 'rock', 64).pixels])("paints a rock's own picture with just its pixels, all inside its rectangle (%#)", (wall) => {
    const { painter, grid } = makePainter(() => true, 7, wall);
    const rock = grid.index(0, 0);
    const whole = paintAll(painter);
    const block = paintAll(painter, rock);
    const rect = painter.hexRect(0, 0);
    let count = 0;
    let wrong = 0;
    let outside = 0;
    for (let y = 0; y < SIZE.height; y++) {
      for (let x = 0; x < SIZE.width; x++) {
        const i = (y * SIZE.width + x) * 4;
        if (painter.ownerAt(x, y) === rock) {
          count++;
          for (let c = 0; c < 4; c++) if (block.data[i + c] !== whole.data[i + c]) wrong++;
        } else if (block.data[i + 3] !== 0) {
          wrong++;
        }
        if (block.data[i + 3] !== 0 && !(x >= rect.x0 && x < rect.x1 && y >= rect.y0 && y < rect.y1)) outside++;
      }
    }
    expect(wrong).toBe(0);
    expect(outside).toBe(0);
    expect(count).toBeGreaterThan(500);
  });

  it('tells how dark each square shows, the quick way giving what each pixel says', () => {
    const near = (h: Hex): boolean => Math.abs(h.q) + Math.abs(h.r) + Math.abs(h.q + h.r) <= 2;
    const { painter, grid } = makePainter(near);
    // Seen around the rock, remembered further out, unknown beyond.
    const levels = new Float32Array(grid.size * grid.size).fill(1);
    for (const h of hexesInRange({ q: 0, r: 0 }, RADIUS)) {
      const distance = (Math.abs(h.q) + Math.abs(h.r) + Math.abs(h.q + h.r)) / 2;
      if (distance <= 1) levels[grid.index(h.q, h.r)] = 0;
      else if (distance <= 2) levels[grid.index(h.q, h.r)] = 0.5;
    }
    const cell = 4;
    const { values, across, down } = painter.shownLevels(levels, cell);
    expect([across, down]).toEqual([Math.ceil(SIZE.width / DENSITY / cell), Math.ceil(SIZE.height / DENSITY / cell)]);
    let wrong = 0;
    for (let y = 0; y < down; y++) {
      for (let x = 0; x < across; x++) {
        const owner = painter.ownerAt(Math.floor((x + 0.5) * cell * DENSITY), Math.floor((y + 0.5) * cell * DENSITY));
        if (values[y * across + x] !== (owner >= 0 ? levels[owner] : 1)) wrong++;
      }
    }
    expect(wrong).toBe(0);
    expect(values).toContain(0);
    expect(values).toContain(0.5);
  });

  it('works the darkness out again around changed hexes only, the same as all over', () => {
    const near = (h: Hex): boolean => Math.abs(h.q) + Math.abs(h.r) + Math.abs(h.q + h.r) <= 2;
    const { painter, grid } = makePainter(near);
    const cell = 4;
    const levels = new Float32Array(grid.size * grid.size).fill(1);
    for (const h of hexesInRange({ q: 0, r: 0 }, 1)) levels[grid.index(h.q, h.r)] = 0;
    const before = painter.shownLevels(levels, cell).values;

    // The hydra moves on: the rock and a hex beyond it come into sight, the old place is remembered.
    const changed = [grid.index(0, 0), grid.index(2, -1), grid.index(-1, 0)];
    grid.setKnown(2, -1, true);
    const after = levels.slice();
    after[changed[0]!] = 0.5;
    after[changed[1]!] = 0;
    after[changed[2]!] = 0.5;
    let area = painter.squaresAround(0, 0, cell);
    for (const index of changed.slice(1)) {
      const { q, r } = grid.hexAt(index);
      const around = painter.squaresAround(q, r, cell);
      area = { x0: Math.min(area.x0, around.x0), y0: Math.min(area.y0, around.y0), x1: Math.max(area.x1, around.x1), y1: Math.max(area.y1, around.y1) };
    }
    const partly = painter.shownLevels(after, cell, before.slice(), area).values;
    const fully = painter.shownLevels(after, cell).values;
    expect(partly).toEqual(fully);
    expect(fully).not.toEqual(before);

    // Any one hex going dark changes nothing outside its own squares.
    for (const h of hexesInRange({ q: 0, r: 0 }, RADIUS)) {
      const one = after.slice();
      one[grid.index(h.q, h.r)] = 0.25;
      const square = painter.shownLevels(one, cell, fully.slice(), painter.squaresAround(h.q, h.r, cell)).values;
      expect(square).toEqual(painter.shownLevels(one, cell).values);
    }
  });
});
