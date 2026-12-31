import { describe, expect, it } from 'vitest';
import {
  championStats,
  DEFAULT_RULES,
  LANE_LENGTH,
  type SimState,
  step,
  UNIT_TYPES,
} from '../../src/sim';
import { counterPercent } from '../../src/sim/combat';
import { createSim, makeUnit, withUnits } from './helpers';

const { champion: rules } = DEFAULT_RULES;
const NEW = { growth: 0, powers: [] };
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
    const strength = { growth: 2, powers: [{ kind: 'order' as const, element: 'fire' as const }] };
    Object.assign(state.players[0].champion, strength);
    step(state, []);
    expect(championOf(state)).toBeUndefined();

    state.players[1].units = [];
    while (state.clock < rules.returnTicks || state.choice !== null) step(state, []);
    expect(championOf(state)).toBeUndefined();
    step(state, []);
    expect(state.players[0].champion).toMatchObject(strength);
    expect(championOf(state)?.health).toBe(championStats(strength, DEFAULT_RULES).health);
  });
});

describe('strength', () => {
  const strength = (growth: number) => championStats({ growth, powers: [] }, DEFAULT_RULES);

  it('grows by the same amount each time', () => {
    const { health, attack } = rules.stats;
    expect(strength(2)).toEqual({
      ...rules.stats,
      health: health * (1 + (2 * rules.growthHealthPercent) / 100),
      attack: attack * (1 + (2 * rules.growthAttackPercent) / 100),
    });
    expect(strength(0)).toEqual(rules.stats);
  });
});

it('has no counters in either direction', () => {
  for (const type of UNIT_TYPES) {
    expect(counterPercent(type, 'champion', NEW, DEFAULT_RULES)).toBe(100);
    expect(counterPercent('champion', type, NEW, DEFAULT_RULES)).toBe(100);
  }
});
