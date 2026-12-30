// The test panel's commands (Piotr 2026-12-30, thread "Zbuduj panel testowy w grze"): quick changes to the run so the
// game can be tried out without playing up to each thing. Testing only; balance.json testTools.panel turns the panel off.
// Each returns the events the screen should hear (none when nothing changed).

import { fray, quietSong } from './madness';
import { talentsOf } from './talents';
import type { Resources, RunEvent, RunRules, RunState, ShownDialogue } from './types';
import { growHeads, look, mapOf, noteSightings, visibilityOf } from './world';
import type { HexMap } from '../map';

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

/** How much of a map one biome takes: its hexes, and of them those one can walk on (not rock), as shares of the map. */
export interface BiomeShare {
  biome: string;
  hexes: number;
  share: number;
  open: number;
  openShare: number;
}

/**
 * The biomes of a whole map, known or not, biggest first (Piotr 2026-12-30: how much of the map each biome takes).
 * The rock outside the world doesn't count; `share` is of every other hex, `openShare` of every hex one can walk on.
 */
export function biomeShares(map: Pick<HexMap, 'tiles'>): BiomeShare[] {
  const counts = new Map<string, { hexes: number; open: number }>();
  let all = 0;
  let open = 0;
  for (const tile of map.tiles.values()) {
    if (tile.region === 'outside') continue;
    const count = counts.get(tile.biome) ?? { hexes: 0, open: 0 };
    count.hexes += 1;
    all += 1;
    if (tile.terrain !== 'rock') {
      count.open += 1;
      open += 1;
    }
    counts.set(tile.biome, count);
  }
  return [...counts.entries()]
    .map(([biome, c]) => ({ biome, hexes: c.hexes, share: all > 0 ? c.hexes / all : 0, open: c.open, openShare: open > 0 ? c.open / open : 0 }))
    .sort((a, b) => b.hexes - a.hexes || a.biome.localeCompare(b.biome));
}

/**
 * No fog of war (Piotr 2026-12-30: reveal the map and take the fog away too): every hex of the map she is on is in
 * sight, with whoever stands there. Off: she sees only what she really sees again, the rest stays known.
 */
export function noFogForTest(state: RunState, rules: RunRules, on: boolean): void {
  const visibility = visibilityOf(state);
  if (on) {
    for (const key of mapOf(state).tiles.keys()) visibility.set(key, 'visible');
    noteSightings(state);
  } else {
    look(state, rules);
  }
}
