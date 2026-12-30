// The test panel's commands (Piotr 2026-12-30, thread "Zbuduj panel testowy w grze"): quick changes to the run so the
// game can be tried out without playing up to each thing. Testing only; balance.json testTools.panel turns the panel off.
// Each returns the events the screen should hear (none when nothing changed).

import { fray, quietSong } from './madness';
import { talentsOf } from './talents';
import type { Resources, RunEvent, RunRules, RunState, ShownDialogue } from './types';
import { growHeads } from './world';

export type TestResource = keyof Resources | 'resonance';

/** Adds `amount` of a resource (Muck, Moisture, Bones, or the Song's Resonance). Never below 0. */
export function addResourceForTest(state: RunState, kind: TestResource, amount: number): RunEvent[] {
  if (kind === 'resonance') {
    const song = talentsOf(state);
    song.resonance = Math.max(0, song.resonance + amount);
  } else {
    state.resources[kind] = Math.max(0, state.resources[kind] + amount);
  }
  return [{ type: 'testChanged' }];
}

/** A new head of this class (heads.json), while there is room under the head limit. */
export function addHeadForTest(state: RunState, rules: RunRules, classId: string): RunEvent[] {
  const ids = growHeads(state, rules, 1, classId);
  return ids.length > 0 ? [{ type: 'testChanged' }] : [];
}

/** The head goes, with what the song had settled on it. The last head stays. */
export function removeHeadForTest(state: RunState, headId: string): RunEvent[] {
  const { hydra } = state;
  if (hydra.heads.length <= 1 || !hydra.heads.some((h) => h.id === headId)) return [];
  hydra.heads = hydra.heads.filter((h) => h.id !== headId);
  if (hydra.obsessions) hydra.obsessions = hydra.obsessions.filter((o) => o.headId !== headId);
  return [{ type: 'testChanged' }];
}

/** The Fraying bar up or down by `amount` (obsessions come as thresholds pass, as in play), or empty when `amount` is null. */
export function frayForTest(state: RunState, rules: RunRules, amount: number | null): RunEvent[] {
  const events: RunEvent[] = [];
  if (amount === null) quietSong(state);
  else fray(state, rules, amount, events);
  return [...events, { type: 'testChanged' }];
}

/** Body and every head back to full health. */
export function healForTest(state: RunState): RunEvent[] {
  const { hydra } = state;
  hydra.bodyHp = hydra.bodyMaxHp;
  for (const head of hydra.heads) head.hp = head.maxHp;
  return [{ type: 'testChanged' }];
}

/** The Order calms down: the Alert at its lowest. */
export function calmAlertForTest(state: RunState, rules: RunRules): RunEvent[] {
  state.alert = rules.alertMin;
  return [{ type: 'testChanged' }];
}

/**
 * Moves without a limit: she has `moves` movement points now (refilled after every move while it is on); turning it
 * off brings her back to her turn's usual movement at most.
 */
export function setUnlimitedMovesForTest(state: RunState, moves: number | null): void {
  const { hydra } = state;
  hydra.movementLeft = moves === null ? Math.min(hydra.movementLeft, hydra.movementPerTurn) : Math.max(hydra.movementLeft, moves);
}

/** What the test panel keeps quiet. */
export interface TestQuiet {
  /** Dialogues only the heads speak in. */
  heads: boolean;
  /** Dialogues with a line of the Serpent. */
  serpent: boolean;
}

/**
 * Whether the test panel keeps this dialogue quiet: one with the Serpent in it when the Serpent is muted, one only the
 * heads speak in when the heads are. Old Mother Toad, the mothers and the Grand Master always speak: they carry the story.
 */
export function quietForTest(dialogue: ShownDialogue, quiet: TestQuiet): boolean {
  const speakers = [...dialogue.lines, ...dialogue.choices.flatMap((c) => c.reply)].map((l) => l.speaker);
  if (speakers.some((s) => s === 'toad' || s === 'ancestor' || s === 'grandMaster')) return false;
  if (speakers.includes('serpent')) return quiet.serpent;
  return quiet.heads;
}
