// The scenery layout of the underground map (src/scenes/sceneryPlan.ts), checked on 400 worlds: nothing on a
// thing, a lane or rock; only small pieces beside things; part of every chamber bare; story pictures once per chamber
// and never near a copy; clumps apart; sizes within their role's range; the same layout from the same seed.

import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { runRulesFrom } from '../src/data/runRules';
import { hex, hexDistance, hexKey, hexNeighbors } from '../src/sim/hex';
import { generateSurface, generateUnderground } from '../src/sim/map';
import type { HexMap } from '../src/sim/map';
import { kitFromData, planScenery, planSurfaceScenery, valueNoise } from '../src/scenes/sceneryPlan';
import type { SceneryPlan } from '../src/scenes/sceneryPlan';

const data = loadGameData();
const rules = runRulesFrom(data);
const layout = data.biomes.sceneryLayout;
/** Fewer worlds than the generator's own test: each layout is checked hex by hex. */
const SEEDS = 400;

/** Frames as the manifest says (the game counts them from the loaded pictures). */
function frames(key: string): number {
  const image = data.manifest.images[key] as { file: string | null; frames?: number } | undefined;
  return image?.file ? (image.frames ?? 1) : 0;
}

function plan(map: HexMap, seed: number): SceneryPlan {
  return planScenery({ tiles: map.tiles, chambers: map.layout.chambers, lair: map.lair }, seed, (biome) => kitFromData(data, biome, frames), layout);
}

describe('surface scenery', () => {
  const kit = kitFromData(data, 'surface', frames);
  const surface = (seed: number) => generateSurface(seed, rules.surface.generator, rules.terrain, [hex(-10, 0)]).tiles;

  it('lights only the wayside lantern and reserves the cart and beehives for rare appearances', () => {
    expect(kit.props.filter((p) => p.glow).map((p) => p.frame! + 1)).toEqual([3]);
    expect(kit.props.filter((p) => p.role === 'story').map((p) => p.frame! + 1)).toEqual([4, 7]);
  });

  it.each([7, 123])('keeps props, clumps and the lone charred oak on clear land (seed %i)', (seed) => {
    const tiles = surface(seed);
    // Reserve two paths across the fields until the surface generator lays roads.
    for (const t of tiles.values()) {
      if ((t.hex.q === 0 || t.hex.r === 0) && t.terrain === 'field' && !t.object) t.lane = 'corridor';
    }
    const { byHex, clumps } = planSurfaceScenery(tiles, seed, kit, layout);
    const props = [...byHex.values()].flat().filter((p) => p.layer === 'prop');
    expect(props.length).toBeGreaterThan(0);
    expect(clumps.some((p) => p.image.startsWith('map_clump_surface_') && (p.covers?.length ?? 0) > 1)).toBe(true);
    expect(clumps.filter((p) => p.image === 'map_landmark_surface')).toHaveLength(1);
    const occupied = [...props, ...clumps].flatMap((p) => [p.hex, ...(p.covers ?? [])]);
    expect(occupied.filter((h) => {
      const t = tiles.get(hexKey(h));
      return !t || t.object || t.lane || (t.terrain !== 'field' && t.terrain !== 'hill');
    })).toEqual([]);
    const repeat = planSurfaceScenery(tiles, seed, kit, layout);
    expect([...repeat.byHex]).toEqual([...byHex]);
    expect(repeat.clumps).toEqual(clumps);
  });

  it('leaves the ground clear when the surface art is missing', () => {
    const missing = kitFromData(data, 'surface', () => 0);
    expect(planSurfaceScenery(surface(7), 7, missing, layout)).toEqual({ byHex: new Map(), clumps: [] });
  });
});

describe('scenery layout', () => {
  it('follows its rules on 400 worlds', () => {
    const problems: string[] = [];
    let props = 0;
    for (let seed = 1; seed <= SEEDS; seed++) {
      const map = generateUnderground(seed, rules.generator, rules.terrain);
      const { byHex, clumps } = plan(map, seed);
      const things = [...map.tiles.values()].filter((t) => t.object !== null).map((t) => t.hex);
      const nextToThing = (h: { q: number; r: number }) => hexDistance(h, map.lair) <= 1 || things.some((at) => hexDistance(at, h) <= 1);
      for (const [key, pieces] of byHex) {
        const tile = map.tiles.get(key)!;
        if (tile.terrain === 'rock' || tile.object || tile.lane) problems.push(`${seed}: scenery on ${key} (${tile.terrain}, ${tile.object?.kind ?? tile.lane})`);
        for (const p of pieces) {
          if (p.layer === 'prop') props++;
          if (p.layer === 'prop' && p.role !== 'small' && nextToThing(p.hex)) problems.push(`${seed}: a ${p.role} prop beside a thing at ${key}`);
          if (p.layer === 'prop') {
            const unit = p.image.startsWith('map_deco_') ? 1.5 : 1;
            if (p.scale > layout.scale[p.role!][1] * unit + 1e-9) problems.push(`${seed}: ${p.image} too big (${p.scale.toFixed(2)})`);
          }
        }
        if (pieces.filter((p) => p.layer === 'prop').length > 3) problems.push(`${seed}: more than three props on ${key}`);
      }
      for (const c of clumps) {
        if (c.scale > layout.scale.clump[1] + 0.03) problems.push(`${seed}: clump too big (${c.scale.toFixed(2)})`);
        if (things.some((at) => hexDistance(at, c.hex) <= 2)) problems.push(`${seed}: clump ${c.image} within 2 of a thing`);
        const copy = clumps.find((o) => o !== c && o.image === c.image && hexDistance(o.hex, c.hex) < layout.clumps.spacing);
        if (copy) problems.push(`${seed}: ${c.image} twice within ${layout.clumps.spacing} hexes`);
      }
      // Story props: at most one per chamber, never near a copy of the same picture.
      const stories = [...byHex.values()].flat().filter((p) => p.role === 'story');
      for (const s of stories) {
        const copy = stories.find((o) => o !== s && o.image === s.image && o.frame === s.frame && hexDistance(o.hex, s.hex) < layout.storySpacing);
        if (copy) problems.push(`${seed}: story ${s.image}#${s.frame} twice within ${layout.storySpacing} hexes`);
      }
      for (const chamber of map.layout.chambers) {
        const keys = new Set(chamber.hexes.map(hexKey));
        if (stories.filter((s) => keys.has(hexKey(s.hex))).length > 1) problems.push(`${seed}: two story props in one chamber`);
        // Part of each bigger chamber stays bare.
        const free = chamber.hexes.filter((h) => {
          const t = map.tiles.get(hexKey(h))!;
          return t.terrain !== 'rock' && !t.object && !t.lane;
        });
        if (free.length < 12) continue;
        const bare = free.filter((h) => !(byHex.get(hexKey(h)) ?? []).some((p) => p.layer !== 'patch')).length;
        if (bare / free.length < layout.bareShare * 0.75) problems.push(`${seed}: chamber only ${Math.round((100 * bare) / free.length)}% bare`);
      }
    }
    expect(problems.slice(0, 20)).toEqual([]);
    // Not empty either: a few hundred props in a world on average.
    expect(props / SEEDS).toBeGreaterThan(300);
  }, 240_000);

  it('groups props instead of sprinkling them', () => {
    // A lone prop (no other prop on its hex or around it) is rare: props come in groups.
    let lone = 0;
    let all = 0;
    for (let seed = 1; seed <= 50; seed++) {
      const map = generateUnderground(seed, rules.generator, rules.terrain);
      const { byHex } = plan(map, seed);
      for (const [key, pieces] of byHex) {
        const mine = pieces.filter((p) => p.layer === 'prop');
        if (mine.length === 0) continue;
        all += mine.length;
        const h = mine[0]!.hex;
        const company = mine.length > 1 || hexNeighbors(h).some((n) => (byHex.get(hexKey(n)) ?? []).some((p) => p.layer !== 'patch'));
        if (!company) lone += mine.length;
        void key;
      }
    }
    expect(lone / all).toBeLessThan(0.15);
  });

  it('never stands the same tall picture in neighbouring hexes (no rows of identical timber props)', () => {
    const problems: string[] = [];
    for (let seed = 1; seed <= 150; seed++) {
      const map = generateUnderground(seed, rules.generator, rules.terrain);
      const tall = [...plan(map, seed).byHex.values()].flat().filter((p) => p.layer === 'prop' && p.role === 'tall');
      for (const a of tall) {
        if (tall.some((b) => b !== a && b.image === a.image && b.frame === a.frame && hexDistance(a.hex, b.hex) === 1)) problems.push(`${seed}: ${a.image}#${a.frame} at ${hexKey(a.hex)}`);
      }
    }
    expect(problems.slice(0, 10)).toEqual([]);
  });

  it('allows the sledge and wheelbarrow ruts unless the biome marks them unused', () => {
    const mine = kitFromData(data, 'cultMines', frames);
    expect(mine.props.map(p => p.frame! + 1)).toContain(3);
    expect(mine.patches.map(p => p.frame + 1)).toContain(2);
    const hidden = loadGameData();
    const scenery = hidden.biomes.biomes['cultMines']!.scenery!;
    scenery.unusedProps = [3];
    scenery.unusedPatches = [2];
    const kit = kitFromData(hidden, 'cultMines', frames);
    expect(kit.props.map((p) => p.frame! + 1)).not.toContain(3);
    expect(kit.patches.map((p) => p.frame + 1)).not.toContain(2);
    expect(kit.props.length).toBeGreaterThan(0);
  });

  it('gives the same layout for the same seed, and another for another seed', () => {
    const map = generateUnderground(42, rules.generator, rules.terrain);
    const describe = (p: SceneryPlan) => JSON.stringify([...p.byHex.entries()].sort());
    expect(describe(plan(map, 42))).toBe(describe(plan(map, 42)));
    expect(describe(plan(map, 43))).not.toBe(describe(plan(map, 42)));
  });

  it('has smooth noise: neighbours differ little', () => {
    for (let i = 0; i < 200; i++) {
      const x = i * 0.37;
      const y = i * 0.11;
      expect(Math.abs(valueNoise(7, x, y) - valueNoise(7, x + 0.05, y))).toBeLessThan(0.1);
      expect(valueNoise(7, x, y)).toBeGreaterThanOrEqual(0);
      expect(valueNoise(7, x, y)).toBeLessThan(1);
    }
  });
});

describe('the Hushed come in pieces before they come whole (depths.json levels[].scenery)', () => {
  const kitAt = (level: number) => kitFromData(data, 'hushedRuins', frames, level);
  it('loose bits on -3, the broken aqueduct on -4, houses on -5, everything in the city', () => {
    expect(kitAt(3).props.map((p) => p.frame! + 1).sort()).toEqual([1, 3, 7, 8].filter((n) => kitAt(6).props.some((p) => p.frame === n - 1)));
    expect(kitAt(3).clumps).toEqual([]);
    expect(kitAt(4).clumps.map((c) => c.image)).toEqual(['map_clump_hushedRuins_aqueduct']);
    expect(kitAt(5).clumps.map((c) => c.image).sort()).toEqual(
      ['aqueduct', 'brokenTower', 'buriedStreet', 'houses', 'meltedCorner'].map(n => 'map_clump_hushedRuins_' + n));
    expect(kitAt(6).clumps.length).toBe(6);
    expect(kitAt(3).groupSize).toEqual([1, 2]);
    expect(kitAt(6).leaderOnce).toBe(true);
  });
  it('no Hushed pipes on -2', () => {
    expect(kitFromData(data, 'ashVeins', frames, 2).clumps.map((c) => c.image)).not.toContain('map_clump_ashVeins_buriedPipes');
    expect(kitFromData(data, 'ashVeins', frames, 3).clumps.map((c) => c.image)).toContain('map_clump_ashVeins_buriedPipes');
  });
});
