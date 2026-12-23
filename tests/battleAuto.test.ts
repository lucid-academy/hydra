import { describe, expect, it } from 'vitest';
import { loadGameData } from '../src/data';
import { battleRulesFrom } from '../src/data/battleRules';
import { autoResolve, battleResult, createBattle, stepBattle } from '../src/sim/battle';
import type { BattleState, HeadRecord } from '../src/sim/battle';

const data = loadGameData();
const rules = battleRulesFrom(data);

function battle(enemies: string[], bodyHp = 150, seed = 1): BattleState {
  const heads: HeadRecord[] = ['biter', 'acidSpitter', 'mistBreather'].map((classId, i) => {
    const maxHp = rules.headClasses[classId]!.maxHp;
    return { id: `h${i}`, name: classId, classId, level: 1, hp: maxHp, maxHp, skills: [] };
  });
  return createBattle({ seed, heads, bodyHp, bodyMaxHp: 150, enemies, firstFreeId: 100 }, rules);
}

describe('autoResolve (test tool)', () => {
  it('plays the same battle as stepping it tick by tick', () => {
    const a = battle(['manAtArms', 'manAtArms']);
    const b = battle(['manAtArms', 'manAtArms']);
    autoResolve(a, rules, 20 * 600, false);
    for (let i = 0; i < 20 * 600 && !b.outcome; i++) stepBattle(b, rules);
    expect(a.outcome).toBe(b.outcome);
    expect(a.tick).toBe(b.tick);
    expect(a.body.hp).toBe(b.body.hp);
  });

  it('never loses when told so: she wins with at least 1 HP', () => {
    const s = battle(['manAtArms', 'manAtArms', 'manAtArms', 'manAtArms', 'manAtArms', 'manAtArms'], 1);
    autoResolve(s, rules, 20 * 600, true);
    expect(s.outcome).toBe('won');
    expect(s.enemies).toHaveLength(0);
    expect(battleResult(s, rules).bodyHp).toBeGreaterThanOrEqual(1);
  });

  it('a battle not over in time is won anyway', () => {
    const s = battle(['manAtArms']);
    autoResolve(s, rules, 1, false);
    expect(s.outcome).toBe('won');
  });
});
