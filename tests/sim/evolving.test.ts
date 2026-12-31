import { describe, expect, it } from 'vitest';
import {
  buildingStats,
  canApply,
  type Command,
  createGatherer,
  createSim,
  DEFAULT_RULES,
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
  UPGRADE_IDS,
  type UpgradeId,
  viewFor,
  walkTicks,
} from '../../src/sim';
import { makeUnit } from './helpers';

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
  while (state.clock < end) step(state, []);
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

describe('the upgrades on offer', () => {
  it('are one for the economy and one for the army, from the element that was learned', () => {
    expect(offeredUpgrades(learned(0, 'fire', ['fire']))).toEqual(['gathering', 'damage']);
    expect(offeredUpgrades(learned(0, 'air', ['air']))).toEqual(['walking', 'marching']);
    expect(offeredUpgrades(createGatherer(0, 'fire'))).toEqual([]);
  });

  it('are those of the site, or else of the element learned last', () => {
    const elements: ElementType[] = ['earth', 'water'];
    expect(offeredUpgrades(learned(0, 'earth', elements))).toEqual(['building', 'health']);
    expect(offeredUpgrades(learned(0, 'fire', elements))).toEqual(['learning', 'healing']);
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
    expect(player.resources.fire).toBe(fire);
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

  it('stops while players choose an ability', () => {
    const state = village([learned(0, 'fire', ['fire'])]);
    run(state, 398);
    send(state, evolve(0, 'damage'));
    step(state, []);
    expect(state.choice).not.toBeNull();
    const before = structuredClone(find(state, 0));
    for (let i = 0; i < 20; i++) step(state, []);
    expect(find(state, 0)).toEqual(before);
  });

  it('is hidden from the enemy', () => {
    const state = village([learned(0, 'fire', ['fire'])], [...UPGRADE_IDS]);
    const { enemy } = viewFor(state, 1);
    expect(Object.keys(enemy).sort()).toEqual([
      'abilities',
      'baseHealth',
      'championLevels',
      'units',
    ]);
  });
});

describe('upgrades', () => {
  it('let the gatherer who learned Fire collect twice as much of it, and only that one', () => {
    const evolved = { ...learned(0, 'fire', ['fire']), evolved: 'gathering' as const };
    expect(gatherPercent(evolved, DEFAULT_RULES)).toBe(240);
    expect(gatherPercent({ ...evolved, at: 'air' }, DEFAULT_RULES)).toBe(100);
    expect(gatherPercent(learned(1, 'fire', ['fire']), DEFAULT_RULES)).toBe(120);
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
    expect(cost).toEqual(recipe({ fire: 76, earth: 34 }));
    player.resources = { ...cost };
    send(state, { type: 'build', building: 'melee', slot: 0 });
    expect(player.resources).toEqual(recipe({}));
    send(state, { type: 'sell', slot: 0 });
    expect(player.resources).toEqual(recipe({ fire: 38, earth: 17 }));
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
    expect(unitStats('melee', player, DEFAULT_RULES).health).toBe((health * 110) / 100);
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
    expect(unitStats('melee', player, DEFAULT_RULES).speed).toBe((speed * 115) / 100);
    expect(unitStats('champion', player, DEFAULT_RULES).speed).toBe(
      DEFAULT_RULES.champion.stats.speed,
    );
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
