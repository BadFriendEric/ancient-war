import { describe, expect, it } from 'vitest';
import { commandsAt, randomBuildOrder } from '../../src/demo/buildOrders';
import {
  createRng,
  createSim,
  DEFAULT_RULES,
  LANE_LENGTH,
  type SimState,
  step,
} from '../../src/sim';
import { makeUnit, withUnits } from './helpers';

const rng = createRng(11);
const orders = [randomBuildOrder(rng), randomBuildOrder(rng)] as const;

function run(state: SimState, untilTick: number, builds: typeof orders = orders): SimState {
  while (state.tick < untilTick && state.result === null) {
    step(state, commandsAt(state.tick, builds));
  }
  return state;
}

function mirrored({ tick, players: [a, b], result }: SimState): SimState {
  const winner = result?.winner;
  return {
    tick,
    players: [b, a],
    result: result && { ...result, winner: winner === 0 ? 1 : winner === 1 ? 0 : null },
  };
}

describe('determinism', () => {
  it('gives identical state for the same seed and commands', () => {
    const state = run(createSim(7), 2000);
    expect(state.players[0].nextUnitId).toBeGreaterThan(5);
    expect(state).toEqual(run(createSim(7), 2000));
  });

  it('gives different results for different seeds', () => {
    expect(run(createSim(7), 2000)).not.toEqual(run(createSim(8), 2000));
  });

  it('continues identically after a JSON round trip', () => {
    const halfway = run(createSim(7), 1000);
    const restored = JSON.parse(JSON.stringify(halfway)) as SimState;
    expect(restored).toEqual(halfway);
    expect(run(restored, Infinity)).toEqual(run(createSim(7), Infinity));
  });

  it('gives the exact mirror image when the players swap places', () => {
    for (let seed = 0; seed < 20; seed++) {
      const swapped = run(mirrored(createSim(seed)), Infinity, [orders[1], orders[0]]);
      expect(mirrored(swapped)).toEqual(run(createSim(seed), Infinity));
    }
  });
});

describe('step', () => {
  it('never lets enemies pass each other', () => {
    for (let seed = 0; seed < 20; seed++) {
      const random = createRng(seed);
      const builds = [randomBuildOrder(random), randomBuildOrder(random)] as const;
      const state = createSim(seed);
      let closest = LANE_LENGTH;
      while (state.result === null) {
        run(state, state.tick + 1, builds);
        const [a, b] = state.players.map((player) =>
          Math.max(0, ...player.units.map((unit) => unit.progress)),
        );
        closest = Math.min(closest, LANE_LENGTH - (a ?? 0) - (b ?? 0));
      }
      expect(closest).toBeGreaterThan(0);
    }
  });

  it('spawns the first unit one full interval after building', () => {
    const { spawnInterval } = DEFAULT_RULES.units.melee;
    const state = createSim(1);
    const units = () => state.players[0].units.length;
    step(state, [{ tick: 0, player: 0, command: { type: 'build', unit: 'melee' } }]);
    while (state.tick < spawnInterval) step(state, []);
    expect(units()).toBe(0);
    step(state, []);
    expect(units()).toBe(1);
    while (state.tick < 2 * spawnInterval) step(state, []);
    expect(units()).toBe(1);
    step(state, []);
    expect(units()).toBe(2);
  });

  it('rejects a command scheduled for another tick', () => {
    expect(() => {
      step(createSim(1), [{ tick: 5, player: 0, command: { type: 'build', unit: 'melee' } }]);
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
    state.tick = DEFAULT_RULES.matchTicks - 2;
    step(state, []);
    expect(state.result).toBeNull();
    step(state, []);
    expect(state.result).toEqual({ winner, reason: 'time' });
  });
});
