// Raids on the surface's settlements and what the races remember of the hydra (deeds.json, GAME_DESIGN.md §5.6,
// §10.3). Up there the hydra may rampage: a village, a mill or a watchtower opens its raid event when she steps on
// it, and a raid choice leaves it trampled, drowned or emptied for good. Every choice that harms a race, or shows it
// mercy, is counted over her life; at the steps of deeds.json flags are set (some kept by her daughters) and a line is
// said, and those flags change the events and lines that come later.

import { hexKey, hexesInRange } from '../hex';
import type { Hex } from '../hex';
import type { MapObject, RaidMark } from '../map';
import type { RunEvent, RunRules, RunState } from './types';
import { mapOf } from './world';
import { sendPatrolTo } from './order';

type Settlement = Extract<MapObject, { kind: 'settlement' }>;

/** The settlement at `at` on the hydra's map, if one stands there. */
function settlementAt(state: RunState, at: Hex): Settlement | null {
  const object = mapOf(state).tiles.get(hexKey(at))?.object;
  return object?.kind === 'settlement' ? object : null;
}

/**
 * The raid event a settlement opens now (deeds.json raids.settlements): its own, or the first `instead` whose flag is
 * set. Null when it can't be raided (a camp, a kind left out) or has been already.
 */
export function raidEventFor(state: RunState, settlement: Settlement, rules: RunRules): string | null {
  if (settlement.raided) return null;
  const raid = rules.deeds.raids.settlements[settlement.settlementId];
  if (!raid) return null;
  return raid.instead.find((x) => state.story.flags.includes(x.flag))?.eventId ?? raid.eventId;
}

/** A settlement the hydra can still raid: she stops on it, and it glows like everything else that gives something. */
export function raidable(settlement: Settlement, rules: RunRules): boolean {
  return !settlement.raided && rules.deeds.raids.settlements[settlement.settlementId] !== undefined;
}

/**
 * The settlement at `at` is raided so: a ruin (trampled, drowned) or empty (emptied) for good. A drowned one sinks into
 * the bog and keeps mist that never fades round it (raids.drownedMistRadius).
 */
export function raidSettlement(state: RunState, at: Hex, mark: RaidMark, rules: RunRules, events: RunEvent[]): void {
  const settlement = settlementAt(state, at);
  if (!settlement || settlement.raided) return;
  settlement.raided = mark;
  if (mark === 'drowned' && state.hydra.layer === 'surface') {
    const { surface } = state;
    const holder = `ruin:${hexKey(at)}`;
    for (const h of hexesInRange(at, rules.deeds.raids.drownedMistRadius)) {
      const k = hexKey(h);
      if (surface.map.tiles.has(k) && surface.lastingMist[k] === undefined) surface.lastingMist[k] = holder;
    }
  }
  events.push({ type: 'settlementRaided', at, settlementId: settlement.settlementId, mark });
  // The Order comes to see what happened (raids.patrolAfter).
  if (state.hydra.layer === 'surface' && rules.deeds.raids.patrolAfter.includes(mark)) sendPatrolTo(state, at, rules, events);
}

/** What the races remember of her so far (missing in saves from before it). */
export function deedsOf(state: RunState): Record<string, { harm: number; mercy: number }> {
  return (state.story.deeds ??= {});
}

/**
 * Counts one deed to a race (deeds.json races): harm done, or mercy shown. Returns the steps it reached just now, as
 * their flags and dialogue, for the caller to apply (story.ts sets the flags and says the line).
 */
export function countDeed(state: RunState, rules: RunRules, race: string, deed: 'harm' | 'mercy'): Array<{ setFlags: readonly string[]; dialogue: string | null }> {
  const steps = rules.deeds.races[race]?.steps;
  if (!steps) return [];
  const tally = (deedsOf(state)[race] ??= { harm: 0, mercy: 0 });
  tally[deed] += 1;
  return steps.filter((s) => s.deed === deed && s.atLeast === tally[deed]);
}

/**
 * Her byname in the Book of Lineages (deeds.json bynames): from the race and deed she did most, if at least `minDeeds`
 * times (ties: the first in byDeed). `pick` chooses one of its lines. Null when she did nothing much.
 */
export function bynameOf(
  deeds: Readonly<Record<string, { harm: number; mercy: number }>> | undefined,
  bynames: { minDeeds: number; byDeed: ReadonlyArray<{ race: string; deed: 'harm' | 'mercy'; lines: readonly string[] }> },
  pick: (lines: readonly string[]) => string,
): string | null {
  if (!deeds) return null;
  let best: { lines: readonly string[]; count: number } | null = null;
  for (const b of bynames.byDeed) {
    const count = deeds[b.race]?.[b.deed] ?? 0;
    if (count >= bynames.minDeeds && (!best || count > best.count)) best = { lines: b.lines, count };
  }
  return best ? pick(best.lines) : null;
}
