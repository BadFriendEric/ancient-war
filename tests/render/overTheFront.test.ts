import { describe, expect, it } from 'vitest';
import { flightHeight, looksBack } from '../../src/render/overTheFront';
import { DEFAULT_RULES, LANE_LENGTH } from '../../src/sim';
import { makeUnit } from '../sim/helpers';

const middle = LANE_LENGTH / 2;
const ticks = DEFAULT_RULES.units.hawkRider.swoop?.ticks ?? 0;

describe('looksBack', () => {
  const spear = makeUnit('antiArmor', { progress: middle });
  const at = (distance: number) => makeUnit('hawkRider', { progress: middle - distance });

  it('turns a unit to the closest enemy it can reach', () => {
    expect(looksBack(spear, [at(5_000)], 11_000)).toBe(false);
    expect(looksBack(spear, [at(-5_000)], 11_000)).toBe(true);
    expect(looksBack(spear, [at(-5_000), at(2_000)], 11_000)).toBe(false);
    expect(looksBack(spear, [at(-12_000)], 11_000)).toBe(false);
  });

  it('lets nobody turn in the air', () => {
    const flier = makeUnit('hawkRider', {
      progress: middle,
      swoop: { target: 0, to: middle, ticksLeft: 3 },
    });
    expect(looksBack(flier, [at(-1_000)], 3_000)).toBe(false);
  });
});

describe('flightHeight', () => {
  const after = (ticksLeft: number) =>
    makeUnit('hawkRider', { swoop: { target: 0, to: middle, ticksLeft } });

  it('rises and lands gently, highest in the middle', () => {
    const height = (left: number) => flightHeight(after(left), DEFAULT_RULES, 0);
    expect(height(ticks - 1)).toBe(0);
    expect(height(ticks / 2 - 1)).toBeCloseTo(110);
    expect(height(1)).toBeLessThan(25);
    expect(height(0)).toBe(0);
    expect(flightHeight(makeUnit('melee'), DEFAULT_RULES, 0.5)).toBe(0);
  });
});
