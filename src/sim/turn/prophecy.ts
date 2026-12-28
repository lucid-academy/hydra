// The Serpent's prophecy (GAME_DESIGN.md §10.2, prophecies.json): at the start of each generation one is drawn, the
// run's goal. When it comes true her lineage gains its mutation. One that doesn't costs nothing.

import { Rng } from '../rng';
import { gainMutation } from './mutations';
import type { RunEvent, RunRules, RunState } from './types';

/** Draws the prophecy of a new life, in its own stream of numbers so nothing else in the world changes. */
export function drawProphecy(state: RunState, rules: RunRules): void {
  if (rules.prophecies.length === 0) {
    state.prophecy = null;
    return;
  }
  const rng = new Rng((state.seed ^ 0x9e0f) >>> 0);
  state.prophecy = { id: rng.pick(rules.prophecies).id, fulfilled: false };
}

/** Has what the prophecy asks happened in this life? */
function cameTrue(state: RunState, rules: RunRules, id: string): boolean {
  const goal = rules.prophecies.find((p) => p.id === id)?.goal;
  if (!goal) return false;
  if ('enterBiome' in goal) return state.story.biomesEntered.includes(goal.enterBiome);
  if ('reachLevel' in goal) return state.depths.deepest >= goal.reachLevel;
  return state.story.seen.includes(goal.eventSeen);
}

/** Checked after anything she does: the prophecy comes true, and its mutation is hers. */
export function checkProphecy(state: RunState, rules: RunRules, events: RunEvent[]): void {
  const p = state.prophecy;
  if (!p || p.fulfilled || state.over || !cameTrue(state, rules, p.id)) return;
  p.fulfilled = true;
  const mutation = rules.prophecies.find((x) => x.id === p.id)!.mutation;
  gainMutation(state, mutation, rules, events);
  events.push({ type: 'prophecyFulfilled', prophecyId: p.id, mutationId: mutation });
}
