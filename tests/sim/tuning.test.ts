import { describe, expect, it } from 'vitest';
import { createPlayers, playMatch } from '../../balance/scenarios';
import {
  type Choice,
  checkStat,
  createSim as createWithCountdown,
  createGatherer,
  recipe,
  DEFAULT_RULES,
  eachElement,
  LANE_LENGTH,
  type PlayerCommand,
  readStat,
  type ScheduledCommand,
  SimRunner,
  type SimState,
  step,
  TUNABLES,
  type Tuning,
  viewFor,
  withStats,
} from '../../src/sim';
import { createSim, makeUnit, withUnits } from './helpers';

/** Numbers in the rules that testing mode leaves alone, because the screen layout fixes them. */
const NOT_TUNABLE = ['buildingSlots'];

function numbersIn(node: unknown, path: string): string[] {
  if (typeof node === 'number') return [path];
  if (typeof node !== 'object' || node === null) return [];
  return Object.entries(node).flatMap(([key, child]) =>
    numbersIn(child, path === '' ? key : `${path}.${key}`),
  );
}

/** Steps once with these changes. */
function tune(state: SimState, changes: Tuning, rules = DEFAULT_RULES): void {
  const { tick } = state;
  const commands = Object.entries(changes).map(([stat, value]): ScheduledCommand => {
    return { tick, player: null, command: { type: 'tune', stat, value } };
  });
  step(state, commands, rules);
}

/** The first choice of a match. */
function offeredAtStart(): Choice {
  const state = createSim(1);
  while (state.choice === null) step(state, []);
  return state.choice;
}

/** Changes made during a match, by tick. Every kind of effect on living things is in here. */
const CHANGES: Record<number, Tuning> = {
  150: { 'units.melee.speed': 400, lodgePrice: 40 },
  410: { 'ascensions.clashTicks': 30, 'ascensions.choiceTicks': 100 },
  450: { 'ascensions.choiceTicks': 60 },
  700: { 'units.melee.health': 250, 'units.armored.attackInterval': 18 },
  900: { 'champion.stats.health': 300, 'units.antiArmor.spawnInterval': 40, gatherInterval: 10 },
  1300: {
    'units.melee.health': 60,
    gathererWalkTicks: 10,
    'orders.cooldownTicks': 100,
    'orders.placeTicks': 40,
  },
};

/** Two opponents play while the rules change. Runs in frames of this length, at this speed. */
function tunedMatch(seed: number, frameMs: number, speed: number) {
  const runner = new SimRunner(seed);
  const opponents = createPlayers(['adapter', 'economist'], seed);
  const afterTick = () => {
    for (const player of [0, 1] as const) {
      const command = opponents[player](viewFor(runner.state, player), runner.rules);
      if (command !== null) runner.send(player, command);
    }
    const changes = CHANGES[runner.state.tick] ?? {};
    for (const [stat, value] of Object.entries(changes)) runner.tune(stat, value);
  };
  while (runner.state.result === null) runner.advance(frameMs, afterTick, speed);
  return runner;
}

function replay(seed: number, log: readonly ScheduledCommand[], saveAt = -1): SimState {
  let state = createWithCountdown(seed);
  while (state.result === null) {
    const { tick } = state;
    if (tick === saveAt) state = JSON.parse(JSON.stringify(state)) as SimState;
    step(
      state,
      log.filter((command) => command.tick === tick),
    );
  }
  return state;
}

describe('the list of tunable values', () => {
  it('covers every number in the rules, once', () => {
    const expected = numbersIn(DEFAULT_RULES, '').filter((path) => !NOT_TUNABLE.includes(path));
    expect(TUNABLES.map(({ path }) => path).sort()).toEqual(expected.sort());
  });

  it.each(TUNABLES.map((tunable) => [tunable.path, tunable] as const))(
    'allows the default and both limits of %s',
    (path, { min, max }) => {
      for (const value of [min, max, readStat(DEFAULT_RULES, path)]) {
        expect(checkStat(path, value)).toBeNull();
      }
    },
  );

  it('keeps the Ascensions in order, whatever the values', () => {
    const times = TUNABLES.filter(({ path }) => path.startsWith('ascensions.times'));
    times.slice(1).forEach(({ min }, i) => {
      expect(min).toBeGreaterThan(times[i]?.max ?? Infinity);
    });
  });

  it('never lets enemies pass each other in one tick, whatever the values', () => {
    const limits = (key: string) => TUNABLES.filter(({ path }) => path.endsWith(`.${key}`));
    const topSpeed = Math.max(...limits('speed').map(({ max }) => max));
    const faster = 1 + (limits('marching')[0]?.max ?? Infinity) / 100;
    const ranges = limits('range');
    expect(Math.min(...ranges.map(({ min }) => min))).toBeGreaterThan(2 * topSpeed * faster);
    expect(Math.max(...ranges.map(({ max }) => max))).toBeLessThan(LANE_LENGTH);
  });
});

describe('checkStat', () => {
  it.each([
    ['units.melee.wings', 5],
    ['units.melee', 5],
    ['buildingSlots', 10],
    ['__proto__.health', 5],
    ['units.melee.health', 100.5],
    ['units.melee.health', NaN],
    ['units.melee.health', Infinity],
    ['units.melee.health', '100'],
    ['units.melee.health', null],
    ['units.melee.health', 0],
    ['units.melee.health', 1_005],
    ['units.melee.health', 101],
  ])('refuses %s = %s', (path, value) => {
    expect(checkStat(path, value)).not.toBeNull();
    const state = createSim(1);
    const untouched = createSim(1);
    tune(state, { [path]: value as number });
    step(untouched, []);
    expect(state).toEqual(untouched);
  });
});

describe('withStats', () => {
  it('changes only the given values, in a copy', () => {
    const before = JSON.stringify(DEFAULT_RULES);
    const rules = withStats(DEFAULT_RULES, {
      'units.melee.health': 150,
      'ascensions.times.1': 4_020,
    });
    expect(rules.units.melee).toEqual({ ...DEFAULT_RULES.units.melee, health: 150 });
    expect(rules.ascensions.times).toEqual([400, 4_020, 7_200]);
    expect(rules.units.ranged).toEqual(DEFAULT_RULES.units.ranged);
    expect(JSON.stringify(DEFAULT_RULES)).toBe(before);
  });
});

describe('a match tuned while it runs', () => {
  const { state, log } = tunedMatch(4, 50, 1);

  it('differs from the untuned match', () => {
    const { state: untuned } = playMatch(
      createWithCountdown(4),
      createPlayers(['adapter', 'economist'], 4),
    );
    expect(Object.keys(state.tuning)).toHaveLength(12);
    expect(state.players).not.toEqual(untuned.players);
  });

  it.each([
    [16, 1],
    [16, 0.5],
    [16, 2],
    [33, 4],
    [200, 4],
  ])('is identical in frames of %d ms at speed %d', (frameMs, speed) => {
    expect(tunedMatch(4, frameMs, speed).state).toEqual(state);
  });

  it('replays from its seed and log, even when saved in the middle', () => {
    expect(replay(4, log)).toEqual(state);
    expect(replay(4, log, 1000)).toEqual(state);
  });

  it('gives the exact mirror image when the players swap places', () => {
    const swapped = createWithCountdown(4);
    swapped.players.reverse();
    while (swapped.result === null) {
      const commands = log
        .filter(({ tick }) => tick === swapped.tick)
        .map((command) =>
          command.player === null
            ? command
            : ({ ...command, player: command.player === 0 ? 1 : 0 } satisfies PlayerCommand),
        );
      step(swapped, commands);
    }
    expect(swapped.players.toReversed()).toEqual(state.players);
  });

  it('starts a new match with tuned rules that replay too', () => {
    const rules = withStats(DEFAULT_RULES, { baseHealth: 500, startingAmount: 200 });
    const runner = new SimRunner(2, rules);
    expect(runner.state.players[1].baseHealth).toBe(500);
    expect(runner.state.players[0].resources.fire).toBe(200);
    expect(runner.state.tuning).toEqual({});
  });
});

describe('changing a value during a match', () => {
  it('applies before every player command of the same tick, wherever it is in the list', () => {
    const state = createSim(1);
    for (const player of state.players) player.resources = { ...eachElement(() => 500), air: 10 };
    const build = (player: 0 | 1): ScheduledCommand => {
      return { tick: 0, player, command: { type: 'build', building: 'ranged', slot: 0 } };
    };
    const cheaper: ScheduledCommand = {
      tick: 0,
      player: null,
      command: { type: 'tune', stat: 'lodgePrice', value: 10 },
    };
    step(state, [build(0), cheaper, build(1)]);
    for (const { buildings } of state.players) expect(buildings[0]?.type).toBe('ranged');
  });

  it('keeps the share of health, and never kills', () => {
    const { health } = DEFAULT_RULES.units.melee;
    const state = withUnits(
      [makeUnit('melee', { health }), makeUnit('melee', { id: 1, health: 1 })],
      [makeUnit('melee'), makeUnit('champion', { id: 1, health: 300 })],
    );
    tune(state, { 'units.melee.health': health * 2, 'champion.stats.health': 1_200 });
    expect(state.players[0].units.map(({ health }) => health)).toEqual([health * 2, 2]);
    expect(state.players[1].units.map(({ health }) => health)).toEqual([health * 2, 600]);
    tune(state, { 'units.melee.health': 5 });
    expect(state.players[0].units.map(({ health }) => health)).toEqual([5, 1]);
  });

  it('includes how much the champion has grown when it changes health', () => {
    const state = withUnits([makeUnit('champion', { health: 600 })], []);
    state.players[0].champion.growth = 1;
    tune(state, { 'champion.growthHealthPercent': 200 });
    expect(state.players[0].units[0]?.health).toBe(900);
  });

  it('uses new attack, range and speed at once', () => {
    const state = withUnits(
      [makeUnit('melee', { progress: 40_000 })],
      [makeUnit('armored', { progress: 40_000 })],
    );
    tune(state, {
      'units.melee.range': 25_000,
      'units.melee.attack': 50,
      'units.armored.speed': 500,
      damageVariancePercent: 0,
    });
    expect(state.players[1].units[0]).toMatchObject({
      health: DEFAULT_RULES.units.armored.health - 50,
      progress: 40_500,
    });
  });

  it('cuts running timers to a shorter length, but does not extend them', () => {
    const state = withUnits([makeUnit('melee', { ticksUntilAttack: 25 })], []);
    const { buildings, gatherers, orders } = state.players[0];
    buildings[0] = {
      type: 'melee',
      level: 1,
      infusion: null,
      paid: recipe({}),
      ticksUntilDone: 150,
      sent: 0,
    };
    // After the first arrival.
    state.clock = 1_000;
    gatherers[0] = { ...createGatherer(0, 'air'), walking: { from: 'fire', ticksLeft: 90 } };
    orders.push({ element: 'water', ticksUntilReady: 500 });
    tune(state, {
      'units.melee.attackInterval': 18,
      'units.melee.spawnInterval': 40,
      gathererWalkTicks: 30,
      'orders.cooldownTicks': 100,
      'orders.placeTicks': 40,
      'champion.returnTicks': 60,
    });
    // One less, because the same tick already counts.
    const timers = () => {
      const [own, enemy] = state.players;
      return [
        own.units[0]?.ticksUntilAttack,
        own.buildings[0]?.ticksUntilDone,
        own.gatherers[0]?.walking?.ticksLeft,
        own.orders[0]?.ticksUntilReady,
        enemy.champion.ticksUntilReturn,
      ];
    };
    expect(timers()).toEqual([17, 39, 29, 139, 59]);
    tune(state, { 'units.melee.spawnInterval': 600, 'champion.returnTicks': 2_000 });
    expect(timers()).toEqual([16, 38, 28, 138, 58]);
  });

  it('leaves the first arrival of a champion alone', () => {
    const state = createSim(1);
    tune(state, { 'champion.returnTicks': 60 });
    expect(state.players[0].champion.ticksUntilReturn).toBe(399);
  });

  const choiceIn = (phase: Choice['phase'], ticksLeft: number): Choice => {
    const { offered } = offeredAtStart();
    return { ascension: 0, phase, ticksLeft, offered, picks: [null, null] };
  };

  it('shortens a running choice', () => {
    const state = createSim(1);
    state.choice = choiceIn('choosing', 90);
    tune(state, { 'ascensions.choiceTicks': 40 });
    expect(state.choice).toMatchObject({ phase: 'choosing', ticksLeft: 39 });
  });

  it('shortens a running clash, or ends it at once', () => {
    const state = createSim(1);
    state.choice = choiceIn('clash', 50);
    tune(state, { 'ascensions.clashTicks': 20 });
    expect(state.choice).toMatchObject({ phase: 'clash', ticksLeft: 19 });
    tune(state, { 'ascensions.clashTicks': 0 });
    const { choiceTicks } = DEFAULT_RULES.ascensions;
    expect(state.choice).toMatchObject({ phase: 'choosing', ticksLeft: choiceTicks });
  });

  it('lets a running clash finish when it gets longer', () => {
    const state = createSim(1);
    state.choice = choiceIn('clash', 50);
    tune(state, { 'ascensions.clashTicks': 200 });
    expect(state.choice).toMatchObject({ phase: 'clash', ticksLeft: 49 });
  });

  it('refunds a share of what was paid, whatever the price is now', () => {
    const state = createSim(1);
    const paid = recipe({ fire: 100 });
    state.players[0].buildings[0] = {
      type: 'melee',
      level: 1,
      infusion: null,
      paid,
      ticksUntilDone: 100,
      sent: 0,
    };
    tune(state, { lodgePrice: 300, refundPercent: 100 });
    const { fire } = state.players[0].resources;
    step(state, [{ tick: 1, player: 0, command: { type: 'sell', slot: 0 } }]);
    expect(state.players[0].resources.fire).toBe(fire + 100);
  });

  it('ends the match if its new length has already passed', () => {
    const state = createSim(1);
    state.clock = 1_000;
    tune(state, { matchTicks: 600 });
    expect(state.result?.reason).toBe('time');
  });

  it('ignores values that only count at the start', () => {
    const state = createSim(1);
    tune(state, { baseHealth: 100, startingGatherers: 3 });
    expect(state.tuning).toEqual({});
  });

  it('goes back to the default like to any other value', () => {
    const state = withUnits([makeUnit('melee')], []);
    tune(state, { 'units.melee.health': 200 });
    tune(state, { 'units.melee.health': 100 });
    expect(state.players[0].units[0]?.health).toBe(100);
  });
});

describe('SimRunner', () => {
  it('runs more or fewer ticks at other speeds, each of the same length', () => {
    const ticks = [0.5, 1, 2, 4].map((speed) => {
      const runner = new SimRunner(1);
      for (let i = 0; i < 100; i++) runner.advance(20, undefined, speed);
      return runner.state.tick;
    });
    expect(ticks).toEqual([20, 40, 80, 160]);
  });

  it('runs one tick at a time, with the commands that waited', () => {
    const runner = new SimRunner(1, { ...DEFAULT_RULES, countdownTicks: 0 });
    runner.tune('lodgePrice', 10);
    runner.send(0, { type: 'build', building: 'melee', slot: 3 });
    expect(runner.state.tick).toBe(0);
    runner.stepOnce();
    expect(runner.state.tick).toBe(1);
    expect(runner.state.players[0].buildings[3]?.type).toBe('melee');
    expect(runner.state.players[0].resources.fire).toBe(50);
    expect(runner.rules.lodgePrice).toBe(10);
    expect(runner.alpha).toBe(0);
  });
});
