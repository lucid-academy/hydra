/** Files share the same logical boxes. A zoomed map needs more samples than a fixed panel. */
export const HD_DENSITY = 2;

export function artDensity(key: string): number {
  if (!key.startsWith('map_')) return HD_DENSITY;
  // 32 units × 4 device pixels per unit × 3× wheel zoom = 384 px at the closest view.
  if (key === 'map_hydra') return 12;
  // Cap the memory footprint of large scenery, reed animations and multi-frame strips.
  if (/^map_(clump_|landmark_|castle|threshold_cinderBore_open)/.test(key)) return 4;
  if (/^map_(props|patches)_/.test(key)) return 6;
  return 8;
}
