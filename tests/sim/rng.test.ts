import { describe, expect, it } from 'vitest';
import { createRng, nextInt, nextUint32 } from '../../src/sim/rng';

describe('rng', () => {
  it('produces a fixed sequence for a seed', () => {
    const rng = createRng(1);
    // Changing these values breaks every existing replay.
    expect(Array.from({ length: 4 }, () => nextUint32(rng))).toEqual([
      2693262067, 11749833, 2265367787, 4213581821,
    ]);
  });

  it('keeps nextInt inside its bound and reaches every value', () => {
    const rng = createRng(42);
    const seen = new Set(Array.from({ length: 500 }, () => nextInt(rng, 6)));
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it.each([0, -1, 1.5, Number.NaN])('rejects a bound of %s', (bound) => {
    expect(() => nextInt(createRng(1), bound)).toThrow(RangeError);
  });
});
