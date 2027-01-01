import { describe, expect, it } from 'vitest';
import { FALLEN, harmOf, lastBlowAt } from '../../src/render/effects/castleHarm';

describe('castles that suffer', () => {
  it('look worse at 75, 50 and 25% of their health, and are gone at 0', () => {
    expect([1, 0.76, 0.75, 0.51, 0.5, 0.26, 0.25, 0.01].map(harmOf)).toEqual([
      0, 0, 1, 1, 2, 2, 3, 3,
    ]);
    expect(harmOf(0)).toBe(FALLEN);
  });
});

describe('the last blow', () => {
  const ages = Array.from({ length: 30 }, (_, i) => i * 100);

  it.each([true, false])('shows the whole collapse before the result (calm: %s)', (calm) => {
    const moments = ages.map((age) => lastBlowAt(age, calm));
    expect(moments[0]).toMatchObject({ fallen: 0, close: 0, isOver: false });
    expect(moments.filter(({ isOver }) => isOver).every(({ fallen }) => fallen === 1)).toBe(true);
    const fallen = moments.map((one) => one.fallen);
    expect(fallen).toEqual([...fallen].sort((a, b) => a - b));
    expect(moments.at(-1)).toMatchObject({ close: 0, speed: 1, isOver: true });
  });

  it('slows down and comes closer, but not in the calm version', () => {
    expect(lastBlowAt(1_000, false)).toMatchObject({ close: 1, isOver: false });
    expect(lastBlowAt(1_000, false).speed).toBeLessThan(0.5);
    expect(ages.every((age) => lastBlowAt(age, true).close === 0)).toBe(true);
    expect(ages.every((age) => lastBlowAt(age, true).speed === 1)).toBe(true);
  });
});
