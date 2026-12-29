// What she carries for a while and loses with her life (GAME_DESIGN.md §10.1, §10.2): relics, the sets they make, and
// the obsessions the song puts on her heads. Each changes her numbers while it lasts, in the words of
// relics.json effects. mutationTotal adds the words it shares with the mutations; the rest are read here.

import type { CarriedEffects, Hydra, RunRules } from './types';

/** Sets of relics she carries all of. */
export function setsComplete(hydra: Hydra, rules: RunRules): string[] {
  const relics = hydra.relics ?? [];
  return rules.relics.sets.filter((s) => s.relics.every((r) => relics.includes(r))).map((s) => s.id);
}

/** Obsessions on heads she still has. */
export function liveObsessions(hydra: Hydra): Array<{ headId: string; id: string }> {
  return (hydra.obsessions ?? []).filter((o) => hydra.heads.some((h) => h.id === o.headId));
}

/** The sum of one effect over her relics, her complete sets and her heads' obsessions. */
export function carriedTotal(hydra: Hydra, rules: RunRules, effect: keyof CarriedEffects): number {
  let sum = 0;
  for (const id of hydra.relics ?? []) sum += rules.relics.relics[id]?.effects[effect] ?? 0;
  for (const set of rules.relics.sets) if (set.relics.every((r) => (hydra.relics ?? []).includes(r))) sum += set.effects[effect] ?? 0;
  for (const o of liveObsessions(hydra)) sum += rules.madness.obsessions[o.id]?.[effect] ?? 0;
  if (hydra.lostInSong !== undefined) sum += rules.madness.lostEffects[effect] ?? 0;
  return sum;
}
