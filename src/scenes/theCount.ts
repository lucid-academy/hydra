// The count in the song (GAME_DESIGN.md §1 „Pieśń liczy”), as the player hears and sees it (src/data/theCount.json):
// which groups the bell tolls on a level, and on which frames the Hushed horns ring. Only the sound and the look,
// plain numbers (no Phaser), so it can be tested.

import type { TheCountData } from '../data/countSchemas';

/** The groups the bell reaches on this level (1 = level -1): from the first up to the largest the level allows. */
export function bellGroups(count: TheCountData, level: number): number[] {
  const largest = largestOn(count, level);
  const groups = count.groups.filter((group) => group <= largest);
  return groups.length > 0 ? groups : count.groups.slice(0, 1);
}

/** The largest group on a level: its own entry, or the nearest listed level above it (the shallowest if none is). */
function largestOn(count: TheCountData, level: number): number {
  const listed = Object.entries(count.bell.largestByLevel)
    .map(([at, largest]) => ({ at: Number(at), largest }))
    .sort((a, b) => a.at - b.at);
  const above = listed.filter((entry) => entry.at <= level).pop() ?? listed[0];
  return above?.largest ?? Math.max(...count.groups);
}

/** When the horns ring: the frames (from the start of one round of the count) a ring sets off on, and how long a round is. */
export interface HornCount {
  /** Frames in one round of the count, pauses included. */
  cycle: number;
  /** The frame each ring sets off on, in order. */
  beats: readonly number[];
  /** How long a ring takes to open and fade, in frames. */
  ringFrames: number;
}

export function hornCount(count: TheCountData): HornCount {
  const { framesPerBeat, framesBetweenGroups, ringFrames } = count.horns;
  const beats: number[] = [];
  let at = 0;
  for (const group of count.groups) {
    for (let i = 0; i < group; i++) beats.push(at + i * framesPerBeat);
    at += group * framesPerBeat + framesBetweenGroups;
  }
  return { cycle: at, beats, ringFrames };
}

/** How far each ring now in the air has opened (0 = just set off, below 1 = fading), at this frame of the game. */
export function ringsAt(horns: HornCount, frame: number): number[] {
  const into = ((frame % horns.cycle) + horns.cycle) % horns.cycle;
  const ages: number[] = [];
  for (const beat of horns.beats) {
    // A ring set off late in the round before is still opening at the start of this one.
    const since = (into - beat + horns.cycle) % horns.cycle;
    if (since < horns.ringFrames) ages.push(since / horns.ringFrames);
  }
  return ages;
}
