// What world events (worldEvents.ts) leave on a level for a while, looked up by the biome rules and the map: a cloud
// of spores from a burst puffball hides the ground like the Fungal Deeps' own clouds. Kept apart so the biome rules
// can use it without the rest of the world events.

import { hexDistance } from '../hex';
import type { Hex } from '../hex';
import type { UndergroundLevel } from './types';
import type { WorldEffectOnLevel } from './worldEventTypes';

type SporeBurst = Extract<WorldEffectOnLevel, { kind: 'spores' }>;

/** The burst cloud of spores over a hex of a level this turn, if any (the Order sees her inside it only this close). */
export function sporeBurstOver(level: UndergroundLevel, h: Hex, turn: number): SporeBurst | null {
  for (const effect of level.worldEffects ?? []) {
    if (effect.kind === 'spores' && effect.until > turn && hexDistance(effect.at, h) <= effect.radius) return effect;
  }
  return null;
}

/** Does any burst cloud of spores lie on this level this turn? */
export function sporeBurstsOn(level: UndergroundLevel, turn: number): boolean {
  return (level.worldEffects ?? []).some((e) => e.kind === 'spores' && e.until > turn);
}
