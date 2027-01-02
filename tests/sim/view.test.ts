import { expect, it } from 'vitest';
import { createSim, eachElement, viewFor } from '../../src/sim';
import { makeUnit } from './helpers';

it('shows only what everyone may know about the enemy', () => {
  const state = createSim(1);
  state.players[1].units = [makeUnit('ranged')];
  state.players[1].baseHealth = 123;
  const view = viewFor(state, 0);
  expect(view.enemy).toEqual({
    baseHealth: 123,
    baseEmbers: null,
    units: state.players[1].units,
    boughs: eachElement(() => 0),
    budsAtWork: [],
    atWork: { burningDrums: 0, highTide: 0, wallOfAncestors: 0 },
    wallAt: 0,
    lightning: null,
    champion: { growth: 0, powers: [], form: null },
    burning: [],
    spots: [],
    ritual: { stones: 0, dancing: false, coming: null },
    huts: [],
    lodges: [],
  });
  expect(view.own.resources).toEqual(state.players[0].resources);
  // Knowing your own future luck would be cheating too.
  expect(view.own).not.toHaveProperty('rng');
  const keys = ['choice', 'clock', 'countdown', 'enemy', 'own', 'player', 'result', 'tick'];
  expect(Object.keys(view).sort()).toEqual(keys);
});

it('shows the powers of the enemy champion, but not when it returns or what they are up to', () => {
  const state = createSim(1);
  const [, player] = state.players;
  const powers = [{ kind: 'order' as const, element: 'fire' as const }];
  Object.assign(player.champion, { growth: 1, powers });
  player.orders.push({ element: 'fire', ticksUntilReady: 50 });
  player.placing = { element: 'fire', spotsLeft: 2, ticksLeft: 90, nextLanding: 0 };
  player.spots.push({ element: 'fire', at: 5, landsAt: 9 });
  const { enemy } = viewFor(state, 0);
  expect(enemy.champion).toEqual({ growth: 1, powers, form: null });
  expect(enemy.spots).toEqual(player.spots);
  expect(enemy).not.toHaveProperty('orders');
  expect(enemy).not.toHaveProperty('placing');
  expect(enemy).not.toHaveProperty('gathered');
});

it('shows each player their own side', () => {
  const state = createSim(1);
  state.players[1].resources.fire = 77;
  expect(viewFor(state, 1).own.resources.fire).toBe(77);
});
