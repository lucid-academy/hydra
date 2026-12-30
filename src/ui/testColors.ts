// The colour of each biome on the test panel's Map page (balance.json testTools.biomeColors, in the order of biomes.json).

import type { GameData } from '../data';

export function biomeTestColor(data: GameData, biome: string): string {
  const ids = Object.keys(data.biomes.biomes);
  const colors = data.balance.testTools.biomeColors;
  const at = ids.indexOf(biome);
  return colors[(at < 0 ? ids.length : at) % colors.length] ?? '#ffffff';
}
