import { describe, expect, it } from 'vitest';
import { flightOf, specialMove } from '../../src/render/specialMoves';
import { DEFAULT_RULES, LANE_LENGTH } from '../../src/sim';
import { makeUnit } from '../sim/helpers';

const middle = LANE_LENGTH / 2;
const ticks = DEFAULT_RULES.units.hawkRider.swoop?.ticks ?? 0;
const flier = (ticksLeft: number) =>
  makeUnit('hawkRider', { progress: middle, swoop: { target: 0, to: middle, ticksLeft } });
const around = {
  rules: DEFAULT_RULES,
  alpha: 0,
  arrival: undefined,
  foes: [],
  walk: null,
};

describe('a Hawk Rider', () => {
  it('flies from the first tick in the air to the last', () => {
    expect(flightOf(flier(ticks - 1), DEFAULT_RULES, 0)).toBe(0);
    expect(flightOf(flier(ticks / 2 - 1), DEFAULT_RULES, 0)).toBeCloseTo(0.5);
    expect(flightOf(flier(0), DEFAULT_RULES, 0)).toBeNull();
    expect(flightOf(makeUnit('melee'), DEFAULT_RULES, 0)).toBeNull();
    expect(specialMove(flier(ticks / 2 - 1), around)).toEqual({ movement: 'fly', phase: 0.5 });
  });

  it('lands once, and then stands', () => {
    const landing = (age: number) =>
      specialMove(flier(0), { ...around, arrival: { kind: 'land', age } });
    expect(landing(0)).toEqual({ movement: 'land', phase: 0 });
    expect(landing(210)?.phase).toBeCloseTo(0.5);
    expect(landing(420)).toBeNull();
  });
});

describe('a Moss Ram', () => {
  const ram = makeUnit('ramBearer', { progress: middle });
  /** How far an enemy is in front of it, or behind it below 0. */
  const facing = (away: number, walk: number | null = 0.25) =>
    specialMove(ram, {
      ...around,
      walk,
      foes: [makeUnit('armored', { progress: LANE_LENGTH - middle - away })],
    });

  it('lowers its head while it walks through enemies', () => {
    expect(facing(20_000)).toBeNull();
    expect(facing(5_000)).toEqual({ movement: 'push', phase: 0.25 });
    expect(facing(-5_000)).toEqual({ movement: 'push', phase: 0.25 });
    expect(facing(-12_000)).toBeNull();
  });

  it('only does so while it walks, and nobody else does', () => {
    expect(facing(5_000, null)).toBeNull();
    const other = makeUnit('armored', { progress: middle });
    const foes = [makeUnit('armored', { progress: middle })];
    expect(specialMove(other, { ...around, walk: 0.5, foes })).toBeNull();
  });
});
