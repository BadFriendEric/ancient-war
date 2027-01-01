import { describe, expect, it } from 'vitest';
import {
  buildingStats,
  canApply,
  type Command,
  createGatherer,
  DEFAULT_RULES,
  eachElement,
  type ElementType,
  type Gatherer,
  gatherPercent,
  isReady,
  offeredUpgrades,
  recipe,
  type SimState,
  step,
  TICK_RATE,
  unitStats,
  type UpgradeId,
  viewFor,
  walkTicks,
} from '../../src/sim';
import { createSim, freeIncome, makeUnit, stepWithoutGifts } from './helpers';

const { gathererWalkTicks, evolving } = DEFAULT_RULES;

const learned = (id: number, at: ElementType, elements: ElementType[]): Gatherer => ({
  ...createGatherer(id, at),
  learned: elements,
});

function village(gatherers: Gatherer[], upgrades: UpgradeId[] = []): SimState {
  const state = createSim(1);
  Object.assign(state.players[0], { gatherers, upgrades });
  return state;
}

function send(state: SimState, command: Command): void {
  step(state, [{ tick: state.tick, player: 0, command }]);
}

function run(state: SimState, ticks: number): void {
  const end = state.clock + ticks;
  while (state.clock < end) stepWithoutGifts(state);
}

const evolve = (gatherer: number, upgrade: UpgradeId): Command => ({
  type: 'evolve',
  gatherer,
  upgrade,
});

const find = (state: SimState, id: number) =>
  state.players[0].gatherers.find((gatherer) => gatherer.id === id);

const possible = (state: SimState, command: Command) =>
  canApply(viewFor(state, 0), command, DEFAULT_RULES);

const alone = { upgrades: [], gatherers: [] };

describe('the upgrades on offer', () => {
  it('are one for the economy and one for the army, from the element that was learned', () => {
    expect(offeredUpgrades(learned(0, 'fire', ['fire']), alone)).toEqual(['gathering', 'damage']);
    expect(offeredUpgrades(learned(0, 'air', ['air']), alone)).toEqual(['walking', 'marching']);
    expect(offeredUpgrades(createGatherer(0, 'fire'), alone)).toEqual([]);
  });

  it('are those of the site, or else of the element learned last', () => {
    const elements: ElementType[] = ['earth', 'water'];
    expect(offeredUpgrades(learned(0, 'earth', elements), alone)).toEqual(['building', 'health']);
    expect(offeredUpgrades(learned(0, 'fire', elements), alone)).toEqual(['learning', 'healing']);
  });

  it('are the mixed ones for Fire and Air, until both are taken', () => {
    const both = learned(0, 'air', ['fire', 'air']);
    expect(offeredUpgrades(both, alone)).toEqual(['twofold', 'stormcaller']);
    expect(offeredUpgrades(both, { ...alone, upgrades: ['twofold'] })).toHaveLength(2);
    expect(offeredUpgrades(both, { ...alone, upgrades: ['twofold', 'stormcaller'] })).toEqual([
      'walking',
      'marching',
    ]);
  });

  it('can each be taken once, and a gatherer with nothing left is not ready', () => {
    const state = village([learned(0, 'fire', ['fire'])], ['damage']);
    expect(possible(state, evolve(0, 'damage'))).toBe(false);
    expect(possible(state, evolve(0, 'gathering'))).toBe(true);
    expect(possible(state, evolve(0, 'health'))).toBe(false);
    state.players[0].upgrades.push('gathering');
    const [gatherer] = state.players[0].gatherers;
    expect(gatherer && isReady(gatherer, state.players[0])).toBe(false);
  });
});

describe('evolving', () => {
  it('takes the walk and the time in the lodge, and then the walk back', () => {
    const state = village([learned(0, 'fire', ['fire'])]);
    const [player] = state.players;
    send(state, evolve(0, 'damage'));
    const { fire } = player.resources;
    run(state, gathererWalkTicks + evolving.lodgeTicks - 1);
    expect(player.upgrades).toEqual([]);
    run(state, 1);
    expect(player.upgrades).toEqual(['damage']);
    expect(find(state, 0)).toMatchObject({ at: 'fire', evolving: null, evolved: 'damage' });
    expect(find(state, 0)?.walking?.from).toBe('lodge');
    // Only what comes in by itself.
    expect(player.resources.fire).toBe(fire + freeIncome(state.clock));
    run(state, gathererWalkTicks + 1);
    expect(find(state, 0)?.walking).toBeNull();
    run(state, TICK_RATE);
    expect(player.resources.fire).toBeGreaterThan(fire);
  });

  it('keeps the lodge busy from the moment of the choice, and happens once each', () => {
    const state = village([learned(0, 'fire', ['fire']), learned(1, 'air', ['air'])]);
    send(state, evolve(0, 'damage'));
    expect(possible(state, evolve(1, 'marching'))).toBe(false);
    run(state, gathererWalkTicks + evolving.lodgeTicks);
    expect(possible(state, evolve(1, 'marching'))).toBe(true);
    expect(possible(state, evolve(0, 'gathering'))).toBe(false);
  });

  it('cannot be cancelled, but the gatherer can be told where to go afterwards', () => {
    const state = village([learned(0, 'fire', ['fire'])]);
    send(state, evolve(0, 'damage'));
    send(state, { type: 'moveGatherer', gatherer: 0, to: 'air' });
    expect(find(state, 0)).toMatchObject({ at: 'air', walking: null });
    expect(find(state, 0)?.evolving?.upgrade).toBe('damage');
    run(state, 2 * gathererWalkTicks + evolving.lodgeTicks + 1);
    expect(find(state, 0)).toMatchObject({ at: 'air', walking: null, evolved: 'damage' });
  });

  it('stops during an Ascension', () => {
    const state = village([learned(0, 'fire', ['fire'])]);
    run(state, 398);
    send(state, evolve(0, 'damage'));
    step(state, []);
    expect(state.choice).not.toBeNull();
    const before = structuredClone(find(state, 0));
    for (let i = 0; i < 20; i++) step(state, []);
    expect(find(state, 0)).toEqual(before);
  });

  it('only tells the enemy what the gatherer had learned, and only once it is done', () => {
    const state = village([learned(0, 'water', ['water', 'fire'])]);
    send(state, evolve(0, 'healing'));
    run(state, gathererWalkTicks + evolving.lodgeTicks - 1);
    expect(viewFor(state, 1).enemy.evolutions).toEqual([]);
    run(state, 1);
    const { enemy } = viewFor(state, 1);
    expect(enemy.evolutions).toEqual([['water', 'fire']]);
    const keys = ['baseHealth', 'champion', 'evolutions', 'huts', 'spots', 'units'];
    expect(Object.keys(enemy).sort()).toEqual(keys);
  });
});

describe('upgrades', () => {
  it('let one gatherer collect Fire and Air both at once, at either site', () => {
    const { experience } = createGatherer(0, 'fire');
    const both = {
      ...learned(0, 'fire', ['fire', 'air']),
      experience: { ...experience, fire: 10_000, air: 10_000 },
      evolved: 'twofold' as const,
    };
    const state = village([both], ['twofold']);
    const [player] = state.players;
    const before = { ...player.resources };
    const gathered = (10 * TICK_RATE) / DEFAULT_RULES.gatherInterval;
    run(state, 10 * TICK_RATE);
    const free = eachElement((element) => before[element] + freeIncome(10 * TICK_RATE));
    expect(player.resources).toEqual({
      ...free,
      fire: free.fire + gathered * 1.2,
      air: free.air + gathered * 1.2,
    });
    expect(gatherPercent({ ...both, at: 'water' }, DEFAULT_RULES, 'fire')).toBe(0);
    expect(gatherPercent(both, DEFAULT_RULES, 'water')).toBe(0);
  });

  it('unlock the Stormcaller', () => {
    const state = village([]);
    const [player] = state.players;
    player.resources = recipe({ ...DEFAULT_RULES.units.stormcaller.specialCost });
    const build: Command = { type: 'build', building: 'stormcaller', slot: 0 };
    expect(possible(state, build)).toBe(false);
    player.upgrades.push('stormcaller');
    expect(possible(state, build)).toBe(true);
  });

  it('let the gatherer who learned Fire collect twice as much of it, and only that one', () => {
    const evolved = { ...learned(0, 'fire', ['fire']), evolved: 'gathering' as const };
    expect(gatherPercent(evolved, DEFAULT_RULES, 'fire')).toBe(240);
    expect(gatherPercent({ ...evolved, at: 'air' }, DEFAULT_RULES, 'air')).toBe(100);
    expect(gatherPercent(learned(1, 'fire', ['fire']), DEFAULT_RULES, 'fire')).toBe(120);
  });

  it('teach the other gatherers faster', () => {
    const teacher = { ...learned(0, 'air', ['water']), evolved: 'learning' as const };
    const state = village([teacher, createGatherer(1, 'air')], ['learning']);
    run(state, 10 * TICK_RATE);
    expect(find(state, 0)?.experience.air).toBe(1000);
    expect(find(state, 1)?.experience.air).toBe(1500);
  });

  it('make buildings cheaper, without a profit when selling', () => {
    const state = village([], ['building']);
    const [player] = state.players;
    const { cost } = buildingStats('melee', player, DEFAULT_RULES);
    expect(cost).toEqual(recipe({ fire: 85 }));
    player.resources = { ...cost };
    send(state, { type: 'build', building: 'melee', slot: 0 });
    expect(player.resources).toEqual(recipe({}));
    send(state, { type: 'sell', slot: 0 });
    expect(player.resources).toEqual(recipe({ fire: 42 }));
  });

  it('let gatherers arrive at once, even those already walking', () => {
    const state = village([createGatherer(0, 'fire'), learned(1, 'air', ['air'])]);
    expect(walkTicks(state.players[0], DEFAULT_RULES)).toBe(gathererWalkTicks);
    send(state, { type: 'moveGatherer', gatherer: 0, to: 'water' });
    state.players[0].upgrades.push('walking');
    step(state, []);
    expect(find(state, 0)?.walking).toBeNull();
    send(state, { type: 'moveGatherer', gatherer: 0, to: 'fire' });
    expect(find(state, 0)).toMatchObject({ at: 'fire', walking: null });
  });

  it('give units more health at once, and they keep their share of it', () => {
    const state = village([learned(0, 'earth', ['earth'])]);
    const [player] = state.players;
    const { health } = DEFAULT_RULES.units.melee;
    const champion = makeUnit('champion', { id: 9 });
    player.units = [makeUnit('melee', { health: health / 2 }), champion];
    player.champion.ticksUntilReturn = null;
    send(state, evolve(0, 'health'));
    const state2 = find(state, 0);
    if (state2?.evolving) Object.assign(state2.evolving, { walkTicksLeft: 0, ticksLeft: 0 });
    step(state, []);
    expect(player.upgrades).toEqual(['health']);
    expect(player.units.map((unit) => unit.health)).toEqual([
      Math.floor((health * 55) / 100),
      makeUnit('champion').health,
    ]);
    expect(
      unitStats({ type: 'melee', level: 1, infusion: null }, player, DEFAULT_RULES).health,
    ).toBe(Math.floor((health * 110) / 100));
  });

  it('heal units slowly, never beyond full health, and not the champion', () => {
    const state = village([], ['healing']);
    const [player] = state.players;
    player.units = [
      makeUnit('armored', { id: 1, health: 50 }),
      makeUnit('melee', { id: 2 }),
      makeUnit('champion', { id: 3, health: 10 }),
    ];
    player.champion.ticksUntilReturn = null;
    run(state, 10 * TICK_RATE);
    const { armored, melee } = DEFAULT_RULES.units;
    expect(player.units.map(({ health }) => health)).toEqual([
      50 + armored.health / 10,
      melee.health,
      10,
    ]);
  });

  it('make units march faster, but not the champion', () => {
    const state = village([], ['marching']);
    const [player] = state.players;
    const { speed } = DEFAULT_RULES.units.melee;
    expect(
      unitStats({ type: 'melee', level: 1, infusion: null }, player, DEFAULT_RULES).speed,
    ).toBe((speed * 115) / 100);
    expect(
      unitStats({ type: 'champion', level: 1, infusion: null }, player, DEFAULT_RULES).speed,
    ).toBe(DEFAULT_RULES.champion.stats.speed);
  });

  it('make units hit harder', () => {
    const damage = (upgrades: UpgradeId[]) => {
      const state = village([], upgrades);
      state.players[0].units = [makeUnit('melee', { progress: 99_000 })];
      const before = state.players[1].baseHealth;
      step(state, []);
      return before - state.players[1].baseHealth;
    };
    const plain = damage([]);
    expect(damage(['damage'])).toBeGreaterThan(plain);
    expect(damage(['damage'])).toBeLessThanOrEqual(Math.ceil(plain * 1.1) + 1);
  });
});
