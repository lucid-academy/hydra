import { describe, expect, it } from 'vitest';
import { stepKeyFor, stepOptions } from '../src/scenes/hexKeys';
import { hexAdd, hexToPixel, hex } from '../src/sim/hex';

const layout = { columnWidth: 30, rowHeight: 18, originX: 0, originY: 0 };

describe('stepping the hydra with the arrows and the number pad', () => {
  it('reads the number pad by its code, Num Lock on or off', () => {
    expect(stepKeyFor('Numpad7')).toBe('nw');
    expect(stepKeyFor('Numpad3')).toBe('se');
    expect(stepKeyFor('ArrowUp')).toBe('up');
    expect(stepKeyFor('Numpad5')).toBeNull();
    expect(stepKeyFor('KeyW')).toBeNull();
  });

  it('every step goes to a neighbour, the way the key points on screen', () => {
    const here = hex(3, 4);
    const at = hexToPixel(layout, here);
    const dirs = { e: [1, 0], w: [-1, 0], ne: [1, -1], nw: [-1, -1], se: [1, 1], sw: [-1, 1] } as const;
    for (const [key, [sx, sy]] of Object.entries(dirs)) {
      const to = hexToPixel(layout, hexAdd(here, stepOptions(key as keyof typeof dirs, 0)[0]!.step));
      expect(Math.sign(Math.round(to.x - at.x))).toBe(sx);
      expect(Math.sign(Math.round(to.y - at.y))).toBe(sy);
    }
  });

  it('straight up zigzags and stays in its column', () => {
    let here = hex(0, 0);
    let drift = 0;
    const start = hexToPixel(layout, here);
    for (let i = 0; i < 6; i++) {
      const [best] = stepOptions('up', drift);
      here = hexAdd(here, best!.step);
      drift = best!.drift;
      expect(Math.abs(hexToPixel(layout, here).x - start.x)).toBeLessThanOrEqual(layout.columnWidth / 2);
    }
    expect(hexToPixel(layout, here).y).toBeLessThan(start.y);
    expect(stepOptions('down', 1).map((o) => o.drift)).toEqual([0, 2]);
  });
});
