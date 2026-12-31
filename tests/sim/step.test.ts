import { describe, expect, it } from 'vitest';
import { createPlayers, playMatch } from '../../balance/scenarios';
import {
  createSim as createWithCountdown,
  DEFAULT_RULES,
  eachElement,
  ELEMENTS,
  LANE_LENGTH,
  type SimState,
  step,
  viewFor,
} from '../../src/sim';
import { createSim, makeUnit, withUnits } from './helpers';

const NAMES = ['adapter', 'economist'] as const;

const play = (seed: number) => playMatch(createWithCountdown(seed), createPlayers(NAMES, seed));

function mirrored({
  tick,
  clock,
  countdown,
  choice,
  draw,
  players: [a, b],
  tuning,
  result,
}: SimState): SimState {
  const winner = result?.winner;
  return {
    tick,
    clock,
    countdown,
    choice: choice && {
      ...choice,
      picks: [choice.picks[1], choice.picks[0]],
      offered: [choice.offered[1], choice.offered[0]],
    },
    draw,
    players: [b, a],
    tuning,
    result: result && { ...result, winner: winner === 0 ? 1 : winner === 1 ? 0 : null },
  };
}

describe('determinism', () => {
  it('gives identical state for the same seed and opponents', () => {
    const { state } = play(7);
    expect(state.players[0].nextUnitId).toBeGreaterThan(5);
    expect(state).toEqual(play(7).state);
  });

  it('gives different results for different seeds', () => {
    expect(play(7).state).not.toEqual(play(8).state);
  });

  it('replays from the command log, even through a JSON round trip', () => {
    const { state, commands } = play(7);
    let replay = createWithCountdown(7);
    while (replay.result === null) {
      if (replay.tick === 1000) replay = JSON.parse(JSON.stringify(replay)) as SimState;
      const { tick } = replay;
      step(
        replay,
        commands.filter((command) => command.tick === tick),
      );
    }
    expect(state.tick).toBeGreaterThan(1000);
    expect(new Set(commands.map(({ command }) => command.type))).toContain('giveOrder');
    expect(new Set(commands.map(({ command }) => command.type))).toContain('moveGatherer');
    expect(new Set(commands.map(({ command }) => command.type))).toContain('choosePower');
    expect(replay).toEqual(state);
  });

  it('continues exactly after saving with a gatherer on its way', () => {
    const state = createSim(1);
    const command = { type: 'moveGatherer', gatherer: 0, to: 'air' } as const;
    step(state, [{ tick: 0, player: 0, command }]);
    const copy = JSON.parse(JSON.stringify(state)) as SimState;
    for (let i = 0; i < 200; i++) {
      step(state, []);
      step(copy, []);
    }
    expect(copy).toEqual(state);
  });

  it('gives the exact mirror image when the players swap places', () => {
    for (let seed = 0; seed < 20; seed++) {
      const [first, second] = createPlayers(NAMES, seed);
      const { state } = playMatch(mirrored(createWithCountdown(seed)), [second, first]);
      expect(mirrored(state)).toEqual(play(seed).state);
    }
  });
});

describe('step', () => {
  it('never lets enemies pass each other, or resources go below zero', () => {
    for (let seed = 0; seed < 20; seed++) {
      const state = createSim(seed);
      const [first, second] = createPlayers(NAMES, seed);
      let closest = LANE_LENGTH;
      let poorest = Infinity;
      const observed: typeof first = (view, rules) => {
        const front = (units: typeof view.own.units) =>
          Math.max(0, ...units.map((unit) => unit.progress));
        closest = Math.min(closest, LANE_LENGTH - front(view.own.units) - front(view.enemy.units));
        for (const player of [0, 1] as const) {
          const { resources } = viewFor(state, player).own;
          poorest = Math.min(poorest, ...ELEMENTS.map((element) => resources[element]));
        }
        return first(view, rules);
      };
      playMatch(state, [observed, second]);
      expect(closest).toBeGreaterThan(0);
      expect(poorest).toBeGreaterThanOrEqual(0);
    }
  });

  it('spawns the first unit one full interval after building', () => {
    const { spawnInterval } = DEFAULT_RULES.units.melee;
    const state = createSim(1);
    state.players[0].resources = eachElement(() => 1000);
    // Keep champions out of it.
    for (const { champion } of state.players) champion.ticksUntilReturn = Infinity;
    const units = () => state.players[0].units.filter(({ type }) => type === 'melee').length;
    step(state, [{ tick: 0, player: 0, command: { type: 'build', building: 'melee', slot: 0 } }]);
    while (state.clock < spawnInterval) step(state, []);
    expect(units()).toBe(0);
    step(state, []);
    expect(units()).toBe(1);
    while (state.clock < 2 * spawnInterval) step(state, []);
    expect(units()).toBe(1);
    step(state, []);
    expect(units()).toBe(2);
  });

  it('rejects a command scheduled for another tick', () => {
    expect(() => {
      step(createSim(1), [
        { tick: 5, player: 0, command: { type: 'build', building: 'melee', slot: 0 } },
      ]);
    }).toThrow('tick 5');
  });
});

describe('match end', () => {
  const atEnemyBase = () => [makeUnit('melee', { progress: LANE_LENGTH - 1000 })];

  it('gives the win to the player whose base survives, then freezes', () => {
    const state = withUnits(atEnemyBase(), []);
    state.players[1].baseHealth = 1;
    step(state, []);
    expect(state.result).toEqual({ winner: 0, reason: 'base' });

    const final = structuredClone(state);
    step(state, []);
    expect(state).toEqual(final);
  });

  it('is a draw when both bases fall on the same tick', () => {
    const state = createSim(1);
    for (const player of state.players) player.baseHealth = 0;
    step(state, []);
    expect(state.result).toEqual({ winner: null, reason: 'base' });
  });

  it.each([
    [500, 400, 0],
    [400, 500, 1],
    [500, 500, null],
  ] as const)('compares base health %i and %i when time runs out', (a, b, winner) => {
    const state = createSim(1);
    state.players[0].baseHealth = a;
    state.players[1].baseHealth = b;
    state.clock = DEFAULT_RULES.matchTicks - 2;
    step(state, []);
    expect(state.result).toBeNull();
    step(state, []);
    expect(state.result).toEqual({ winner, reason: 'time' });
  });
});
