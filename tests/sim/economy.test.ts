import { describe, expect, it } from 'vitest';
import {
  BUILDING_TYPES,
  buildingStats,
  type Command,
  createGatherers,
  createSim,
  DEFAULT_RULES,
  eachElement,
  ELEMENTS,
  type Elements,
  type PlayerId,
  type SimState,
  step,
  viewFor,
  walkersTo,
  workersAt,
} from '../../src/sim';

const { startingResources, startingGatherers, gatherInterval, gathererWalkTicks } = DEFAULT_RULES;
const ONE_EACH = eachElement(() => 1);
const melee = DEFAULT_RULES.units.melee.buildingCost;

function send(state: SimState, commands: Command[], player: PlayerId = 0): void {
  step(
    state,
    commands.map((command) => ({ tick: state.tick, player, command })),
  );
}

/** Plenty of everything, and one gatherer at each site: 0 at Fire, 1 at Water, and so on. */
function rich(resources: Partial<Elements> = {}): SimState {
  const state = createSim(1);
  state.players[0].gatherers = createGatherers(ONE_EACH);
  state.players[0].resources = { ...eachElement(() => 1000), ...resources };
  return state;
}

/** How many gatherers work on each element. */
const working = (state: SimState) =>
  eachElement((element) => workersAt(state.players[0].gatherers, element).length);

/** Everything a command could change. */
const economy = (state: SimState) => {
  const { resources, gatherers, gatherersBought, buildings, champion } = state.players[0];
  return structuredClone({
    resources,
    gatherers,
    gatherersBought,
    buildings,
    levels: champion.levels,
  });
};

describe('income', () => {
  it('adds one per gatherer every interval', () => {
    const state = createSim(1);
    const { resources } = state.players[0];
    for (let i = 1; i < gatherInterval; i++) step(state, []);
    expect(resources).toEqual(startingResources);
    step(state, []);
    expect(resources).toEqual(
      eachElement((element) => startingResources[element] + startingGatherers[element]),
    );
  });
});

describe('buildings', () => {
  it.each(BUILDING_TYPES)('charges the exact cost of a %s building, refunds half', (building) => {
    const { cost } = buildingStats(building, { upgrades: [] }, DEFAULT_RULES);
    const state = rich(cost);
    send(state, [{ type: 'build', building, slot: 0 }]);
    expect(state.players[0].resources).toEqual(eachElement(() => 0));
    expect(state.players[0].buildings[0]?.type).toBe(building);

    send(state, [{ type: 'sell', slot: 0 }]);
    expect(state.players[0].resources).toEqual(
      eachElement((element) => Math.floor(cost[element] / 2)),
    );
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

describe('gatherers', () => {
  it('are paid for with their own element, and cost more each time', () => {
    const state = rich();
    state.players[0].gatherers = createGatherers(startingGatherers);
    send(state, [
      { type: 'buyGatherer', element: 'fire' },
      { type: 'buyGatherer', element: 'air' },
    ]);
    const { gathererPrice: price, gathererPriceIncrease: increase } = DEFAULT_RULES;
    expect(state.players[0].resources).toEqual({
      ...eachElement(() => 1000),
      fire: 1000 - price,
      air: 1000 - price - increase,
    });
    expect(working(state)).toEqual({
      ...startingGatherers,
      fire: startingGatherers.fire + 1,
      air: startingGatherers.air + 1,
    });
  });

  it('each have their own ID, which they keep wherever they go', () => {
    const state = rich();
    const [player] = state.players;
    send(state, [
      { type: 'buyGatherer', element: 'fire' },
      { type: 'moveGatherer', gatherer: 0, to: 'air' },
    ]);
    expect(player.gatherers.map(({ id }) => id).sort()).toEqual([0, 1, 2, 3, 4]);
    expect(player.gatherers.find(({ id }) => id === 0)).toMatchObject({
      id: 0,
      at: 'air',
      walking: { from: 'fire', ticksLeft: gathererWalkTicks - 1 },
    });
    expect(workersAt(player.gatherers, 'fire').map(({ id }) => id)).toEqual([4]);
    while (walkersTo(player.gatherers, 'air').length > 0) step(state, []);
    // The one who has been there longest comes first.
    expect(workersAt(player.gatherers, 'air').map(({ id }) => id)).toEqual([3, 0]);
  });

  it('move for free, and bring in nothing until they have walked the full time', () => {
    const state = rich();
    const [player] = state.players;
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'water' }]);
    expect(player.resources).toEqual(eachElement(() => 1000));
    expect(working(state)).toEqual({ ...ONE_EACH, fire: 0 });

    while (state.clock < gathererWalkTicks) {
      expect(walkersTo(player.gatherers, 'water')).toHaveLength(1);
      step(state, []);
    }
    expect(working(state).water).toBe(1);
    step(state, []);
    expect(walkersTo(player.gatherers, 'water')).toEqual([]);
    expect(working(state).water).toBe(2);
    // Exactly the income of the walking time is lost.
    const incomes = Math.floor(state.clock / gatherInterval);
    const total = ELEMENTS.reduce((sum, element) => sum + player.resources[element] - 1000, 0);
    expect(total).toBe(4 * incomes - gathererWalkTicks / gatherInterval);
  });

  it('can turn around, which takes the full time again', () => {
    const state = rich();
    const [player] = state.players;
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'water' }]);
    for (let i = 0; i < 50; i++) step(state, []);
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'fire' }]);
    expect(player.gatherers.at(-1)).toMatchObject({
      id: 0,
      at: 'fire',
      walking: { from: 'fire', ticksLeft: gathererWalkTicks - 1 },
    });
    expect(walkersTo(player.gatherers, 'water')).toEqual([]);
  });

  it('stop walking while players choose an ability', () => {
    const state = rich();
    while (state.clock < 399) step(state, []);
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'water' }]);
    expect(state.choice?.phase).toBe('choosing');
    const before = structuredClone(state.players[0].gatherers);
    expect(walkersTo(before, 'water')).toHaveLength(1);
    while (state.choice?.phase === 'choosing') step(state, []);
    expect(state.players[0].gatherers).toEqual(before);
  });

  it('are hidden from the enemy, like their elements', () => {
    const { enemy } = viewFor(rich(), 1);
    for (const secret of ['resources', 'gatherers', 'gatherersBought']) {
      expect(enemy).not.toHaveProperty(secret);
    }
  });
});

describe('impossible commands', () => {
  it.each<[string, Command, () => SimState]>([
    [
      'a gatherer without enough of its element',
      { type: 'buyGatherer', element: 'fire' },
      () => rich({ fire: DEFAULT_RULES.gathererPrice - 1 }),
    ],
    ['an upgrade without enough Favor', { type: 'upgradeChampion', path: 'fighter' }, () => rich()],
    [
      'a building on a slot that does not exist',
      { type: 'build', building: 'melee', slot: DEFAULT_RULES.buildingSlots },
      () => rich(),
    ],
    ['selling an empty slot', { type: 'sell', slot: 0 }, () => rich()],
    ['selling a slot that does not exist', { type: 'sell', slot: 99 }, () => rich()],
    [
      'moving a gatherer that does not exist',
      { type: 'moveGatherer', gatherer: 99, to: 'water' },
      () => rich(),
    ],
    [
      'more gatherers than a village has room for',
      { type: 'buyGatherer', element: 'fire' },
      () => {
        const state = rich();
        state.players[0].gatherers = createGatherers({ ...ONE_EACH, fire: 2 });
        return state;
      },
    ],
    [
      'moving a gatherer to where it already is',
      { type: 'moveGatherer', gatherer: 0, to: 'fire' },
      () => rich(),
    ],
  ])('ignores %s', (_, command, setup) => {
    const state = setup();
    const before = economy(state);
    send(state, [command]);
    expect(economy(state)).toEqual(before);
  });

  it.each(BUILDING_TYPES)('ignores a %s building if any one element is short', (building) => {
    const { cost } = buildingStats(building, { upgrades: [] }, DEFAULT_RULES);
    for (const element of ELEMENTS.filter((used) => cost[used] > 0)) {
      const state = rich({ [element]: cost[element] - 1 });
      const before = economy(state);
      send(state, [{ type: 'build', building, slot: 0 }]);
      expect(economy(state), element).toEqual(before);
    }
  });

  it('ignores a building on a slot that is taken', () => {
    const state = rich();
    send(state, [
      { type: 'build', building: 'melee', slot: 0 },
      { type: 'build', building: 'ranged', slot: 0 },
    ]);
    expect(state.players[0].resources.fire).toBe(1000 - melee.fire);
    expect(state.players[0].buildings[0]?.type).toBe('melee');
  });

  it('cannot spend the same resources twice in one tick', () => {
    const state = rich(melee);
    send(state, [
      { type: 'build', building: 'melee', slot: 0 },
      { type: 'build', building: 'melee', slot: 1 },
    ]);
    expect(state.players[0].resources.fire).toBe(0);
    expect(state.players[0].buildings.filter((building) => building !== null)).toHaveLength(1);
  });
});
