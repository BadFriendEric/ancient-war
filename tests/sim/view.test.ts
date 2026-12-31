import { expect, it } from 'vitest';
import { createSim, viewFor } from '../../src/sim';
import { makeUnit } from './helpers';

it('shows only what everyone may know about the enemy', () => {
  const state = createSim(1);
  state.players[1].units = [makeUnit('ranged')];
  state.players[1].baseHealth = 123;
  const view = viewFor(state, 0);
  expect(view.enemy).toEqual({
    baseHealth: 123,
    units: state.players[1].units,
    evolutions: [],
    champion: { growth: 0, passives: [], risenAt: null },
    abilities: [],
  });
  expect(view.own.resources).toEqual(state.players[0].resources);
  // Knowing your own future luck would be cheating too.
  expect(view.own).not.toHaveProperty('rng');
  const keys = ['choice', 'clock', 'countdown', 'enemy', 'own', 'player', 'result', 'tick'];
  expect(Object.keys(view).sort()).toEqual(keys);
});

it('shows the powers of the enemy champion, but not when it returns', () => {
  const state = createSim(1);
  const { champion } = state.players[1];
  Object.assign(champion, { growth: 1, passives: ['might'] });
  champion.abilities.push({ type: 'rally', ticksUntilReady: 50, lastUsed: 3 });
  const { enemy } = viewFor(state, 0);
  expect(enemy.champion).toEqual({ growth: 1, passives: ['might'], risenAt: null });
  // The cooldown can be worked out from this, but the button is not theirs.
  expect(enemy.abilities).toEqual([{ type: 'rally', lastUsed: 3 }]);
});

it('shows each player their own side', () => {
  const state = createSim(1);
  state.players[1].resources.fire = 77;
  expect(viewFor(state, 1).own.resources.fire).toBe(77);
});
