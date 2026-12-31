import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES, LANE_LENGTH, UNIT_TYPES } from '../../src/sim';

const stats = Object.values(DEFAULT_RULES.units);

describe('unit data', () => {
  it('uses positive whole numbers', () => {
    const values = stats.flatMap((unit): unknown[] => Object.values(unit));
    for (const value of values.filter((value) => typeof value === 'number')) {
      expect(Number.isInteger(value) && value > 0).toBe(true);
    }
  });

  it('keeps ranges long enough that enemies cannot pass each other in one tick', () => {
    const topSpeed = Math.max(...stats.map((unit) => unit.speed));
    const shortestRange = Math.min(...stats.map((unit) => unit.range));
    expect(shortestRange).toBeGreaterThan(2 * topSpeed);
    expect(Math.max(...stats.map((unit) => unit.range))).toBeLessThan(LANE_LENGTH);
  });

  it('gives every unit type that is there from the start exactly one counter', () => {
    const start = UNIT_TYPES.filter((type) => DEFAULT_RULES.units[type].needs === null);
    expect(start.map((type) => DEFAULT_RULES.units[type].strongAgainst).sort()).toEqual(
      start.sort(),
    );
  });
});
