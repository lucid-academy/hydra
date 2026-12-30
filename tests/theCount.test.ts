// The count in the song as the player hears and sees it (GAME_DESIGN.md §1 „Pieśń liczy”, §5.1): the bell under the
// Serpent's lines, the Hushed horns, and the Counting Square, whose lamps the game counts for real.
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { countingSquare, isPrime, longestLitLine } from '../src/scenes/countingSquare';
import { bellGroups, hornCount, ringsAt } from '../src/scenes/theCount';

const data = loadGameData();

describe('the count in the song', () => {
  it('counts only numbers that are not made of others, smallest first', () => {
    const { groups } = data.theCount;
    expect(groups.every(isPrime)).toBe(true);
    expect([...groups].sort((a, b) => a - b)).toEqual(groups);
    expect(groups.slice(0, 4)).toEqual([2, 3, 5, 7]);
  });

  it('the bell reaches larger groups deeper down, always from two', () => {
    const shallow = bellGroups(data.theCount, 1);
    const deep = bellGroups(data.theCount, 6);
    expect(shallow[0]).toBe(2);
    expect(Math.max(...deep)).toBeGreaterThan(Math.max(...shallow));
    // A level not listed takes the one above it.
    expect(bellGroups(data.theCount, 2)).toEqual(shallow);
    expect(bellGroups(data.theCount, 7)).toEqual(deep);
  });

  it('the horns ring once a beat, a whole group before each pause', () => {
    const horns = hornCount(data.theCount);
    expect(horns.beats).toHaveLength(data.theCount.groups.reduce((a, b) => a + b, 0));
    // The first ring sets off on the first frame of a round, and rounds follow one another.
    expect(ringsAt(horns, 0)).toContain(0);
    expect(ringsAt(horns, horns.cycle)).toEqual(ringsAt(horns, 0));
    // Between the groups, a frame comes when nothing new sets off: the pause.
    const { framesPerBeat, framesBetweenGroups } = data.theCount.horns;
    const pause = 2 * framesPerBeat + framesBetweenGroups - 1;
    expect(ringsAt(horns, pause).every((age) => age > 0)).toBe(true);
  });
});

describe('the Counting Square', () => {
  const slabs = countingSquare(41, 41);
  const at = (column: number, row: number) => slabs.find((s) => s.column === column && s.row === row)!;

  it('lays 41 by 41 slabs in a spiral from 41 on the middle slab', () => {
    expect(slabs).toHaveLength(41 * 41);
    expect(at(20, 20).n).toBe(41);
    expect(at(21, 20).n).toBe(42);
    expect(at(21, 19).n).toBe(43);
    expect(new Set(slabs.map((s) => s.row * 41 + s.column)).size).toBe(41 * 41);
  });

  it('holds one straight line of forty lit lamps, from a corner through the middle', () => {
    const line = longestLitLine(slabs, 41);
    expect(line).toHaveLength(40);
    expect(line.map((s) => s.n)).toContain(41);
    expect(line[0]).toMatchObject({ column: 40, row: 0, n: 1601 });
    expect(line[39]).toMatchObject({ column: 1, row: 39, n: 1523 });
    // Euler's numbers, n² + n + 41, every one of them.
    expect(line.map((s) => s.n).sort((a, b) => a - b)).toEqual(Array.from({ length: 40 }, (_, n) => n * n + n + 41).sort((a, b) => a - b));
  });

  it('leaves the slab after the last lamp, in the far corner, dark: forty-one times forty-one', () => {
    expect(at(0, 40)).toMatchObject({ n: 41 * 41, lit: false });
  });

  it('is shown in the scene before its event, where the picture leaves the square blank', () => {
    const effects = data.eventScenes.scenes['event_countingSquare'] ?? [];
    expect(effects.some((e) => e.effect === 'countingSquare' && e.side === 41 && e.start === 41)).toBe(true);
  });
});
