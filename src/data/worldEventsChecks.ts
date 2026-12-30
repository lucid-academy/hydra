// Names worldEvents.json borrows from the other data files must exist there, and each event's effect must be one that
// can happen on its levels (index.ts checkCrossReferences).

import type { GameData } from './index';
import { worldEventPicture } from './worldEventRules';

/** Levels where each effect on the map can happen: the surface (0) has its own, the underground the rest. */
const SURFACE_ONLY = new Set(['mist', 'clearMist']);
const UNDERGROUND_ONLY = new Set(['rubble', 'breach', 'flood', 'spores', 'find', 'lead', 'echo', 'reveal', 'cinderkin']);
/** The Order sends patrols on the surface and on the level with the lair only (GAME_DESIGN.md §5.1). */
const PATROL_LEVELS = new Set([0, 1]);

export function worldEventsProblems(data: Partial<GameData>): string[] {
  const problems: string[] = [];
  const w = data.worldEvents;
  if (!w) return problems;
  const where = (path: string, message: string) => problems.push(`  - src/data/worldEvents.json, ${path}: ${message}`);
  const known = (list: readonly string[]) => `known: ${list.join(', ')}`;
  const biomes = data.biomes ? Object.keys(data.biomes.biomes) : null;
  const classes = data.heads ? Object.keys(data.heads.classes) : null;
  const flags = data.flags ? Object.keys(data.flags.flags) : null;
  const conditions = data.world ? Object.keys(data.world.conditions) : null;
  const sounds = data.sounds?.sounds ?? null;
  const eventIds = data.events ? data.events.events.map((e) => e.id) : null;
  const cinderkinLevels = data.depths ? data.depths.cinderkin.levels.map((l) => l.level) : null;
  const ids = w.events.map((e) => e.id);
  const sound = (path: string, id: string | undefined) => {
    if (!id || !sounds) return;
    const s = sounds[id];
    if (!s) where(path, `no sound "${id}" in sounds.json`);
    else if (typeof s === 'object' && 'loop' in s && s.loop) where(path, `"${id}" is a looping sound (a background); pick one that plays once`);
  };
  w.events.forEach((e, i) => {
    const path = `events.${i} (${e.id})`;
    if (ids.indexOf(e.id) !== i) where(path, `the id "${e.id}" is used twice`);
    for (const b of e.biomes ?? []) if (biomes && !biomes.includes(b)) where(`${path}.biomes`, `unknown biome "${b}"; ${known(biomes)}`);
    for (const h of e.heads ?? []) if (h.class && classes && !classes.includes(h.class)) where(`${path}.heads`, `unknown head class "${h.class}"; ${known(classes)}`);
    for (const c of e.conditions?.headClasses ?? []) if (classes && !classes.includes(c)) where(`${path}.conditions.headClasses`, `unknown head class "${c}"; ${known(classes)}`);
    for (const f of [...(e.conditions?.flags ?? []), ...(e.conditions?.notFlags ?? [])]) if (flags && !flags.includes(f)) where(`${path}.conditions`, `unknown flag "${f}" (flags.json)`);
    sound(`${path}.sound`, e.sound);
    sound(`${path}.warning.sound`, e.warning?.sound);
    const picture = e.picture ?? worldEventPicture(e.id);
    if (data.manifest && !data.manifest.images[picture]) {
      where(`${path}.picture`, `no image "${picture}" in src/assets/manifest.json (add it with "file": null until it is drawn)`);
    }
    const d = e.does;
    if (d.condition && conditions && !conditions.includes(d.condition.id)) where(`${path}.does.condition`, `unknown condition "${d.condition.id}"; ${known(conditions)}`);
    if (d.rubble && data.world) {
      const t = data.world.thresholds[d.rubble.threshold];
      if (!t || typeof t !== 'object') where(`${path}.does.rubble.threshold`, `unknown threshold "${d.rubble.threshold}" (world.json thresholds)`);
      else if (!t.dig) where(`${path}.does.rubble.threshold`, `"${d.rubble.threshold}" can't be dug through (no "dig" in world.json), so the rubble could shut her in`);
    }
    if (d.find?.pool && data.world && !data.world.remains.lines[d.find.pool]) where(`${path}.does.find.pool`, `unknown pool of remains lines "${d.find.pool}"; ${known(Object.keys(data.world.remains.lines))}`);
    if (d.lead && eventIds && !eventIds.includes(d.lead.event)) where(`${path}.does.lead.event`, `no event "${d.lead.event}" in events.json or in scenes`);
    for (const level of e.levels) {
      for (const kind of Object.keys(d)) {
        if (level === 0 && UNDERGROUND_ONLY.has(kind)) where(`${path}.levels`, `"${kind}" happens under the ground only, not on the surface (level 0)`);
        if (level > 0 && SURFACE_ONLY.has(kind)) where(`${path}.levels`, `"${kind}" happens on the surface (level 0) only`);
        if (kind === 'patrol' && !PATROL_LEVELS.has(level)) where(`${path}.levels`, 'the Order sends patrols only on the surface (0) and the level with the lair (1)');
        if (kind === 'cinderkin' && cinderkinLevels && !cinderkinLevels.includes(level)) where(`${path}.levels`, `no Cinderkin crawl on level ${level} (depths.json cinderkin.levels)`);
      }
    }
  });
  return problems;
}
