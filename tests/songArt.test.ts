import sharp from 'sharp';
import { expect, it } from 'vitest';
import { loadGameData } from '../src/data';

// Count the puzzle clues in the PNG the player sees, after import and downsampling.
async function pixels(key: string) {
  const { data, info } = await sharp('public/images/' + key + '.png').removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgb = new Uint8Array(data);
  return (x: number, y: number) => {
    const start = 3 * (info.width * Math.round(y) + Math.round(x));
    return rgb.subarray(start, start + 3);
  };
}

it('leaves only the fundamental and prime harmonics open', async () => {
  const at = await pixels('event_openPipes');
  const open = [];
  for (let n = 1; n <= 13; n++) {
    const x = 191 + (n - 1) * 24;
    const lip = 179 - Math.round(169 / n);
    if (Math.max(...at(x, lip)) < 12) open.push(n);
    else expect(at(x, lip - 5)[1], 'felt plug ' + n).toBeGreaterThan(80);
  }
  expect(open).toEqual([1, 2, 3, 5, 7, 11, 13]);
});

it('shows seven and eleven teeth and keeps the inlays apart', async () => {
  const at = await pixels('event_twoWheels');
  for (const [cx, radius, count] of [[287, 47.4, 7], [396, 71.6, 11]] as const) {
    // Sweep each rim between root and tip. A seven-sample majority ignores isolated glints.
    const edge = Array.from({ length: 360 }, (_, d) => {
      const angle = d * Math.PI / 180;
      return Math.max(...at(cx + radius * Math.cos(angle), 101 + radius * Math.sin(angle))) >= 56;
    });
    const teeth = edge.map((_, d) => [-3, -2, -1, 0, 1, 2, 3].filter(i => edge[(d + i + 360) % 360]).length > 3);
    expect(teeth.filter((on, d) => on && !teeth[(d + 359) % 360])).toHaveLength(count);
  }
  for (const x of [249, 459]) {
    const [r, g, b] = at(x, 83);
    expect(Math.min(g!, b!) - r!).toBeGreaterThan(90);
  }
});

it('keeps the lamp spiral on blank stone above the scene fade', async () => {
  const at = await pixels('event_countingSquare');
  const square = loadGameData().eventScenes.scenes.event_countingSquare!.find(e => e.effect === 'countingSquare')!;
  expect(square.y + square.size).toBeLessThanOrEqual(180);
  for (let i = 0; i < square.side; i++) {
    for (let j = 0; j < square.side; j++) {
      const cell = square.size / square.side;
      const stone = at(square.x + (i + 0.5) * cell, square.y + (j + 0.5) * cell);
      expect(Math.max(...stone)).toBeLessThan(80);
    }
  }
});
