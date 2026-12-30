// Turns spent standing still (balance.json stillness): Wait and Meditate, the two buttons beside End Turn.
// Both need a hydra that has not moved this turn, and both end the turn.
// - Wait: she sinks into the muck to the eyes. A condition (world.json conditions, e.g. lurking) hides her from the
//   Order until she moves again.
// - Meditate: she listens. The Serpent speaks for sure (a meditation line, else one from the road), and she heals as
//   if more turns had passed. Not again for a few turns, and not in the lair (resting there does more).
// TODO(design): Claude's first proposal (2026-12-23), not in GAME_DESIGN.md yet.

import { hexEquals } from '../hex';
import { exposedNow } from './surface';
import { endTurn } from './run';
import { storyMoment } from './story';
import { meditateCooldown, meditateSong, verseTotal } from './talents';
import { isWaiting, movementForTurn, silentNow, startCondition } from './world';
import type { RunEvent, RunRules, RunState } from './types';

export type StillnessCheck = { can: true } | { can: false; why: 'moved' | 'busy' | 'inLair' | 'notYet'; turn?: number };

function stillCheck(state: RunState, rules: RunRules): StillnessCheck {
  if (isWaiting(state)) return { can: false, why: 'busy' };
  if (rules.stillness.needsFullMoves && state.hydra.movementLeft < movementForTurn(state, rules)) return { can: false, why: 'moved' };
  return { can: true };
}

export function canWait(state: RunState, rules: RunRules): StillnessCheck {
  return stillCheck(state, rules);
}

/** Wait: she lies still and hidden (the condition lasts through the Order's turn, until she moves), then the turn ends. */
export function waitTurn(state: RunState, rules: RunRules): RunEvent[] {
  if (!canWait(state, rules).can) return [];
  const events: RunEvent[] = [];
  // Two turns: this one, and the next, until she moves (the condition ends on her first step).
  // Coiled Sleep (The Song) hides her longer.
  startCondition(state, rules.stillness.wait.condition, 2 + verseTotal(state, rules, 'waitTurns'), rules, events);
  events.push({ type: 'waited' });
  return [...events, ...endTurn(state, rules)];
}

/** On the lair's hex: resting there is the better sleep. */
function inLair(state: RunState): boolean {
  return state.hydra.layer === 'underground' && hexEquals(state.hydra.position, state.map.lair);
}

export function canMeditate(state: RunState, rules: RunRules): StillnessCheck {
  const still = stillCheck(state, rules);
  if (!still.can) return still;
  if (inLair(state)) return { can: false, why: 'inLair' };
  const last = state.story.lastMeditationTurn;
  const cooldown = meditateCooldown(state, rules);
  if (last !== undefined && state.turn - last < cooldown) {
    return { can: false, why: 'notYet', turn: last + cooldown };
  }
  return { can: true };
}

/** Meditate: the Serpent speaks, she heals a little more, then the turn ends (with its own healing). */
export function meditate(state: RunState, rules: RunRules): RunEvent[] {
  if (!canMeditate(state, rules).can) return [];
  const { hydra, story } = state;
  const events: RunEvent[] = [];
  story.lastMeditationTurn = state.turn;
  // In a place of silence there is nothing to listen to (GAME_DESIGN.md §10.1): she only rests, as a meditation heals.
  const silent = silentNow(state, rules);
  // The Song (GAME_DESIGN.md §12.1): Resonance, and what her verses do; it says how much extra healing she gets.
  const healing = silent ? rules.stillness.meditate.extraHealingTurns + verseTotal(state, rules, 'meditateHealing') : meditateSong(state, rules, events);
  // Out of the mist, nothing heals (GAME_DESIGN.md §5.6), not even this.
  if (!exposedNow(state)) {
    hydra.bodyHp = Math.min(hydra.bodyMaxHp, hydra.bodyHp + hydra.regeneration * healing);
    for (const head of hydra.heads) head.hp = Math.min(head.maxHp, head.hp + rules.healing.headHpPerTurn * healing);
  }
  const heard = !silent && (storyMoment(state, rules, 'meditation', {}, events) || storyMoment(state, rules, 'serpentOnTheWay', {}, events));
  // The Serpent has spoken this turn: the end of the turn won't make it speak again.
  if (heard) story.lastSerpentTurn = state.turn + 1;
  events.push(silent ? { type: 'meditated', heard, silent: true } : { type: 'meditated', heard });
  return [...events, ...endTurn(state, rules)];
}
