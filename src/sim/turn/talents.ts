// The two talent trees (GAME_DESIGN.md §12.1, talents.json).
// - The Flesh: forms of the body, bought with Bones in the lair. A form is a mutation (mutations.ts applies it), so
//   heiresses inherit a random half like any other. On each tier of a branch she takes one of two forms; the other is
//   shut for her life. Forms from an event, a marking shrine or her mother count as bought.
// - The Song: verses learned with Resonance, which fills from meditating and from finding things. A verse of ring N
//   needs the verse below it in its strand and a meditation at a resonant place on level -N or deeper. Verses stay
//   with the lineage; Resonance and Fraying start from nothing with every hydra.

import { hexDistance, hexEquals, hexKey, hexNeighbors } from '../hex';
import { Rng } from '../rng';
import { onChasmRim } from '../map';
import { biomeRuleHere } from './biomeRules';
import { levelOf, depthNow } from './levels';
import { gainMutation, mutationTotal } from './mutations';
import { endTurn } from './run';
import { fray, quietSong } from './madness';
import { carriedTotal } from './carried';
import { growHeads, revealNearestHidden, tileHere } from './world';
import type { RunEvent, RunRules, RunState, TalentsState, VerseEffects, VerseRules } from './types';

// ---------------------------------------------------------------- state

/** The Song in this life; made the first time it is needed (a run saved before the trees has none). */
export function talentsOf(state: RunState): TalentsState {
  state.talents ??= { resonance: 0, verses: [], fraying: 0, resonantDepth: 0, used: [], rngState: (state.seed ^ 0x5096) >>> 0 };
  return state.talents;
}

/** A hydra hatches knowing her lineage's verses. */
export function startSong(state: RunState, verses: readonly string[], rules: RunRules): void {
  const known = new Set(rules.talents.song.verses.map((v) => v.id));
  talentsOf(state).verses = verses.filter((id) => known.has(id));
}

function usedOnce(state: RunState, what: string): boolean {
  return talentsOf(state).used.includes(what);
}

// ---------------------------------------------------------------- The Flesh

export type FormCheck =
  | { can: true; cost: number }
  | { can: false; why: 'owned' | 'shut' | 'needsLower' | 'notInLair' | 'cost'; cost: number };

/** Where a form stands in its branch: its tier (0 first) and its sister form. */
function formPlace(rules: RunRules, formId: string): { tier: number; sister: string; lower: ReadonlyArray<readonly [string, string]> } | null {
  for (const branch of rules.talents.flesh.branches) {
    const tier = branch.tiers.findIndex((t) => t.includes(formId));
    if (tier >= 0) {
      const pair = branch.tiers[tier]!;
      return { tier, sister: pair[0] === formId ? pair[1] : pair[0], lower: branch.tiers.slice(0, tier) };
    }
  }
  return null;
}

/** Is this mutation a form of The Flesh whose sister form she already has? (A marking shrine won't offer it.) */
export function formShut(state: RunState, rules: RunRules, formId: string): boolean {
  const place = formPlace(rules, formId);
  return place !== null && state.hydra.mutations.includes(place.sister) && !state.hydra.mutations.includes(formId);
}

function inLair(state: RunState): boolean {
  return state.hydra.layer === 'underground' && hexEquals(state.hydra.position, state.map.lair);
}

export function canEvolve(state: RunState, rules: RunRules, formId: string): FormCheck {
  const place = formPlace(rules, formId);
  if (!place) throw new Error(`"${formId}" is not a form of The Flesh`);
  const cost = rules.talents.flesh.tierCosts[place.tier] ?? 0;
  const has = (id: string) => state.hydra.mutations.includes(id);
  if (has(formId)) return { can: false, why: 'owned', cost };
  if (has(place.sister)) return { can: false, why: 'shut', cost };
  if (!place.lower.every((pair) => pair.some(has))) return { can: false, why: 'needsLower', cost };
  if (!inLair(state)) return { can: false, why: 'notInLair', cost };
  if (state.resources.bones < cost) return { can: false, why: 'cost', cost };
  return { can: true, cost };
}

/** She evolves a form: pays its Bones, gains it, and spends the turn in a cocoon (resting, as in the lair). */
export function evolve(state: RunState, rules: RunRules, formId: string): RunEvent[] {
  const check = canEvolve(state, rules, formId);
  if (!check.can) return [];
  state.resources.bones -= check.cost;
  const events: RunEvent[] = [];
  gainMutation(state, formId, rules, events);
  events.push({ type: 'evolved', formId });
  return [...events, ...endTurn(state, rules)];
}

/** More Bones with Devourer: what she gains (never what she loses). */
export function bonesGained(state: RunState, rules: RunRules, bones: number): number {
  if (bones <= 0) return bones;
  return Math.round(bones * (1 + mutationTotal(state.hydra, rules, 'bonesPercent') / 100));
}

/**
 * Burrower: rock one hex thick, with open ground on two opposite sides, can be dug through. Returns the movement it
 * costs, or null where she can't.
 */
export function burrowCost(state: RunState, rules: RunRules, at: { q: number; r: number }): number | null {
  if (state.hydra.layer === 'surface' || mutationTotal(state.hydra, rules, 'burrow') <= 0) return null;
  const tile = tileHere(state, at);
  if (!tile || tile.terrain !== 'rock' || tile.object) return null;
  const n = hexNeighbors(at).map((h) => tileHere(state, h));
  const open = (i: number) => {
    const t = n[i];
    return t !== undefined && t.terrain !== 'rock' && rules.terrain[t.terrain].moveCost !== null;
  };
  for (let i = 0; i < 3; i++) if (open(i) && open(i + 3)) return rules.talents.flesh.burrowCost;
  return null;
}

/** She has dug into rock: it is mud now. */
export function dugThrough(state: RunState, at: { q: number; r: number }, events: RunEvent[]): void {
  const tile = tileHere(state, at);
  if (!tile || tile.terrain !== 'rock') return;
  tile.terrain = 'mud';
  events.push({ type: 'dug', at: tile.hex });
}

/**
 * Chrysalis: once in her life a lost battle does not kill her. She wakes in a cocoon where she fell, with one head
 * and a quarter of her body HP. Returns whether it happened.
 */
export function chrysalisSaves(state: RunState, rules: RunRules, events: RunEvent[]): boolean {
  if (mutationTotal(state.hydra, rules, 'chrysalis') <= 0 || usedOnce(state, 'chrysalis')) return false;
  talentsOf(state).used.push('chrysalis');
  const { hydra } = state;
  hydra.bodyHp = Math.max(1, Math.round(hydra.bodyMaxHp / 4));
  const head = [...hydra.heads].sort((a, b) => b.hp - a.hp)[0];
  if (head) {
    head.hp = Math.max(1, head.hp);
    hydra.heads = [head];
  } else {
    hydra.heads = [];
    growHeads(state, rules, 1);
  }
  events.push({ type: 'chrysalisWoke' });
  return true;
}

/** Grafting: a class she has none of yet for a new head grown in the lair, or null for a random one. */
export function graftedClass(state: RunState, rules: RunRules, taken: readonly string[]): string | null {
  if (mutationTotal(state.hydra, rules, 'grafting') <= 0) return null;
  const has = new Set([...state.hydra.heads.map((h) => h.classId), ...taken]);
  const fresh = rules.hatchlingClasses.map((c) => c.classId).filter((c) => !has.has(c));
  if (fresh.length === 0) return null;
  const rng = Rng.fromState(state.rngState);
  const pick = rng.pick(fresh);
  state.rngState = rng.getState();
  return pick;
}

// ---------------------------------------------------------------- The Song

export function verseRules(rules: RunRules, verseId: string): VerseRules {
  const verse = rules.talents.song.verses.find((v) => v.id === verseId);
  if (!verse) throw new Error(`Unknown verse "${verseId}"`);
  return verse;
}

export function knowsVerse(state: RunState, verseId: string): boolean {
  return state.talents?.verses.includes(verseId) ?? false;
}

/** The sum of one effect over the verses she knows. */
export function verseTotal(state: RunState, rules: RunRules, effect: keyof VerseEffects): number {
  const known = state.talents?.verses ?? [];
  return rules.talents.song.verses.reduce((sum, v) => sum + (known.includes(v.id) ? (v.effects[effect] ?? 0) : 0), 0);
}

export type VerseCheck =
  | { can: true; cost: number }
  | { can: false; why: 'known' | 'needsLower' | 'deeper' | 'cost'; cost: number; level?: number };

export function canLearnVerse(state: RunState, rules: RunRules, verseId: string): VerseCheck {
  const verse = verseRules(rules, verseId);
  const song = talentsOf(state);
  const cost = verse.cost;
  if (song.verses.includes(verseId)) return { can: false, why: 'known', cost };
  if (verse.strand !== null && verse.ring > 1) {
    const below = rules.talents.song.verses.find((v) => v.strand === verse.strand && v.ring === verse.ring - 1);
    if (below && !song.verses.includes(below.id)) return { can: false, why: 'needsLower', cost };
    if (song.resonantDepth < verse.ring && verseTotal(state, rules, 'ignoresDepth') <= 0) return { can: false, why: 'deeper', cost, level: verse.ring };
  }
  if (song.resonance < cost) return { can: false, why: 'cost', cost };
  return { can: true, cost };
}

/** Any verse she could learn now (for a hint after a meditation). */
export function verseReady(state: RunState, rules: RunRules): boolean {
  return rules.talents.song.verses.some((v) => canLearnVerse(state, rules, v.id).can);
}

/** She learns a verse: pays its Resonance, and Dissonance frays her. What it does is felt at once. */
export function learnVerse(state: RunState, rules: RunRules, verseId: string): RunEvent[] {
  const check = canLearnVerse(state, rules, verseId);
  if (!check.can) return [];
  const song = talentsOf(state);
  const verse = verseRules(rules, verseId);
  song.resonance -= check.cost;
  song.verses.push(verseId);
  const events: RunEvent[] = [{ type: 'verseLearned', verseId }];
  // Dissonance: the one Fraying bar of the song in the heads (madness.ts, GAME_DESIGN.md §10.1).
  fray(state, rules, verse.fraying, events);
  // Sight changes at once, like a mutation's.
  if (verse.effects.sight) state.hydra.sightRange = Math.max(1, state.hydra.sightRange + verse.effects.sight);
  return events;
}

export function gainResonance(state: RunState, amount: number, events: RunEvent[]): void {
  if (amount <= 0) return;
  talentsOf(state).resonance += amount;
  events.push({ type: 'resonanceGained', amount });
}

/** Where the song is loud: a resonant biome, or anywhere deep enough. */
export function resonantHere(state: RunState, rules: RunRules): boolean {
  if (state.hydra.layer === 'surface') return false;
  const song = rules.talents.song;
  if (depthNow(state) >= song.resonantFromLevel) return true;
  const biome = tileHere(state, state.hydra.position)?.biome;
  return biome !== undefined && song.resonantBiomes.includes(biome);
}

/** Extra sight from the Song where she stands (Seeing Sound in the mycelium). */
export function songSightHere(state: RunState, rules: RunRules): number {
  const extra = verseTotal(state, rules, 'myceliumSight');
  if (extra === 0) return 0;
  const biome = tileHere(state, state.hydra.position)?.biome;
  return biome !== undefined && rules.talents.song.myceliumBiomes.includes(biome) ? extra : 0;
}

/** A land entered for the first time in her life, or an event of discovery resolved: Resonance. */
export function noteNewLands(state: RunState, rules: RunRules, count: number, events: RunEvent[]): void {
  gainResonance(state, count * rules.talents.song.resonance.newLand, events);
}

export function noteDiscovery(state: RunState, rules: RunRules, eventId: string, events: RunEvent[]): void {
  if (rules.talents.song.discoveryEvents.includes(eventId)) gainResonance(state, rules.talents.song.resonance.discovery, events);
}

/** How many turns Meditate waits, with her forms and verses. */
export function meditateCooldown(state: RunState, rules: RunRules): number {
  return Math.max(1, rules.stillness.meditate.cooldownTurns + mutationTotal(state.hydra, rules, 'meditateCooldown') + verseTotal(state, rules, 'meditateCooldown'));
}

/**
 * What a meditation does for the Song, before the turn ends: Resonance (more where the song is loud), the deepest
 * resonant place noted, and the verses that act now. Returns how many turns of extra healing it gives (0 when she
 * heard the wrong song).
 */
export function meditateSong(state: RunState, rules: RunRules, events: RunEvent[]): number {
  const song = talentsOf(state);
  const words = rules.talents.song;
  const healing = rules.stillness.meditate.extraHealingTurns + verseTotal(state, rules, 'meditateHealing');
  // Fraying: now and then she hears another song, and nothing comes of it.
  if (song.fraying > 0) {
    const rng = Rng.fromState(song.rngState);
    const miss = rng.chance(Math.min(1, song.fraying * words.frayingMissChance));
    song.rngState = rng.getState();
    if (miss) {
      events.push({ type: 'wrongSong' });
      return 0;
    }
  }
  const resonant = resonantHere(state, rules);
  if (resonant) song.resonantDepth = Math.max(song.resonantDepth, depthNow(state));
  gainResonance(state, (resonant ? words.resonance.resonantPlace : words.resonance.meditate) + verseTotal(state, rules, 'meditateResonance'), events);

  if (resonant && verseTotal(state, rules, 'bliss') > 0 && !usedOnce(state, 'bliss')) bliss(state, rules, events);
  if (verseTotal(state, rules, 'lullaby') > 0 && !usedOnce(state, 'lullaby')) lullaby(state, rules, events);
  if (verseTotal(state, rules, 'serpentAnswers') > 0 && !usedOnce(state, 'serpentAnswers')) serpentAnswers(state, events);
  if (verseTotal(state, rules, 'songLines') > 0 && state.hydra.layer !== 'surface') {
    events.push({ type: 'songLinesShown', at: revealNearestHidden(state, state.hydra.position, events) });
  }
  return healing;
}

/** Bliss: everything heals, every burnt stump grows its heads again, and the Fraying goes quiet. Once in her life. */
function bliss(state: RunState, rules: RunRules, events: RunEvent[]): void {
  const { hydra } = state;
  talentsOf(state).used.push('bliss');
  quietSong(state);
  hydra.bodyHp = hydra.bodyMaxHp;
  for (const head of hydra.heads) head.hp = head.maxHp;
  const scars = hydra.scars;
  hydra.scars = 0;
  growHeads(state, rules, scars * 2);
  events.push({ type: 'blissFelt' });
}

/** Lullaby: the nearest band of the Order close by falls asleep for good, and is gone. Once in her life. */
function lullaby(state: RunState, rules: RunRules, events: RunEvent[]): void {
  const here = state.hydra.position;
  const map = levelOf(state).map;
  let nearest: { hex: { q: number; r: number }; d: number } | null = null;
  for (const tile of map.tiles.values()) {
    if (tile.object?.kind !== 'encounter' || state.hydra.layer === 'surface') continue;
    const d = hexDistance(tile.hex, here);
    if (d <= rules.talents.song.lullabyRange && (nearest === null || d < nearest.d)) nearest = { hex: tile.hex, d };
  }
  if (!nearest) return;
  map.tiles.get(hexKey(nearest.hex))!.object = null;
  talentsOf(state).used.push('lullaby');
  events.push({ type: 'lullabySung', at: nearest.hex });
}

/** The Serpent answers: the way down on this level is shown. Once in her life. */
function serpentAnswers(state: RunState, events: RunEvent[]): void {
  if (state.hydra.layer === 'surface') return;
  const level = levelOf(state);
  const stairs = [...level.map.tiles.values()].find((t) => t.object?.kind === 'stairs' && t.object.down);
  if (!stairs) return;
  talentsOf(state).used.push('serpentAnswers');
  for (const h of [stairs.hex, ...hexNeighbors(stairs.hex)]) {
    const key = hexKey(h);
    if (level.map.tiles.has(key) && !level.visibility.has(key)) level.visibility.set(key, 'remembered');
  }
  events.push({ type: 'serpentAnswered', at: stairs.hex });
}

/** Biome rule sight plus the Song's, plus the open view from a chasm's edge: what is added to her sight range where she stands. */
export function sightBonusHere(state: RunState, rules: RunRules): number {
  const rim = state.hydra.layer !== 'surface' && onChasmRim(levelOf(state).map, state.hydra.position) ? rules.depths.chasmRimSight + carriedTotal(state.hydra, rules, 'chasmRimSight') : 0;
  return (biomeRuleHere(state, rules)?.sight ?? 0) + songSightHere(state, rules) + rim;
}
