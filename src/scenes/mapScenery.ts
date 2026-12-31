// The Big World's scenery on the underground map (GAME_DESIGN.md §13, "Mapa bliżej Songs of Conquest"): what pictures
// each biome has (docs/ART_PROMPTS.md, "Wielki świat") and what role each plays. Where they stand is worked out by
// sceneryPlan.ts. A biome without its pictures keeps the older decorations (map_deco_*); nothing here needs the art.

import type * as Phaser from 'phaser';
import type { GameData } from '../data';
import { artDensity, HD_DENSITY } from '../assets/density';
import { featherEdges } from './featherEdges';
import { useDensity } from './view';
import { kitFromData } from './sceneryPlan';
import type { SceneryKit } from './sceneryPlan';

/** What a biome has pictures for. Frame numbers count from 0 (the prompts count from 1). */
export interface BiomeScenery {
  /** Frames of map_props_<biome>; 0 while it has no picture. */
  props: number;
  propsInWater: number[];
  propsOnGround: number[];
  glowingProps: number[];
  /** Props that never lead a clump and come at most once per clump (a helmet, a cart). */
  rareProps: number[];
  /** The light of a glowing prop: its size and strength, where the biome overrides the usual ones. */
  propGlow: { scale: number; alpha: number };
  /** The chamber light of this biome, against BIOME_LIGHT.strength. */
  chamberLight: number;
  /** Frames of map_patches_<biome>; 0 while it has no picture. */
  patches: number;
  /** Image keys of the clumps that have pictures: any of them on dry ground, these in water. */
  clumps: string[];
  clumpsInWater: string[];
}

/** Near view is in 30 × 18 map units per cell. In the far view, spend the
 * extra space on small finds and people. A tower is already visible at
 * distance and should never expand to cover a whole room. */
export function mapObjectScale(key: string, growth: number): number {
  if (key === 'map_landmark_lairSwamp') return 0.88;
  // The listening engine marks a single event hex in a narrow street.
  if (key === 'map_landmark_hushedRuins') return 0.45 * Math.min(growth, 1.08);
  if (key === 'map_lair' || key.startsWith('map_threshold_')) return 1;
  if (key.startsWith('map_landmark_')) return 0.72 * Math.min(growth, 1.08);
  if (key.startsWith('map_place_') || key.startsWith('map_settlement_') || key.startsWith('map_order_')) return Math.min(growth, 1.15);
  if (key.startsWith('map_encounter_') || key === 'map_expedition' || key === 'map_great_burning') return 0.82 * Math.min(growth, 1.3);
  if (key === 'map_patrol' || key === 'map_relight') return 0.9 * Math.min(growth, 1.36);
  if (key === 'map_shrine' || key === 'map_passage' || key === 'map_passage_light') return 0.86 * Math.min(growth, 1.26);
  if (key === 'map_castle' || key === 'map_castle_open') return Math.min(growth, 1.12);
  return Math.min(growth, 1.4);
}

/** Whether an image in the manifest has a picture (not only a placeholder drawn in code). */
export function hasPicture(scene: Phaser.Scene, data: GameData, key: string): boolean {
  return (data.manifest.images[key]?.file ?? null) !== null && scene.textures.exists(key);
}

/** The frames of a sheet with a picture (a set may have more or fewer than the prompt asked for), else 0. */
export function framesOf(scene: Phaser.Scene, data: GameData, key: string): number {
  if (!hasPicture(scene, data, key)) return 0;
  // Phaser counts the whole picture as one more frame.
  return Math.max(1, scene.textures.get(key).frameTotal - 1);
}

export function biomeScenery(scene: Phaser.Scene, data: GameData, biome: string): BiomeScenery {
  const def = data.biomes.biomes[biome]?.scenery;
  const props = framesOf(scene, data, `map_props_${biome}`);
  const frames = (numbers: readonly number[] | undefined) => (numbers ?? []).map((n) => n - 1).filter((f) => f < props);
  const propsInWater = frames(def?.propsInWater);
  const clumps = (def?.clumps ?? []).map((name) => `map_clump_${biome}_${name}`).filter((key) => hasPicture(scene, data, key));
  return {
    props,
    propsInWater,
    propsOnGround: Array.from({ length: props }, (_, i) => i).filter((f) => !propsInWater.includes(f)),
    glowingProps: frames(def?.glowingProps),
    rareProps: frames(def?.rareProps),
    propGlow: def?.propGlow ?? { scale: 0.55, alpha: 0.5 },
    chamberLight: def?.chamberLight ?? 1,
    patches: framesOf(scene, data, `map_patches_${biome}`),
    clumps,
    clumpsInWater: (def?.clumpsInWater ?? []).map((name) => `map_clump_${biome}_${name}`).filter((key) => clumps.includes(key)),
  };
}

/** Everything a biome can lay out on the map, with each picture's role (for sceneryPlan.ts). */
export function sceneryKit(scene: Phaser.Scene, data: GameData, biome: string, level = 1): SceneryKit {
  return kitFromData(data, biome, (key) => (key.startsWith('map_props_') || key.startsWith('map_patches_') ? framesOf(scene, data, key) : hasPicture(scene, data, key) ? 1 : 0), level);
}

/** Key of the soft-edged copy of a patch sheet (featherEdges.ts), made at boot by makeSoftPatches; the sheet itself while there is none. */
export function softPatchesKey(scene: Phaser.Scene, key: string): string {
  const soft = `${key}__soft`;
  return scene.textures.exists(soft) ? soft : key;
}

/** Makes the soft-edged copy of a loaded patch sheet: the same frames, its alpha faded over `reachShare` of a frame's height in from the outline. */
export function makeSoftPatches(scene: Phaser.Scene, key: string, reachShare: number): void {
  const texture = scene.textures.get(key);
  const source = texture.getSourceImage() as HTMLImageElement | HTMLCanvasElement;
  const canvas = scene.textures.createCanvas(`${key}__soft`, source.width, source.height);
  if (!canvas) return;
  const ctx = canvas.getContext();
  ctx.drawImage(source, 0, 0);
  const pixels = ctx.getImageData(0, 0, source.width, source.height);
  const names = texture.getFrameNames();
  const first = texture.get(names[0]);
  featherEdges(pixels.data, source.width, source.height, Math.max(2, first.cutHeight * reachShare), first.cutWidth, first.cutHeight);
  ctx.putImageData(pixels, 0, 0);
  for (const name of names) {
    const f = texture.get(name);
    canvas.add(name, 0, f.cutX, f.cutY, f.cutWidth, f.cutHeight);
  }
  canvas.refresh();
  const density = artDensity(key);
  useDensity(canvas, density);
  if (density > HD_DENSITY) canvas.setSmoothPixelArt(false);
}
