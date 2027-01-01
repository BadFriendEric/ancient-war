import { describe, expect, it } from 'vitest';
import {
  type BuildingType,
  buildingStats,
  canApply,
  type Command,
  createGatherer,
  DEFAULT_RULES,
  eachElement,
  type Elements,
  recipe,
  type SimState,
  step,
  swapCost,
  viewFor,
} from '../../src/sim';
import { createSim, hut } from './helpers';

const SECOND = DEFAULT_RULES.ascensions.times[1] ?? 0;

/** A lodge of Ember Dancers in the first slot, and everything open. */
function start(paid: Partial<Elements> = { fire: 100 }): SimState {
  const state = createSim(1);
  state.clock = SECOND;
  const [own] = state.players;
  own.resources = eachElement(() => 1_000);
  own.buildings[0] = {
    type: 'melee',
    level: 1,
    infusion: null,
    paid: recipe(paid),
    ticksUntilDone: 10,
    sent: 0,
  };
  return state;
}

const swap = (building: BuildingType): Command => ({ type: 'swap', slot: 0, building });
const send = (state: SimState, command: Command) => {
  step(state, [{ tick: state.tick, player: 0, command }]);
};

describe('swapping', () => {
  it('counts everything that was paid, first for the same elements', () => {
    const cost = (paid: Partial<Elements>, to: BuildingType) =>
      swapCost({ ...hut('watchfire'), paid: recipe(paid) }, to, DEFAULT_RULES);
    expect(cost({ fire: 100 }, 'ashHound')).toEqual(recipe({}));
    expect(cost({ fire: 100 }, 'armored')).toEqual(recipe({}));
    // 120 Earth and 80 Fire: the Fire is paid, and the other 20 count as Earth.
    expect(cost({ fire: 100 }, 'ramBearer')).toEqual(recipe({ earth: 100 }));
    // Neither element was paid, so what counts is shared between them: 60 and 40.
    expect(cost({ air: 100 }, 'ramBearer')).toEqual(recipe({ earth: 60, fire: 40 }));
    expect(cost({ fire: 200, water: 300 }, 'ramBearer')).toEqual(recipe({}));
  });

  it('replaces a building, which then needs its whole time and counts as paid in full', () => {
    const state = start();
    const { cost, interval } = buildingStats('ramBearer', DEFAULT_RULES);
    send(state, swap('ramBearer'));
    const [own] = state.players;
    // This tick already counted.
    expect(own.buildings[0]).toMatchObject({
      ...{ type: 'ramBearer', level: 1, paid: cost, ticksUntilDone: interval - 1 },
    });
    expect(own.resources.earth).toBe(900);
    // Usually ready at once.
    send(state, swap('sleepingGiant'));
    const giant = own.buildings[0];
    expect(giant?.type).toBe('sleepingGiant');
    expect(giant?.ticksUntilDone).toBeGreaterThan(1_000);
  });

  it('gives nothing back for a building that was worth more', () => {
    const state = start({ fire: 200, water: 300 });
    const before = { ...state.players[0].resources };
    send(state, swap('watchfire'));
    const { resources, buildings } = state.players[0];
    for (const element of ['fire', 'water', 'earth', 'air'] as const) {
      expect(resources[element] - before[element]).toBeLessThanOrEqual(1);
    }
    expect(buildings[0]?.paid).toEqual(recipe({ fire: 100 }));
  });

  it('keeps whoever helps there, unless nobody can help in the new one', () => {
    const state = start();
    const [own] = state.players;
    own.gatherers = [
      {
        ...createGatherer(0, 'fire'),
        fortifying: { slot: 0, walkTicksLeft: 0, arrived: true },
      },
    ];
    send(state, swap('ranged'));
    const { interval } = buildingStats('ranged', DEFAULT_RULES, true);
    expect(own.gatherers[0]?.fortifying).not.toBeNull();
    expect(own.buildings[0]?.ticksUntilDone).toBe(interval - 1);
    send(state, swap('skySling'));
    expect(own.gatherers[0]).toMatchObject({ at: 'fire', fortifying: null });
    expect(own.gatherers[0]?.walking).not.toBeNull();
  });

  it('is not possible for the same type, an empty plot, or what is not open or affordable', () => {
    const state = start();
    const possible = (command: Command) => canApply(viewFor(state, 0), command, DEFAULT_RULES);
    expect(possible(swap('ramBearer'))).toBe(true);
    expect(possible(swap('melee'))).toBe(false);
    expect(possible({ type: 'swap', slot: 1, building: 'ranged' })).toBe(false);
    expect(possible(swap('stormcaller'))).toBe(false);
    state.players[0].resources = eachElement(() => 0);
    expect(possible(swap('ramBearer'))).toBe(false);
    expect(possible(swap('ranged'))).toBe(true);
    state.clock = SECOND - 1;
    expect(possible(swap('ramBearer'))).toBe(false);
  });
});
