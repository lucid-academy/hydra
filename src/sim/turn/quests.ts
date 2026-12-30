// Small chains of quests (quests.json, GAME_DESIGN.md §10, Piotr 2026-12-30: variant "Zleceniodawcy"). Someone
// waits on the map, like a Seer's Hut in Heroes, and asks for something found elsewhere: on another level, on the
// surface. A chain's state is worked out from story flags alone: which steps are done, which are open, how it
// ended. Its flags' scopes (flags.json) decide what outlives the hydra: done steps stay with her lineage (or the
// world), and the site of a step still open is put on her heiress's map again, on the same level (GAME_DESIGN.md
// §9.4). Things found for a quest sit on Old Mother Toad's shelf (flags too): nothing to carry back to the lair.

import { hexDistance, hexKey } from '../hex';
import type { Hex } from '../hex';
import type { HexMap, LayerMap, Tile, Visibility } from '../map';
import { Rng } from '../rng';
import type { QuestChain, QuestEntry, QuestLine, QuestRules, QuestSite, QuestState, QuestStep } from './questTypes';
import type { RunEvent, RunRules, RunState } from './types';

// ---------------------------------------------------------------- where a chain stands

export interface ChainStatus {
  chain: QuestChain;
  state: QuestState;
  /** The ending reached, or null. */
  ending: QuestChain['endings'][number] | null;
  /** Ids of the steps done. */
  done: ReadonlySet<string>;
  /** The steps open now (none unless the chain is under way). */
  open: readonly QuestStep[];
}

/** Where a chain stands, from the flags that are set. */
export function chainStatus(chain: QuestChain, flags: ReadonlySet<string>): ChainStatus {
  const ending = chain.endings.find((e) => flags.has(e.flag)) ?? null;
  const done = new Set(chain.steps.filter((s) => s.done.some((f) => flags.has(f))).map((s) => s.id));
  const begun = ending !== null || done.size > 0;
  const state: QuestState = ending ? 'ended' : begun ? 'active' : 'hidden';
  const open = state === 'active' ? chain.steps.filter((s) => !done.has(s.id) && (s.after === null || done.has(s.after))) : [];
  return { chain, state, ending, done, open };
}

export function chainStatuses(rules: QuestRules, flags: readonly string[]): ChainStatus[] {
  const set = new Set(flags);
  return rules.chains.map((c) => chainStatus(c, set));
}

/** How far a chain is, as a short key: what the player was last told is kept as this (to tell what is new). */
function progressKey(status: ChainStatus): string {
  return `${status.state}:${[...status.done].sort().join(',')}:${status.ending?.flag ?? ''}`;
}

/** Does a site's `when` hold (flags set, others not)? */
function siteHolds(site: QuestSite, flags: ReadonlySet<string>): boolean {
  return site.when.flags.every((f) => flags.has(f)) && !site.when.notFlags.some((f) => flags.has(f));
}

/** The sites a chain wants on the map now: its open steps', or what its ending leaves. */
function wantedSites(status: ChainStatus, flags: ReadonlySet<string>): QuestSite[] {
  if (status.state === 'ended') return status.ending?.leaves && siteHolds(status.ending.leaves, flags) ? [status.ending.leaves] : [];
  if (status.state === 'active') return status.open.flatMap((s) => s.sites.filter((x) => siteHolds(x, flags)));
  return [];
}

/** Things on Old Mother Toad's shelf now: found for a quest (their flag is set) and not used up yet. */
export function shelfItems(flags: readonly string[], rules: QuestRules): string[] {
  const set = new Set(flags);
  return Object.entries(rules.items)
    .filter(([flag, item]) => set.has(flag) && !item.until.some((u) => set.has(u)))
    .map(([, item]) => item.name);
}

// ---------------------------------------------------------------- the maps of a run

interface LevelMap {
  level: number;
  /** The surface's map has no lair: the underground ones have. */
  map: LayerMap & { lair?: Hex };
  visibility: Visibility;
}

/** The maps made so far in this run, by level (0: the surface, 1: the lair's level, deeper ones once made). */
function levelMaps(state: RunState): LevelMap[] {
  const maps: LevelMap[] = [
    { level: 0, map: state.surface.map, visibility: state.surface.visibility },
    { level: 1, map: state.map, visibility: state.visibility },
  ];
  for (const [n, level] of Object.entries(state.depths.levels)) maps.push({ level: Number(n), map: level.map, visibility: level.visibility });
  return maps;
}

/** Is this map the one the hydra stands on? */
function hydraIsOn(state: RunState, level: number): boolean {
  const layer = state.hydra.layer;
  return level === 0 ? layer === 'surface' : level === 1 ? layer === 'underground' : layer === 'deep' && state.depths.level === level;
}

function waitingSite(map: LayerMap, eventId: string): Tile | null {
  for (const tile of map.tiles.values()) if (tile.object?.kind === 'event' && tile.object.eventId === eventId && !tile.object.done) return tile;
  return null;
}

/** A small hash of a name, so each event has its own stream of numbers on each level. */
function nameHash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return h;
}

function siteRng(state: RunState, level: number, eventId: string, salt = 0): Rng {
  return new Rng((state.seed ^ Math.imul(level + 1, 0x9e3779b1) ^ nameHash(eventId) ^ salt) >>> 0);
}

/**
 * Puts a site of `site.eventId` on a map: in place of a site of `instead`, else next to a site of `near` (or a
 * settlement on the surface), else on a free hex of its rings or biomes. Returns where, or null when nothing fits.
 */
function placeSite(state: RunState, rules: RunRules, at: LevelMap, site: QuestSite, rng: Rng): Hex | null {
  const { map } = at;
  const here = hydraIsOn(state, at.level) ? hexKey(state.hydra.position) : null;
  const busy = busyHex(state, at);
  for (const instead of site.instead) {
    for (const tile of map.tiles.values()) {
      const o = tile.object;
      // The next step stands where the last one stood (not while that one's scenes are still being played).
      if (o?.kind !== 'event' || o.eventId !== instead || hexKey(tile.hex) === busy) continue;
      tile.object = { kind: 'event', eventId: site.eventId, done: false };
      return tile.hex;
    }
  }
  const layer = at.level === 0 ? 'surface' : at.level === 1 ? 'underground' : null;
  const taken = new Set(layer ? state.order.units.filter((u) => u.layer === layer).map((u) => hexKey(u.at)) : []);
  const free = (t: Tile) =>
    t.object === null &&
    !t.chasm &&
    t.terrain !== 'water' &&
    (rules.terrain[t.terrain]?.moveCost ?? null) !== null &&
    (at.level === 0 || !map.lair ? t.region === 'surface' : t.region === 'ring' && hexDistance(t.hex, map.lair) > 3) &&
    hexKey(t.hex) !== here &&
    !taken.has(hexKey(t.hex));
  if (site.near.length > 0) {
    const anchors = [...map.tiles.values()].filter(
      (t) => (t.object?.kind === 'event' && t.object.eventId !== null && site.near.includes(t.object.eventId)) || (t.object?.kind === 'settlement' && site.near.includes(t.object.settlementId) && !t.object.raided),
    );
    for (const reach of [2, 3, 4]) {
      const spots = [...map.tiles.values()].filter((t) => free(t) && anchors.some((a) => hexDistance(a.hex, t.hex) <= reach));
      if (spots.length > 0) return claim(rng.pick(spots.sort(byKey)), site);
    }
  }
  const inPlace = (t: Tile) => (!site.rings || site.rings.includes(t.ring)) && (!site.biomes || site.biomes.includes(t.biome));
  const spots = [...map.tiles.values()].filter((t) => free(t) && inPlace(t));
  // Its biome is not on this map: anywhere in its rings rather than nowhere.
  const fallback = spots.length > 0 ? spots : [...map.tiles.values()].filter((t) => free(t) && (!site.rings || site.rings.includes(t.ring)));
  return fallback.length > 0 ? claim(rng.pick(fallback.sort(byKey)), site) : null;
}

/** The hex of an event she is in the middle of (a scene open, not resolved yet): its site is left alone. */
function busyHex(state: RunState, at: LevelMap): string | null {
  const pending = state.pendingEvent;
  return pending && !pending.result && hydraIsOn(state, at.level) ? hexKey(pending.at) : null;
}

function byKey(a: Tile, b: Tile): number {
  return hexKey(a.hex).localeCompare(hexKey(b.hex));
}

function claim(tile: Tile, site: QuestSite): Hex {
  tile.object = { kind: 'event', eventId: site.eventId, done: false };
  return tile.hex;
}

/**
 * Makes sure the chains' sites are on a map: those wanted now and missing are put there (not again in the life that
 * has already seen them), and the chains' own events no chain wants any more are taken away (a waiting site too:
 * the step it waits for is done another way). On a new map (`fresh`), where chains can begin is placed as well.
 * Returns the sites placed.
 */
function syncLevel(state: RunState, rules: RunRules, at: LevelMap, fresh: boolean): Array<{ at: Hex; site: QuestSite }> {
  const flags = new Set(state.story.flags);
  const placed: Array<{ at: Hex; site: QuestSite }> = [];
  const wanted = new Set<string>();
  const statuses = chainStatuses(rules.quests, state.story.flags);
  for (const status of statuses) {
    const sites = wantedSites(status, flags).filter((s) => s.level === at.level);
    // Where a chain not begun can begin: placed when the map is made (some on a share of maps only); kept while it waits.
    const starts = status.state === 'hidden' ? status.chain.start.filter((s) => s.level === at.level && siteHolds(s, flags)) : [];
    for (const s of [...sites, ...starts]) wanted.add(s.eventId);
    const fromStart = new Set(starts.map((s) => s.eventId));
    for (const site of [...sites, ...(fresh ? starts : [])]) {
      if (waitingSite(at.map, site.eventId)) continue;
      // Once in a life: a site she has been to is not put back for her (her heiress gets it again).
      if (state.story.seen.includes(site.eventId)) continue;
      const rng = siteRng(state, at.level, site.eventId);
      if (fromStart.has(site.eventId) && site.chance < 1 && !rng.chance(site.chance)) continue;
      const hex = placeSite(state, rules, at, site, rng);
      if (!hex) continue;
      if (site.known && !at.visibility.has(hexKey(hex))) at.visibility.set(hexKey(hex), 'remembered');
      placed.push({ at: hex, site });
    }
  }
  // The chains' own events that nothing wants now go (Osgar, paid, leaves; not while she is in the middle of one).
  const busy = busyHex(state, at);
  for (const tile of at.map.tiles.values()) {
    const o = tile.object;
    if (o?.kind !== 'event' || o.done || o.eventId === null || !rules.quests.owned.has(o.eventId) || wanted.has(o.eventId)) continue;
    if (hexKey(tile.hex) === busy) continue;
    tile.object = null;
  }
  return placed;
}

/** A new level's map: the sites of the chains that belong on it (the open steps', what endings left, where chains begin). */
export function placeQuestSitesOnNewMap(state: RunState, rules: RunRules, level: number, map: HexMap | LayerMap, visibility: Visibility): void {
  syncLevel(state, rules, { level, map, visibility }, true);
}

/**
 * After flags may have changed (an event's choice, a dialogue, a rest in the lair, a world turn): tells what is new
 * (a chain begun, a step done, an ending; the HUD follows the chain that moved), and puts the sites now wanted on
 * every map made so far. A site she was told about on the map she is on shows like a lead.
 */
export function syncQuests(state: RunState, rules: RunRules, events: RunEvent[]): void {
  tellQuestNews(state, rules, events);
  for (const at of levelMaps(state)) {
    for (const p of syncLevel(state, rules, at, false)) {
      if (p.site.known && hydraIsOn(state, at.level)) events.push({ type: 'leadPlaced', at: p.at, eventId: p.site.eventId });
    }
  }
}

/** What is new since the player was last told: one event per chain that moved, and the HUD follows it. */
function tellQuestNews(state: RunState, rules: RunRules, events: RunEvent[]): void {
  const { story } = state;
  const told = (story.questsTold ??= {});
  for (const status of chainStatuses(rules.quests, story.flags)) {
    const key = progressKey(status);
    const before = told[status.chain.id];
    if (before === key) continue;
    told[status.chain.id] = key;
    if (status.state === 'hidden') continue;
    const wasHidden = before === undefined || before.startsWith('hidden');
    const news = status.state === 'ended' ? 'ended' : wasHidden ? 'begun' : 'advanced';
    events.push({ type: 'questAdvanced', chainId: status.chain.id, state: news });
    if (status.state === 'active') story.questFollowed = status.chain.id;
    else if (story.questFollowed === status.chain.id) story.questFollowed = null;
  }
}

/** At the start of a life: what she hatched with is not news. */
export function startQuests(state: RunState, rules: RunRules): void {
  state.story.bornWith = state.story.flags.length;
  state.story.questsTold = Object.fromEntries(chainStatuses(rules.quests, state.story.flags).map((s) => [s.chain.id, progressKey(s)]));
  state.story.questFollowed = chainStatuses(rules.quests, state.story.flags).find((s) => s.state === 'active')?.chain.id ?? null;
}

/** The player picks the chain the HUD follows (from the journal). */
export function followQuest(state: RunState, chainId: string): void {
  state.story.questFollowed = chainId;
}

// ---------------------------------------------------------------- an heiress comes back

/**
 * What a giver says to a hydra who comes to a step that one before her began (quests.json sites "mother": her mother,
 * or a hydra of an earlier lineage when the chain's flags are world), or null. Said the first time in her life that she
 * comes to anything of the chain; call before the event counts as seen.
 */
export function questGreeting(state: RunState, rules: RunRules, eventId: string): string | null {
  const { story } = state;
  const born = story.bornWith ?? 0;
  for (const chain of rules.quests.chains) {
    const sites = [...chain.start, ...chain.steps.flatMap((s) => s.sites), ...chain.endings.flatMap((e) => (e.leaves ? [e.leaves] : []))];
    const site = sites.find((s) => s.eventId === eventId && s.mother);
    if (!site) continue;
    const progress = new Set([...chain.steps.flatMap((s) => s.done), ...chain.endings.map((e) => e.flag)]);
    const before = story.flags.slice(0, born).some((f) => progress.has(f));
    const inLife = story.flags.slice(born).some((f) => progress.has(f)) || sites.some((s) => story.seen.includes(s.eventId));
    return before && !inLife ? site.mother : null;
  }
  return null;
}

/** She has come to an event of a chain whose site begins it (quests.json "begins"): the chain begins now. */
export function questEventOpened(state: RunState, rules: RunRules, eventId: string): void {
  for (const chain of rules.quests.chains) {
    const site = [...chain.start, ...chain.steps.flatMap((s) => s.sites)].find((s) => s.eventId === eventId && s.begins);
    if (site?.begins && !state.story.flags.includes(site.begins)) state.story.flags.push(site.begins);
  }
}

// ---------------------------------------------------------------- the journal

/** Where to look for a site: marked on the map, in a biome of a level, or on a level not seen yet. */
function siteHint(state: RunState | null, rules: RunRules, site: QuestSite): string {
  const words = rules.quests.texts;
  const level = rules.quests.levelNames[site.level] ?? '';
  const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (all, k: string) => values[k] ?? all);
  if (state) {
    const at = levelMaps(state).find((m) => m.level === site.level);
    const tile = at ? waitingSite(at.map, site.eventId) : null;
    if (at && tile) {
      if (at.visibility.has(hexKey(tile.hex))) return fill(words.known, { level });
      const biome = rules.story.biomeNames[tile.biome] ?? '';
      if (site.level > 0 && biome) return fill(words.somewhereIn, { biome, level });
    }
  }
  return fill(words.somewhereOn, { level });
}

/**
 * The journal: the chains begun (under way first, then ended), each with its done steps, the open ones and where to
 * look, and how it ended. With a run, the hints say where the sites are now; without (the Book), only on which level.
 */
export function questJournal(rules: RunRules, flags: readonly string[], state: RunState | null = null): QuestEntry[] {
  const set = new Set(flags);
  const followed = state?.story.questFollowed ?? null;
  const entries = chainStatuses(rules.quests, flags)
    .filter((s) => s.state !== 'hidden')
    .map((s): QuestEntry => {
      const lines: QuestLine[] = [];
      for (const step of s.chain.steps) {
        if (s.done.has(step.id)) lines.push({ kind: 'did', text: step.didIf.find((d) => set.has(d.flag))?.text ?? step.did, where: null });
      }
      for (const step of s.open) {
        const sites = step.sites.filter((x) => siteHolds(x, set));
        const title = (id: string) => rules.story.events.find((e) => e.id === id)?.title ?? id;
        const where = step.where ?? (sites.length === 0 ? null : sites.length === 1 ? siteHint(state, rules, sites[0]!) : sites.map((x) => `${title(x.eventId)}: ${siteHint(state, rules, x)}`).join(' '));
        lines.push({ kind: 'todo', text: step.todo, where });
      }
      if (s.ending) lines.push({ kind: 'ending', text: s.ending.text, where: null });
      return { id: s.chain.id, title: s.chain.title, giver: s.chain.giver, picture: s.chain.picture, state: s.state, lines, followed: s.chain.id === followed };
    });
  return [...entries.filter((e) => e.state === 'active'), ...entries.filter((e) => e.state === 'ended')];
}

/** The HUD's line: the chain followed (or the first under way) and what to do next, or null. */
export function questLine(state: RunState, rules: RunRules): string | null {
  const statuses = chainStatuses(rules.quests, state.story.flags).filter((s) => s.state === 'active' && s.open.length > 0);
  const status = statuses.find((s) => s.chain.id === state.story.questFollowed) ?? statuses[0];
  if (!status) return null;
  return rules.quests.texts.hudLine.replace('{quest}', status.chain.title).replace('{todo}', status.open[0]!.todo);
}

/** Events whose sites are steps open now: the map marks the known ones with a seal. */
export function questSealedEvents(state: RunState, rules: RunRules): Set<string> {
  const flags = new Set(state.story.flags);
  return new Set(chainStatuses(rules.quests, state.story.flags).flatMap((s) => (s.state === 'active' ? wantedSites(s, flags).map((x) => x.eventId) : [])));
}

// ---------------------------------------------------------------- what a chain's ending does elsewhere

/**
 * An exemption (quests.json expeditionTurnsBack, The Swamp Tithe): once in each life with its flag, the expedition
 * about to set out turns back instead. Returns whether it does (and remembers it for this life).
 */
export function expeditionTurnsBack(state: RunState, rules: RunRules): boolean {
  const rule = rules.quests.expeditionTurnsBack;
  const flags = state.story.flags;
  if (!rule || !flags.includes(rule.flag) || flags.includes(rule.usedFlag)) return false;
  flags.push(rule.usedFlag);
  return true;
}
