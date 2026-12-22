// The depth levels of the underground (GAME_DESIGN.md §5.1): level -1 with the lair is the run's own map, and the
// deeper ones (-2 to -5) are made when the hydra first goes down to them. Kept apart from world.ts so the biome rules
// can use it too.

import type { Layer } from '../map';
import type { RunState, UndergroundLevel } from './types';

/**
 * The level of the underground on a layer, with what the hydra knows of it: the deep level she is on for `deep`,
 * otherwise level -1 (also for the surface, which lies over it).
 */
export function levelOf(state: RunState, layer: Layer = state.hydra.layer): UndergroundLevel {
  if (layer !== 'deep') return state;
  const level = state.depths.levels[String(state.depths.level)];
  if (!level) throw new Error(`depth level -${state.depths.level} has not been made`);
  return level;
}

/** How deep the hydra is: 1 on level -1 and on the surface, 2 to 5 on the deeper levels. */
export function depthNow(state: RunState): number {
  return state.hydra.layer === 'deep' ? state.depths.level : 1;
}

/** Is this layer under the ground (level -1 or deeper)? */
export function isBelow(layer: Layer): boolean {
  return layer !== 'surface';
}
