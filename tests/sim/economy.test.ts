import { describe, expect, it } from 'vitest';
import {
  BUILDING_TYPES,
  buildingStats,
  type Command,
  createSim,
  DEFAULT_RULES,
  type PlayerId,
  type SimState,
  step,
  viewFor,
} from '../../src/sim';

const { startingResources, startingHarvesters, harvestInterval, units } = DEFAULT_RULES;

function send(state: SimState, commands: Command[], player: PlayerId = 0): void {
  step(
    state,
    commands.map((command) => ({ tick: state.tick, player, command })),
  );
}

function rich(food = 1000, iron = 1000): SimState {
  const state = createSim(1);
  state.players[0].resources = { food, iron };
  return state;
}

/** Everything a command could change. */
const economy = (state: SimState) => {
  const { resources, harvesters, harvestersBought, buildings, champion } = state.players[0];
  return structuredClone({
    resources,
    harvesters,
    harvestersBought,
    buildings,
    levels: champion.levels,
  });
};

describe('income', () => {
  it('adds one per harvester every interval', () => {
    const state = createSim(1);
    const { resources } = state.players[0];
    for (let i = 1; i < harvestInterval; i++) step(state, []);
    expect(resources).toEqual(startingResources);
    step(state, []);
    expect(resources).toEqual({
      food: startingResources.food + startingHarvesters.food,
      iron: startingResources.iron + startingHarvesters.iron,
    });
  });
});

describe('buildings', () => {
  it.each(BUILDING_TYPES)('charges the exact cost of a %s building, refunds half', (building) => {
    const { food, iron } = buildingStats(building, DEFAULT_RULES).cost;
    const state = rich(food, iron);
    send(state, [{ type: 'build', building, slot: 0 }]);
    expect(state.players[0].resources).toEqual({ food: 0, iron: 0 });
    expect(state.players[0].buildings[0]?.type).toBe(building);

    send(state, [{ type: 'sell', slot: 0 }]);
    expect(state.players[0].resources).toEqual({
      food: Math.floor(food / 2),
      iron: Math.floor(iron / 2),
    });
    expect(state.players[0].buildings[0]).toBeNull();
  });

  it('go on the chosen slot, which can be reused after a sale', () => {
    const state = rich();
    send(state, [
      { type: 'build', building: 'melee', slot: 2 },
      { type: 'build', building: 'ranged', slot: 0 },
      { type: 'sell', slot: 2 },
      { type: 'build', building: 'armored', slot: 2 },
    ]);
    const built = state.players[0].buildings.map((building) => building?.type);
    expect(built.slice(0, 3)).toEqual(['ranged', undefined, 'armored']);
  });
});

describe('Favor', () => {
  const { trickleInterval, shrineInterval } = DEFAULT_RULES.favor;

  it('trickles in for everyone', () => {
    const state = createSim(1);
    for (let i = 1; i < trickleInterval; i++) step(state, []);
    expect(state.players.map(({ favor }) => favor)).toEqual([0, 0]);
    step(state, []);
    expect(state.players.map(({ favor }) => favor)).toEqual([1, 1]);
  });

  it('comes faster with shrines', () => {
    const state = rich();
    send(state, [
      { type: 'build', building: 'shrine', slot: 0 },
      { type: 'build', building: 'shrine', slot: 1 },
    ]);
    const gained = () => (state.players[0].favor - state.players[1].favor) / 2;
    while (state.clock < shrineInterval) step(state, []);
    expect(gained()).toBe(0);
    step(state, []);
    expect(gained()).toBe(1);
    while (state.clock <= 5 * shrineInterval) step(state, []);
    expect(gained()).toBe(5);
    expect(state.players[0].units).toEqual([]);
  });

  it('stops while players choose an ability', () => {
    const state = rich();
    send(state, [{ type: 'build', building: 'shrine', slot: 0 }]);
    while (state.choice === null) step(state, []);
    const before = structuredClone(state.players[0]);
    while (state.choice.phase === 'choosing') step(state, []);
    expect(state.players[0].favor).toBe(before.favor);
    expect(state.players[0].buildings).toEqual(before.buildings);
  });

  it('is hidden from the enemy, and so are shrines', () => {
    const state = rich();
    send(state, [{ type: 'build', building: 'shrine', slot: 0 }]);
    state.players[0].favor = 7;
    expect(viewFor(state, 0).own.favor).toBe(7);
    const { enemy } = viewFor(state, 1);
    expect(enemy).not.toHaveProperty('favor');
    expect(enemy).not.toHaveProperty('buildings');
  });
});

describe('harvesters', () => {
  it('cost more each time', () => {
    const state = rich();
    send(state, [
      { type: 'buyHarvester', resource: 'food' },
      { type: 'buyHarvester', resource: 'iron' },
    ]);
    const { harvesterPrice: price, harvesterPriceIncrease: increase } = DEFAULT_RULES;
    expect(state.players[0].resources.food).toBe(1000 - price - (price + increase));
    expect(state.players[0].harvesters).toEqual({
      food: startingHarvesters.food + 1,
      iron: startingHarvesters.iron + 1,
    });
  });

  it('move between resources for free', () => {
    const state = rich();
    send(state, [{ type: 'moveHarvester', to: 'iron' }]);
    expect(state.players[0].resources).toEqual({ food: 1000, iron: 1000 });
    expect(state.players[0].harvesters).toEqual({
      food: startingHarvesters.food - 1,
      iron: startingHarvesters.iron + 1,
    });
  });
});

describe('impossible commands', () => {
  it.each<[string, Command, () => SimState]>([
    [
      'a building without enough food',
      { type: 'build', building: 'melee', slot: 0 },
      () => rich(99, 1000),
    ],
    [
      'a building without enough iron',
      { type: 'build', building: 'armored', slot: 0 },
      () => rich(1000, 99),
    ],
    ['a harvester without enough food', { type: 'buyHarvester', resource: 'food' }, () => rich(39)],
    [
      'an upgrade without enough Favor',
      { type: 'upgradeChampion', path: 'fighter' },
      () => rich(1000, 1000),
    ],
    [
      'a building on a slot that does not exist',
      { type: 'build', building: 'melee', slot: DEFAULT_RULES.buildingSlots },
      () => rich(),
    ],
    ['selling an empty slot', { type: 'sell', slot: 0 }, () => rich()],
    ['selling a slot that does not exist', { type: 'sell', slot: 99 }, () => rich()],
    [
      'moving a harvester that is not there',
      { type: 'moveHarvester', to: 'food' },
      () => {
        const state = rich();
        state.players[0].harvesters = { food: 4, iron: 0 };
        return state;
      },
    ],
  ])('ignores %s', (_, command, setup) => {
    const state = setup();
    const before = economy(state);
    send(state, [command]);
    expect(economy(state)).toEqual(before);
  });

  it('ignores a building on a slot that is taken', () => {
    const state = rich();
    send(state, [
      { type: 'build', building: 'melee', slot: 0 },
      { type: 'build', building: 'ranged', slot: 0 },
    ]);
    expect(state.players[0].resources.food).toBe(1000 - units.melee.buildingCost.food);
    expect(state.players[0].buildings[0]?.type).toBe('melee');
  });

  it('cannot spend the same resources twice in one tick', () => {
    const state = rich(units.melee.buildingCost.food);
    send(state, [
      { type: 'build', building: 'melee', slot: 0 },
      { type: 'build', building: 'melee', slot: 1 },
    ]);
    expect(state.players[0].resources.food).toBe(0);
    expect(state.players[0].buildings.filter((building) => building !== null)).toHaveLength(1);
  });
});
