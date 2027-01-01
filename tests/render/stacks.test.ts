import { describe, expect, it } from 'vitest';
import { formation, MOST_SHOWN, stackUnits } from '../../src/render/stacks';

describe('stackUnits', () => {
  it('groups units of one type at the same spot', () => {
    const melee = { type: 'melee', level: 1, infusion: null, progress: 50 } as const;
    const behind = { ...melee, progress: 45 };
    expect(stackUnits([melee, behind, melee], 10)).toEqual([
      {
        type: 'melee',
        level: 1,
        infusion: null,
        count: 3,
        units: [melee, melee, behind],
        progress: 50,
      },
    ]);
  });

  it('keeps levels apart', () => {
    const units = [1, 2, 1].map(
      (level) => ({ type: 'melee', level, infusion: null, progress: 50 }) as const,
    );
    const stacks = stackUnits(units, 10);
    expect(stacks.map(({ level, count }) => [level, count])).toEqual([
      [1, 2],
      [2, 1],
    ]);
  });

  it('keeps infusions apart', () => {
    const units = (['air', 'water', 'air'] as const).map(
      (infusion) => ({ type: 'melee', level: 2, infusion, progress: 50 }) as const,
    );
    expect(stackUnits(units, 10).map(({ infusion, count }) => [infusion, count])).toEqual([
      ['air', 2],
      ['water', 1],
    ]);
  });

  it('keeps units of one type apart when they are far apart', () => {
    const units = [20, 50].map(
      (progress) => ({ type: 'melee', level: 1, infusion: null, progress }) as const,
    );
    const stacks = stackUnits(units, 10);
    expect(stacks.map(({ count, progress }) => [count, progress])).toEqual([
      [1, 50],
      [1, 20],
    ]);
  });

  it('draws groups one behind the other in lane order, with room for every row', () => {
    const stacks = stackUnits(
      [
        ...Array.from(
          { length: 4 },
          () => ({ type: 'melee', level: 1, infusion: null, progress: 90 }) as const,
        ),
        { type: 'armored', level: 1, infusion: null, progress: 89 },
        { type: 'champion', level: 1, infusion: null, progress: 88 },
        { type: 'ranged', level: 1, infusion: null, progress: 87 },
      ],
      10,
    );
    expect(stacks).toMatchObject([
      { type: 'melee', count: 4, progress: 90 },
      { type: 'armored', count: 1, progress: 70 },
      { type: 'champion', count: 1, progress: 60 },
      { type: 'ranged', count: 1, progress: 40 },
    ]);
  });
});

describe('formation', () => {
  it('lets hounds run in a loose pack', () => {
    const pack = formation(6, 'ashHound');
    // Nobody is right behind or beside someone else.
    expect(new Set(pack.map(({ back }) => back)).size).toBe(6);
    expect(new Set(pack.slice(0, 3).map(({ across }) => across)).size).toBe(3);
    expect(formation(1, 'ashHound')).toEqual(formation(1));
  });

  it('fills rows of three around the middle of the road', () => {
    expect(formation(1)).toEqual([{ back: 0, across: 0 }]);
    expect(formation(5)).toEqual([
      { back: 0, across: -1 },
      { back: 0, across: 0 },
      { back: 0, across: 1 },
      { back: 1, across: -0.5 },
      { back: 1, across: 0.5 },
    ]);
  });

  it('shows a limited number of units', () => {
    expect(formation(40)).toHaveLength(MOST_SHOWN);
  });
});
