import { describe, expect, it } from 'vitest';
import sharp from 'sharp';
import { STANDING, footfallsBetween, gaitPose } from '../src/scenes/hydraGait';
import { loadGameData } from '../src/data';

const feel = loadGameData().hydraWalk.walk;

describe('the map hydra’s heavy walk', () => {
  it('starts and ends with all four feet down', () => {
    expect(gaitPose(0, 5, feel)).toEqual(STANDING);
    const end = gaitPose(5, 5, feel);
    expect(end.walkFrame).toBeNull();
    expect(end.swinging).toBeNull();
    expect(end.along).toBe(5);
    expect(end.rise).toBe(0);
  });

  it('alternates the two painted half-cycles with the diagonal pairs, even through a lurch', () => {
    const strip = loadGameData().manifest.images.map_hydra_walk!;
    expect(strip.frames).toBe(2 * feel.framesPerHex);
    const perStep = feel.framesPerHex;
    for (let frame = 0; frame < 4 * perStep; frame++) {
      for (const fraction of [0.01, 0.99]) {
        const pose = gaitPose((frame + fraction) / perStep, 4, feel);
        expect(pose.walkFrame).toBe(frame % strip.frames!);
        expect(pose.swinging?.pair).toBe(Math.floor(pose.walkFrame! / perStep));
      }
    }
  });

  it('keeps the neck cut aligned with the still and a planted foot on one ground line', async () => {
    const { images } = loadGameData().manifest;
    const strip = images.map_hydra_walk!;
    const still = await sharp('public/' + images.map_hydra!.file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const side = still.info.width;
    const feet = new Set<number>();
    // The highest shoulder cut in mapHydra.ts starts 198px down this drawing.
    const neckEnd = 198 * side * 4;
    for (let frame = 0; frame < strip.frames!; frame++) {
      const pose = await sharp('public/' + strip.file)
        .extract({ left: side * frame, top: 0, width: side, height: side })
        .ensureAlpha().raw().toBuffer();
      expect(pose.subarray(0, neckEnd).equals(still.data.subarray(0, neckEnd)), 'neck ' + frame).toBe(true);
      let bottom = pose.length - 1;
      while (bottom >= 0 && !pose[bottom]) bottom -= 4;
      expect(bottom).toBeGreaterThan(neckEnd);
      feet.add(Math.floor(bottom / (side * 4)));
    }
    expect(feet.size).toBe(1);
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
