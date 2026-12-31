import { describe, expect, it } from 'vitest';
import { stackUnits } from '../../src/render/stacks';

describe('stackUnits', () => {
  it('groups units of one type at the same spot', () => {
    const melee = { type: 'melee', progress: 50 } as const;
    expect(stackUnits([melee, { ...melee, progress: 45 }, melee], 10)).toEqual([
      { type: 'melee', count: 3, progress: 50 },
    ]);
  });

  it('keeps units of one type apart when they are far apart', () => {
    const stacks = stackUnits(
      [
        { type: 'melee', progress: 20 },
        { type: 'melee', progress: 50 },
      ],
      10,
    );
    expect(stacks.map(({ count, progress }) => [count, progress])).toEqual([
      [1, 50],
      [1, 20],
    ]);
  });

  it('draws different types one behind the other, in lane order', () => {
    const stacks = stackUnits(
      [
        { type: 'armored', progress: 49 },
        { type: 'melee', progress: 50 },
        { type: 'ranged', progress: 48 },
        { type: 'armored', progress: 49 },
      ],
      10,
    );
    expect(stacks).toEqual([
      { type: 'melee', count: 1, progress: 50 },
      { type: 'armored', count: 2, progress: 40 },
      { type: 'ranged', count: 1, progress: 30 },
    ]);
  });
});
