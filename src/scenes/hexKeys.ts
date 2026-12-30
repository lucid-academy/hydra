// Moving the hydra a hex at a time with the arrows and the number pad, as in Heroes. Pure, no Phaser, so it is tested.
//
// The map's hexes are pointy-top, so each has neighbours east, west and on four diagonals, but none straight up or
// down. Up and down therefore zigzag between the two upper (or lower) diagonals, so the hydra keeps to one column.

import { hex } from '../sim/hex';
import type { Hex } from '../sim/hex';

/** The six hex neighbours, plus up and down, which zigzag. */
export type StepKey = 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw' | 'up' | 'down';

const STEPS: Readonly<Record<Exclude<StepKey, 'up' | 'down'>, Hex>> = {
  e: hex(1, 0),
  w: hex(-1, 0),
  ne: hex(1, -1),
  nw: hex(0, -1),
  se: hex(0, 1),
  sw: hex(-1, 1),
};

/**
 * Which step a key means, by the key's code (so the number pad works with Num Lock on or off, on any layout):
 * arrows left/right and 4/6 go west/east, 7/9 up-left/up-right, 1/3 down-left/down-right, arrows up/down and 8/2
 * straight up and down (zigzag). Null for any other key.
 */
export function stepKeyFor(code: string): StepKey | null {
  switch (code) {
    case 'ArrowRight':
    case 'Numpad6':
      return 'e';
    case 'ArrowLeft':
    case 'Numpad4':
      return 'w';
    case 'Numpad9':
      return 'ne';
    case 'Numpad7':
      return 'nw';
    case 'Numpad3':
      return 'se';
    case 'Numpad1':
      return 'sw';
    case 'ArrowUp':
    case 'Numpad8':
      return 'up';
    case 'ArrowDown':
    case 'Numpad2':
      return 'down';
    default:
      return null;
  }
}

/**
 * The steps to try for a key, best first, and the drift each leaves: `drift` is how far the hydra has wandered
 * sideways (in half hexes, right positive) while going straight up or down. Up and down lean back toward the column
 * she started in, and try the other diagonal if the first is blocked. Any other step starts a new column (drift 0).
 */
export function stepOptions(key: StepKey, drift: number): { step: Hex; drift: number }[] {
  if (key === 'up' || key === 'down') {
    const [right, left] = key === 'up' ? [STEPS.ne, STEPS.nw] : [STEPS.se, STEPS.sw];
    const goRight = { step: right, drift: drift + 1 };
    const goLeft = { step: left, drift: drift - 1 };
    return drift > 0 ? [goLeft, goRight] : [goRight, goLeft];
  }
  return [{ step: STEPS[key], drift: 0 }];
}
