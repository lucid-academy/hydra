// Cinderkin coming through the walls (GAME_DESIGN.md §5.1 "Otwory po Cinderkin", Piotr's decision of 2026-12-24;
// depths.json cinderkinBreakthrough). On the levels where Cinderkin roam, now and then one comes out of a rock wall
// the hydra can see, melts a hole in it and goes back. An ordinary Cinderkin is smaller than the hydra, so its hole is
// only a hole: the rock stays rock. Rarely (at most once a level, for now) a great Cinderkin comes instead and melts a
// tunnel she can walk through. Both holes stay on the level (UndergroundLevel.holes), saved with it.

import { hexDistance, hexKey, hexNeighbors, HEX_DIRECTIONS } from '../hex';
import type { Hex } from '../hex';
import type { Tile } from '../map';
import { Rng } from '../rng';
import { depthNow, levelOf } from './levels';
import { look, tileAt } from './world';
import type { RunEvent, RunRules, RunState } from './types';

export type HoleSize = 'small' | 'great';

function turnRng(state: RunState): Rng {
  return new Rng((state.seed ^ Math.imul(depthNow(state), 0x51ed270b) ^ Math.imul(state.turn, 0x3c6ef372) ^ 0xb7ea) >>> 0);
}

/** Plain rock of the rings and bands, seen right now, far enough from the hydra, without a hole yet. */
function wallCandidate(state: RunState, tile: Tile | undefined, minDistance: number, holes: Readonly<Record<string, HoleSize>>): tile is Tile {
  if (!tile || tile.terrain !== 'rock' || tile.chasm || tile.object !== null) return false;
  if (tile.region !== 'ring' && tile.region !== 'band') return false;
  const key = hexKey(tile.hex);
  return levelOf(state).visibility.get(key) === 'visible' && holes[key] === undefined && hexDistance(state.hydra.position, tile.hex) >= minDistance;
}

const isOpen = (tile: Tile | undefined) => tile !== undefined && tile.terrain !== 'rock' && tile.region !== 'outside';

/** Which of the six neighbours (by HEX_DIRECTIONS index) are open ground. */
function openSides(state: RunState, at: Hex): number[] {
  const sides: number[] = [];
  hexNeighbors(at).forEach((n, d) => { if (isOpen(tileAt(state, n))) sides.push(d); });
  return sides;
}

/** A wall for an ordinary Cinderkin: any visible rock face; one facing the viewer (open ground below it) if there is one. */
function smallSpot(state: RunState, minDistance: number, holes: Readonly<Record<string, HoleSize>>, rng: Rng): Hex | null {
  const walls: Hex[] = [];
  const facing: Hex[] = [];
  for (const tile of levelOf(state).map.tiles.values()) {
    if (!wallCandidate(state, tile, minDistance, holes)) continue;
    const open = hexNeighbors(tile.hex).filter((n) => isOpen(tileAt(state, n)));
    if (open.length === 0) continue;
    walls.push(tile.hex);
    if (open.some((n) => n.r > tile.hex.r)) facing.push(tile.hex);
  }
  const pool = facing.length > 0 ? facing : walls;
  return pool.length > 0 ? rng.pick(pool) : null;
}

/**
 * A wall for the great Cinderkin: one rock hex with open ground on two sides that do not touch each other, so the
 * tunnel joins two places instead of making a dent.
 */
function greatSpot(state: RunState, minDistance: number, holes: Readonly<Record<string, HoleSize>>, rng: Rng): Hex | null {
  const spots: Hex[] = [];
  for (const tile of levelOf(state).map.tiles.values()) {
    if (!wallCandidate(state, tile, minDistance, holes)) continue;
    const sides = openSides(state, tile.hex);
    const apart = sides.some((a) => sides.some((b) => {
      const gap = Math.abs(a - b);
      return gap >= 2 && gap <= HEX_DIRECTIONS.length - 2;
    }));
    if (apart) spots.push(tile.hex);
  }
  return spots.length > 0 ? rng.pick(spots) : null;
}

/** The world turn's chance of a Cinderkin coming through a wall on the hydra's level. */
export function breakthroughTurn(state: RunState, rules: RunRules, events: RunEvent[]): void {
  if (state.hydra.layer !== 'deep') return;
  if (!rules.depths.cinderkin.levels.some((l) => l.level === depthNow(state))) return;
  const rule = rules.depths.cinderkinBreakthrough;
  const level = levelOf(state);
  const holes = (level.holes ??= {});
  const rng = turnRng(state);

  if ((!rule.greatOncePerLevel || !level.greatCinderkinCame) && rng.chance(rule.greatChancePerTurn)) {
    const at = greatSpot(state, rule.greatMinDistance, holes, rng);
    if (at) {
      const tile = tileAt(state, at)!;
      tile.terrain = rule.greatTunnelGround;
      holes[hexKey(at)] = 'great';
      level.greatCinderkinCame = true;
      events.push({ type: 'cinderBreakthrough', at, size: 'great' });
      look(state, rules);
      return;
    }
  }
  if (rng.chance(rule.chancePerTurn)) {
    const at = smallSpot(state, rule.minDistance, holes, rng);
    if (at) {
      holes[hexKey(at)] = 'small';
      events.push({ type: 'cinderBreakthrough', at, size: 'small' });
    }
  }
}

/** The holes on the hydra's level (none above ground). */
export function holesHere(state: RunState): Readonly<Record<string, HoleSize>> {
  return state.hydra.layer === 'deep' ? (levelOf(state).holes ?? {}) : {};
}
