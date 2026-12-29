import type { DepthsData } from '../data/schemas';

// What the game calls a depth level (depths.json). Never its number: the levels will be rebuilt more than once
// (Piotr, 2026-12-29), so the game's texts name them. 1 is level -1 with the lair, 2 to 6 the deeper ones.

export function levelName(depths: DepthsData, level: number): string {
  if (level <= 1) return depths.levelOne.name;
  return depths.levels.find((l) => l.level === level)?.name ?? depths.levels[depths.levels.length - 1]!.name;
}

export function levelShortName(depths: DepthsData, level: number): string {
  if (level <= 1) return depths.levelOne.shortName;
  return depths.levels.find((l) => l.level === level)?.shortName ?? depths.levels[depths.levels.length - 1]!.shortName;
}
