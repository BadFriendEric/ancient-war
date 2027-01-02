import { describe, expect, it } from 'vitest';
import { type FightGroup, groupOf, pointedAt } from '../../src/render/fightGroups';
import { fightInfo } from '../../src/render/fightInfo';
import { DEFAULT_RULES, UNIT_TYPES, viewFor } from '../../src/sim';
import { makeUnit, withUnits } from '../sim/helpers';

const figure = (id: number, x: number, y = 220) => ({ id, x, y, size: 1 });
const groups: FightGroup[] = [
  { player: 0, figures: [figure(1, 400), figure(2, 430)], sign: { x: 415, y: 100 } },
  { player: 1, figures: [figure(1, 520)], sign: null },
];

describe('pointing at the fight', () => {
  it('finds the group of whoever is there, by body or by sign', () => {
    expect(pointedAt(groups, { x: 398, y: 180 }, null)).toEqual({ player: 0, id: 1 });
    expect(pointedAt(groups, { x: 525, y: 180 }, null)).toEqual({ player: 1, id: 1 });
    expect(pointedAt(groups, { x: 415, y: 98 }, null)).toEqual({ player: 0, id: 1 });
    expect(pointedAt(groups, { x: 700, y: 180 }, null)).toBeNull();
    expect(groupOf(groups, { player: 0, id: 2 })).toBe(groups[0]);
    expect(groupOf(groups, { player: 1, id: 2 })).toBeNull();
  });

  it('stays with the same one while they are still there', () => {
    const between = { x: 417, y: 180 };
    const first = { player: 0, id: 1 } as const;
    expect(pointedAt(groups, between, null)).toEqual({ player: 0, id: 2 });
    expect(pointedAt(groups, between, first)).toBe(first);
  });
});

describe('what the corner says about a group', () => {
  it('counts them, and says what they are good at', () => {
    const own = [1, 2, 3].map((id) => makeUnit('melee', { id, level: id === 3 ? 2 : 1 }));
    const view = viewFor(withUnits(own, [makeUnit('ranged', { id: 7, infusion: 'fire' })]), 0);
    const info = fightInfo(0, [1, 2, 3], view, DEFAULT_RULES);
    expect(info).toMatchObject({ title: 'Your 3 Ember Dancers', note: 'levels 1 to 2' });
    expect(info?.lines[0]).toBe('Strong against Air, weak to Water');
    const enemy = fightInfo(1, [7], view, DEFAULT_RULES);
    expect(enemy?.title).toBe('Enemy Wind Slinger');
    expect(enemy?.lines[1]).toContain('Back line');
    expect(enemy?.lines[2]).toContain('with Embers');
    expect(fightInfo(1, [8], view, DEFAULT_RULES)).toBeNull();
  });

  it('fits into the corner, whoever it is', () => {
    for (const type of [...UNIT_TYPES, 'champion'] as const) {
      const units = Array.from({ length: 12 }, (_, id) =>
        makeUnit(type, { id, level: 3, infusion: type === 'champion' ? null : 'water' }),
      );
      const info = fightInfo(
        1,
        units.map(({ id }) => id),
        viewFor(withUnits([], units), 0),
        DEFAULT_RULES,
      );
      expect(info?.lines).toHaveLength(3);
      for (const line of info?.lines ?? []) expect(line.length, line).toBeLessThanOrEqual(46);
      expect((info?.title ?? '').length).toBeLessThanOrEqual(24);
    }
  });
});
