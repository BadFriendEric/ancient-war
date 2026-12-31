import { describe, expect, it } from 'vitest';
import { createSim, createGatherers, createStarted, freeIncome } from './helpers';
import {
  buildingStats,
  canApply,
  createSim as createWithCountdown,
  type Command,
  DEFAULT_RULES,
  eachElement,
  ELEMENTS,
  type Elements,
  incomePerSecond,
  type PlayerId,
  type SimState,
  step,
  TICK_RATE,
  UNIT_TYPES,
  viewFor,
  walkersTo,
  workersAt,
} from '../../src/sim';

const { startingAmount, startingGatherers, lodgePrice } = DEFAULT_RULES;
const { gatherInterval, gathererWalkTicks, freeIncomePercent } = DEFAULT_RULES;
const ONE_EACH = eachElement(() => 1);
const { cost: melee } = buildingStats('melee', { upgrades: [] }, DEFAULT_RULES);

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
  const { resources, gatherers, gatherersBought, buildings } = state.players[0];
  return structuredClone({
    resources,
    gatherers,
    gatherersBought,
    buildings,
  });
};

describe('income', () => {
  it('comes in of every element, and a gatherer adds to it', () => {
    const state = createStarted(1);
    const { resources } = state.players[0];
    expect(resources).toEqual(eachElement(() => startingAmount));
    // The first whole number of what comes in by itself.
    const intervals = 100 / freeIncomePercent;
    for (let i = 1; i < intervals * gatherInterval; i++) step(state, []);
    expect(resources).toEqual({
      ...eachElement(() => startingAmount),
      fire: startingAmount + intervals - 1,
    });
    step(state, []);
    expect(resources).toEqual({
      ...eachElement(() => startingAmount + 1),
      fire: startingAmount + intervals + 1,
    });
  });

  it('shown per second is what really comes in', () => {
    const state = createStarted(1);
    const [player] = state.players;
    const before = { ...player.resources };
    const perSecond = eachElement((element) => incomePerSecond(player, element, DEFAULT_RULES));
    expect(perSecond).toEqual({ fire: 2.5, water: 0.5, earth: 0.5, air: 0.5 });
    for (let i = 0; i < 10 * TICK_RATE; i++) step(state, []);
    for (const element of ELEMENTS) {
      expect(player.resources[element] - before[element]).toBe(10 * perSecond[element]);
    }
  });
});

describe('the first gatherer', () => {
  it('waits until it is sent to a site, and then starts at once', () => {
    const state = createSim(1);
    const [player] = state.players;
    expect(player.gatherers).toHaveLength(startingGatherers);
    expect(player.gatherers[0]).toMatchObject({ at: null, walking: null });
    for (let i = 0; i < 40; i++) step(state, []);
    // Only what comes in by itself.
    expect(player.resources).toEqual(eachElement(() => startingAmount + freeIncome(40)));
    expect(player.gatherers[0]?.experience).toEqual(eachElement(() => 0));

    for (const to of ELEMENTS) {
      expect(
        canApply(viewFor(state, 0), { type: 'moveGatherer', gatherer: 0, to }, DEFAULT_RULES),
      ).toBe(true);
    }
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'earth' }]);
    expect(player.gatherers[0]).toMatchObject({ at: 'earth', walking: null });
    expect(working(state).earth).toBe(1);
  });

  it('needs the usual time for every later walk', () => {
    const state = createSim(1);
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'earth' }]);
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'air' }]);
    expect(state.players[0].gatherers[0]?.walking?.ticksLeft).toBe(gathererWalkTicks - 1);
  });

  it('pays for the first lodge after 16 seconds, wherever it starts', () => {
    for (const to of ELEMENTS) {
      const state = createSim(1);
      send(state, [{ type: 'moveGatherer', gatherer: 0, to }]);
      while (state.players[0].resources[to] < lodgePrice) step(state, []);
      expect(state.clock).toBe(16 * TICK_RATE);
    }
  });
});

describe('the countdown', () => {
  const { countdownTicks } = DEFAULT_RULES;

  it('stops the match, and lasts equally long whatever players do', () => {
    const state = createWithCountdown(1);
    const [player] = state.players;
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'air' }]);
    while (state.countdown > 0) step(state, []);
    expect(state.tick).toBe(countdownTicks);
    expect(state.clock).toBe(0);
    expect(player.resources).toEqual(eachElement(() => startingAmount));
    expect(player.gatherers[0]?.experience).toEqual(eachElement(() => 0));
    step(state, []);
    expect(state.clock).toBe(1);
  });

  it('lets players change where they start, but nothing else', () => {
    const state = createWithCountdown(1);
    const [player] = state.players;
    player.resources = eachElement(() => 1000);
    for (const to of ['air', 'water', 'fire'] as const) {
      send(state, [{ type: 'moveGatherer', gatherer: 0, to }]);
      expect(player.gatherers[0]).toMatchObject({ at: to, walking: null });
    }
    const before = economy(state);
    send(state, [
      { type: 'buyGatherer' },
      { type: 'build', building: 'melee', slot: 0 },
      { type: 'moveGatherer', gatherer: 0, to: 'fire' },
    ]);
    expect(economy(state)).toEqual(before);
  });

  it('still lets players choose afterwards, at no cost', () => {
    const state = createWithCountdown(1);
    while (state.clock < 10) step(state, []);
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'earth' }]);
    expect(state.players[0].gatherers[0]).toMatchObject({ at: 'earth', walking: null });
  });
});

describe('buildings', () => {
  it('cost the same in their own element, except for the Stormcaller', () => {
    for (const type of UNIT_TYPES) {
      const { element, specialCost } = DEFAULT_RULES.units[type];
      const { cost } = buildingStats(type, { upgrades: [] }, DEFAULT_RULES);
      if (type === 'stormcaller') expect(cost).toEqual(specialCost);
      else expect(cost).toEqual({ ...eachElement(() => 0), [element]: lodgePrice });
    }
  });

  it.each(UNIT_TYPES)('charges the exact cost of a %s building, refunds half', (building) => {
    const { cost } = buildingStats(building, { upgrades: [] }, DEFAULT_RULES);
    const state = rich(cost);
    state.players[0].upgrades = ['stormcaller'];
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

describe('gatherers', () => {
  it('cost the same of every element, and more each time, whatever the upgrades', () => {
    const state = rich();
    const [player] = state.players;
    player.gatherers = createGatherers({ ...ONE_EACH, water: 0 });
    player.upgrades = ['building'];
    send(state, [{ type: 'buyGatherer' }, { type: 'buyGatherer' }]);
    const { gathererPrice: price, gathererPriceIncrease: increase } = DEFAULT_RULES;
    expect(player.resources).toEqual(eachElement(() => 1000 - 2 * price - increase));
    // Nobody else came, because the village is full.
    expect(player.gatherers).toHaveLength(5);
  });

  it('wait for you once they are called, and their first walk takes no time', () => {
    const state = rich();
    const [player] = state.players;
    send(state, [{ type: 'buyGatherer' }]);
    for (let i = 0; i < 40; i++) step(state, []);
    const newcomer = () => player.gatherers.find(({ id }) => id === 4);
    expect(newcomer()).toMatchObject({ at: null, walking: null, experience: eachElement(() => 0) });
    expect(working(state)).toEqual(ONE_EACH);
    send(state, [{ type: 'moveGatherer', gatherer: 4, to: 'air' }]);
    expect(newcomer()).toMatchObject({ at: 'air', walking: null });
    expect(working(state)).toEqual({ ...ONE_EACH, air: 2 });
  });

  it('each have their own ID, which they keep wherever they go', () => {
    const state = rich();
    const [player] = state.players;
    send(state, [
      { type: 'buyGatherer' },
      { type: 'moveGatherer', gatherer: 4, to: 'fire' },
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
    const free = 4 * freeIncome(state.clock);
    expect(total).toBe(4 * incomes + free - gathererWalkTicks / gatherInterval);
  });

  it('can turn around, which takes the full time again', () => {
    const state = rich();
    const [player] = state.players;
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'water' }]);
    for (let i = 0; i < gathererWalkTicks / 2; i++) step(state, []);
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'fire' }]);
    expect(player.gatherers.at(-1)).toMatchObject({
      id: 0,
      at: 'fire',
      walking: { from: 'fire', ticksLeft: gathererWalkTicks - 1 },
    });
    expect(walkersTo(player.gatherers, 'water')).toEqual([]);
  });

  it('stop walking during an Ascension', () => {
    const state = rich();
    while (state.clock < 399) step(state, []);
    send(state, [{ type: 'moveGatherer', gatherer: 0, to: 'water' }]);
    expect(state.choice?.phase).toBe('clash');
    const before = structuredClone(state.players[0].gatherers);
    expect(walkersTo(before, 'water')).toHaveLength(1);
    while (state.choice?.phase !== 'reveal') step(state, []);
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
      'a gatherer without enough of one element',
      { type: 'buyGatherer' },
      () => rich({ fire: DEFAULT_RULES.gathererPrice - 1 }),
    ],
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
      { type: 'buyGatherer' },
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

  it.each(UNIT_TYPES)('ignores a %s building if any one element is short', (building) => {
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
