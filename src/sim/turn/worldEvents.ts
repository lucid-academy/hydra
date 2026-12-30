// The world's own events (Piotr 2026-12-30, thread "Dodaj losowe zdarzenia na początku tury"; worldEvents.json): at
// the start of a turn the world round the hydra sometimes does something by itself, by depth level and biome. A tunnel
// comes down, the water rises, a puffball bursts, a hymn carries through the rock, the Order rings its bells. Not every
// turn, never the same one twice in a row, and the serious ones are announced a turn before, with where, so she can
// get out of the way. Everything random comes from a stream of its own (the run's seed, the turn, the draws so far), so
// the same moves give the same events.

import { HEX_DIRECTIONS, hexAdd, hexDistance, hexEquals, hexKey, hexNeighbors, hexesInRange } from '../hex';
import type { Hex } from '../hex';
import type { Tile } from '../map';
import { Rng } from '../rng';
import { depthNow, isBelow, levelOf } from './levels';
import { fray } from './madness';
import { orderEntrances, orderHomes, sendPatrolDownTo, sendPatrolTo } from './order';
import { conditionsHold, placeLead } from './story';
import { clearMist, hasMist, putMist } from './surface';
import { gainResonance } from './talents';
import type { RunEvent, RunRules, RunState, UndergroundLevel } from './types';
import { forgetLastingTiles, isWaiting, look, mapOf, raiseAlert, silentNow, startCondition, visibilityOf } from './world';
import type { PendingWorldEvent, WorldEventLine, WorldEventRules, WorldEventsState } from './worldEventTypes';
import { wormsArrive } from './worms';

/** Where she is, for the rhythm: '0' on the surface, otherwise the depth level ('1' with the lair, '2' below...). */
export function worldLevelNow(state: RunState): number {
  return state.hydra.layer === 'surface' ? 0 : depthNow(state);
}

/** The world events' state of this life, made the first time it is needed (saves from before them have none). */
export function worldEventsOf(state: RunState): WorldEventsState {
  state.worldEvents ??= { where: String(worldLevelNow(state)), since: state.turn, lastTurn: 0, lastId: null, happened: {}, draws: 0, pending: null };
  return state.worldEvents;
}

/** A fresh stream of numbers for this turn and draw: the same run and the same moves give the same events. */
function drawRng(state: RunState): Rng {
  const mine = worldEventsOf(state);
  mine.draws += 1;
  return new Rng((state.seed ^ Math.imul(state.turn + 1, 0x6c8e9cf5) ^ Math.imul(mine.draws, 0x2545f491) ^ 0x3e7e47) >>> 0);
}

// ---------------------------------------------------------------- the world turn

/**
 * The world turn of the world events, after everything else has moved: what earlier ones left wears off, one
 * announced for this turn happens (or comes to nothing), and now and then a new one happens or is announced.
 */
export function worldEventsTurn(state: RunState, rules: RunRules, events: RunEvent[]): void {
  if (state.over || state.won) return;
  const mine = worldEventsOf(state);
  wearOff(state, rules, events);
  const where = String(worldLevelNow(state));
  if (mine.where !== where) {
    // She has come onto another level (or up to the surface): a while of quiet, and what was announced up there is off.
    mine.where = where;
    mine.since = state.turn;
    mine.pending = null;
  }
  if (mine.pending && mine.pending.on <= state.turn) {
    // A battle or a panel first: it happens when she is free again.
    if (isWaiting(state)) mine.pending.on = state.turn + 1;
    else happenAnnounced(state, rules, mine.pending, events);
    return;
  }
  if (mine.pending || isWaiting(state)) return;
  // Not on top of a voice in the heads, a Cinderkin coming through the wall, or a moment of the story.
  if (events.some((e) => e.type === 'dialogueQueued' || e.type === 'cinderBreakthrough' || e.type === 'songPulls')) return;
  const { worldEvents } = rules;
  if (state.turn - mine.since < worldEvents.quietTurnsOnArrival || state.turn - mine.lastTurn < worldEvents.minTurnsBetween) return;
  const rng = drawRng(state);
  if (!rng.chance(worldEvents.chancePerTurn)) return;
  drawOne(state, rules, rng, events);
}

/** Draws one of the events that can happen here and now and makes it happen, or announces it. Returns whether one came. */
function drawOne(state: RunState, rules: RunRules, rng: Rng, events: RunEvent[]): boolean {
  const options = fittingWorldEvents(state, rules)
    .map((rule) => ({ rule, plan: planFor(state, rules, rule, rng), weight: rule.weight }))
    .filter((o): o is { rule: WorldEventRules; plan: Plan; weight: number } => o.plan !== null);
  if (options.length === 0) return false;
  const { rule, plan } = rng.weightedPick(options);
  begin(state, rules, rule, plan, rng, events, true);
  return true;
}

/** It comes: announced for a later turn if it is announced (and `announce`), otherwise it happens now. */
function begin(state: RunState, rules: RunRules, rule: WorldEventRules, plan: Plan, rng: Rng, events: RunEvent[], announce: boolean): void {
  const mine = worldEventsOf(state);
  mine.lastTurn = state.turn;
  mine.lastId = rule.id;
  mine.happened[rule.id] = state.turn;
  if (rule.warning && announce) {
    const pending: PendingWorldEvent = { id: rule.id, on: state.turn + rule.warning.turns, where: String(worldLevelNow(state)), at: plan.at, hexes: plan.hexes };
    mine.pending = pending;
    events.push({ type: 'worldEventWarned', id: rule.id, at: plan.at, hexes: plan.hexes, turns: rule.warning.turns, line: headLine(state, rule, rng) });
  } else {
    happen(state, rules, rule, plan, rng, events);
  }
}

/**
 * The events that fit where she is now: her level and biome, their conditions, not one of a kind she has had already
 * (once), not one still cooling down, and never the one that came last.
 */
export function fittingWorldEvents(state: RunState, rules: RunRules): WorldEventRules[] {
  const mine = worldEventsOf(state);
  const level = worldLevelNow(state);
  const biome = state.hydra.layer === 'surface' ? 'surface' : levelOf(state).map.tiles.get(hexKey(state.hydra.position))?.biome;
  // In a place of silence the song can't reach her: nothing that works through it (Fraying, Resonance).
  const silent = silentNow(state, rules);
  return rules.worldEvents.events.filter((rule) => {
    if (!rule.levels.includes(level) || rule.id === mine.lastId) return false;
    if (silent && throughTheSong(rule)) return false;
    if (rule.biomes && (!biome || !rule.biomes.includes(biome))) return false;
    const last = mine.happened[rule.id];
    if (last !== undefined && (rule.once || state.turn - last < (rule.cooldownTurns ?? rules.worldEvents.cooldownTurns))) return false;
    return conditionsHold(state, rule.conditions);
  });
}

/** It works on her through the song: it moves the Fraying bar or gives Resonance. */
function throughTheSong(rule: WorldEventRules): boolean {
  return rule.does.fraying !== 0 || rule.does.resonance > 0;
}

/** An announced event's turn has come: it happens where it said, or somewhere else that fits, or comes to nothing. */
function happenAnnounced(state: RunState, rules: RunRules, pending: PendingWorldEvent, events: RunEvent[]): void {
  const mine = worldEventsOf(state);
  mine.pending = null;
  const rule = rules.worldEvents.events.find((r) => r.id === pending.id);
  if (!rule || pending.where !== mine.where) return;
  const rng = drawRng(state);
  const plan = planStillGood(state, rules, rule, pending) ?? planFor(state, rules, rule, rng);
  if (!plan) {
    events.push({ type: 'worldEventFizzled', id: rule.id });
    return;
  }
  happen(state, rules, rule, plan, rng, events);
}

// ---------------------------------------------------------------- the test panel

/**
 * The test panel: an event happens now, here, whatever the rhythm, its level or its conditions say (with `announce`,
 * one that is announced is announced for its turn instead); or, with no id, one is drawn as at the start of a turn
 * from those that fit, announced if it is announced. Returns no events when it can't happen here.
 */
export function worldEventForTest(state: RunState, rules: RunRules, id: string | null, announce = false): RunEvent[] {
  if (isWaiting(state)) return [];
  const events: RunEvent[] = [];
  const rng = drawRng(state);
  worldEventsOf(state).pending = null;
  // She may have come onto this level just now: the panel needs no quiet turns.
  worldEventsOf(state).where = String(worldLevelNow(state));
  if (id === null) {
    drawOne(state, rules, rng, events);
    return events;
  }
  const rule = rules.worldEvents.events.find((r) => r.id === id);
  const plan = rule ? planFor(state, rules, rule, rng) : null;
  if (!rule || !plan) return [];
  begin(state, rules, rule, plan, rng, events, announce);
  return events;
}

/** Can this event happen here and now, on the map (for the test panel's list)? Its level and conditions aside. */
export function worldEventCanHappen(state: RunState, rules: RunRules, id: string): boolean {
  const rule = rules.worldEvents.events.find((r) => r.id === id);
  // A throwaway stream: looking must not change what comes next.
  return rule !== undefined && planFor(state, rules, rule, new Rng(state.seed ^ 0x7e57)) !== null;
}

// ---------------------------------------------------------------- where it happens

/** Where an event happens: a spot (rubble, a breach, a burst, a lead...) and the hexes it touches. */
interface Plan {
  at: Hex | null;
  hexes: Hex[];
}

const NOWHERE: Plan = { at: null, hexes: [] };

/** Things a fall of rubble must not shut in, nor fall next to. */
const KEEP_CLEAR = new Set(['lair', 'stairs', 'passage', 'place', 'threshold', 'event', 'curio', 'shrine', 'sporeBed']);

/** Where the event would happen now, or null when nothing on the map fits (it can't happen here). */
function planFor(state: RunState, rules: RunRules, rule: WorldEventRules, rng: Rng): Plan | null {
  const does = rule.does;
  const surface = state.hydra.layer === 'surface';
  const here = state.hydra.position;
  switch (rule.effect) {
    case null:
      return NOWHERE;
    case 'rubble': {
      if (surface) return null;
      const spots = openTiles(state, rules, does.rubble!.within, true).filter((t) => !hexEquals(t.hex, here) && narrow(state, rules, t));
      return spots.length > 0 ? spotPlan(rng.pick(spots).hex) : null;
    }
    case 'breach': {
      if (surface) return null;
      const walls = thinWalls(state, rules, does.breach!.within);
      return walls.length > 0 ? spotPlan(rng.pick(walls)) : null;
    }
    case 'flood': {
      if (surface) return null;
      const f = does.flood!;
      const low = floodable(state, f.within).slice(0, f.most);
      return low.length >= f.atLeast ? { at: low[0]!, hexes: low } : null;
    }
    case 'spores': {
      if (surface) return null;
      const spots = openTiles(state, rules, does.spores!.within, true);
      return spots.length > 0 ? spotPlan(rng.pick(spots).hex) : null;
    }
    case 'find': {
      if (surface) return null;
      const f = does.find!;
      const spots = openTiles(state, rules, f.within, true).filter((t) => t.terrain !== 'water' && !hexEquals(t.hex, here));
      if (spots.length === 0) return null;
      const count = Math.min(spots.length, rng.int(f.count[0], f.count[1]));
      const picked: Hex[] = [];
      const left = [...spots];
      while (picked.length < count) picked.push(left.splice(rng.int(0, left.length - 1), 1)[0]!.hex);
      return { at: picked[0]!, hexes: picked };
    }
    case 'lead': {
      if (surface || !rules.story.events.some((e) => e.id === does.lead!.eventId)) return null;
      const [min, max] = does.lead!.distance;
      const room = [...mapOf(state).tiles.values()].some((t) => {
        const d = hexDistance(here, t.hex);
        return d >= min && d <= max && t.object === null && t.ring !== 0 && rules.terrain[t.terrain].moveCost !== null;
      });
      return room ? NOWHERE : null;
    }
    case 'echo': {
      if (surface) return null;
      const source = unheardEcho(state, does.echo!.range);
      return source ? spotPlan(source) : null;
    }
    case 'reveal': {
      if (surface) return null;
      const hall = unknownHall(state, rules, does.reveal!.distance, rng);
      return hall ? { at: hall, hexes: hexesInRange(hall, does.reveal!.radius).filter((h) => mapOf(state).tiles.has(hexKey(h))) } : null;
    }
    case 'cinderkin': {
      if (state.hydra.layer !== 'deep' || !rules.depths.cinderkin.levels.some((l) => l.level === depthNow(state))) return null;
      const worms = new Set((levelOf(state).worms ?? []).map((w) => hexKey(w.at)));
      // Where she can see it come up: the warning's warm patch is something to watch, not to guess at.
      const spots = openTiles(state, rules, does.cinderkin!.within, true).filter((t) => t.terrain !== 'water' && t.region !== 'outside' && !worms.has(hexKey(t.hex)) && !hexEquals(t.hex, here));
      return spots.length > 0 ? spotPlan(rng.pick(spots).hex) : null;
    }
    case 'patrol': {
      // The Order walks the surface and the level with the lair; it comes for where she was when the bells rang.
      if (surface) return orderHomes(state).length > 0 ? spotPlan(here) : null;
      return state.hydra.layer === 'underground' && orderEntrances(state).length > 0 ? spotPlan(here) : null;
    }
    case 'mist': {
      if (!surface) return null;
      const m = does.mist!;
      const centre = m.fromWater ? nearestSurfaceWater(state, m.radius * 2 + 2) : here;
      if (!centre) return null;
      const hexes = hexesInRange(centre, m.radius).filter((h) => state.surface.map.tiles.has(hexKey(h)));
      return { at: centre, hexes };
    }
    case 'clearMist': {
      if (!surface) return null;
      const c = does.clearMist!;
      const misty = hexesInRange(here, c.within[1])
        .filter((h) => hexDistance(h, here) >= c.within[0] && hasMist(state, h))
        .sort((a, b) => hexDistance(a, here) - hexDistance(b, here) || hexKey(a).localeCompare(hexKey(b)));
      return misty.length > 0 ? { at: misty[0]!, hexes: hexesInRange(misty[0]!, c.radius).filter((h) => state.surface.map.tiles.has(hexKey(h))) } : null;
    }
  }
}

function spotPlan(at: Hex): Plan {
  return { at, hexes: [at] };
}

/** An announced event's spot, if it still fits (nothing has moved onto it, the ground is as it was). */
function planStillGood(state: RunState, rules: RunRules, rule: WorldEventRules, pending: PendingWorldEvent): Plan | null {
  const plan: Plan = { at: pending.at, hexes: pending.hexes };
  const tile = pending.at ? mapOf(state).tiles.get(hexKey(pending.at)) : undefined;
  switch (rule.effect) {
    case 'rubble':
      // Standing on it is no escape: it comes down on her (happen).
      return tile && tile.object === null && rules.terrain[tile.terrain].moveCost !== null && !unitOn(state, tile.hex) ? plan : null;
    case 'flood': {
      const still = pending.hexes.filter((h) => {
        const t = mapOf(state).tiles.get(hexKey(h));
        return t !== undefined && t.terrain === 'mud' && t.object === null && !unitOn(state, h);
      });
      return still.length >= rule.does.flood!.atLeast ? { at: still[0]!, hexes: still } : null;
    }
    case 'cinderkin':
      return tile && tile.object === null && tile.terrain !== 'water' && !unitOn(state, tile.hex) && !hexEquals(tile.hex, state.hydra.position) ? plan : null;
    case 'patrol':
      return pending.at ? plan : null;
    case 'clearMist':
      return pending.at && pending.hexes.some((h) => hasMist(state, h)) ? plan : null;
    default:
      return null;
  }
}

/** An Order unit or a Cinderkin stands on this hex of her level. */
function unitOn(state: RunState, h: Hex): boolean {
  const layer = state.hydra.layer;
  return state.order.units.some((u) => u.layer === layer && hexEquals(u.at, h)) || (layer === 'deep' && (levelOf(state).worms ?? []).some((w) => hexEquals(w.at, h)));
}

/** Open ground of her level `within` hexes from her, with nothing on it (and, with `seen`, in her sight now). */
function openTiles(state: RunState, rules: RunRules, within: readonly [number, number], seen: boolean): Tile[] {
  const map = mapOf(state);
  const visibility = visibilityOf(state);
  const tiles: Tile[] = [];
  for (const h of hexesInRange(state.hydra.position, within[1])) {
    if (hexDistance(h, state.hydra.position) < within[0]) continue;
    const tile = map.tiles.get(hexKey(h));
    if (!tile || tile.object !== null || tile.region === 'lair' || tile.ring === 0 || tile.chasm) continue;
    if (rules.terrain[tile.terrain].moveCost === null || (seen && visibility.get(hexKey(h)) !== 'visible') || unitOn(state, h)) continue;
    tiles.push(tile);
  }
  return tiles;
}

/**
 * A narrow bit of tunnel, where rubble can close the way: open on two sides that don't touch, nothing else open round
 * it, no current or old corridor on it, and nothing that matters next to it (stairs, a place, a threshold...).
 */
function narrow(state: RunState, rules: RunRules, tile: Tile): boolean {
  if (tile.region !== 'ring' || tile.lane || tile.terrain === 'water') return false;
  const map = mapOf(state);
  const open: Hex[] = [];
  for (const n of hexNeighbors(tile.hex)) {
    const t = map.tiles.get(hexKey(n));
    if (!t) return false;
    if (t.object && KEEP_CLEAR.has(t.object.kind)) return false;
    if (rules.terrain[t.terrain].moveCost !== null) open.push(n);
  }
  return open.length === 2 && hexDistance(open[0]!, open[1]!) > 1;
}

/**
 * Thin walls in her sight that could give way: a hex of rock inside a ring (not a band between rings, not a chasm),
 * with open ground on two opposite sides that is a long way round from one side to the other.
 */
function thinWalls(state: RunState, rules: RunRules, within: readonly [number, number]): Hex[] {
  const map = mapOf(state);
  const visibility = visibilityOf(state);
  const walls: Hex[] = [];
  const openAt = (h: Hex) => {
    const t = map.tiles.get(hexKey(h));
    return t !== undefined && t.region === 'ring' && rules.terrain[t.terrain].moveCost !== null && !t.chasm;
  };
  for (const h of hexesInRange(state.hydra.position, within[1])) {
    if (hexDistance(h, state.hydra.position) < within[0] || visibility.get(hexKey(h)) === undefined) continue;
    const tile = map.tiles.get(hexKey(h));
    if (!tile || tile.terrain !== 'rock' || tile.region !== 'ring' || tile.chasm || tile.object !== null) continue;
    for (let d = 0; d < 3; d++) {
      const a = hexAdd(h, HEX_DIRECTIONS[d]!);
      const b = hexAdd(h, HEX_DIRECTIONS[d + 3]!);
      if (!openAt(a) || !openAt(b) || (visibility.get(hexKey(a)) !== 'visible' && visibility.get(hexKey(b)) !== 'visible')) continue;
      if (stepsBetween(state, rules, a, b, BREACH_LONG_WAY) >= BREACH_LONG_WAY) {
        walls.push(h);
        break;
      }
    }
  }
  return walls;
}

/** A breach is worth it only where the way round is at least this many steps (or there is none nearby). */
const BREACH_LONG_WAY = 8;

/** Steps over open ground from `a` to `b` on her level, searched no further than `most` steps (most when farther). */
function stepsBetween(state: RunState, rules: RunRules, a: Hex, b: Hex, most: number): number {
  const map = mapOf(state);
  const seen = new Map<string, number>([[hexKey(a), 0]]);
  const queue: Hex[] = [a];
  for (let i = 0; i < queue.length; i++) {
    const h = queue[i]!;
    const steps = seen.get(hexKey(h))!;
    if (hexEquals(h, b)) return steps;
    if (steps + 1 >= most) continue;
    for (const n of hexNeighbors(h)) {
      const key = hexKey(n);
      const t = map.tiles.get(key);
      if (seen.has(key) || !t || rules.terrain[t.terrain].moveCost === null) continue;
      seen.set(key, steps + 1);
      queue.push(n);
    }
  }
  return most;
}

/** Mud by the water, nearest to her first, that high water would cover. */
function floodable(state: RunState, within: number): Hex[] {
  const map = mapOf(state);
  const here = state.hydra.position;
  const low: Hex[] = [];
  for (const h of hexesInRange(here, within)) {
    const tile = map.tiles.get(hexKey(h));
    if (!tile || tile.terrain !== 'mud' || tile.object !== null || tile.region !== 'ring' || tile.lane || unitOn(state, h)) continue;
    if (!hexNeighbors(h).some((n) => map.tiles.get(hexKey(n))?.terrain === 'water')) continue;
    low.push(h);
  }
  return low.sort((a, b) => hexDistance(a, here) - hexDistance(b, here) || hexKey(a).localeCompare(hexKey(b)));
}

/** The nearest place she has not found whose sound could carry to her, no farther than `range` (and not heard yet). */
function unheardEcho(state: RunState, range: number): Hex | null {
  const level = levelOf(state);
  const here = state.hydra.position;
  const sources = level.map.layout.echoSources
    .filter((s) => !level.visibility.has(hexKey(s.at)) && !level.echoes.some((e) => hexEquals(e.source, s.at)) && hexDistance(here, s.at) <= range)
    .sort((a, b) => hexDistance(a.at, here) - hexDistance(b.at, here) || hexKey(a.at).localeCompare(hexKey(b.at)));
  return sources[0]?.at ?? null;
}

/** The middle of a hall (a chamber of the level) at that distance that she knows nothing of yet; else any open hex there. */
function unknownHall(state: RunState, rules: RunRules, distance: readonly [number, number], rng: Rng): Hex | null {
  const level = levelOf(state);
  const here = state.hydra.position;
  const fits = (h: Hex) => {
    const d = hexDistance(here, h);
    return d >= distance[0] && d <= distance[1];
  };
  const halls = level.map.layout.chambers
    .filter((c) => c.hexes.length > 0 && !c.hexes.some((h) => level.visibility.has(hexKey(h))))
    .map((c) => middleOf(c.hexes))
    .filter(fits);
  if (halls.length > 0) return rng.pick(halls);
  const open = [...level.map.tiles.values()].filter((t) => fits(t.hex) && t.region === 'ring' && rules.terrain[t.terrain].moveCost !== null && !level.visibility.has(hexKey(t.hex)));
  return open.length > 0 ? rng.pick(open).hex : null;
}

/** The hex of a group nearest to its middle. */
function middleOf(hexes: readonly Hex[]): Hex {
  const q = hexes.reduce((s, h) => s + h.q, 0) / hexes.length;
  const r = hexes.reduce((s, h) => s + h.r, 0) / hexes.length;
  return [...hexes].sort((a, b) => Math.hypot(a.q - q, a.r - r) - Math.hypot(b.q - q, b.r - r))[0]!;
}

/** The surface water nearest to her, no farther than `range`. */
function nearestSurfaceWater(state: RunState, range: number): Hex | null {
  const here = state.hydra.position;
  let best: Hex | null = null;
  for (const h of hexesInRange(here, range)) {
    if (state.surface.map.tiles.get(hexKey(h))?.terrain !== 'water') continue;
    if (!best || hexDistance(h, here) < hexDistance(best, here)) best = h;
  }
  return best;
}

// ---------------------------------------------------------------- it happens

/** The event happens where its plan says: the map changes, then what it does to her, then it is told. */
function happen(state: RunState, rules: RunRules, rule: WorldEventRules, plan: Plan, rng: Rng, events: RunEvent[]): void {
  const does = rule.does;
  const happened: RunEvent[] = [];
  let hit = false;
  let hexes = plan.hexes;
  let changedSight = false;
  switch (rule.effect) {
    case 'rubble': {
      const r = does.rubble!;
      const tile = mapOf(state).tiles.get(hexKey(plan.at!))!;
      if (hexEquals(tile.hex, state.hydra.position)) {
        // It comes down on her: it hurts, and the tunnel stays open.
        hit = true;
        state.hydra.bodyHp = Math.max(1, state.hydra.bodyHp - r.hurt);
        break;
      }
      const floor = tile.terrain === 'rock' ? 'mud' : tile.terrain;
      tile.object = { kind: 'threshold', thresholdId: r.thresholdId, state: 'closed', border: Math.max(1, tile.ring), floor, dug: 0, digsNeeded: rng.int(r.digs[0], r.digs[1]) };
      tile.terrain = 'rock';
      forgetLastingTiles(levelOf(state).map);
      const muck = rng.int(r.muck[0], r.muck[1]);
      const spill = hexNeighbors(tile.hex).find((h) => {
        const t = mapOf(state).tiles.get(hexKey(h));
        return t !== undefined && t.object === null && t.region === 'ring' && t.terrain !== 'water' && rules.terrain[t.terrain].moveCost !== null && !hexEquals(h, state.hydra.position) && !unitOn(state, h);
      });
      if (muck > 0 && spill) {
        mapOf(state).tiles.get(hexKey(spill))!.object = { kind: 'muck', amount: muck, rich: false };
        hexes = [tile.hex, spill];
      }
      changedSight = true;
      break;
    }
    case 'breach': {
      const tile = mapOf(state).tiles.get(hexKey(plan.at!))!;
      tile.terrain = does.breach!.ground;
      changedSight = true;
      break;
    }
    case 'flood': {
      const f = does.flood!;
      const level = levelOf(state);
      const covered: Array<{ key: string; was: Tile['terrain'] }> = [];
      for (const h of plan.hexes) {
        const tile = level.map.tiles.get(hexKey(h));
        if (!tile || tile.terrain !== 'mud' || tile.object !== null) continue;
        covered.push({ key: hexKey(h), was: tile.terrain });
        tile.terrain = 'water';
      }
      (level.worldEffects ??= []).push({ kind: 'flood', id: rule.id, until: state.turn + f.turns, hexes: covered });
      break;
    }
    case 'spores': {
      const s = does.spores!;
      (levelOf(state).worldEffects ??= []).push({ kind: 'spores', id: rule.id, until: state.turn + s.turns, at: plan.at!, radius: s.radius, seenWithin: s.seenWithin });
      hexes = hexesInRange(plan.at!, s.radius).filter((h) => mapOf(state).tiles.has(hexKey(h)));
      changedSight = true;
      break;
    }
    case 'find': {
      const f = does.find!;
      for (const h of plan.hexes) {
        const tile = mapOf(state).tiles.get(hexKey(h));
        if (!tile || tile.object !== null) continue;
        const amount = rng.int(f.amount[0], f.amount[1]);
        if (f.kind === 'remains') {
          const lines = rules.generator.remainsLines[f.pool ?? 'any'] ?? 0;
          tile.object = { kind: 'remains', pool: f.pool ?? 'any', line: lines > 0 ? rng.int(0, lines - 1) : 0, loot: { bones: amount }, looted: false };
        } else {
          tile.object = { kind: f.kind, amount, rich: false };
        }
      }
      break;
    }
    case 'lead': {
      const placed = placeLead(state, rules, does.lead!.eventId, does.lead!.distance);
      happened.push(placed ? { type: 'leadPlaced', at: placed, eventId: does.lead!.eventId } : { type: 'leadLost', eventId: does.lead!.eventId });
      hexes = placed ? [placed] : [];
      break;
    }
    case 'echo': {
      const level = levelOf(state);
      const source = level.map.layout.echoSources.find((s) => hexEquals(s.at, plan.at!));
      if (source) {
        const echo = { source: source.at, mark: nearestSeenHex(state, source.at), placeId: source.placeId, biome: source.biome };
        level.echoes.push(echo);
        happened.push({ type: 'echoHeard', echo });
        hexes = [echo.mark];
      }
      break;
    }
    case 'reveal': {
      const visibility = visibilityOf(state);
      for (const h of plan.hexes) if (!visibility.has(hexKey(h))) visibility.set(hexKey(h), 'remembered');
      break;
    }
    case 'cinderkin': {
      wormsArrive(state, rules);
      const level = levelOf(state);
      const worm = { id: `w${state.nextId++}`, at: plan.at!, goal: null, trail: [] };
      (level.worms ??= []).push(worm);
      happened.push({ type: 'wormSurfaced', wormId: worm.id, at: worm.at });
      break;
    }
    case 'patrol': {
      const unit = state.hydra.layer === 'surface' ? sendPatrolTo(state, plan.at!, rules, happened) : sendPatrolDownTo(state, plan.at!, rules, happened);
      if (!unit) {
        events.push({ type: 'worldEventFizzled', id: rule.id });
        return;
      }
      hexes = [unit.at];
      break;
    }
    case 'mist':
      putMist(state, plan.hexes, does.mist!.turns, rules);
      break;
    case 'clearMist':
      clearMist(state, plan.hexes);
      break;
    case null:
      break;
  }
  if (changedSight) look(state, rules);
  events.push({ type: 'worldEventHappened', id: rule.id, at: plan.at, hexes, hit, line: headLine(state, rule, rng) });
  events.push(...happened);
  // What it does to her besides.
  const { loot } = does;
  for (const kind of ['muck', 'moisture', 'bones'] as const) state.resources[kind] = Math.max(0, state.resources[kind] + loot[kind]);
  if (does.alert !== 0) raiseAlert(state, does.alert, rules);
  if (does.bodyHp !== 0) state.hydra.bodyHp = Math.max(1, Math.min(state.hydra.bodyMaxHp, state.hydra.bodyHp + does.bodyHp));
  if (does.condition) startCondition(state, does.condition.id, does.condition.turns, rules, events);
  // Lying in a place of silence, the song adds nothing (the test panel can still make one happen there).
  if (silentNow(state, rules)) return;
  if (does.fraying !== 0) fray(state, rules, does.fraying, events);
  if (does.resonance > 0) gainResonance(state, does.resonance, events);
}

/** The open hex she sees now that is nearest to `to` (her own if none is nearer): where an echo is marked. */
function nearestSeenHex(state: RunState, to: Hex): Hex {
  const level = levelOf(state);
  let best = state.hydra.position;
  for (const [key, seen] of level.visibility) {
    if (seen !== 'visible') continue;
    const tile = level.map.tiles.get(key);
    if (!tile || tile.terrain === 'rock') continue;
    if (hexDistance(tile.hex, to) < hexDistance(best, to) || (hexDistance(tile.hex, to) === hexDistance(best, to) && key < hexKey(best))) best = tile.hex;
  }
  return best;
}

/** One of the event's lines, said by a head that can say it (of its class, or any head); null if none fits. */
function headLine(state: RunState, rule: WorldEventRules, rng: Rng): WorldEventLine | null {
  const living = state.hydra.heads.filter((h) => h.hp > 0);
  const lines = rule.heads.filter((l) => l.classId === null || living.some((h) => h.classId === l.classId));
  if (lines.length === 0 || living.length === 0) return null;
  const line = rng.pick(lines);
  const head = line.classId === null ? rng.pick(living) : living.find((h) => h.classId === line.classId)!;
  return { name: head.name, classId: head.classId, text: line.text };
}

// ---------------------------------------------------------------- what they left

/** Every level's high water and spore clouds whose time is up go: the water falls back, leaving Moisture behind. */
function wearOff(state: RunState, rules: RunRules, events: RunEvent[]): void {
  const here = isBelow(state.hydra.layer) ? levelOf(state) : null;
  for (const level of allLevels(state)) {
    if (!level.worldEffects || level.worldEffects.length === 0) continue;
    const ending = level.worldEffects.filter((e) => e.until <= state.turn);
    if (ending.length === 0) continue;
    level.worldEffects = level.worldEffects.filter((e) => e.until > state.turn);
    if (level.worldEffects.length === 0) delete level.worldEffects;
    for (const effect of ending) {
      let hexes: Hex[] = [];
      if (effect.kind === 'flood') hexes = fallBack(state, rules, level, effect);
      else hexes = hexesInRange(effect.at, effect.radius).filter((h) => level.map.tiles.has(hexKey(h)));
      if (level === here) events.push({ type: 'worldEventEnded', id: effect.id, hexes });
    }
  }
  if (here && events.some((e) => e.type === 'worldEventEnded')) look(state, rules);
}

/** High water falls back: the hexes it covered are mud again, and some keep a little Moisture. Returns them. */
function fallBack(state: RunState, rules: RunRules, level: UndergroundLevel, flood: Extract<NonNullable<UndergroundLevel['worldEffects']>[number], { kind: 'flood' }>): Hex[] {
  const rule = rules.worldEvents.events.find((r) => r.id === flood.id);
  const left = rule?.does.flood?.moistureLeft ?? { count: 0, amount: [0, 0] as const };
  const rng = new Rng((state.seed ^ Math.imul(state.turn + 1, 0x51ed270b) ^ 0xf100d) >>> 0);
  const back: Hex[] = [];
  for (const { key, was } of flood.hexes) {
    const tile = level.map.tiles.get(key);
    if (!tile || tile.terrain !== 'water') continue;
    tile.terrain = was;
    back.push(tile.hex);
  }
  const hers = isBelow(state.hydra.layer) && levelOf(state) === level;
  const free = back.filter((h) => level.map.tiles.get(hexKey(h))!.object === null && !(hers && hexEquals(h, state.hydra.position)));
  for (let i = 0; i < left.count && free.length > 0; i++) {
    const h = free.splice(rng.int(0, free.length - 1), 1)[0]!;
    level.map.tiles.get(hexKey(h))!.object = { kind: 'moisture', amount: rng.int(left.amount[0], left.amount[1]), rich: false };
  }
  return back;
}

/** Every level of the underground made so far: -1 (the run itself) and the deeper ones. */
function allLevels(state: RunState): UndergroundLevel[] {
  return [state, ...Object.values(state.depths.levels)];
}
