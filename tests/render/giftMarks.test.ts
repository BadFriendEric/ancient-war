import { describe, expect, it } from 'vitest';
import { marksOf, wornElement } from '../../src/render/effects/giftMarks';
import { createEffects, DEFAULT_RULES as rules, type PlayerView, TICK_RATE } from '../../src/sim';

type Unit = PlayerView['own']['units'][number];

const plain: Unit = {
  id: 1,
  type: 'melee',
  level: 2,
  infusion: null,
  health: 10,
  progress: 100,
  ticksUntilAttack: 0,
  attacks: 0,
  burning: null,
  ...createEffects(),
  copy: false,
  mountain: false,
  risen: false,
  landsIn: null,
  swoop: null,
  beast: null,
};
const marks = (unit: Partial<Unit>, worn = true) =>
  marksOf({ ...plain, ...unit }, worn, { growth: 0, powers: [] }, rules);

describe('the marks of gifts on the road', () => {
  it('shows nothing around someone without any', () => {
    expect(marks({})).toEqual({ embers: 0, stone: 0, gust: false, slowed: false, more: [] });
  });

  it('counts the embers on a unit', () => {
    expect(marks({ embers: { count: 4, heat: 100, ticksLeft: 30 } }).embers).toBe(4);
  });

  it('grows stone in three steps, only on those with the gift', () => {
    const after = (seconds: number, unit: Partial<Unit> = { infusion: 'earth' }) =>
      marks({ ...unit, stood: seconds * TICK_RATE }).stone;
    expect([0, 1, 2, 3, 5, 6].map((seconds) => after(seconds))).toEqual([0, 1, 1, 2, 2, 3]);
    expect(after(6, {})).toBe(0);
    expect(after(6, { lent: { fire: 0, water: 0, earth: 20, air: 0 } })).toBe(3);
  });

  it('circles whoever has more than the gift it wears', () => {
    const lent = { fire: 0, water: TICK_RATE, earth: 0, air: 0 };
    expect(marks({ infusion: 'air', second: 'fire', lent }).more).toEqual([
      { element: 'fire', left: null },
      { element: 'water', left: 1 },
    ]);
    // The same gift twice doesn't add up.
    expect(marks({ infusion: 'water', lent }).more).toEqual([]);
  });

  it('lets beasts wear the gift of their nest, where such pictures exist', () => {
    const beast = { type: 'beast', second: 'air' } as const;
    expect(wornElement({ ...plain, ...beast })).toBe('air');
    expect(marks(beast).more).toEqual([]);
    expect(marks(beast, false).more).toEqual([{ element: 'air', left: null }]);
  });
});
