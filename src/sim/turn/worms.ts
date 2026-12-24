// The Cinderkin on the deep levels (GAME_DESIGN.md §1, §5.1; depths.json cinderkin): the "robale" crawl about, grazing on
// the heat in the rock. On -3 they are shy and go down into the floor before the hydra gets near (traces, no contact);
// from -4 on she can walk up to one, which opens an event (no battles). One that went down comes up again elsewhere.
// Only the level the hydra is on has world turns: the others wait as she left them.

import { hexDistance, hexEquals, hexKey, hexNeighbors } from '../hex';
import type { Hex } from '../hex';
import type { Tile } from '../map';
import { Rng } from '../rng';
import { depthNow, levelOf } from './levels';
import { conditionsHold, openEvent } from './story';
import type { RunEvent, RunRules, RunState, UndergroundLevel, Worm } from './types';

/** The rules of the level the hydra is on, or null where no Cinderkin crawl (or she is not down in the deep). */
function levelRules(state: RunState, rules: RunRules): { count: number; shy: boolean } | null {
  if (state.hydra.layer !== 'deep') return null;
  return rules.depths.cinderkin.levels.find((l) => l.level === depthNow(state)) ?? null;
}

/** A fresh stream of numbers for this level and turn: the same run and the same moves give the same crawling. */
function turnRng(state: RunState, salt: number): Rng {
  return new Rng((state.seed ^ Math.imul(depthNow(state), 0x2c1b3c6d) ^ Math.imul(state.turn, 0x297a2d39) ^ salt) >>> 0);
}

/** Ground a Cinderkin crawls over: open, dry, with nothing standing on it. */
function crawlable(tile: Tile | undefined, rules: RunRules): tile is Tile {
  return tile !== undefined && tile.object === null && tile.terrain !== 'water' && rules.terrain[tile.terrain].moveCost !== null && tile.region !== 'outside';
}

/** The Cinderkin of the level the hydra is on (none where none crawl). */
export function wormsHere(state: RunState): readonly Worm[] {
  return state.hydra.layer === 'deep' ? (levelOf(state).worms ?? []) : [];
}

export function wormAt(state: RunState, at: Hex): Worm | undefined {
  return wormsHere(state).find((w) => hexEquals(w.at, at));
}

/** A free hex for a Cinderkin to come up on, at least `away` hexes from the hydra; null when there is none. */
function surfacingSpot(state: RunState, level: UndergroundLevel, rules: RunRules, away: number, rng: Rng): Hex | null {
  const taken = new Set((level.worms ?? []).map((w) => hexKey(w.at)));
  const spots = [...level.map.tiles.values()]
    .filter((t) => t.region === 'ring' && crawlable(t, rules) && !taken.has(hexKey(t.hex)) && hexDistance(t.hex, state.hydra.position) >= away)
    .map((t) => t.hex);
  return spots.length > 0 ? rng.pick(spots) : null;
}

function newWorm(state: RunState, at: Hex): Worm {
  return { id: `w${state.nextId++}`, at, goal: null, trail: [] };
}

/** The first time a level has a world turn, its Cinderkin are already out there, away from the hydra. */
function ensureWorms(state: RunState, rules: RunRules, count: number): Worm[] {
  const level = levelOf(state);
  if (level.worms) return level.worms;
  level.worms = [];
  level.wormReturns = [];
  const rng = turnRng(state, 0x5eed);
  for (let i = 0; i < count; i++) {
    const at = surfacingSpot(state, level, rules, rules.depths.cinderkin.returnAwayFrom, rng);
    if (at) level.worms.push(newWorm(state, at));
  }
  return level.worms;
}

/** She has come onto a level: its Cinderkin are out there already (made the first time). */
export function wormsArrive(state: RunState, rules: RunRules): void {
  const here = levelRules(state, rules);
  if (here) ensureWorms(state, rules, here.count);
}

/** A Cinderkin goes down into the floor; it comes up again elsewhere a few turns later. */
function burrow(state: RunState, worm: Worm, rules: RunRules, rng: Rng, events: RunEvent[]): void {
  const level = levelOf(state);
  level.worms = (level.worms ?? []).filter((w) => w !== worm);
  const [fewest, most] = rules.depths.cinderkin.returnAfterTurns;
  (level.wormReturns ??= []).push(state.turn + rng.int(fewest, most));
  events.push({ type: 'wormBurrowed', wormId: worm.id, at: worm.at });
}

/** The way from `from` to `goal` over crawlable ground, searched no further than `reach` hexes from `from`; [] if none. */
function wayTo(state: RunState, rules: RunRules, from: Hex, goal: Hex, reach: number, blocked: Set<string>): Hex[] {
  const level = levelOf(state);
  const came = new Map<string, Hex | null>([[hexKey(from), null]]);
  const queue: Hex[] = [from];
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i]!;
    if (hexEquals(here, goal)) {
      const path: Hex[] = [];
      for (let h: Hex | null = here; h && !hexEquals(h, from); h = came.get(hexKey(h)) ?? null) path.unshift(h);
      return path;
    }
    for (const n of hexNeighbors(here)) {
      const key = hexKey(n);
      if (came.has(key) || blocked.has(key) || hexDistance(n, from) > reach) continue;
      if (!crawlable(level.map.tiles.get(key), rules)) continue;
      came.set(key, here);
      queue.push(n);
    }
  }
  return [];
}

/**
 * The world turn of the Cinderkin on the hydra's level: those due come up again, the shy go down if she is near, the
 * rest crawl on towards where they are going (picking somewhere new when they get there or can't).
 */
export function wormsTurn(state: RunState, rules: RunRules, events: RunEvent[]): void {
  const here = levelRules(state, rules);
  if (!here) return;
  const cinderkin = rules.depths.cinderkin;
  const rng = turnRng(state, 0x7a11);
  const level = levelOf(state);
  ensureWorms(state, rules, here.count);

  // Those whose time has come up again, far from her.
  const due = (level.wormReturns ?? []).filter((t) => t <= state.turn);
  level.wormReturns = (level.wormReturns ?? []).filter((t) => t > state.turn);
  for (let i = 0; i < due.length; i++) {
    const at = surfacingSpot(state, level, rules, cinderkin.returnAwayFrom, rng);
    if (!at) continue;
    const worm = newWorm(state, at);
    level.worms!.push(worm);
    events.push({ type: 'wormSurfaced', wormId: worm.id, at });
  }

  for (const worm of [...level.worms!]) {
    if (here.shy && hexDistance(worm.at, state.hydra.position) <= cinderkin.shyWithin) {
      burrow(state, worm, rules, rng, events);
      continue;
    }
    const others = new Set(level.worms!.filter((w) => w !== worm).map((w) => hexKey(w.at)));
    others.add(hexKey(state.hydra.position));
    let path = worm.goal ? wayTo(state, rules, worm.at, worm.goal, cinderkin.wanderRadius * 2, others) : [];
    if (path.length === 0) {
      const options = [...level.map.tiles.values()]
        .filter((t) => crawlable(t, rules) && !others.has(hexKey(t.hex)) && hexDistance(t.hex, worm.at) <= cinderkin.wanderRadius && hexDistance(t.hex, worm.at) >= 2)
        .map((t) => t.hex)
        .sort((a, b) => hexKey(a).localeCompare(hexKey(b)));
      worm.goal = options.length > 0 ? rng.pick(options) : null;
      path = worm.goal ? wayTo(state, rules, worm.at, worm.goal, cinderkin.wanderRadius * 2, others) : [];
    }
    for (const step of path.slice(0, cinderkin.movement)) {
      worm.trail.unshift(worm.at);
      worm.at = step;
    }
    worm.trail = worm.trail.slice(0, cinderkin.trailLength);
    if (worm.goal && hexEquals(worm.at, worm.goal)) worm.goal = null;
    if (path.length === 0) worm.goal = null;
    // Coming her way, a shy one thinks better of it.
    if (here.shy && hexDistance(worm.at, state.hydra.position) <= cinderkin.shyWithin) burrow(state, worm, rules, rng, events);
  }
}

/**
 * The hydra has taken a step on her level: a shy Cinderkin she comes near goes down into the floor, and one she walks
 * onto is met (its event opens, then it goes down). Returns whether her move stops here.
 */
export function wormsNoticeHydra(state: RunState, rules: RunRules, events: RunEvent[]): boolean {
  const here = levelRules(state, rules);
  const worms = levelOf(state).worms;
  if (!here || !worms || worms.length === 0) return false;
  const cinderkin = rules.depths.cinderkin;
  const rng = turnRng(state, 0xb0b);
  const at = state.hydra.position;
  if (here.shy) {
    for (const worm of [...worms]) if (hexDistance(worm.at, at) <= cinderkin.shyWithin) burrow(state, worm, rules, rng, events);
    return false;
  }
  const met = worms.find((w) => hexEquals(w.at, at));
  if (!met) return false;
  const { story } = state;
  const eventId =
    cinderkin.meetEvents.find((id) => {
      const e = rules.story.events.find((ev) => ev.id === id);
      return e !== undefined && !(e.once && story.seen.includes(e.id)) && conditionsHold(state, e.conditions);
    }) ?? null;
  events.push({ type: 'wormMet', wormId: met.id, at, eventId });
  burrow(state, met, rules, rng, events);
  if (eventId === null) return false;
  openEvent(state, at, eventId, rules, events);
  return true;
}
