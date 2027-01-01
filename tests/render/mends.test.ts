import { expect, it } from 'vitest';
import { mendsIn, patientsIn } from '../../src/render/mends';
import { DEFAULT_RULES, step, viewFor } from '../../src/sim';
import { makeUnit, withUnits } from '../sim/helpers';

it('tells who healed whom, and by how much', () => {
  const healer = () => makeUnit('spiritHealer', { id: 3, progress: 20_000 });
  const state = withUnits(
    [healer(), makeUnit('melee', { id: 4, progress: 25_000, health: 130 })],
    [healer(), makeUnit('armored', { id: 5, progress: 25_000, health: 100 })],
  );
  const view = () => viewFor(state, 0);
  const before = patientsIn(view());
  step(state, []);
  expect(mendsIn(before, view(), DEFAULT_RULES)).toEqual([
    { player: 0, healer: 3, friend: 4, amount: 20 },
    { player: 1, healer: 3, friend: 5, amount: DEFAULT_RULES.units.spiritHealer.attack },
  ]);
  const after = patientsIn(view());
  step(state, []);
  expect(mendsIn(after, view(), DEFAULT_RULES)).toEqual([]);
});
