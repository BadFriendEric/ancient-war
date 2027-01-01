import { describe, expect, it } from 'vitest';
import {
  BASIC_TYPES,
  BEATS,
  DEFAULT_RULES,
  ELEMENTS,
  type ElementType,
  LANE_LENGTH,
  losesTo,
  SPECIAL_TYPES,
} from '../../src/sim';

const stats = Object.values(DEFAULT_RULES.units);

describe('unit data', () => {
  it('uses positive whole numbers', () => {
    // A chapter of 0 is open from the start.
    const values = stats.flatMap((unit): unknown[] =>
      Object.values({ ...unit, chapter: unit.chapter + 1 }),
    );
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

  it('has one basic and one special unit of each element, without the tree', () => {
    for (const types of [BASIC_TYPES, SPECIAL_TYPES]) {
      const units = types.map((type) => DEFAULT_RULES.units[type]);
      expect(units.map(({ element }) => element).sort()).toEqual([...ELEMENTS].sort());
      expect(units.every(({ needs }) => needs === null)).toBe(true);
    }
  });

  it('makes the elements one circle, in which each beats one and loses to one', () => {
    let element: ElementType = 'water';
    const circle = ELEMENTS.map(() => (element = BEATS[element]));
    expect(circle).toEqual(['fire', 'air', 'earth', 'water']);
    for (const one of ELEMENTS) expect(BEATS[losesTo(one)]).toBe(one);
  });
});
