import { describe, expect, it } from 'vitest';
import {
  combatStats,
  createSim,
  DEFAULT_RULES,
  LANE_LENGTH,
  type Passive,
  type SimState,
  step,
  UNIT_TYPES,
} from '../../src/sim';
import { counterPercent } from '../../src/sim/combat';
import { makeUnit, withUnits } from './helpers';

const { champion: rules } = DEFAULT_RULES;
const NO_LUCK = { ...DEFAULT_RULES, damageVariancePercent: 0 };
const middle = LANE_LENGTH / 2;

const championOf = (state: SimState) =>
  state.players[0].units.find((unit) => unit.type === 'champion');

describe('arrival', () => {
  it('joins right after the first Ascension', () => {
    const state = createSim(1);
    while (state.clock < (DEFAULT_RULES.ascensions.times[0] ?? 0)) step(state, []);
    // It waits until both players have chosen.
    while (state.choice !== null) step(state, []);
    expect(championOf(state)).toBeUndefined();
    step(state, []);
    expect(championOf(state)?.health).toBe(rules.stats.health);
    expect(state.players[0].champion.ticksUntilReturn).toBeNull();
  });

  it('returns after dying, as strong as before and with full health', () => {
    const state = withUnits(
      [makeUnit('champion', { health: 1, progress: middle })],
      [makeUnit('ranged', { progress: middle })],
    );
    const strength = { growth: 2, passives: ['might' as const] };
    Object.assign(state.players[0].champion, strength);
    step(state, []);
    expect(championOf(state)).toBeUndefined();

    state.players[1].units = [];
    while (state.clock < rules.returnTicks || state.choice !== null) step(state, []);
    expect(championOf(state)).toBeUndefined();
    step(state, []);
    expect(state.players[0].champion).toMatchObject(strength);
    expect(championOf(state)?.health).toBe(combatStats('champion', strength, DEFAULT_RULES).health);
  });
});

describe('strength', () => {
  const strength = (growth: number, passives: Passive[]) =>
    combatStats('champion', { growth, passives }, DEFAULT_RULES);

  it('grows by the same amount each time, and might adds to that', () => {
    const { health, attack } = rules.stats;
    expect(strength(2, [])).toEqual({
      ...rules.stats,
      health: health * (1 + (2 * rules.growthHealthPercent) / 100),
      attack: attack * (1 + (2 * rules.growthAttackPercent) / 100),
    });
    expect(strength(1, ['might'])).toMatchObject({
      health: health * (1 + (rules.growthHealthPercent + rules.mightHealthPercent) / 100),
      attack: attack * (1 + (rules.growthAttackPercent + rules.mightAttackPercent) / 100),
    });
    expect(strength(0, ['warleader', 'unbroken'])).toEqual(rules.stats);
  });
});

describe('unbroken', () => {
  /** Loses its last health on every tick on which it is alive. */
  function fall(state: SimState): void {
    const champion = championOf(state);
    if (champion) champion.health = 0;
    step(state, []);
  }

  it('gets back up once each life', () => {
    const state = withUnits([makeUnit('champion')], []);
    const { champion } = state.players[0];
    champion.passives = ['unbroken'];
    champion.growth = 1;
    fall(state);
    const { health: full } = combatStats('champion', champion, DEFAULT_RULES);
    expect(championOf(state)?.health).toBe((full * rules.unbrokenHealthPercent) / 100);
    expect(champion.risenAt).toBe(0);
    fall(state);
    expect(championOf(state)).toBeUndefined();
    expect(champion.ticksUntilReturn).toBe(rules.returnTicks - 1);

    champion.ticksUntilReturn = 0;
    step(state, []);
    expect(championOf(state)?.health).toBe(full);
    expect(champion.risenAt).toBeNull();
  });
});

describe('warleader', () => {
  /** Health the armored target loses to one melee hit, with a champion this far behind. */
  function damageDealt(distance: number | null, leads: boolean): number {
    const attacker = makeUnit('melee', { progress: middle });
    const champion = makeUnit('champion', {
      id: 1,
      progress: middle - (distance ?? 0),
      ticksUntilAttack: 99,
    });
    const target = makeUnit('armored', { progress: middle, ticksUntilAttack: 99 });
    const state = withUnits(distance === null ? [attacker] : [attacker, champion], [target]);
    if (leads) state.players[0].champion.passives = ['warleader'];
    step(state, [], NO_LUCK);
    return DEFAULT_RULES.units.armored.health - target.health;
  }

  it('raises the damage of units in range only, and only while the champion lives', () => {
    const { attack } = DEFAULT_RULES.units.melee;
    const boosted = attack * (1 + rules.warleaderDamagePercent / 100);
    expect(damageDealt(rules.warleaderRange, true)).toBe(boosted);
    expect(damageDealt(rules.warleaderRange + 1, true)).toBe(attack);
    expect(damageDealt(rules.warleaderRange, false)).toBe(attack);
    expect(damageDealt(null, true)).toBe(attack);
  });

  it('makes nearby units tougher, but not the champion itself', () => {
    const damageTaken = (type: 'armored' | 'champion', leads: boolean): number => {
      const target = makeUnit(type, { progress: middle, ticksUntilAttack: 99 });
      const champion = makeUnit('champion', { id: 1, progress: middle - 1, ticksUntilAttack: 99 });
      const units = type === 'champion' ? [target] : [target, champion];
      const state = withUnits(units, [makeUnit('armored', { progress: middle })]);
      if (leads) state.players[0].champion.passives = ['warleader'];
      const before = target.health;
      step(state, [], NO_LUCK);
      return before - target.health;
    };
    const { attack } = DEFAULT_RULES.units.armored;
    const toughness = 1 + rules.warleaderToughnessPercent / 100;
    expect(damageTaken('armored', false)).toBe(attack);
    expect(damageTaken('armored', true)).toBe(Math.ceil(attack / toughness));
    expect(damageTaken('champion', true)).toBe(attack);
  });
});

it('has no counters in either direction', () => {
  for (const type of UNIT_TYPES) {
    expect(counterPercent(type, 'champion', DEFAULT_RULES)).toBe(100);
    expect(counterPercent('champion', type, DEFAULT_RULES)).toBe(100);
  }
});
