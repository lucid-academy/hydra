import type { GameData } from '../data';

/** One visual identity across the city's districts, including maps loaded from older saves.
 * The simulation, the Book and the editor's files keep their original biome ids. */
export const HUSHED_CITY = 'hushedCity';

export function cityArt(data: GameData): GameData {
  const { biomes } = data;
  return { ...data, biomes: { ...biomes, biomes: { [HUSHED_CITY]: biomes.cityBiome } } };
}

export function landBiome(data: GameData, id: string) {
  return id === HUSHED_CITY ? data.biomes.cityBiome : data.biomes.biomes[id];
}
