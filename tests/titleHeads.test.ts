import { describe, expect, it } from 'vitest';
import { BREATHS, HEADS, onHead, pose, saliva, type Point } from '../src/scenes/titleHeads';

function distance([x, y]: Point, [a, b]: Point): number {
  return Math.hypot(x - a, y - b);
}

describe('painted title hydra', () => {
  it('moves every head visibly in the opening second, in different directions', () => {
    const travel = HEADS.map(head => {
      const start = onHead(head, head.eye, 0);
      const end = onHead(head, head.eye, 1);
      expect(distance(start, end)).toBeGreaterThan(5); // about four pixels on a 1280px display
      return end[0] - start[0];
    });
    expect(travel).toHaveLength(8);
    expect(Math.max(...travel)).toBeGreaterThan(0);
    expect(Math.min(...travel)).toBeLessThan(0);
  });

  it('keeps the neck attached and the jaw and eye the same distance apart', () => {
    for (const head of HEADS) {
      for (const t of [-0.5, 0, 1.75, 4, 6.85, 10.1]) {
        const { bend } = pose(head, t);
        expect(distance(head.root, bend)).toBeCloseTo(distance(head.root, head.joint));
        expect(distance(bend, onHead(head, head.joint, t))).toBeCloseTo(0);
        const eye = onHead(head, head.eye, t);
        const jaw = onHead(head, head.drip, t);
        expect(distance(eye, jaw)).toBeCloseTo(distance(head.eye, head.drip));
      }
    }
  });

  it('keeps each muzzle in continuous motion as a new breath starts', () => {
    for (const { head, delay, lips } of BREATHS) {
      const t = delay - 0.55;
      const before = onHead(head, lips, t - 0.001);
      const after = onHead(head, lips, t + 0.001);
      expect(distance(before, after)).toBeLessThan(0.25);
    }
  });

  it('pins each strand to its moving jaw and releases the bead from its tip', () => {
    for (const head of HEADS) {
      const release = 6 - saliva(head, 6).age;
      const before = saliva(head, release - 0.0001);
      const after = saliva(head, release + 0.0001);
      expect(distance(before.tip, after.drop!)).toBeLessThan(0.1);
      const later = saliva(head, release + 0.2);
      expect(later.jaw).toEqual(onHead(head, head.drip, release + 0.2));
      expect(distance(later.tip, later.jaw)).toBeLessThan(distance(before.tip, before.jaw));
      expect(later.drop![1]).toBeGreaterThan(after.drop![1]);
      expect(saliva(head, release + 0.8).drop).toBeUndefined();
    }
  });
});
