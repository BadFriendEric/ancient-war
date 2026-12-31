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

  it('gives every unit type exactly one counter', () => {
    expect(stats.map((unit) => unit.strongAgainst).sort()).toEqual([...UNIT_TYPES].sort());
  });
});
