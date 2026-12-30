// Names quests.json borrows from the other data files must exist there, every scene of it must be placed by a chain,
// and no step may end in a dead end (index.ts checkCrossReferences).

import type { GameData } from './index';
import type { QuestSiteData } from './questsSchemas';
import type { EventChoiceData, EventOutcomeData } from './schemas';

/** An outcome that only says something: the hydra walks away, and the site waits for her. */
function onlyWords(o: EventOutcomeData): boolean {
  return Object.keys(o).every((k) => k === 'text' || k === '//');
}

/** The outcomes that end an event (no next scene), with where they are. */
function finalOutcomes(choices: readonly EventChoiceData[], prefix = 'choices'): Array<[string, EventOutcomeData]> {
  const out: Array<[string, EventOutcomeData]> = [];
  choices.forEach((c, i) => {
    for (const [key, o] of [['outcome', c.outcome], ['success', c.success], ['failure', c.failure]] as const) {
      if (!o) continue;
      const at = `${prefix}.${i}.${key}`;
      if (o.then) out.push(...finalOutcomes(o.then.choices, `${at}.then.choices`));
      else out.push([at, o]);
    }
  });
  return out;
}

export function questsProblems(data: Partial<GameData>): string[] {
  const problems: string[] = [];
  const q = data.quests;
  if (!q) return problems;
  const where = (path: string, message: string) => problems.push(`  - src/data/quests.json, ${path}: ${message}`);
  const flags = data.flags ? new Set(Object.keys(data.flags.flags)) : null;
  const events = data.events ? new Set(data.events.events.map((e) => e.id)) : null;
  const biomes = data.biomes ? new Set(Object.keys(data.biomes.biomes)) : null;
  const settlements = data.surface ? new Set(data.surface.generator.settlements.map((s) => s.id)) : null;
  const deepest = data.depths ? Math.max(1, ...data.depths.levels.map((l) => l.level)) : 7;
  const flag = (path: string, f: string) => {
    if (flags && !flags.has(f)) where(path, `the flag "${f}" is not listed in flags.json (add it there, with its scope)`);
  };
  const owned = new Set(q.scenes.events.map((e) => e.id));
  const placed = new Set<string>();
  const site = (path: string, s: QuestSiteData) => {
    placed.add(s.event);
    if (events && !events.has(s.event)) where(`${path}.event`, `no event "${s.event}" in events.json or in scenes`);
    if (s.level > deepest) where(`${path}.level`, `there is no level ${s.level} (depths.json goes down to ${deepest})`);
    for (const b of s.biomes ?? []) if (biomes && !biomes.has(b)) where(`${path}.biomes`, `unknown biome "${b}"`);
    for (const n of s.near ?? []) {
      const known = s.level === 0 ? (settlements?.has(n) ?? true) || (events?.has(n) ?? true) : (events?.has(n) ?? true);
      if (!known) where(`${path}.near`, s.level === 0 ? `"${n}" is neither a settlement of surface.json nor an event` : `no event "${n}"`);
    }
    for (const i of s.instead ?? []) if (events && !events.has(i)) where(`${path}.instead`, `no event "${i}"`);
    if (s.level === 0 && s.rings) where(`${path}.rings`, 'the surface has no rings');
    for (const f of [...(s.when?.flags ?? []), ...(s.when?.notFlags ?? [])]) flag(`${path}.when`, f);
    if (s.begins) flag(`${path}.begins`, s.begins);
  };
  const chainIds = q.chains.map((c) => c.id);
  q.chains.forEach((c, i) => {
    const path = `chains.${i} (${c.id})`;
    if (chainIds.indexOf(c.id) !== i) where(path, `the id "${c.id}" is used twice`);
    if (c.picture && data.manifest && !data.manifest.images[c.picture]) where(`${path}.picture`, `no image "${c.picture}" in src/assets/manifest.json`);
    const stepIds = c.steps.map((s) => s.id);
    // Flags that move the chain on: a step done, or an ending.
    const progress = new Set([...c.steps.flatMap((s) => s.done), ...c.endings.map((e) => e.flag)]);
    (c.start ?? []).forEach((s, j) => {
      site(`${path}.start.${j}`, s);
      if (s.begins && !progress.has(s.begins)) where(`${path}.start.${j}.begins`, `"${s.begins}" is no step's "done" flag, so meeting the giver would begin nothing`);
    });
    c.steps.forEach((s, j) => {
      const at = `${path}.steps.${j} (${s.id})`;
      if (stepIds.indexOf(s.id) !== j) where(at, `the step id "${s.id}" is used twice in this chain`);
      if (s.after !== undefined && !stepIds.includes(s.after)) where(`${at}.after`, `no step "${s.after}" in this chain; known: ${stepIds.join(', ')}`);
      if (s.after === s.id) where(`${at}.after`, 'a step cannot wait for itself');
      for (const f of s.done) flag(`${at}.done`, f);
      for (const d of s.didIf ?? []) flag(`${at}.didIf`, d.flag);
      (s.sites ?? []).forEach((x, k) => site(`${at}.sites.${k}`, x));
    });
    c.endings.forEach((e, j) => {
      const at = `${path}.endings.${j}`;
      flag(`${at}.flag`, e.flag);
      if (e.leaves) site(`${at}.leaves`, e.leaves);
    });
    // No dead ends (GAME_DESIGN.md §10): every way out of a chain's own event moves the chain on, or leaves the site
    // waiting. An event of a step that ends otherwise would be gone with the step still open.
    const ownSites = [...(c.start ?? []), ...c.steps.flatMap((s) => s.sites ?? [])].filter((s) => owned.has(s.event));
    for (const s of ownSites) {
      const event = q.scenes.events.find((e) => e.id === s.event)!;
      for (const [at, o] of finalOutcomes(event.choices)) {
        if (onlyWords(o) || (o.setFlags ?? []).some((f) => progress.has(f))) continue;
        where(`scenes (${event.id}).${at}`, `moves "${c.id}" nowhere: set one of its steps' or endings' flags (${[...progress].join(', ')}), or only say something (the site then waits)`);
      }
    }
  });
  q.scenes.events.forEach((e, i) => {
    const at = `scenes.events.${i} (${e.id})`;
    if (!placed.has(e.id)) where(at, 'no chain places this event (a start, a step or an ending), so it can never happen');
    if (!e.byLeadOnly) where(`${at}.byLeadOnly`, 'a chain places its own events: set "byLeadOnly": true, or it also comes by chance');
  });
  for (const [f, item] of Object.entries(q.items)) {
    flag(`items.${f}`, f);
    for (const u of item.until ?? []) flag(`items.${f}.until`, u);
  }
  if (q.expeditionTurnsBack) {
    flag('expeditionTurnsBack.flag', q.expeditionTurnsBack.flag);
    flag('expeditionTurnsBack.usedFlag', q.expeditionTurnsBack.usedFlag);
    if (data.flags && data.flags.flags[q.expeditionTurnsBack.usedFlag]?.scope !== 'life') where('expeditionTurnsBack.usedFlag', 'must be a flag of scope "life": the exemption comes back in each life');
  }
  // A choice that needs a flag (needsFlag) names a thing on the shelf, so the panel can say what is missing.
  for (const e of data.events?.events ?? []) {
    const visit = (choices: readonly EventChoiceData[], prefix: string) =>
      choices.forEach((c, i) => {
        if (c.needsFlag && !q.items[c.needsFlag]) problems.push(`  - src/data/events.json or quests.json scenes, ${e.id}.${prefix}.${i}.needsFlag: "${c.needsFlag}" is not an item of quests.json items (the panel names what is missing)`);
        for (const o of [c.outcome, c.success, c.failure]) if (o?.then) visit(o.then.choices, `${prefix}.${i}.then.choices`);
      });
    visit(e.choices, 'choices');
  }
  return problems;
}
