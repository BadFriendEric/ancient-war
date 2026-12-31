import { describe, expect, it } from 'vitest';
import {
  type Command,
  createSim,
  DEFAULT_RULES,
  type PlayerId,
  type SimState,
  step,
  UNIT_TYPES,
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
  it.each(UNIT_TYPES)('charges the exact cost of a %s building and refunds half', (unit) => {
    const { food, iron } = units[unit].buildingCost;
    const state = rich(food, iron);
    send(state, [{ type: 'build', unit }]);
    expect(state.players[0].resources).toEqual({ food: 0, iron: 0 });
    expect(state.players[0].buildings[0]?.unit).toBe(unit);

    send(state, [{ type: 'sell', slot: 0 }]);
    expect(state.players[0].resources).toEqual({
      food: Math.floor(food / 2),
      iron: Math.floor(iron / 2),
    });
    expect(state.players[0].buildings[0]).toBeNull();
  });

  it('keeps other slots in place after a sale, and reuses the gap', () => {
    const state = rich();
    send(state, [
      { type: 'build', unit: 'melee' },
      { type: 'build', unit: 'ranged' },
      { type: 'sell', slot: 0 },
      { type: 'build', unit: 'armored' },
    ]);
    const built = state.players[0].buildings.map((building) => building?.unit);
    expect(built.slice(0, 3)).toEqual(['armored', 'ranged', undefined]);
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
    ['a building without enough food', { type: 'build', unit: 'melee' }, () => rich(99, 1000)],
    ['a building without enough iron', { type: 'build', unit: 'armored' }, () => rich(1000, 99)],
    ['a harvester without enough food', { type: 'buyHarvester', resource: 'food' }, () => rich(39)],
    [
      'an upgrade without enough iron',
      { type: 'upgradeChampion', path: 'fighter' },
      () => rich(1000, 0),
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

  it('ignores a building when every slot is full', () => {
    const state = rich(10_000);
    const build: Command = { type: 'build', unit: 'melee' };
    send(state, Array<Command>(DEFAULT_RULES.buildingSlots + 1).fill(build));
    const spent = DEFAULT_RULES.buildingSlots * units.melee.buildingCost.food;
    expect(state.players[0].resources.food).toBe(10_000 - spent);
  });

  it('cannot spend the same resources twice in one tick', () => {
    const state = rich(units.melee.buildingCost.food);
    send(state, [
      { type: 'build', unit: 'melee' },
      { type: 'build', unit: 'melee' },
    ]);
    expect(state.players[0].resources.food).toBe(0);
    expect(state.players[0].buildings.filter((building) => building !== null)).toHaveLength(1);
  });
});
