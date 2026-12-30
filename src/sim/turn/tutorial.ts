// Tips during play (tutorial.json): each tip waits for a moment in the run, the first time it comes. This file only
// says whether a moment has come; which tips were already shown is the player's (src/save/tutorialStore.ts), and the
// HUD shows them (src/ui/TipCard.ts).

import { hexEquals } from '../hex';
import { liveObsessions } from './carried';
import { frayingNow } from './madness';
import { verseReady } from './talents';
import { tileHere, tileOn } from './world';
import type { RunRules, RunState } from './types';

/** The moments a tip can wait for. tutorial.json names them in `when`. */
export const TIP_MOMENTS = [
  /** No moves left this turn. */
  'outOfMoves',
  /** A place's panel is open (she stands at a place, or next to a threshold). */
  'atPlace',
  /** She has any Muck, Moisture or Bones. */
  'firstResource',
  /** The Alert has reached its first stage. */
  'alertStage',
  /** The Fraying has risen above 0. */
  'fraying',
  /** The song has settled on a head. */
  'obsession',
  /** A unit of the Order is in sight now. */
  'orderSighted',
  /** She stands in a land other than the lair's. */
  'newLand',
  /** Her body has half its HP or less. */
  'hurt',
  /** She is in the lair with enough for an egg. */
  'canLayEgg',
  /** A verse of The Song can be learned, or she has the Bones for a first form of The Flesh. */
  'talentReady',
  /** She is on a deeper level than -1. */
  'deeper',
  /** She is on the surface. */
  'surface',
] as const;

export type TipMoment = (typeof TIP_MOMENTS)[number];

export function momentHolds(moment: TipMoment, state: RunState, rules: RunRules): boolean {
  const { hydra, resources } = state;
  switch (moment) {
    case 'outOfMoves':
      return hydra.movementLeft <= 0 && state.pendingBattle === null;
    case 'atPlace':
      return state.pendingPlace !== null || state.pendingEvent !== null;
    case 'firstResource':
      return resources.muck + resources.moisture + resources.bones > 0;
    case 'alertStage':
      return state.order.stagesReached.length > 0;
    case 'fraying':
      return frayingNow(state) > 0;
    case 'obsession':
      return liveObsessions(hydra).length > 0;
    case 'orderSighted':
      return state.order.sightings.some((s) => s.turn === state.turn && s.layer === hydra.layer);
    case 'newLand': {
      if (hydra.layer === 'surface') return false;
      const lairLand = tileOn(state, 'underground', state.map.lair)?.biome;
      const here = tileHere(state, hydra.position)?.biome;
      return here !== undefined && lairLand !== undefined && here !== lairLand;
    }
    case 'hurt':
      return hydra.bodyHp <= hydra.bodyMaxHp / 2 && !state.over;
    case 'canLayEgg': {
      const { eggCost, maxEggs } = rules.brood;
      const inLair = hydra.layer === 'underground' && hexEquals(hydra.position, state.map.lair);
      return inLair && state.lair.eggs.length < maxEggs && resources.bones >= eggCost.bones && resources.muck >= eggCost.muck && resources.moisture >= eggCost.moisture;
    }
    case 'talentReady': {
      const firstForm = Math.min(...rules.talents.flesh.tierCosts.slice(0, 1));
      return verseReady(state, rules) || (Number.isFinite(firstForm) && resources.bones >= firstForm);
    }
    case 'deeper':
      return hydra.layer === 'deep';
    case 'surface':
      return hydra.layer === 'surface';
  }
}

/** The first tip, in the file's order, whose moment has come and which has not been shown yet; null for none. */
export function nextTip(
  tips: ReadonlyArray<{ id: string; when: TipMoment }>,
  state: RunState,
  rules: RunRules,
  shown: ReadonlySet<string>,
): string | null {
  for (const tip of tips) {
    if (shown.has(tip.id)) continue;
    if (momentHolds(tip.when, state, rules)) return tip.id;
  }
  return null;
}
