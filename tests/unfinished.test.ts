import { describe, expect, it } from 'vitest';
import { hex, hexKey } from '../src/sim/hex';
import { chooseEventOption, closeEvent, isEmptyOutcome, moveHydra } from '../src/sim/turn';
import type { EventChoiceRules, RunState } from '../src/sim/turn';
import { readRun, writeRun } from '../src/save/format';
import { flatMap, rules, runOn } from './runHelpers';

// Piotr (2026-12-30): an event with something left to come back for (a head, nine heads, a cost) must not vanish from
// the map, nor one she walked away from. It stays, unfinished, also through a save.

const visible = (c: EventChoiceRules) => Boolean(c.needsHead || c.needsCondition || (c.needsHeads ?? 0) > 0 || c.cost.muck || c.cost.moisture || c.cost.bones);
const free = (c: EventChoiceRules) => !visible(c) && !c.needsVerse && !c.needsObsession;

function siteRun(eventId: string): RunState {
  const map = flatMap(4, (tiles) => {
    tiles.get(hexKey(hex(2, 0)))!.object = { kind: 'event', eventId, done: false };
  });
  return runOn(map);
}

function step(run: RunState, to: ReturnType<typeof hex>) {
  moveHydra(run, to, rules);
}

describe('unfinished events', () => {
  it('every event that can lock a choice also lets her walk away and come back', () => {
    for (const e of rules.story.events) {
      if (!e.choices.some(visible)) continue;
      expect(e.choices.some((c) => free(c) && isEmptyOutcome(c.success)), `${e.id}: has a locked choice but no free "leave it for now" (nothing happens)`).toBe(true);
    }
  });

  it('a site with a locked choice stays after another choice, and offers it again with enough heads, through a save', () => {
    const event = rules.story.events.find((e) => e.id === 'nineCandles')!;
    const light = event.choices.findIndex((c) => (c.needsHeads ?? 0) === 9);
    const eat = event.choices.findIndex((c) => c.text.startsWith('Eat'));
    let run = siteRun('nineCandles');
    run.hydra.heads = run.hydra.heads.slice(0, 3);
    step(run, hex(2, 0));
    expect(run.pendingEvent?.eventId).toBe('nineCandles');
    chooseEventOption(run, rules, eat);
    closeEvent(run);
    const object = () => run.map.tiles.get(hexKey(hex(2, 0)))!.object as { kind: string; done: boolean; waiting?: number[] };
    expect(object().done).toBe(false);
    expect(object().waiting).toEqual([light]);
    run = readRun(writeRun({ lineage: 1, generation: 1, state: run }))!.state;
    expect(object().waiting).toEqual([light]);
    // Back with nine heads: the waiting choice and the way out, not the fish heads again.
    while (run.hydra.heads.length < 9) run.hydra.heads.push({ ...run.hydra.heads[0]!, id: `h${run.hydra.heads.length + 10}` });
    step(run, hex(1, 0));
    step(run, hex(2, 0));
    expect(run.pendingEvent?.shown).toContain(light);
    expect(run.pendingEvent?.shown).not.toContain(eat);
    chooseEventOption(run, rules, light);
    closeEvent(run);
    expect(object().done).toBe(true);
  });

  it('walking away leaves the site as it was', () => {
    const event = rules.story.events.find((e) => e.id === 'nineCandles')!;
    const leave = event.choices.findIndex((c) => free(c) && isEmptyOutcome(c.success));
    const run = siteRun('nineCandles');
    step(run, hex(2, 0));
    chooseEventOption(run, rules, leave);
    closeEvent(run);
    const object = run.map.tiles.get(hexKey(hex(2, 0)))!.object as { done: boolean; waiting?: number[] };
    expect(object.done).toBe(false);
    expect(object.waiting).toBeUndefined();
    step(run, hex(1, 0));
    step(run, hex(2, 0));
    expect(run.pendingEvent?.eventId).toBe('nineCandles');
  });
});
