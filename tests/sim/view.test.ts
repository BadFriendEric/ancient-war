import { expect, it } from 'vitest';
import { createSim, viewFor } from '../../src/sim';
import { makeUnit } from './helpers';

it('shows only the units and base health of the enemy', () => {
  const state = createSim(1);
  state.players[1].units = [makeUnit('ranged')];
  state.players[1].baseHealth = 123;
  const view = viewFor(state, 0);
  expect(view.enemy).toEqual({
    baseHealth: 123,
    units: state.players[1].units,
    championLevels: null,
    abilities: [],
  });
  expect(view.own.resources).toEqual(state.players[0].resources);
  // Knowing your own future luck would be cheating too.
  expect(view.own).not.toHaveProperty('rng');
  const keys = ['choice', 'clock', 'enemy', 'own', 'player', 'result', 'tick'];
  expect(Object.keys(view).sort()).toEqual(keys);
});

it('shows enemy champion levels only while it is on the lane', () => {
  const state = createSim(1);
  const { champion } = state.players[1];
  champion.levels = { fighter: 2, commander: 1 };
  expect(viewFor(state, 0).enemy.championLevels).toBeNull();
  champion.ticksUntilReturn = null;
  expect(viewFor(state, 0).enemy.championLevels).toEqual({ fighter: 2, commander: 1 });
});

it('shows each player their own side', () => {
  const state = createSim(1);
  state.players[1].resources.food = 77;
  expect(viewFor(state, 1).own.resources.food).toBe(77);
});
