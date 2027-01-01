import { describe, expect, it } from 'vitest';
import {
  BEATS,
  DEFAULT_RULES,
  ELEMENTS,
  type ElementType,
  LANE_LENGTH,
  losesTo,
} from '../../src/sim';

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

  it('has one unit of each element from the start, and one that flies', () => {
    const start = stats.filter(({ needs, swoop }) => needs === null && swoop === null);
    expect(stats.filter(({ swoop }) => swoop !== null)).toHaveLength(1);
    expect(start.map(({ element }) => element).sort()).toEqual([...ELEMENTS].sort());
  });

  it('makes the elements one circle, in which each beats one and loses to one', () => {
    let element: ElementType = 'water';
    const circle = ELEMENTS.map(() => (element = BEATS[element]));
    expect(circle).toEqual(['fire', 'air', 'earth', 'water']);
    for (const one of ELEMENTS) expect(BEATS[losesTo(one)]).toBe(one);
  });
});
