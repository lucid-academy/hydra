// Relics (GAME_DESIGN.md §10.2, relics.json): things found in events that change the rules while she carries them.
// She loses them with her life; the Book of Lineages remembers every relic found (sim/lineage).

import { Rng } from '../rng';
import { setsComplete } from './carried';
import { depthNow } from './levels';
import type { RunEvent, RunRules, RunState } from './types';

/** Relics she could be given here: those she hasn't got that lie this deep. */
export function relicsHere(state: RunState, rules: RunRules): string[] {
  const level = depthNow(state);
  const carried = state.hydra.relics ?? [];
  return Object.entries(rules.relics.relics)
    .filter(([id, r]) => r.fromLevel <= level && !carried.includes(id))
    .map(([id]) => id);
}

/** She finds a relic (an id, or "any": one that lies here, drawn with `rng`). Full hands: it stays where it lay. */
export function findRelic(state: RunState, rules: RunRules, which: string, rng: Rng, events: RunEvent[]): void {
  const pool = which === 'any' ? relicsHere(state, rules) : [which];
  if (pool.length === 0) return;
  const id = pool.length === 1 ? pool[0]! : rng.pick(pool);
  const carried = (state.hydra.relics ??= []);
  if (carried.includes(id)) return;
  if (carried.length >= rules.relics.carryAtOnce) {
    events.push({ type: 'relicLeft', relicId: id });
    return;
  }
  const before = setsComplete(state.hydra, rules);
  carried.push(id);
  events.push({ type: 'relicFound', relicId: id });
  for (const set of setsComplete(state.hydra, rules)) if (!before.includes(set)) events.push({ type: 'relicSetComplete', setId: set });
}
