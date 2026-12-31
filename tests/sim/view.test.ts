import { expect, it } from 'vitest';
import { createSim, viewFor } from '../../src/sim';
import { makeUnit } from './helpers';

it('shows only the units and base health of the enemy', () => {
  const state = createSim(1);
  state.players[1].units = [makeUnit('ranged')];
  state.players[1].baseHealth = 123;
  const view = viewFor(state, 0);
  expect(view.enemy).toEqual({ baseHealth: 123, units: state.players[1].units });
  expect(view.own.resources).toEqual(state.players[0].resources);
  // Knowing your own future luck would be cheating too.
  expect(view.own).not.toHaveProperty('rng');
  expect(Object.keys(view).sort()).toEqual(['enemy', 'own', 'player', 'result', 'tick']);
});

it('shows each player their own side', () => {
  const state = createSim(1);
  state.players[1].resources.food = 77;
  expect(viewFor(state, 1).own.resources.food).toBe(77);
});
