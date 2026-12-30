// The tutorial (tutorial.json): the tips wait for their moments in the run, each comes once, in the file's order, and
// the file names only moments and anchors the game knows.

import { describe, expect, it } from 'vitest';
import { hex } from '../src/sim/hex';
import { createRun, fray, momentHolds, nextTip, TIP_MOMENTS } from '../src/sim/turn';
import type { RunEvent } from '../src/sim/turn';
import { loadGameData } from '../src/data';
import { rules } from './runHelpers';

const { tutorial } = loadGameData();

describe('tutorial data', () => {
  it('has a guide with steps and a tip for every moment', () => {
    expect(tutorial.guide.steps.length).toBeGreaterThan(0);
    const moments = new Set(tutorial.tips.map((t) => t.when));
    for (const moment of TIP_MOMENTS) expect(moments, moment).toContain(moment);
  });

  it('explains every resource and the Alert on the guide, the resources first, together', () => {
    const first = tutorial.guide.steps[0]!;
    expect(first.kind).toBe('showcase');
    if (first.kind === 'showcase') expect(first.items.map((i) => i.anchor)).toEqual(['muck', 'moisture', 'bones']);
    const anchors = tutorial.guide.steps.flatMap((s) => (s.kind === 'showcase' ? s.items.map((i) => i.anchor) : [s.anchor]));
    for (const needed of ['muck', 'moisture', 'bones', 'alert', 'moves', 'body', 'endTurn'] as const) expect(anchors).toContain(needed);
  });
});

describe('tip moments', () => {
  it('at the start of a run only the lair-side moments hold', () => {
    const state = createRun(5, rules);
    const holding = TIP_MOMENTS.filter((m) => momentHolds(m, state, rules));
    expect(holding).not.toContain('outOfMoves');
    expect(holding).not.toContain('firstResource');
    expect(holding).not.toContain('newLand');
    expect(holding).not.toContain('surface');
    expect(holding).not.toContain('deeper');
    expect(holding).not.toContain('hurt');
  });

  it('notices moves running out, resources, a wound and the Fraying', () => {
    const state = createRun(5, rules);
    state.hydra.movementLeft = 0;
    expect(momentHolds('outOfMoves', state, rules)).toBe(true);
    state.resources.muck = 3;
    expect(momentHolds('firstResource', state, rules)).toBe(true);
    state.hydra.bodyHp = state.hydra.bodyMaxHp / 2;
    expect(momentHolds('hurt', state, rules)).toBe(true);
    const events: RunEvent[] = [];
    fray(state, rules, 1, events, { quiet: true });
    expect(momentHolds('fraying', state, rules)).toBe(true);
  });

  it('notices an egg that can be laid in the lair', () => {
    const state = createRun(5, rules);
    state.lair.eggs = [];
    state.resources = { muck: 99, moisture: 99, bones: 99 };
    expect(state.hydra.position).toEqual(state.map.lair);
    expect(momentHolds('canLayEgg', state, rules)).toBe(true);
    state.hydra.position = hex(state.map.lair.q + 1, state.map.lair.r);
    expect(momentHolds('canLayEgg', state, rules)).toBe(false);
  });

  it('notices a land other than the lair’s', () => {
    const state = createRun(5, rules);
    const lairLand = state.map.tiles.get(`${state.map.lair.q},${state.map.lair.r}`)?.biome;
    const other = [...state.map.tiles.values()].find((t) => t.biome !== lairLand && rules.terrain[t.terrain].moveCost !== null);
    expect(other).toBeDefined();
    state.hydra.position = other!.hex;
    expect(momentHolds('newLand', state, rules)).toBe(true);
  });
});

describe('next tip', () => {
  it('comes once, in the order of the file', () => {
    const state = createRun(5, rules);
    state.hydra.movementLeft = 0;
    state.resources.bones = 1;
    const shown = new Set<string>();
    const first = nextTip(tutorial.tips, state, rules, shown);
    const order = tutorial.tips.map((t) => t.id);
    expect(first).not.toBeNull();
    shown.add(first!);
    const second = nextTip(tutorial.tips, state, rules, shown);
    expect(second).not.toBe(first);
    if (second) expect(order.indexOf(second)).toBeGreaterThan(order.indexOf(first!));
  });

  it('is null when every holding tip was shown', () => {
    const state = createRun(5, rules);
    const all = new Set(tutorial.tips.map((t) => t.id));
    expect(nextTip(tutorial.tips, state, rules, all)).toBeNull();
  });
});
