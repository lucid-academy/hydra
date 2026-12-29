// Stakes without battles (GAME_DESIGN.md §10.1, §10.2): one Fraying bar whose thresholds put obsessions on heads (a
// head is never lost to it), death when the bar is still full at the end of a turn, relics that change the rules
// while she carries them, and the Serpent's prophecy for each life.

import { describe, expect, it } from 'vitest';
import { hex } from '../src/sim/hex';
import { Rng } from '../src/sim/rng';
import {
  movementForTurn,
  SONG_DEATH,
  carriedTotal,
  checkProphecy,
  createRun,
  endTurn,
  findRelic,
  fray,
  frayingNow,
  liveObsessions,
  mutationTotal,
  openEvent,
  relicsHere,
  setsComplete,
  sightNow,
} from '../src/sim/turn';
import type { RunEvent, RunRules } from '../src/sim/turn';
import { hydraDied, newProfile, startLineage } from '../src/sim/lineage';
import { lineageRulesFrom } from '../src/data/runRules';
import { loadGameData } from '../src/data';
import { flatMap, rules, runOn } from './runHelpers';

const data = loadGameData();

describe('the song in the heads', () => {
  it('puts an obsession on a head at each threshold, and never takes a head away', () => {
    const state = runOn(flatMap(4));
    const heads = state.hydra.heads.length;
    const events: RunEvent[] = [];
    const [first, second] = rules.madness.thresholds;
    fray(state, rules, first! - 0.5, events, { headId: state.hydra.heads[0]!.id });
    expect(liveObsessions(state.hydra)).toHaveLength(0);
    fray(state, rules, 1, events, { headId: state.hydra.heads[0]!.id });
    expect(liveObsessions(state.hydra)).toEqual([expect.objectContaining({ headId: state.hydra.heads[0]!.id })]);
    expect(events.some((e) => e.type === 'obsessionCaught')).toBe(true);
    fray(state, rules, second! - first!, events);
    expect(liveObsessions(state.hydra)).toHaveLength(2);
    // Two heads, two different obsessions.
    const [a, b] = liveObsessions(state.hydra);
    expect(a!.headId).not.toBe(b!.headId);
    expect(a!.id).not.toBe(b!.id);
    expect(state.hydra.heads).toHaveLength(heads);
  });

  it('is calmed by a rest in the lair: the obsessions go, the bar falls', () => {
    const state = runOn(flatMap(4));
    fray(state, rules, rules.madness.thresholds[0]!, [], {});
    expect(liveObsessions(state.hydra)).toHaveLength(1);
    const bar = frayingNow(state);
    const events = endTurn(state, rules);
    expect(events.some((e) => e.type === 'obsessionsCalmed')).toBe(true);
    expect(liveObsessions(state.hydra)).toHaveLength(0);
    expect(rules.madness.calmPerLairRest).toBeGreaterThan(0);
    expect(frayingNow(state)).toBeLessThan(bar);
  });

  it('a full bar is Lost in the Song first (a debuff), and deadly only after some turns', () => {
    const state = runOn(flatMap(4));
    state.hydra.position = hex(2, 0);
    const limit = rules.madness.lostTurnsBeforeDeath!;
    expect(limit).toBeGreaterThan(1);
    const events: RunEvent[] = [];
    fray(state, rules, rules.madness.max + 5, events);
    expect(frayingNow(state)).toBe(rules.madness.max);
    expect(events.some((e) => e.type === 'frayingFull')).toBe(true);
    expect(state.hydra.lostInSong).toBe(0);
    const lostMove = movementForTurn(state, rules);
    delete state.hydra.lostInSong;
    expect(lostMove).toBe(Math.max(1, movementForTurn(state, rules) + (rules.madness.lostEffects.movement ?? 0)));
    state.hydra.lostInSong = 0;
    for (let i = 1; i < limit; i++) {
      const turn = endTurn(state, rules);
      expect(turn.some((e) => e.type === 'hydraDied')).toBe(false);
      expect(turn.some((e) => e.type === 'songPulls')).toBe(true);
    }
    const last = endTurn(state, rules);
    expect(last.some((e) => e.type === 'hydraDied')).toBe(true);
    expect(state.over).toBe(true);
    expect(state.deathCause?.groupId).toBe(SONG_DEATH);
  });

  it('quieting a full bar ends Lost in the Song and starts the count again', () => {
    const state = runOn(flatMap(4));
    state.hydra.position = hex(2, 0);
    fray(state, rules, rules.madness.max, []);
    endTurn(state, rules);
    const events: RunEvent[] = [];
    fray(state, rules, -3, events);
    expect(events.some((e) => e.type === 'songLoosened')).toBe(true);
    expect(state.hydra.lostInSong).toBeUndefined();
    fray(state, rules, 10, []);
    expect(state.hydra.lostInSong).toBe(0);
    expect(endTurn(state, rules).some((e) => e.type === 'hydraDied')).toBe(false);
  });

  it('never kills when lost.turnsBeforeDeath is null (one setting in madness.json)', () => {
    const gentle: RunRules = { ...rules, madness: { ...rules.madness, lostTurnsBeforeDeath: null } };
    const state = runOn(flatMap(4));
    state.hydra.position = hex(2, 0);
    fray(state, gentle, gentle.madness.max, []);
    for (let i = 0; i < 10; i++) endTurn(state, gentle);
    expect(state.over).toBe(false);
  });

  it('gives a hydra who followed the song an epitaph of her own', () => {
    const lineageRules = lineageRulesFrom(data);
    const profile = newProfile();
    const lineage = startLineage(profile, 5, lineageRules);
    const state = createRun(5, rules);
    state.over = true;
    state.deathCause = { at: state.map.lair, groupId: SONG_DEATH, enemyTypes: [] };
    const entry = hydraDied(profile, lineage, state, lineageRules);
    const song = data.lineage.epitaphs.song.map((l) => l.split('{')[0]!);
    expect(song.some((start) => entry.epitaph.startsWith(start))).toBe(true);
  });

  it('opens an obsession\'s mad choice only while a head has it', () => {
    const state = runOn(flatMap(4));
    openEvent(state, state.map.lair, 'stillPool', rules, []);
    const choices = () => state.pendingEvent!.shown.map((i) => rules.story.events.find((e) => e.id === 'stillPool')!.choices[i]!.needsObsession ?? null);
    expect(choices()).not.toContain('listensDown');
    state.pendingEvent = null;
    state.hydra.obsessions = [{ headId: state.hydra.heads[0]!.id, id: 'listensDown' }];
    openEvent(state, state.map.lair, 'stillPool', rules, []);
    expect(choices()).toContain('listensDown');
  });

  it('has a mad choice in some event for every obsession', () => {
    const used = new Set(data.events.events.flatMap((e) => JSON.stringify(e).match(/"needsObsession":"(\w+)"/g) ?? []).map((m) => m.split(':')[1]!.replace(/"/g, '')));
    for (const id of Object.keys(data.madness.obsessions)) expect(used, id).toContain(id);
  });
});

describe('relics', () => {
  it('lie only as deep as they belong: nothing of the Hushed above level -3', () => {
    const state = runOn(flatMap(4));
    for (const id of relicsHere(state, rules)) expect(data.relics.relics[id]!.origin).not.toBe('hushed');
    for (const [id, r] of Object.entries(data.relics.relics)) if (r.origin === 'hushed') expect(r.fromLevel, id).toBeGreaterThanOrEqual(3);
  });

  it('change her numbers while she carries them, and make sets', () => {
    const state = runOn(flatMap(4));
    const rng = new Rng(3);
    const events: RunEvent[] = [];
    const sight = sightNow(state, rules);
    findRelic(state, rules, 'pilgrimsLantern', rng, events);
    expect(sightNow(state, rules)).toBe(sight + 1);
    expect(mutationTotal(state.hydra, rules, 'alertPercent')).toBe(10);
    findRelic(state, rules, 'titheReceipt', rng, events);
    expect(setsComplete(state.hydra, rules)).toEqual(['clericalError']);
    expect(events.some((e) => e.type === 'relicSetComplete')).toBe(true);
    expect(mutationTotal(state.hydra, rules, 'alertPercent')).toBe(10 - 15 - 15);
  });

  it('can be carried only so many at once', () => {
    const state = runOn(flatMap(4));
    const rng = new Rng(4);
    const events: RunEvent[] = [];
    const ids = Object.keys(rules.relics.relics);
    for (const id of ids.slice(0, rules.relics.carryAtOnce + 1)) findRelic(state, rules, id, rng, events);
    expect(state.hydra.relics).toHaveLength(rules.relics.carryAtOnce);
    expect(events.filter((e) => e.type === 'relicLeft')).toHaveLength(1);
  });

  it('slow the Fraying (a Stilling Stone)', () => {
    const state = runOn(flatMap(4));
    findRelic(state, rules, 'stillingStone', new Rng(1), []);
    expect(carriedTotal(state.hydra, rules, 'frayingPercent')).toBe(-30);
    fray(state, rules, 10, []);
    expect(frayingNow(state)).toBeCloseTo(7);
  });

  it('go into the Book when she dies', () => {
    const lineageRules = lineageRulesFrom(data);
    const profile = newProfile();
    const lineage = startLineage(profile, 5, lineageRules);
    const state = createRun(5, rules);
    findRelic(state, rules, 'mudIdol', new Rng(1), []);
    state.over = true;
    hydraDied(profile, lineage, state, lineageRules);
    expect(profile.knowledge.relicsFound?.map((r) => r.relic)).toEqual(['mudIdol']);
  });
});

describe('the prophecy', () => {
  it('is drawn for each life from its seed', () => {
    const a = createRun(11, rules);
    const b = createRun(11, rules);
    expect(a.prophecy?.id).toBeDefined();
    expect(a.prophecy).toEqual(b.prophecy);
    expect(rules.prophecies.map((p) => p.id)).toContain(a.prophecy!.id);
  });

  it('comes true once, with its mutation for the lineage', () => {
    const state = runOn(flatMap(4));
    const p = rules.prophecies.find((x) => 'enterBiome' in x.goal)!;
    state.prophecy = { id: p.id, fulfilled: false };
    const events: RunEvent[] = [];
    checkProphecy(state, rules, events);
    expect(state.prophecy.fulfilled).toBe(false);
    state.story.biomesEntered.push((p.goal as { enterBiome: string }).enterBiome);
    checkProphecy(state, rules, events);
    expect(state.prophecy.fulfilled).toBe(true);
    expect(state.hydra.mutations).toContain(p.mutation);
    checkProphecy(state, rules, events);
    expect(events.filter((e) => e.type === 'prophecyFulfilled')).toHaveLength(1);
  });
});
