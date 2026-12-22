import { describe, expect, it } from 'vitest';
import { STANDING, footfallsBetween, gaitPose } from '../src/scenes/hydraGait';
import { loadGameData } from '../src/data';

const feel = loadGameData().hydraWalk.walk;

describe('the map hydra’s heavy walk', () => {
  it('starts and ends with all four feet down', () => {
    expect(gaitPose(0, 5, feel)).toEqual(STANDING);
    const end = gaitPose(5, 5, feel);
    expect(end.swinging).toBeNull();
    expect(end.along).toBe(5);
    expect(end.rise).toBe(0);
  });

  it('never goes back along its way, however heavy the lurch', () => {
    for (const lurch of [0, feel.lurch, 0.95]) {
      let previous = -1;
      for (let t = 0; t <= 6; t += 0.01) {
        const { along } = gaitPose(t, 6, { ...feel, lurch });
        expect(along).toBeGreaterThanOrEqual(previous - 1e-9);
        previous = along;
      }
    }
  });

  it('is on each hex at its footfall and swings the diagonal pairs in turn', () => {
    expect(gaitPose(2, 6, feel).along).toBeCloseTo(2);
    expect(gaitPose(0.5, 6, feel).swinging?.pair).toBe(0);
    expect(gaitPose(1.5, 6, feel).swinging?.pair).toBe(1);
    expect(gaitPose(2.5, 6, feel).swinging?.pair).toBe(0);
  });

  it('lands once per hex, each footfall once, however the frames fall', () => {
    const frames = [0, 0.3, 0.99, 1, 1.7, 2.2, 3.9, 4];
    const falls = frames.slice(1).flatMap((to, i) => footfallsBetween(frames[i]!, to, 4));
    expect(falls.map((f) => f.step)).toEqual([1, 2, 3, 4]);
    expect(falls.map((f) => f.pair)).toEqual([0, 1, 0, 1]);
  });

  it('nods and squashes only after a foot has come down', () => {
    expect(gaitPose(0.2, 4, feel).nod).toBe(0);
    expect(gaitPose(1.2, 4, feel).nod).toBeGreaterThan(0);
    expect(gaitPose(1.05, 4, feel).scaleY).toBeLessThan(1);
  });
});
