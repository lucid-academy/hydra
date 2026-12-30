// Small chains of quests (quests.json, Piotr 2026-12-30: variant "Zleceniodawcy"): where a chain stands comes from
// story flags alone; its sites are put on every new map while a step waits for them (GAME_DESIGN.md §9.4), on a
// thousand seeds; a giver remembers her mother; things found sit on Old Mother Toad's shelf; nothing ends in a dead end.

import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { questsProblems } from '../src/data/questsChecks';
import { lineageRulesFrom } from '../src/data/runRules';
import { readRun, writeRun } from '../src/save/format';
import { hex, hexDistance, hexKey } from '../src/sim/hex';
import type { Hex } from '../src/sim/hex';
import { emptyLayout } from '../src/sim/map';
import type { HexMap, LayerMap, Tile } from '../src/sim/map';
import { heritageOf, newProfile, remember, startLineage } from '../src/sim/lineage';
import {
  canChooseEventOption,
  chainStatuses,
  chooseEventOption,
  closeEvent,
  createRun,
  endTurn,
  jumpToLevelForTest,
  makeLevel,
  openEvent,
  questJournal,
  questLine,
  questSealedEvents,
  shelfItems,
  syncQuests,
} from '../src/sim/turn';
import type { Heritage, QuestSite, RunEvent, RunState } from '../src/sim/turn';
import { flatMap, rules, runOn } from './runHelpers';

const data = loadGameData();
const quests = rules.quests;
const SEEDS = 1000;

function heritage(flags: string[], generation = 2): Heritage {
  return {
    generation,
    name: 'Test II',
    lineageName: 'Test',
    mutations: [],
    flags,
    seen: [],
    enemyTypesMet: [],
    placesSeen: [],
    mother: generation > 1 ? { name: 'Test', killedBy: null } : null,
  };
}

/** The waiting (not done) sites of an event on a map. */
function sitesOf(map: LayerMap, eventId: string): Tile[] {
  return [...map.tiles.values()].filter((t) => t.object?.kind === 'event' && t.object.eventId === eventId && !t.object.done);
}

function choiceOf(eventId: string, text: string): number {
  const index = rules.story.events.find((e) => e.id === eventId)!.choices.findIndex((c) => c.text === text);
  expect(index, `${eventId}: "${text}"`).toBeGreaterThanOrEqual(0);
  return index;
}

function chainSite(eventId: string): QuestSite {
  for (const c of quests.chains) {
    const site = [...c.start, ...c.steps.flatMap((s) => s.sites), ...c.endings.flatMap((e) => (e.leaves ? [e.leaves] : []))].find((s) => s.eventId === eventId);
    if (site) return site;
  }
  throw new Error(`no chain places ${eventId}`);
}

/** She stands at a site and its event opens. */
function visit(run: RunState, at: Hex, eventId: string): RunEvent[] {
  run.hydra.position = at;
  const events: RunEvent[] = [];
  openEvent(run, at, eventId, rules, events);
  return events;
}

function choose(run: RunState, eventId: string, text: string): RunEvent[] {
  const events = chooseEventOption(run, rules, choiceOf(eventId, text));
  closeEvent(run);
  return events;
}

describe('quest chains: data', () => {
  it('have no problems: names exist, every scene is placed by a chain, no step ends in a dead end', () => {
    expect(questsProblems(data)).toEqual([]);
    expect(quests.chains.map((c) => c.id)).toEqual(['ninthNeck', 'swampTithe', 'lastLamp', 'lettersBelow', 'otherMirror', 'toadsShelf', 'silentSong', 'survey', 'wayDown']);
  });

  it('a mistake in quests.json is named', () => {
    const broken = structuredClone(data.quests);
    broken.chains[1]!.steps[1]!.done = ['titheApealed'];
    broken.scenes.events.find((e) => e.id === 'lampEmber')!.choices[0]!.outcome = { text: 'It goes out.', bones: 2 };
    const problems = questsProblems({ ...data, quests: broken }).join('\n');
    expect(problems).toContain('"titheApealed" is not listed in flags.json');
    expect(problems).toContain('lampEmber');
    expect(problems).toContain('moves "lastLamp" nowhere');
  });

  it('nothing said of a chain that stays above The Song Channels names the Hushed', () => {
    for (const c of quests.chains) {
      const levels = [...c.start, ...c.steps.flatMap((s) => s.sites), ...c.endings.flatMap((e) => (e.leaves ? [e.leaves] : []))].map((s) => s.level);
      if (levels.some((l) => l > 2)) continue;
      const texts = [c.title, c.giver, ...c.steps.flatMap((s) => [s.todo, s.did, s.where ?? '', ...s.didIf.map((d) => d.text)]), ...c.endings.map((e) => e.text)];
      for (const text of texts) expect(text, c.id).not.toMatch(/hushed/i);
    }
  });

  it('every flag a chain moves on is remembered beyond one life, but the exemption used up', () => {
    for (const c of quests.chains) {
      for (const f of [...c.steps.flatMap((s) => s.done), ...c.endings.map((e) => e.flag)]) {
        if (f === 'heardOfTheKey') continue; // The Way Down: hearing of the key is for one life (it was before the chains).
        expect(data.flags.flags[f]?.scope, f).not.toBe('life');
      }
    }
    expect(data.flags.flags.titheExemptionUsed?.scope).toBe('life');
  });
});

describe('where a chain stands', () => {
  const status = (flags: string[], id: string) => chainStatuses(quests, flags).find((s) => s.chain.id === id)!;

  it('comes from the flags: hidden, under way with its open steps, ended', () => {
    expect(status([], 'swampTithe').state).toBe('hidden');
    expect(status(['titheMet'], 'swampTithe').open.map((s) => s.id)).toEqual(['answer']);
    expect(status(['titheMet', 'titheAppealed'], 'swampTithe').open.map((s) => s.id)).toEqual(['appeal']);
    expect(status(['titheMet', 'tithePaid'], 'swampTithe')).toMatchObject({ state: 'ended', open: [] });
    // Two steps open at once: the fuel, and bringing it.
    expect(status(['lampRequisition'], 'lastLamp').open.map((s) => s.id)).toEqual(['fuel', 'back']);
    // An ending reached by chance ends a chain never begun (the Nine Candles of The Upper Dark).
    expect(status(['ninthNeckLit'], 'ninthNeck').state).toBe('ended');
  });

  it('things found sit on Old Mother Toad shelf until used up', () => {
    expect(shelfItems(['lampOil'], quests)).toEqual(['a tin of consecrated lamp oil']);
    expect(shelfItems(['lampOil', 'lampLit'], quests)).toEqual([]);
    expect(shelfItems(['lettersTaken', 'shelfCandle'], quests)).toEqual(['a bundle of letters to Hollin\'s Ford', 'a candle of the Order, unlit, shorter than expected']);
  });

  it('the journal: under way first, done steps, what to do and where, how it ended', () => {
    const flags = ['titheMet', 'titheAppealed', 'titheErrorFound', 'surveyChain', 'surveyDone', 'surveyStamped', 'hushedCarving', 'hushedMachine', 'hushedSongHeard'];
    const journal = questJournal(rules, flags);
    expect(journal.map((e) => [e.id, e.state])).toEqual([
      ['swampTithe', 'active'],
      ['silentSong', 'active'],
      ['survey', 'ended'],
    ]);
    const tithe = journal[0]!;
    expect(tithe.lines.map((l) => l.kind)).toEqual(['did', 'did', 'todo']);
    expect(tithe.lines[1]!.text).toContain('Acid Spitter');
    // Without a run (the Book): only on which level.
    expect(tithe.lines[2]).toMatchObject({ text: 'Post the appeal at the tithe barn by the village, up on the surface.', where: 'Somewhere on the surface.' });
    expect(journal[1]!.lines.at(-1)).toMatchObject({ kind: 'todo', where: 'Wherever there is a Sealed Door.' });
    expect(journal[2]!.lines.at(-1)!.kind).toBe('ending');
  });
});

describe('the chains on the map', () => {
  it('a giver waits on a new map; meeting him begins the chain, walking away leaves him waiting, paying ends it', () => {
    const run = createRun(7, rules);
    const [osgar] = sitesOf(run.map, 'titheAssessment');
    expect(osgar).toBeDefined();
    expect([1, 2]).toContain(osgar!.ring);
    visit(run, osgar!.hex, 'titheAssessment');
    expect(run.story.flags).toContain('titheMet');
    const news = choose(run, 'titheAssessment', 'Leave it for now.');
    expect(news).toContainEqual({ type: 'questAdvanced', chainId: 'swampTithe', state: 'begun' });
    expect(sitesOf(run.map, 'titheAssessment')).toHaveLength(1);
    expect(questLine(run, rules)).toBe('The Swamp Tithe: Answer Brother Osgar: pay the tithe, or appeal.');
    expect(questSealedEvents(run, rules)).toContain('titheAssessment');

    run.resources.muck = 30;
    run.resources.moisture = 30;
    run.resources.bones = 30;
    visit(run, osgar!.hex, 'titheAssessment');
    const paid = choose(run, 'titheAssessment', 'Pay the tithe.');
    expect(paid).toContainEqual({ type: 'questAdvanced', chainId: 'swampTithe', state: 'ended' });
    expect(run.story.flags).toContain('tithePaid');
    // Paid, he leaves (even if a choice was locked).
    expect(sitesOf(run.map, 'titheAssessment')).toHaveLength(0);
    expect(questLine(run, rules)).toBeNull();
  });

  it('the next step stands where the last one stood; a thing not found yet locks its choice and the lamp waits', () => {
    const run = createRun(11, rules);
    jumpToLevelForTest(run, 3, rules);
    const level = run.depths.levels['3']!;
    const [oasis] = sitesOf(level.map, 'oasisLastLamp');
    expect(oasis).toBeDefined();
    visit(run, oasis!.hex, 'oasisLastLamp');
    choose(run, 'oasisLastLamp', 'Ask why the lamp is so small.');
    const at = hexKey(oasis!.hex);
    expect(level.map.tiles.get(at)!.object).toEqual({ kind: 'event', eventId: 'lampReturn', done: false });
    expect(level.visibility.has(at)).toBe(true);
    expect(sitesOf(level.map, 'lampEmber')).toHaveLength(1);
    expect(sitesOf(run.depths.levels['2']!.map, 'lampOrderOil')).toHaveLength(1);

    visit(run, oasis!.hex, 'lampReturn');
    const oil = choiceOf('lampReturn', 'Give them the Order\'s oil.');
    expect(canChooseEventOption(run, rules, oil)).toEqual({ can: false, why: 'needsFlag' });
    choose(run, 'lampReturn', 'Leave it for now.');
    expect(sitesOf(level.map, 'lampReturn')).toHaveLength(1);

    // The oil, found on the level above, is on Toad's shelf: a flag.
    run.story.flags.push('lampOil');
    visit(run, oasis!.hex, 'lampReturn');
    expect(canChooseEventOption(run, rules, oil)).toEqual({ can: true });
    const news = choose(run, 'lampReturn', 'Give them the Order\'s oil.');
    expect(news).toContainEqual({ type: 'questAdvanced', chainId: 'lastLamp', state: 'ended' });
    // The ending leaves a refuge where the lamp stood; the sites of the fuel not taken are gone.
    expect(level.map.tiles.get(at)!.object).toEqual({ kind: 'event', eventId: 'lampRefuge', done: false });
    expect(sitesOf(level.map, 'lampEmber')).toHaveLength(0);
    expect(sitesOf(run.depths.levels['2']!.map, 'lampOrderOil')).toHaveLength(0);
    expect(shelfItems(run.story.flags, quests)).toEqual([]);
  });

  it('The Ninth Neck begins at the Overzealous camp, and the banner stands near it', () => {
    const run = createRun(3, rules);
    jumpToLevelForTest(run, 2, rules);
    const level = run.depths.levels['2']!;
    const [camp] = sitesOf(level.map, 'overzealousCamp');
    expect(camp).toBeDefined();
    visit(run, camp!.hex, 'overzealousCamp');
    expect(run.story.flags).toContain('ninthNeckCounted');
    choose(run, 'overzealousCamp', 'Accept the offerings.');
    const [banner] = sitesOf(level.map, 'ninthNeckBanner');
    expect(banner).toBeDefined();
    expect(hexDistance(banner!.hex, camp!.hex)).toBeLessThanOrEqual(4);
  });

  it('an heiress hears what the giver remembers of her mother, once', () => {
    const run = createRun(5, rules, { heritage: heritage(['titheMet']) });
    const [osgar] = sitesOf(run.map, 'titheAssessment');
    expect(osgar).toBeDefined();
    visit(run, osgar!.hex, 'titheAssessment');
    const answer = quests.chains.find((c) => c.id === 'swampTithe')!.steps.find((s) => s.id === 'answer')!;
    expect(run.pendingEvent?.greeting).toBe(answer.sites[0]!.mother);
    expect(run.pendingEvent?.greeting).toContain('There was another one before you');
    choose(run, 'titheAssessment', 'Leave it for now.');
    visit(run, osgar!.hex, 'titheAssessment');
    expect(run.pendingEvent?.greeting).toBeUndefined();
    // A first hydra who meets him herself hears nothing of the kind.
    const first = createRun(5, rules);
    const [him] = sitesOf(first.map, 'titheAssessment');
    visit(first, him!.hex, 'titheAssessment');
    expect(first.pendingEvent?.greeting).toBeUndefined();
  });

  it('after a death the steps done stay and the open step waits on the heiress map; a new lineage keeps them too', () => {
    const lineageRules = lineageRulesFrom(data);
    const profile = newProfile();
    const lineage = startLineage(profile, 1, lineageRules);
    const run = createRun(1, rules, { heritage: heritageOf(profile, lineage) });
    run.story.flags.push('lampRequisition', 'lampOil', 'lettersMet', 'lettersTaken', 'lettersDelivered', 'lettersCandle', 'lettersHome', 'titheExempt', 'titheExemptionUsed');
    remember(profile, lineage, run, lineageRules);
    const next = heritageOf(profile, lineage);
    expect(next.flags).toEqual(expect.arrayContaining(['lampRequisition', 'lampOil', 'lettersCandle', 'lettersHome', 'titheExempt']));
    expect(next.flags).not.toContain('titheExemptionUsed');

    const heiress = createRun(2, rules, { heritage: next });
    expect(shelfItems(heiress.story.flags, quests)).toEqual(['a tin of consecrated lamp oil']);
    const lamp = questJournal(rules, heiress.story.flags, heiress).find((e) => e.id === 'lastLamp')!;
    expect(lamp.lines.map((l) => l.kind)).toEqual(['did', 'did', 'todo']);
    jumpToLevelForTest(heiress, 3, rules);
    expect(sitesOf(heiress.depths.levels['3']!.map, 'lampReturn')).toHaveLength(1);
    expect(sitesOf(heiress.depths.levels['3']!.map, 'oasisLastLamp')).toHaveLength(0);

    // Piotr 2026-12-30: the chains keep their progress for good, so a new lineage goes on where the last one stopped.
    lineage.ended = true;
    const other = startLineage(profile, 2, lineageRules);
    const fresh = heritageOf(profile, other).flags;
    expect(fresh).toEqual(expect.arrayContaining(['lettersHome', 'lampRequisition', 'lampOil', 'lettersCandle', 'titheExempt']));
    expect(fresh).not.toContain('titheExemptionUsed');
    const newcomer = createRun(3, rules, { heritage: heritageOf(profile, other) });
    expect(shelfItems(newcomer.story.flags, quests)).toEqual(['a tin of consecrated lamp oil']);
  });

  it('Old Mother Toad asks for things at a rest in the lair, and the next one is put on the map', () => {
    const run = runOn(flatMap(8));
    for (const d of rules.story.dialogues) if (d.trigger === 'restInLair' && !d.id.startsWith('toadShelf')) run.story.seen.push(d.id);
    run.turn = 9;
    endTurn(run, rules);
    expect(run.story.flags).toContain('shelfAsked');
    expect(sitesOf(run.map, 'shelfCandle')).toHaveLength(1);
    run.story.flags.push('shelfCandle');
    const events = endTurn(run, rules);
    expect(run.story.flags).toContain('shelfAskedMushroom');
    expect(events).toContainEqual({ type: 'questAdvanced', chainId: 'toadsShelf', state: 'advanced' });
    expect(sitesOf(run.map, 'shelfCandle')).toHaveLength(0);
    // Her map has no Fungal Deeps: the mushroom waits somewhere in her rings rather than nowhere.
    expect(sitesOf(run.map, 'shelfMushroom')).toHaveLength(1);
  });

  it('once in each life with the exemption, an expedition of the Order turns back before it sets out', () => {
    const map: HexMap = { ...flatMap(8, (tiles) => (tiles.get('7,0')!.object = { kind: 'passage' })), layout: emptyLayout() };
    const run = runOn(map, 6);
    run.hydra.position = hex(-3, 0);
    run.order.nextPatrolTurn = 999;
    run.order.stagesReached = ['morePatrols', 'expeditions'];
    run.story.flags.push('titheExempt');
    run.order.nextExpeditionTurn = run.turn + 1;
    const first: RunEvent[] = [];
    for (let i = 0; i < 2; i++) first.push(...endTurn(run, rules));
    expect(first).toContainEqual({ type: 'expeditionTurnedBack' });
    expect(first.some((e) => e.type === 'expeditionSent')).toBe(false);
    expect(run.story.flags).toContain('titheExemptionUsed');
    run.order.nextExpeditionTurn = run.turn + 1;
    const second: RunEvent[] = [];
    for (let i = 0; i < 2; i++) second.push(...endTurn(run, rules));
    expect(second.some((e) => e.type === 'expeditionSent')).toBe(true);
  });

  it('where the chains stand survives a save', () => {
    const run = createRun(9, rules, { heritage: heritage(['titheMet']) });
    const [osgar] = sitesOf(run.map, 'titheAssessment');
    visit(run, osgar!.hex, 'titheAssessment');
    const loaded = readRun(writeRun({ lineage: 1, generation: 2, state: run }))!.state;
    expect(loaded.story.bornWith).toBe(run.story.bornWith);
    expect(loaded.story.questsTold).toEqual(run.story.questsTold);
    expect(loaded.story.questFollowed).toBe('swampTithe');
    expect(loaded.pendingEvent?.greeting).toBe(run.pendingEvent?.greeting);
  });
});

describe(`the sites of open steps on every new map (${SEEDS} seeds)`, () => {
  /** Is a site where its chain wants it? Returns what is wrong, or null. */
  function misplaced(run: RunState, map: LayerMap & { lair?: Hex }, level: number, eventId: string, visibility: Map<string, unknown>): string | null {
    const site = chainSite(eventId);
    const found = sitesOf(map, eventId);
    if (found.length !== 1) return `${eventId}: ${found.length} sites`;
    const tile = found[0]!;
    if (site.known && !visibility.has(hexKey(tile.hex))) return `${eventId}: not marked on the map`;
    if (tile.terrain === 'water' || tile.chasm || rules.terrain[tile.terrain]?.moveCost === null) return `${eventId}: on ${tile.terrain}`;
    if (level === 0) {
      if (tile.region !== 'surface') return `${eventId}: region ${tile.region}`;
      const anchors = [...map.tiles.values()].filter((t) => t.object?.kind === 'settlement' && site.near.includes(t.object.settlementId) && !t.object.raided);
      if (anchors.length > 0 && !anchors.some((a) => hexDistance(a.hex, tile.hex) <= 4)) return `${eventId}: far from ${site.near.join(', ')}`;
      return null;
    }
    if (tile.region !== 'ring' || hexDistance(tile.hex, map.lair!) <= 3) return `${eventId}: region ${tile.region}, ${hexDistance(tile.hex, map.lair!)} from the lair`;
    if (site.rings && !site.rings.includes(tile.ring)) return `${eventId}: ring ${tile.ring}`;
    const biomeHere = (b: string) => [...map.tiles.values()].some((t) => t.biome === b && t.region === 'ring' && t.object === null);
    if (site.biomes && site.biomes.some(biomeHere) && !site.biomes.includes(tile.biome)) return `${eventId}: biome ${tile.biome}`;
    if (hexKey(tile.hex) === hexKey(run.hydra.position)) return `${eventId}: under the hydra`;
    return null;
  }

  // Three moments of five chains: a fresh map (a giver waiting), then later steps, as flags change in the run.
  const moments: Array<{ flags: string[]; surface: string[]; below: string[]; gone: string[] }> = [
    {
      flags: ['shelfAsked', 'hushedCarving', 'surveyChain', 'lettersMet', 'lettersTaken'],
      surface: ['lettersDoorstep'],
      below: ['titheAssessment', 'shelfCandle', 'coldMachine', 'surveyors'],
      gone: [],
    },
    {
      flags: ['titheMet', 'titheAppealed', 'shelfAsked', 'shelfCandle', 'shelfAskedMushroom', 'hushedCarving', 'hushedMachine', 'surveyChain', 'surveyDone', 'lettersMet', 'lettersTaken', 'villagesInDread'],
      surface: ['titheBarn', 'lettersRuined'],
      below: ['shelfMushroom', 'lastNote', 'surveyOffice'],
      gone: ['titheAssessment', 'shelfCandle', 'lettersDoorstep'],
    },
    {
      flags: ['titheMet', 'titheAppealed', 'titheErrorFound', 'titheAppealFiled'],
      surface: [],
      below: ['titheVerdictWon'],
      gone: ['titheBarn', 'titheVerdictLost', 'shelfMushroom', 'lettersRuined'],
    },
  ];

  it(`The Upper Dark and the surface: every open step's site is there, once, where its chain wants it`, { timeout: 300_000 }, () => {
    const failures: string[] = [];
    for (let seed = 1; seed <= SEEDS && failures.length < 10; seed++) {
      const run = createRun(seed, rules, { heritage: heritage(moments[0]!.flags) });
      moments.forEach((m, i) => {
        if (i > 0) {
          run.story.flags = [...m.flags];
          syncQuests(run, rules, []);
        }
        for (const id of m.surface) {
          const problem = misplaced(run, run.surface.map, 0, id, run.surface.visibility);
          if (problem) failures.push(`seed ${seed}, moment ${i}: ${problem}`);
        }
        for (const id of m.below) {
          const problem = misplaced(run, run.map, 1, id, run.visibility);
          if (problem) failures.push(`seed ${seed}, moment ${i}: ${problem}`);
        }
        for (const id of m.gone) {
          const n = sitesOf(run.surface.map, id).length + sitesOf(run.map, id).length;
          if (n > 0) failures.push(`seed ${seed}, moment ${i}: ${id} still there`);
        }
      });
    }
    expect(failures).toEqual([]);
  });

  it('the deeper levels, when made: the banner, the lamp and its fuel, the humming thing, the ledge, the mirror', { timeout: 120_000 }, () => {
    const failures: string[] = [];
    const flags = ['ninthNeckCounted', 'lampRequisition', 'shelfAsked', 'shelfCandle', 'shelfAskedMushroom', 'shelfMushroom', 'shelfAskedHum'];
    const wanted: Record<number, string[]> = { 2: ['ninthNeckBanner', 'lampOrderOil'], 3: ['lampReturn', 'lampEmber', 'shelfHum'], 4: ['lettersLedge'], 5: ['mirrorFirst'] };
    for (let seed = 1; seed <= 40; seed++) {
      const run = createRun(seed, rules, { heritage: heritage(flags) });
      for (const level of [2, 3, 4, 5]) {
        const made = makeLevel(run, level, rules);
        run.depths.levels[String(level)] = made;
        for (const id of wanted[level]!) {
          const problem = misplaced(run, made.map, level, id, made.visibility);
          if (problem) failures.push(`seed ${seed}, level ${level}: ${problem}`);
        }
        if (level === 2) {
          const [camp] = sitesOf(made.map, 'overzealousCamp');
          const [banner] = sitesOf(made.map, 'ninthNeckBanner');
          if (camp && banner && hexDistance(camp.hex, banner.hex) > 4) failures.push(`seed ${seed}: the banner is ${hexDistance(camp.hex, banner.hex)} from the camp`);
        }
        // The lamp's camp is the lamp to come back to.
        if (level === 3 && sitesOf(made.map, 'oasisLastLamp').length > 0) failures.push(`seed ${seed}: the Last Lamp's camp is still there beside the lamp to come back to`);
      }
    }
    expect(failures).toEqual([]);
  });
});
