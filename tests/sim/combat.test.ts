import { describe, expect, it } from 'vitest';
import { buildOnly, FREE_BUILDINGS, playMatch } from '../../balance/scenarios';
import { createRng, createSim, DEFAULT_RULES, LANE_LENGTH, step, UNIT_TYPES } from '../../src/sim';
import { counterPercent, rollDamage } from '../../src/sim/combat';
import { duel, makeUnit, withUnits } from './helpers';

const seeds = Array.from({ length: 50 }, (_, seed) => seed);
const middle = LANE_LENGTH / 2;

describe('counters', () => {
  it.each(UNIT_TYPES)('%s beats the unit it counters, alone and in streams', (type) => {
    const { strongAgainst } = DEFAULT_RULES.units[type];
    for (const seed of seeds) expect(duel(type, strongAgainst, seed)).toBe(0);
    for (const buildings of [1, 2, 3, 4, 5]) {
      for (const seed of seeds.slice(0, 10)) {
        const { result } = playMatch(
          createSim(seed, FREE_BUILDINGS),
          [buildOnly(type, buildings), buildOnly(strongAgainst, buildings)],
          FREE_BUILDINGS,
        ).state;
        expect(result).toEqual({ winner: 0, reason: 'base' });
      }
    }
  });
});

describe('damage', () => {
  it('varies by up to 10% and reaches both ends', () => {
    const rng = createRng(1);
    const rolls = Array.from({ length: 1000 }, () =>
      rollDamage(rng, 1000, [100, 100, 100], DEFAULT_RULES),
    );
    expect(Math.min(...rolls)).toBe(900);
    expect(Math.max(...rolls)).toBe(1100);
  });

  it('is doubled against a countered unit', () => {
    const rules = { ...DEFAULT_RULES, damageVariancePercent: 0 };
    const damage = (target: 'antiArmor' | 'ranged' | 'champion' | null) =>
      rollDamage(createRng(1), 10, [counterPercent('melee', target, rules), 100, 100], rules);
    expect(damage('antiArmor')).toBe(20);
    expect([damage('ranged'), damage('champion'), damage(null)]).toEqual([10, 10, 10]);
  });
});

describe('fighting', () => {
  it('lets two units kill each other on the same tick', () => {
    const weak = () => [makeUnit('melee', { health: 1, progress: middle })];
    const state = withUnits(weak(), weak());
    step(state, []);
    expect(state.players.map((player) => player.units.length)).toEqual([0, 0]);
  });

  it('attacks a unit in range before the base', () => {
    const attacker = makeUnit('ranged', { progress: LANE_LENGTH - 1000 });
    const state = withUnits([attacker], [makeUnit('armored')]);
    step(state, []);
    expect(state.players[1].baseHealth).toBe(DEFAULT_RULES.baseHealth);
    expect(state.players[1].units[0]?.health).toBeLessThan(DEFAULT_RULES.units.armored.health);
  });

  it('attacks the closest enemy', () => {
    const near = makeUnit('armored', { id: 0, progress: middle });
    const far = makeUnit('armored', { id: 1, progress: middle - 1000 });
    const state = withUnits([makeUnit('ranged', { progress: middle - 2000 })], [far, near]);
    step(state, []);
    expect(near.health).toBeLessThan(far.health);
  });

  it('waits a full attack interval between hits', () => {
    const attacker = makeUnit('melee', { progress: LANE_LENGTH - 1000 });
    const state = withUnits([attacker], []);
    const health = Array.from({ length: 41 }, () => {
      step(state, []);
      return state.players[1].baseHealth;
    });
    expect(new Set(health).size).toBe(3);
    expect(health[19]).toBe(health[0]);
    expect(health[20]).toBeLessThan(health[19] ?? 0);
  });

  it('stops marching when something is in range', () => {
    const state = withUnits([makeUnit('melee', { progress: middle })], [makeUnit('melee')]);
    step(state, []);
    expect(state.players[0].units[0]?.progress).toBe(middle + DEFAULT_RULES.units.melee.speed);

    const atBase = withUnits([makeUnit('melee', { progress: LANE_LENGTH - 1000 })], []);
    step(atBase, []);
    expect(atBase.players[0].units[0]?.progress).toBe(LANE_LENGTH - 1000);
  });
});
