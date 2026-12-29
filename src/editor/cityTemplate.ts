// The city editor's templates: a city laid out by the game's own generator from one of the plans in depths.json
// (levels[].city.versions), with the buildings where the game puts them. New plans in depths.json show up here
// without any change to the editor. Plain TypeScript, no Phaser.

import type { GameData } from '../data';
import { runRulesFrom } from '../data/runRules';
import { MAP_COLUMN_WIDTH, MAP_ROW_HEIGHT } from '../assets/mapArt';
import { planCityBuildings } from '../scenes/cityBuildings';
import { hexKey, hexNeighbors, hexToPixel, parseHexKey } from '../sim/hex';
import type { HexLayout } from '../sim/hex';
import { generateUnderground } from '../sim/map';
import type { RunRules } from '../sim/turn';
import { emptyLayout } from './cityLayout';
import type { CityHexKind, CityLayout, CityPiece } from './cityLayout';

export const EDITOR_LAYOUT: HexLayout = { columnWidth: MAP_COLUMN_WIDTH, rowHeight: MAP_ROW_HEIGHT, originX: 0, originY: 0 };

export interface CityTemplate {
  id: string;
  /** The plan's name in the game (English), e.g. "The Spoked City". */
  name: string;
  level: number;
}

/** Every city plan in the data, from every level that has a city. */
export function cityTemplates(data: GameData): CityTemplate[] {
  return data.depths.levels.flatMap((l) => (l.city?.versions ?? []).map((v) => ({ id: v.id, name: v.name ?? v.id, level: l.level })));
}

/** The level's biome for an empty map: its landing biome. */
export function cityBiome(data: GameData): string {
  return data.depths.levels.find((l) => l.city)?.landingBiome ?? 'hushedRuins';
}

export function blankCity(data: GameData): CityLayout {
  return emptyLayout(data.balance.map.undergroundRadius, cityBiome(data), 'New city');
}

/** A city from a template, as the game would lay it out for this seed (the same call as depths.ts makeLevel). */
export function cityFromTemplate(data: GameData, templateId: string, seed: number, rules: RunRules = runRulesFrom(data)): CityLayout {
  const depth = rules.depths.levels.find((l) => l.cityPlans.some((p) => p.id === templateId));
  const plan = depth?.cityPlans.find((p) => p.id === templateId);
  if (!depth || !plan) throw new Error(`depths.json has no city plan "${templateId}"`);
  const gen = rules.generator;
  const map = generateUnderground(
    seed,
    {
      ...gen,
      lairBiome: gen.biomes[depth.landingBiome]!,
      rings: gen.rings.map((ring, k) => ({ ...ring, mainBiomes: depth.rings[k]!.mainBiomes, patchBiomes: depth.rings[k]!.patchBiomes })),
      places: [],
      maxRarePlaces: 0,
      modifiers: [],
      placesSeen: [],
      city: plan,
    },
    rules.terrain,
  );
  const name = data.depths.levels.find((l) => l.level === depth.level)?.city?.versions.find((v) => v.id === plan.id)?.name ?? plan.id;
  const layout = emptyLayout(gen.radius, depth.landingBiome, `${name} ${seed}`);
  for (const tile of map.tiles.values()) {
    const key = hexKey(tile.hex);
    if (!layout.kinds.has(key)) continue;
    let kind: CityHexKind;
    if (tile.region === 'outside') kind = 'outside';
    else if (tile.terrain === 'rock') kind = tile.region === 'ring' ? 'block' : 'wall';
    else if (tile.terrain === 'water') kind = 'water';
    else kind = 'street';
    layout.kinds.set(key, kind);
    layout.biomes.set(key, tile.biome);
  }
  markSquares(layout);
  const city = data.depths.levels.find((l) => l.level === depth.level)?.city;
  const classes = (city?.buildings ?? []).map((b) => ({ ...b, images: b.images.filter((k) => data.manifest.images[k]?.file) }));
  const widthOf = (key: string) => data.manifest.images[key]?.width ?? 64;
  const buildings = planCityBuildings(map.tiles, seed, { classes }, (h) => hexToPixel(EDITOR_LAYOUT, h), widthOf);
  layout.pieces = buildings.map((b, i): CityPiece => ({ id: i + 1, image: b.image, frame: null, q: b.hex.q, r: b.hex.r, dx: b.dx, dy: 0, scale: b.scale, flip: b.flip, far: b.far }));
  layout.template = plan.id;
  layout.seed = seed;
  return layout;
}

/**
 * The game lays no "square" ground (its streets are the biome's mud, salt and water at random), so the editor finds
 * the squares by their shape: open ground with open ground all round, and the edge hexes around that.
 */
function markSquares(layout: CityLayout): void {
  const open = (h: { q: number; r: number }) => {
    const k = layout.kinds.get(hexKey(h));
    return k === 'street' || k === 'water';
  };
  const openAround = (h: { q: number; r: number }) => hexNeighbors(h).filter(open).length;
  const inner = [...layout.kinds.keys()].map(parseHexKey).filter((h) => layout.kinds.get(hexKey(h)) === 'street' && openAround(h) === 6);
  const squares = new Set(inner.map(hexKey));
  for (const h of inner) for (const n of hexNeighbors(h)) if (layout.kinds.get(hexKey(n)) === 'street' && openAround(n) >= 4) squares.add(hexKey(n));
  for (const key of squares) layout.kinds.set(key, 'square');
}
