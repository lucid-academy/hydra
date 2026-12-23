import { describe, expect, it } from 'vitest';
import { featherEdges } from '../src/scenes/featherEdges';

function square(width: number, height: number, inset: number): Uint8ClampedArray {
  const px = new Uint8ClampedArray(width * height * 4);
  for (let y = inset; y < height - inset; y++) for (let x = inset; x < width - inset; x++) px[(y * width + x) * 4 + 3] = 255;
  return px;
}
const alpha = (px: Uint8ClampedArray, width: number, x: number, y: number) => px[(y * width + x) * 4 + 3]!;

describe('featherEdges', () => {
  it('fades towards the outline and keeps the middle', () => {
    const px = square(40, 40, 5);
    featherEdges(px, 40, 40, 8);
    expect(alpha(px, 40, 20, 20)).toBe(255);
    expect(alpha(px, 40, 5, 20)).toBeLessThan(20);
    expect(alpha(px, 40, 8, 20)).toBeGreaterThan(alpha(px, 40, 6, 20));
    expect(alpha(px, 40, 2, 20)).toBe(0);
  });

  it('treats each frame of a sheet apart', () => {
    const px = square(40, 20, 0);
    featherEdges(px, 40, 20, 6, 20, 20);
    // The shared border between the two frames fades on both sides.
    expect(alpha(px, 40, 19, 10)).toBeLessThan(20);
    expect(alpha(px, 40, 20, 10)).toBeLessThan(20);
    expect(alpha(px, 40, 10, 10)).toBe(255);
  });
});
