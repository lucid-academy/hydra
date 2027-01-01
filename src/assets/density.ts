/** Files share the same logical boxes. A zoomed map needs more samples than a fixed panel. */
export const HD_DENSITY = 2;

/** Givers share a 52 × 60 canvas with the journal. The wax seal is drawn separately. */
export function isQuestFigure(key: string): boolean {
  return key.startsWith('map_quest_') && key !== 'map_quest_seal';
}

/** These transparent strips already share a fixed baseline and have still-image fallbacks. */
export function isLifeStrip(key: string): boolean {
  return /^map_(hydra_walk|cinderkin_(walk|(great_)?(surface|melt|dive))|cinder_hole_(small|large)|cultists(_(ninefold|oneCoil|wakers))?_idle)$/.test(key);
}

export function artDensity(key: string): number {
  if (!key.startsWith('map_') || key === 'map_mist_edge' || isQuestFigure(key)) return HD_DENSITY;
  // 32 units × 4 device pixels per unit × 3× wheel zoom = 384 px at the closest view.
  if (key === 'map_hydra' || key === 'map_hydra_walk') return 12;
  // Cap the memory footprint of large scenery, reed animations and multi-frame strips.
  if (/^map_(clump_|landmark_|castle|threshold_cinderBore_open)/.test(key)) return 4;
  if (/^map_(props|patches)_/.test(key)) return 6;
  return 8;
}
