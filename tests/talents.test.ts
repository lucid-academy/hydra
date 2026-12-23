// The two talent trees (GAME_DESIGN.md §12.1): The Flesh (forms for Bones, in the lair, one of two per tier) and
// The Song (verses for Resonance, deeper rings after deeper meditations, kept by the lineage).

import { describe, expect, it } from 'vitest';
import { hex, hexKey } from '../src/sim/hex';
import {
  burrowCost,
  canEvolve,
  canLearnVerse,
  canMeditate,
  createRun,
  evolve,
  finishBattle,
  formShut,
  gainMutation,
  learnVerse,
  meditate,
  moveHydra,
  talentsOf,
  verseTotal,
} from '../src/sim/turn';
import { heritageOf, hydraDied, startLineage, newProfile } from '../src/sim/lineage';
import { lineageRulesFrom } from '../src/data/runRules';
import { loadGameData } from '../src/data';
import { flatMap, rules, runOn } from './runHelpers';

const data = loadGameData();

describe('The Flesh', () => {
  it('evolves in the lair only, for its Bones, and ends the turn', () => {
    const state = runOn(flatMap(4));
    state.resources.bones = 30;
    expect(canEvolve(state, rules, 'thickHide')).toEqual({ can: true, cost: 8 });
    const turn = state.turn;
    const events = evolve(state, rules, 'thickHide');
    expect(events.some((e) => e.type === 'evolved')).toBe(true);
    expect(state.hydra.mutations).toContain('thickHide');
    expect(state.resources.bones).toBe(22);
    expect(state.turn).toBe(turn + 1);
    state.hydra.position = hex(1, 0);
    expect(canEvolve(state, rules, 'bogScented')).toMatchObject({ can: false, why: 'notInLair' });
  });

  it('shuts the sister form, and asks for a form of the tier below', () => {
    const state = runOn(flatMap(4));
    state.resources.bones = 200;
    expect(canEvolve(state, rules, 'bogScented')).toMatchObject({ can: false, why: 'needsLower' });
    evolve(state, rules, 'thickHide');
    expect(canEvolve(state, rules, 'slowBlood')).toMatchObject({ can: false, why: 'shut' });
    expect(formShut(state, rules, 'slowBlood')).toBe(true);
    expect(canEvolve(state, rules, 'bogScented').can).toBe(true);
  });

  it('counts a form from an event as bought', () => {
    const state = runOn(flatMap(4));
    state.resources.bones = 200;
    gainMutation(state, 'longBodied', rules, []);
    expect(canEvolve(state, rules, 'rootSlither').can).toBe(true);
    expect(canEvolve(state, rules, 'eelSpined')).toMatchObject({ can: false, why: 'shut' });
  });

  it('Burrower digs through rock one hex thick, and the rock becomes mud', () => {
    const map = flatMap(4, (tiles) => {
      tiles.get(hexKey(hex(1, 0)))!.terrain = 'rock';
    });
    const state = runOn(map, 8);
    expect(burrowCost(state, rules, hex(1, 0))).toBeNull();
    gainMutation(state, 'burrower', rules, []);
    expect(burrowCost(state, rules, hex(1, 0))).toBe(rules.talents.flesh.burrowCost);
    const alert = state.alert;
    moveHydra(state, hex(1, 0), rules);
    expect(state.map.tiles.get(hexKey(hex(1, 0)))!.terrain).toBe('mud');
    expect(state.alert).toBeGreaterThan(alert);
  });

  it('Chrysalis saves her once from a lost battle', () => {
    const state = runOn(flatMap(4));
    gainMutation(state, 'chrysalis', rules, []);
    const lose = () => {
      state.pendingBattle = { at: hex(1, 0), layer: 'underground', groupId: Object.keys(rules.encounterGroupMembers)[0]! };
      return finishBattle(state, { outcome: 'lost', heads: state.hydra.heads, bodyHp: 0, newScars: 0, nextId: state.nextId, kills: {} } as never, rules);
    };
    expect(lose().some((e) => e.type === 'chrysalisWoke')).toBe(true);
    expect(state.over).toBe(false);
    expect(state.hydra.heads).toHaveLength(1);
    expect(state.hydra.bodyHp).toBeGreaterThan(0);
    lose();
    expect(state.over).toBe(true);
  });

  it('Coiled Spring keeps unused moves for the next turn', async () => {
    const { endTurn } = await import('../src/sim/turn');
    const state = runOn(flatMap(6), 5);
    gainMutation(state, 'coiledSpring', rules, []);
    state.hydra.position = hex(1, 0);
    endTurn(state, rules);
    expect(state.hydra.movementLeft).toBe(5 + 3);
  });
});

describe('The Song', () => {
  it('meditating gives Resonance, more at a resonant place, and notes how deep', () => {
    const state = runOn(flatMap(4));
    state.hydra.position = hex(1, 0);
    meditate(state, rules);
    expect(talentsOf(state).resonance).toBe(rules.talents.song.resonance.meditate);
    expect(talentsOf(state).resonantDepth).toBe(0);
    const tile = state.map.tiles.get(hexKey(hex(1, 0)))!;
    state.map.tiles.set(hexKey(hex(1, 0)), { ...tile, biome: 'fungalDeeps' });
    state.story.lastMeditationTurn = undefined;
    meditate(state, rules);
    expect(talentsOf(state).resonance).toBe(rules.talents.song.resonance.meditate + rules.talents.song.resonance.resonantPlace);
    expect(talentsOf(state).resonantDepth).toBe(1);
  });

  it('a verse needs its Resonance, the verse below it, and a deep enough meditation', () => {
    const state = runOn(flatMap(4));
    expect(canLearnVerse(state, rules, 'stillWater')).toMatchObject({ can: false, why: 'cost' });
    talentsOf(state).resonance = 100;
    expect(canLearnVerse(state, rules, 'deepBreath')).toMatchObject({ can: false, why: 'needsLower' });
    learnVerse(state, rules, 'stillWater');
    expect(canLearnVerse(state, rules, 'deepBreath')).toMatchObject({ can: false, why: 'deeper', level: 2 });
    talentsOf(state).resonantDepth = 2;
    expect(canLearnVerse(state, rules, 'deepBreath').can).toBe(true);
  });

  it('Still Water lets her meditate sooner', () => {
    const state = runOn(flatMap(4));
    state.hydra.position = hex(1, 0);
    talentsOf(state).resonance = 10;
    learnVerse(state, rules, 'stillWater');
    meditate(state, rules);
    const at = state.turn;
    const wait = rules.stillness.meditate.cooldownTurns - 2;
    while (state.turn < at - 1 + wait) {
      state.hydra.movementLeft = state.hydra.movementPerTurn;
      expect(canMeditate(state, rules).can).toBe(false);
      state.turn += 1;
    }
    state.hydra.movementLeft = state.hydra.movementPerTurn;
    expect(canMeditate(state, rules).can).toBe(true);
  });

  it('Dissonance frays her, and Open Ear opens every ring', () => {
    const state = runOn(flatMap(4));
    talentsOf(state).resonance = 100;
    learnVerse(state, rules, 'openEar');
    expect(talentsOf(state).fraying).toBe(2);
    expect(verseTotal(state, rules, 'ignoresDepth')).toBe(1);
    learnVerse(state, rules, 'earToTheStone');
    expect(canLearnVerse(state, rules, 'songLines').can).toBe(true);
  });

  it('some events have choices only a hydra with a verse sees', () => {
    const event = data.events.events.find((e) => e.choices.some((c) => c.needsVerse));
    expect(event, 'some event has a choice of a verse').toBeDefined();
  });

  it('the lineage keeps every verse, and the heiress hatches knowing them', () => {
    const lineageRules = lineageRulesFrom(data);
    const profile = newProfile();
    const lineage = startLineage(profile, 7, lineageRules);
    const run = createRun(7, rules, { heritage: heritageOf(profile, lineage) });
    talentsOf(run).resonance = 10;
    learnVerse(run, rules, 'stillWater');
    run.over = true;
    hydraDied(profile, lineage, run, lineageRules);
    expect(lineage.verses).toEqual(['stillWater']);
    const next = createRun(8, rules, { heritage: heritageOf(profile, lineage) });
    expect(talentsOf(next).verses).toEqual(['stillWater']);
    expect(talentsOf(next).resonance).toBe(0);
  });
});
