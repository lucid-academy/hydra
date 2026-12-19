// Step 6 of the world: biomes and ground.
// Neighbouring chambers form large lands. Corridors inherit their nearest chamber's biome along the
// actual path, so walking around a bend doesn't take the hydra in and out of a different biome.
// Then each biome lays its own ground: Flooded Caves more water, Root Tangle roots, Salt Mines salt.

import type { Rng } from '../../rng';
import type { GroundType, TerrainType } from '../types';
import { between, betweenReal, shuffled, smoothNoise, stepsFrom } from './grid';
import type { HexGrid } from './grid';
import type { Caves } from './caves';
import type { BiomeSettings, UndergroundGeneratorSettings } from './settings';
import { ZONE_LAIR } from './shape';
import type { WorldShape } from './shape';

/** Open ground is laid from the wettest hexes up: water first, then mud, then roots, then dry salt. */
const GROUND_ORDER: readonly GroundType[] = ['water', 'mud', 'roots', 'salt'];

export interface Painted {
  biomeOf: string[];
  terrainOf: TerrainType[];
  /** Per chamber: its biome, and whether it is a patch. */
  chamberBiome: string[];
  patch: boolean[];
}

/** Biomes and ground, or why they didn't fit (then the world is tried again). */
export function paintBiomes(rng: Rng, grid: HexGrid, shape: WorldShape, caves: Caves, s: UndergroundGeneratorSettings): Painted | string {
  const n = grid.size;
  const rings = s.rings.length;
  const { zone } = shape;
  const ringOf = zone.slice();
  for (const t of caves.thresholds) {
    ringOf[t.gate] = t.border;
    for (const i of t.tunnel) ringOf[i] = t.border + 1;
  }

  // Flood out from all chambers together. Each room claims its approaches, stopping at
  // walls, the lair clearing and the next ring. Only the biome changes, never the caves.
  const owner = caves.chamberOf.slice();
  const queue = caves.chambers.flatMap(c => c.hexes);
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head]!;
    for (const j of grid.neighbors[i]!) {
      if (!caves.open[j] || owner[j] !== -1 || ringOf[j] !== ringOf[i]) continue;
      owner[j] = owner[i]!;
      queue.push(j);
    }
  }

  // Keep the first stretch of every route in swamp, including nearby rooms behind walls.
  // Use walking distance for the pace of subsequent discoveries.
  const lair = grid.indexOf({ q: 0, r: 0 })!;
  const steps = stepsFrom(grid, [lair], i => !!caves.open[i] && ringOf[i]! <= 1);
  const swamp = caves.chambers.map(() => false);
  const approach = caves.chambers.map(() => Infinity);
  const neighbours = caves.chambers.map(() => new Set<number>());
  const openHexes: number[] = [];
  for (let i = 0; i < n; i++) {
    if (!caves.open[i]) continue;
    openHexes.push(i);
    if (zone[i] === ZONE_LAIR) continue;
    const c = owner[i]!;
    if (c === -1) return 'biomes: isolated passage without a chamber';
    if (ringOf[i] === 1 && grid.steps(lair, i) <= s.swampReach) swamp[c] = true;
    if (steps[i]! >= 0) approach[c] = Math.min(approach[c]!, steps[i]!);
    for (const j of grid.neighbors[i]!) {
      const other = owner[j]!;
      if (other !== -1 && other !== c && ringOf[j] === ringOf[i]) neighbours[c]!.add(other);
    }
  }

  const chamberBiome = caves.chambers.map(() => s.lairBiome.id);
  const patch = caves.chambers.map(() => false);
  const bloom = s.modifiers.includes('myceliumBloom') ? s.modifierRules.myceliumBloom : null;
  for (let k = 1; k <= rings; k++) {
    const ring = s.rings[k - 1]!;
    const main = ring.mainBiomes;
    const candidates = caves.chambers.map((_, i) => i).filter(i => caves.chambers[i]!.ring === k && !swamp[i]);

    // Reserve the occasional preview before dividing the ring. Prefer side
    // rooms with few approaches, away from the first paths out of the swamp.
    const wanted = between(rng, ring.patches);
    const extraFungal = bloom && !main.includes(bloom.fungalBiome) ? between(rng, bloom.extraFungalPatches) : 0;
    const previews = Math.min(wanted, candidates.length - main.length - extraFungal);
    if (previews < ring.patches[0]) return 'biomes: not enough chambers for the main biomes and patches';
    const byDistance = shuffled(rng, candidates);
    if (k === 1) byDistance.sort((a, b) => approach[b]! - approach[a]!);
    const touchesSwamp = (i: number) => [...neighbours[i]!].some(j => swamp[j]);
    byDistance.sort((a, b) => Number(touchesSwamp(a)) - Number(touchesSwamp(b)) || neighbours[a]!.size - neighbours[b]!.size);
    byDistance.slice(0, previews + extraFungal).forEach((i, j) => {
      chamberBiome[i] = j < previews ? rng.weightedPick(ring.patchBiomes).id : bloom!.fungalBiome;
      patch[i] = true;
    });

    const rooms = candidates.filter(i => !patch[i])
      .sort((a, b) => shape.angle[caves.chambers[a]!.center]! - shape.angle[caves.chambers[b]!.center]!);
    const count = rooms.length;

    // Rotate the sectors and prefer boundaries that cut the fewest connections.
    // In a tie, leave more exploring between the first and second discoveries.
    const share = Math.max(1, Math.min(count - 1, Math.round(count * betweenReal(rng, ring.mainBiomeShare))));
    function assign(start: number): void {
      for (let j = 0; j < count; j++) {
        const biome = main.length === 2 ? Number(j >= share) : Math.floor(j * main.length / count);
        chamberBiome[rooms[(start + j) % count]!] = main[biome]!;
      }
    }
    let best = 0, fewest = Infinity, latest = 0;
    if (main.length > 1) {
      for (const start of shuffled(rng, rooms.map((_, i) => i))) {
        assign(start);
        let cuts = 0;
        const nearest = new Map<string, number>();
        for (const i of rooms) {
          const biome = chamberBiome[i]!;
          nearest.set(biome, Math.min(approach[i]!, nearest.get(biome) ?? Infinity));
          for (const other of neighbours[i]!) if (chamberBiome[other] !== biome) cuts++;
        }
        const second = [...nearest.values()].sort((a, b) => a - b)[1]!;
        if (cuts < fewest || (cuts === fewest && second > latest)) {
          best = start;
          fewest = cuts;
          latest = second;
        }
      }
    }
    assign(best);
  }

  // Rock takes the biome of the closest open ground, including the lair.
  const biomeOf: string[] = new Array<string>(n).fill(s.lairBiome.id);
  for (const i of openHexes) if (owner[i] !== -1) biomeOf[i] = chamberBiome[owner[i]!]!;
  const nearestOpen = new Int32Array(n).fill(-1);
  for (const i of openHexes) nearestOpen[i] = i;
  stepsFromWithOwner(grid, openHexes, nearestOpen);
  for (let i = 0; i < n; i++) if (!caves.open[i] && nearestOpen[i]! >= 0) biomeOf[i] = biomeOf[nearestOpen[i]!]!;
  // A threshold's gate looks like the side it is entered from.
  for (const t of caves.thresholds) biomeOf[t.gate] = biomeOf[t.innerLanding]!;

  // Ground: within each biome, the wettest-ranked hexes get water, then mud, roots, salt, by the biome's shares.
  const wetness = smoothNoise(rng, grid, 2);
  const terrainOf: TerrainType[] = new Array<TerrainType>(n).fill('rock');
  const wetYear = s.modifiers.includes('wetYear') ? s.modifierRules.wetYear.waterShareBonus : 0;
  const byBiome = new Map<string, number[]>();
  for (const i of openHexes) {
    const list = byBiome.get(biomeOf[i]!) ?? [];
    list.push(i);
    byBiome.set(biomeOf[i]!, list);
  }
  for (const [id, members] of byBiome) {
    const biome = s.biomes[id];
    if (!biome) throw new Error(`Unknown biome "${id}" in the generator settings`);
    const shares = groundShares(biome, wetYear);
    const ordered = members.sort((a, b) => wetness[a]! - wetness[b]!);
    const kinds = GROUND_ORDER.filter((g) => (shares[g] ?? 0) > 0);
    let shareSoFar = 0;
    let from = 0;
    kinds.forEach((kind, k) => {
      shareSoFar += shares[kind] ?? 0;
      const to = k === kinds.length - 1 ? ordered.length : Math.round(ordered.length * shareSoFar);
      for (const i of ordered.slice(from, to)) terrainOf[i] = kind;
      from = to;
    });
  }
  return { biomeOf, terrainOf, chamberBiome, patch };
}

/** A biome's ground shares; in a Wet Year, biomes with water get more of it. */
function groundShares(biome: BiomeSettings, waterBonus: number): Partial<Record<GroundType, number>> {
  const water = biome.ground.water ?? 0;
  if (waterBonus <= 0 || water <= 0) return biome.ground;
  const wetter = Math.min(0.9, water + waterBonus);
  const scale = (1 - wetter) / (1 - water);
  const shares: Partial<Record<GroundType, number>> = {};
  for (const g of GROUND_ORDER) if (biome.ground[g] !== undefined) shares[g] = g === 'water' ? wetter : biome.ground[g]! * scale;
  return shares;
}

/** Steps out from the sources, remembering for each hex which source is nearest (owner must hold each source's own index). */
function stepsFromWithOwner(grid: HexGrid, sources: readonly number[], owner: Int32Array): void {
  const steps = new Int32Array(grid.size).fill(-1);
  const queue = [...sources];
  for (const s of sources) steps[s] = 0;
  for (let head = 0; head < queue.length; head++) {
    const current = queue[head]!;
    for (const next of grid.neighbors[current]!) {
      if (steps[next] !== -1) continue;
      steps[next] = steps[current]! + 1;
      owner[next] = owner[current]!;
      queue.push(next);
    }
  }
}
