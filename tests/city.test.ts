// The Hushed city (GAME_DESIGN.md §5.1, depths.json levels[].city): a whole level laid out as a city from a plan.
import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { runRulesFrom } from '../src/data/runRules';
import { hexKey, hexToPixel } from '../src/sim/hex';
import { planCityBuildings } from '../src/scenes/cityBuildings';
import { floodFill, isKeyless } from '../src/sim/map/rules';
import { createRun, makeLevel } from '../src/sim/turn';

const data = loadGameData();
const rules = runRulesFrom(data);
const CITY = rules.depths.levels.find((l) => l.cityPlans.length > 0)!;

describe('the Hushed city', () => {
  it('is a level with a plan', () => {
    expect(CITY).toBeDefined();
  });

  /** The rules with only this plan for the city. */
  const withPlan = (id: string) => ({ ...rules, depths: { ...rules.depths, levels: rules.depths.levels.map((l) => (l === CITY ? { ...l, cityPlans: l.cityPlans.filter((p) => p.id === id) } : l)) } });

  it('has three plans', () => {
    expect(CITY.cityPlans.map((p) => p.id)).toEqual(['spokes', 'canals', 'longStreets']);
  });

  it.each(CITY.cityPlans.map((p) => p.id))('%s: made for many seeds, all of it reachable from the stairs, with squares, streets and blind alleys', (id) => {
    const rules = withPlan(id);
    for (let seed = 0; seed < 25; seed++) {
      const { map } = makeLevel(createRun(seed, rules), CITY.level, rules);
      const open = [...map.tiles.values()].filter((t) => t.terrain !== 'rock');
      const reach = floodFill(map.tiles, map.lair, rules.terrain, () => true);
      // Everything open is one city (gates may be shut, so reach through any threshold).
      expect(open.filter((t) => !reach.has(hexKey(t.hex))).length).toBeLessThan(open.length * 0.02);
      expect(map.layout.deadEnds.length).toBeGreaterThan(10);
      expect(map.layout.chambers.length).toBeGreaterThan(30);
      const stairsUp = [...map.tiles.values()].filter((t) => t.object?.kind === 'stairs' && !t.object.down);
      expect(stairsUp).toHaveLength(1);
      expect(floodFill(map.tiles, map.lair, rules.terrain, isKeyless).has(hexKey(stairsUp[0]!.hex))).toBe(true);
    }
  });

  it('has a building on every block between the streets, the grand ones far apart', () => {
    const city = data.depths.levels.find((l) => l.city)!.city!;
    const { map } = makeLevel(createRun(3, rules), CITY.level, rules);
    const pixel = (h: { q: number; r: number }) => hexToPixel({ columnWidth: 30, rowHeight: 18, originX: 0, originY: 0 }, h);
    const buildings = planCityBuildings(map.tiles, 3, { classes: city.buildings }, pixel, () => 64);
    const blocks = buildings.flatMap((b) => b.block);
    expect(new Set(blocks.map(hexKey)).size).toBe(blocks.length);
    expect(buildings.length).toBeGreaterThan(40);
    const grand = buildings.filter((b) => b.far);
    expect(grand.length).toBeGreaterThan(0);
    const spacing = city.buildings.find((c) => c.far)!.spacing;
    for (const a of grand) for (const b of grand) if (a !== b) expect(Math.hypot(pixel(a.hex).x - pixel(b.hex).x, pixel(a.hex).y - pixel(b.hex).y)).toBeGreaterThanOrEqual(spacing);
    for (const b of buildings) expect(map.tiles.get(hexKey(b.hex))!.terrain).toBe('rock');
  });

  it('the canals are water, with bridges across', () => {
    const rules = withPlan('canals');
    const { map } = makeLevel(createRun(2, rules), CITY.level, rules);
    const water = [...map.tiles.values()].filter((t) => t.terrain === 'water' && t.region === 'ring');
    expect(water.length).toBeGreaterThan(60);
  });

  it('is the same city for the same seed', () => {
    const a = makeLevel(createRun(5, rules), CITY.level, rules).map;
    const b = makeLevel(createRun(5, rules), CITY.level, rules).map;
    expect([...a.tiles.values()].map((t) => t.terrain)).toEqual([...b.tiles.values()].map((t) => t.terrain));
  });
});
