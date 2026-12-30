// Each biome's own rule on the map (GAME_DESIGN.md §9.2, the Big World): salt glare, roots that hide the hydra, crypts
// that carry sound, spore clouds nobody sees through. The numbers live in biomes.json (mapRule); the currents of the
// Flooded Caves are fast lanes (lanes.ts). Rules hold under the ground only (every depth level).

import { hexKey } from '../hex';
import type { Hex } from '../hex';
import type { Layer, Tile } from '../map';
import { hash2, smoothNoise2 } from '../noise';
import { isBelow, levelOf } from './levels';
import type { BiomeMapRule, RunRules, RunState } from './types';
import { sporeBurstOver, sporeBurstsOn } from './worldEffects';

/** The rule of the biome a hex of a layer lies in, or null (the surface, the lair's swamp, a biome without one). */
export function biomeRuleAt(state: RunState, layer: Layer, h: Hex, rules: RunRules): BiomeMapRule | null {
  if (!isBelow(layer)) return null;
  const tile = levelOf(state, layer).map.tiles.get(hexKey(h));
  return (tile && rules.biomeRules[tile.biome]) ?? null;
}

/** The rule of the biome where the hydra stands now. */
export function biomeRuleHere(state: RunState, rules: RunRules): BiomeMapRule | null {
  return biomeRuleAt(state, state.hydra.layer, state.hydra.position, rules);
}

/**
 * Is there a spore cloud over this underground tile (of the level on `layer`) this turn? Clouds lie over open ground of
 * a biome with sporeClouds, where smooth noise over the hexes is thick enough; the noise moves `driftPerTurn` hexes a
 * turn, one way per world. A puffball burst by a world event (worldEffects.ts) makes a cloud of its own, anywhere.
 */
export function sporeCloudOver(state: RunState, tile: Tile | undefined, rules: RunRules, layer: Layer = state.hydra.layer): boolean {
  if (!tile || tile.terrain === 'rock') return false;
  if (isBelow(layer) && sporeBurstOver(levelOf(state, layer), tile.hex, state.turn)) return true;
  const clouds = rules.biomeRules[tile.biome]?.sporeClouds;
  if (!clouds) return false;
  // Where the hex is on a square grid (axial columns lean), so the clouds come out round.
  const x = tile.hex.q + tile.hex.r / 2;
  const y = tile.hex.r * 0.866;
  const angle = hash2(1, 2, state.seed ^ 0x5b0e5) * Math.PI * 2;
  const moved = clouds.driftPerTurn * state.turn;
  const n = smoothNoise2((x - Math.cos(angle) * moved) / clouds.size, (y - Math.sin(angle) * moved) / clouds.size, state.seed ^ 0x5b0e5);
  return n > clouds.thickerThan;
}

/** Keys of the underground hexes under a spore cloud this turn, among those given (for drawing them). */
export function sporeCloudKeys(state: RunState, keys: Iterable<string>, rules: RunRules): Set<string> {
  const covered = new Set<string>();
  for (const key of keys) if (sporeCloudOver(state, levelOf(state).map.tiles.get(key), rules)) covered.add(key);
  return covered;
}

/** What blocks sight on a layer besides rock: spore clouds, underground. */
export function sightBlockedBy(state: RunState, layer: Layer, rules: RunRules): ((h: Hex) => boolean) | undefined {
  if (!isBelow(layer)) return undefined;
  const level = levelOf(state, layer);
  if (!Object.values(rules.biomeRules).some((r) => r.sporeClouds) && !sporeBurstsOn(level, state.turn)) return undefined;
  return (h) => sporeCloudOver(state, level.map.tiles.get(hexKey(h)), rules, layer);
}

/**
 * How close the Order must be to notice the hydra where she stands, at most (Infinity when nothing hides her): roots
 * of the Root Tangle, a spore cloud of the Fungal Deeps.
 */
export function hiddenUnlessWithin(state: RunState, rules: RunRules): number {
  // A condition can hide her anywhere (Lurking, after Wait).
  let within = Infinity;
  for (const c of state.hydra.conditions) within = Math.min(within, rules.conditions[c.id]?.seenWithin ?? Infinity);
  // A cloud from a burst puffball (a world event) hides her in any biome.
  const burst = isBelow(state.hydra.layer) ? sporeBurstOver(levelOf(state), state.hydra.position, state.turn) : null;
  if (burst) within = Math.min(within, burst.seenWithin);
  const rule = biomeRuleHere(state, rules);
  if (!rule) return within;
  const tile = levelOf(state).map.tiles.get(hexKey(state.hydra.position));
  if (rule.hiding && tile && rule.hiding.grounds.includes(tile.terrain)) within = Math.min(within, rule.hiding.seenWithin);
  if (rule.sporeClouds && sporeCloudOver(state, tile, rules)) within = Math.min(within, rule.sporeClouds.seenWithin);
  return within;
}
