// The Counting Square (GAME_DESIGN.md §5.1, Piotr 2026-12-30): a square of slabs laid in a spiral in a Hushed city,
// counted from the middle slab outwards, with a lamp lit only on the slabs whose number the song counts (numbers not
// made of others). The game counts it for real, because a picture model cannot: the Hushed began the count at
// forty-one, so one diagonal holds forty lit lamps in a row, and the slab after the last, in the far corner, is
// forty-one times forty-one, and dark. Plain numbers here (no Phaser), so the square can be tested; the drawing
// at the end is an effect of the event scene (eventScenes.json, effect "countingSquare").

import type * as Phaser from 'phaser';

export interface Slab {
  /** From the left and from the top, 0 first. */
  column: number;
  row: number;
  /** The number counted on this slab. */
  n: number;
  /** Lamp lit: a number not made of others. */
  lit: boolean;
  /** Its place along the spiral, 0 for the middle slab. */
  order: number;
}

/** Is this a number not made of others (a prime)? */
export function isPrime(n: number): boolean {
  if (n < 2 || !Number.isInteger(n)) return false;
  if (n % 2 === 0) return n === 2;
  for (let d = 3; d * d <= n; d += 2) if (n % d === 0) return false;
  return true;
}

/**
 * The square's slabs, `side` by `side` (an odd number), counted from `start` on the middle slab in a spiral: one step
 * right, then up, left, down, each leg one longer every second turn, as Ulam drew it. In spiral order.
 */
export function countingSquare(side: number, start: number): Slab[] {
  const middle = Math.floor(side / 2);
  const slabs: Slab[] = [];
  const steps: ReadonlyArray<readonly [number, number]> = [[1, 0], [0, -1], [-1, 0], [0, 1]];
  let column = middle;
  let row = middle;
  let heading = 0;
  let leg = 1;
  const add = (): void => {
    const order = slabs.length;
    slabs.push({ column, row, n: start + order, lit: isPrime(start + order), order });
  };
  add();
  while (slabs.length < side * side) {
    for (let turn = 0; turn < 2 && slabs.length < side * side; turn++) {
      const [dx, dy] = steps[heading % 4]!;
      for (let i = 0; i < leg && slabs.length < side * side; i++) {
        column += dx;
        row += dy;
        add();
      }
      heading++;
    }
    leg++;
  }
  return slabs;
}

/**
 * The longest straight run of lit lamps along a diagonal of the square, in order along it. With the count begun at
 * forty-one: forty lamps, from the top-right corner through the middle.
 */
export function longestLitLine(slabs: readonly Slab[], side: number): Slab[] {
  const at = new Map(slabs.map((s) => [s.row * side + s.column, s]));
  let best: Slab[] = [];
  // Every diagonal, walked down from its top end: leaning right (column + row) and leaning left (column - row).
  for (const lean of [1, -1] as const) {
    for (let top = -side; top < 2 * side; top++) {
      let run: Slab[] = [];
      for (let row = 0; row < side; row++) {
        const column = top + lean * row;
        if (column < 0 || column >= side) continue;
        const slab = at.get(row * side + column)!;
        if (!slab.lit) {
          run = [];
          continue;
        }
        run.push(slab);
        if (run.length > best.length) best = run.slice();
      }
    }
  }
  return best;
}

// ------------------------------------------------------------------------------------------------- the drawing

type Ink = Phaser.GameObjects.Graphics;

/** When things happen in the scene, in frames of a tenth of a second (the scene holds for eventScenes.json holdMs). */
const WAKE = { at: 3, frames: 22, trail: 1.6 } as const;
const LINE = { frames: 9 } as const;

/**
 * The square seen straight down from a tower: a faint cup on every slab, then the lamps wake one by one along the
 * spiral in the song's pulse, most go dark again, the counted ones stay lit; last, a line of gold runs across.
 * `x`, `y`: the square's top-left corner, `size`: its side, in pixels of the picture.
 */
export function countingSquareMotion(x: number, y: number, size: number, side: number, start: number): (g: Ink, frame: number) => void {
  const slabs = countingSquare(side, start);
  const line = longestLitLine(slabs, side);
  const onLine = new Map(line.map((s, i) => [s.order, i]));
  const cell = size / side;
  const total = slabs.length;
  return (g, frame) => {
    const reached = Math.max(0, Math.min(1, (frame - WAKE.at) / WAKE.frames)) * total;
    const trail = (total / WAKE.frames) * WAKE.trail;
    const lineFrom = WAKE.at + WAKE.frames + 2;
    const lineLit = Math.max(0, Math.min(1, (frame - lineFrom) / LINE.frames)) * line.length;
    const breathe = frame > lineFrom + LINE.frames ? 0.85 + 0.15 * Math.sin((frame - lineFrom) * 0.35) : 1;
    for (const slab of slabs) {
      const cx = x + (slab.column + 0.5) * cell;
      const cy = y + (slab.row + 0.5) * cell;
      // The empty cup of every lamp.
      g.fillStyle(0x6a4a20, 0.22).fillRect(cx - cell * 0.22, cy - cell * 0.22, cell * 0.44, cell * 0.44);
      if (slab.order >= reached) continue;
      const along = onLine.get(slab.order);
      if (along !== undefined && along < lineLit) {
        // The line of gold.
        g.fillStyle(0xffd27a, 0.28 * breathe).fillRect(cx - cell * 0.9, cy - cell * 0.9, cell * 1.8, cell * 1.8);
        g.fillStyle(0xfff3c4, breathe).fillRect(cx - cell * 0.36, cy - cell * 0.36, cell * 0.72, cell * 0.72);
      } else if (slab.lit) {
        g.fillStyle(0xff9e3a, 0.16).fillRect(cx - cell * 0.6, cy - cell * 0.6, cell * 1.2, cell * 1.2);
        g.fillStyle(0xffc860, 0.8).fillRect(cx - cell * 0.28, cy - cell * 0.28, cell * 0.56, cell * 0.56);
      } else {
        // Woken by the pulse, then dark again.
        const fading = 1 - (reached - slab.order) / trail;
        if (fading > 0) g.fillStyle(0xffb050, 0.55 * fading).fillRect(cx - cell * 0.26, cy - cell * 0.26, cell * 0.52, cell * 0.52);
      }
    }
  };
}
