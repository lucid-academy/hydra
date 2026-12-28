// The song in the heads (GAME_DESIGN.md §10.1, madness.json): one Fraying bar for the whole hydra. The Serpent's
// voice, Dissonance, the mycelium, the ruins and the deep fill it. Each threshold passed puts an obsession on the head
// that has listened most; a head is never lost to it. Resting in the lair takes the obsessions away. A bar still full
// at the end of a turn: she follows the song, and dies (madness.json fraying.deathWhenFull).

import { Rng } from '../rng';
import { carriedTotal, liveObsessions } from './carried';
import { depthNow } from './levels';
import { talentsOf } from './talents';
import { tileHere } from './world';
import type { MadnessState, RunEvent, RunRules, RunState } from './types';

/** deathCause.groupId of a hydra who followed the song. */
export const SONG_DEATH = 'theSong';

export function madnessOf(state: RunState): MadnessState {
  state.madness ??= { listened: {}, passed: 0, warned: false, rngState: (state.seed ^ 0x50e6) >>> 0 };
  return state.madness;
}

export function frayingNow(state: RunState): number {
  return talentsOf(state).fraying;
}

/** The obsession on this head, if any. */
export function obsessionOf(state: RunState, headId: string): string | null {
  return liveObsessions(state.hydra).find((o) => o.headId === headId)?.id ?? null;
}

export function hasObsession(state: RunState, id: string): boolean {
  return liveObsessions(state.hydra).some((o) => o.id === id);
}

/**
 * The Fraying rises by `amount` (faster or slower with relics and obsessions), or falls when it is negative. A rise is
 * heard by a head: `headId`, or one at random. `quiet`: no message (a little every turn, the Serpent's lines).
 */
export function fray(state: RunState, rules: RunRules, amount: number, events: RunEvent[], options: { headId?: string; quiet?: boolean } = {}): void {
  if (amount === 0 || state.over) return;
  const song = talentsOf(state);
  const madness = madnessOf(state);
  const m = rules.madness;
  const change = amount > 0 ? Math.max(0, amount * (1 + carriedTotal(state.hydra, rules, 'frayingPercent') / 100)) : amount;
  const before = song.fraying;
  song.fraying = Math.max(0, Math.min(m.max, before + change));
  const real = song.fraying - before;
  if (real === 0) return;
  if (!options.quiet) events.push({ type: 'frayingChanged', amount: Math.round(real * 10) / 10 });
  if (real > 0) {
    const heads = state.hydra.heads;
    const listener = heads.find((h) => h.id === options.headId) ?? (heads.length > 0 ? withRng(madness, (rng) => rng.pick(heads)) : null);
    if (listener) madness.listened[listener.id] = (madness.listened[listener.id] ?? 0) + real;
  }
  const reached = m.thresholds.filter((t) => song.fraying >= t).length;
  for (let i = madness.passed; i < reached; i++) catchObsession(state, rules, events);
  madness.passed = reached;
  const full = song.fraying >= m.max;
  if (full && !madness.warned) events.push({ type: 'frayingFull' });
  madness.warned = full;
}

/** Bliss and the like: the bar is empty again (thresholds can be passed again). */
export function quietSong(state: RunState): void {
  talentsOf(state).fraying = 0;
  const madness = madnessOf(state);
  madness.passed = 0;
  madness.warned = false;
}

function withRng<T>(madness: MadnessState, use: (rng: Rng) => T): T {
  const rng = Rng.fromState(madness.rngState);
  const result = use(rng);
  madness.rngState = rng.getState();
  return result;
}

/** The song settles on the head that has listened most (and has no obsession yet), with an obsession no head has. */
function catchObsession(state: RunState, rules: RunRules, events: RunEvent[]): void {
  const { hydra } = state;
  const madness = madnessOf(state);
  const taken = liveObsessions(hydra);
  const free = hydra.heads.filter((h) => !taken.some((o) => o.headId === h.id));
  if (free.length === 0) return;
  const most = Math.max(...free.map((h) => madness.listened[h.id] ?? 0));
  const all = Object.keys(rules.madness.obsessions);
  const unused = all.filter((id) => !taken.some((o) => o.id === id));
  const { head, obsession } = withRng(madness, (rng) => ({
    head: rng.pick(free.filter((h) => (madness.listened[h.id] ?? 0) === most)),
    obsession: rng.pick(unused.length > 0 ? unused : all),
  }));
  hydra.obsessions = [...taken, { headId: head.id, id: obsession }];
  madness.listened[head.id] = 0;
  events.push({ type: 'obsessionCaught', headId: head.id, headName: head.name, obsessionId: obsession });
}

/** Resting in the lair: Old Mother Toad hums the obsessions away (and the bar falls by calmPerLairRest). */
export function calmInLair(state: RunState, rules: RunRules, events: RunEvent[]): void {
  if (liveObsessions(state.hydra).length > 0) {
    state.hydra.obsessions = [];
    events.push({ type: 'obsessionsCalmed' });
  }
  state.hydra.obsessions = [];
  if (rules.madness.calmPerLairRest > 0) fray(state, rules, -rules.madness.calmPerLairRest, events);
}

/**
 * The end of a turn, before anything else: a bar still full means she follows the song (true: she died). Otherwise
 * the song where she is fills it a little: the land she is in and how deep she is.
 */
export function songTurn(state: RunState, rules: RunRules, events: RunEvent[]): boolean {
  const m = rules.madness;
  if (m.deathWhenFull && frayingNow(state) >= m.max) {
    state.over = true;
    state.deathCause = { at: state.hydra.position, groupId: SONG_DEATH, enemyTypes: [] };
    events.push({ type: 'hydraDied' });
    return true;
  }
  if (state.hydra.layer === 'surface') return false;
  const biome = tileHere(state, state.hydra.position)?.biome ?? '';
  const amount = (m.perTurnInBiome[biome] ?? 0) + (m.perTurnOnLevel[depthNow(state) - 1] ?? 0);
  fray(state, rules, amount, events, { quiet: true });
  return false;
}
