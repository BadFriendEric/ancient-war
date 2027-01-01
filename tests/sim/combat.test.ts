import { describe, expect, it } from 'vitest';
import {
  buildOnly,
  FREE_BUILDINGS,
  groupFight,
  playMatch,
  unitsFor,
} from '../../balance/scenarios';
import { createRng, DEFAULT_RULES, LANE_LENGTH, roleOf, step, UNIT_TYPES } from '../../src/sim';
import { counterPercent, rollDamage } from '../../src/sim/combat';
import { createSim, beatenBy, duel, makeUnit, withUnits } from './helpers';

const seeds = Array.from({ length: 50 }, (_, seed) => seed);
const middle = LANE_LENGTH / 2;

const NO_POWERS = { growth: 0, powers: [] };

describe('the wheel', () => {
  // Healers and breakers don't fight, so such a duel would never end.
  const fighters = UNIT_TYPES.filter((type) => roleOf(type) === 'fighter');
  it.each(fighters)('%s beats the unit of the element it beats, alone and in groups', (type) => {
    const other = beatenBy(type);
    // One of a pack is not meant to win alone.
    const alone = DEFAULT_RULES.units[type].pack === 1 ? seeds : [];
    for (const seed of alone) expect(duel(type, other, seed)).toBe(0);
    // As many as the same amount of elements brings in 150 seconds.
    const count = (unit: typeof type) => unitsFor(unit, 3_000);
    for (const seed of seeds.slice(0, 20)) {
      const groups = [
        { type, count: count(type) },
        { type: other, count: count(other) },
      ] as const;
      expect(groupFight(groups, seed)).toBe(0);
    }
    for (const buildings of [1, 2, 3, 4, 5]) {
      for (const seed of seeds.slice(0, 10)) {
        const { state } = playMatch(
          createSim(seed, FREE_BUILDINGS),
          [buildOnly(type, buildings), buildOnly(other, buildings)],
          FREE_BUILDINGS,
        );
        expect(state.result?.winner).toBe(0);
      }
    }
  });
});

describe('damage', () => {
  it('varies by up to 10% and reaches both ends', () => {
    const rng = createRng(1);
    const rolls = Array.from({ length: 1000 }, () =>
      rollDamage(rng, 1000, [100, 100], DEFAULT_RULES),
    );
    expect(Math.min(...rolls)).toBe(900);
    expect(Math.max(...rolls)).toBe(1100);
  });

  it('is doubled against a unit of the element it beats', () => {
    const rules = { ...DEFAULT_RULES, damageVariancePercent: 0 };
    const damage = (target: 'antiArmor' | 'ranged' | 'champion' | null) =>
      rollDamage(createRng(1), 10, [counterPercent('melee', target, NO_POWERS, rules), 100], rules);
    expect(damage('ranged')).toBe(20);
    expect([damage('antiArmor'), damage('champion'), damage(null)]).toEqual([10, 10, 10]);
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

describe('the Stormcaller', () => {
  const { attack, range } = DEFAULT_RULES.units.stormcaller;
  const strike = (enemies: ReturnType<typeof makeUnit>[]) => {
    const state = withUnits([makeUnit('stormcaller', { progress: middle })], enemies);
    const before = enemies.map(({ health }) => health);
    step(state, []);
    return enemies.map(({ health }, i) => (before[i] ?? 0) - health);
  };
  const enemy = (id: number, behind: number) =>
    makeUnit('champion', { id, progress: middle - behind });

  it('hits the three closest enemies in range, and nobody else', () => {
    const lost = strike([enemy(0, 3000), enemy(1, 0), enemy(2, 2000), enemy(3, 1000)]);
    expect(lost[0]).toBe(0);
    for (const damage of lost.slice(1)) expect(damage).toBeGreaterThanOrEqual(attack * 0.9);
    expect(strike([enemy(0, 0), enemy(1, range + 1)])[1]).toBe(0);
  });

  it('counts like any other Air unit', () => {
    expect(counterPercent('stormcaller', 'armored', NO_POWERS, DEFAULT_RULES)).toBe(200);
    expect(counterPercent('melee', 'stormcaller', NO_POWERS, DEFAULT_RULES)).toBe(200);
    expect(counterPercent('armored', 'stormcaller', NO_POWERS, DEFAULT_RULES)).toBe(100);
  });
});
