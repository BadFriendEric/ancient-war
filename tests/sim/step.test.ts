import { describe, expect, it } from 'vitest';
import { createSim, LANE_LENGTH, type ScheduledCommand, type SimState, step } from '../../src/sim';

const commands: ScheduledCommand[] = [
  { tick: 3, player: 0, command: { type: 'ping' } },
  { tick: 3, player: 1, command: { type: 'ping' } },
  { tick: 250, player: 0, command: { type: 'ping' } },
];

function run(state: SimState, untilTick: number): SimState {
  while (state.tick < untilTick) {
    step(
      state,
      commands.filter((c) => c.tick === state.tick),
    );
  }
  return state;
}

describe('step', () => {
  it('gives identical state for the same seed and commands', () => {
    const state = run(createSim(7), 1000);
    expect(state).toEqual(run(createSim(7), 1000));
    expect(state.tick).toBe(1000);
    expect(state.pings).toEqual([2, 1]);
  });

  it('gives different results for different seeds', () => {
    expect(run(createSim(7), 100).marker).not.toEqual(run(createSim(8), 100).marker);
  });

  it('continues identically after a JSON round trip', () => {
    const halfway = run(createSim(7), 200);
    const restored = JSON.parse(JSON.stringify(halfway)) as SimState;
    expect(run(restored, 1000)).toEqual(run(createSim(7), 1000));
  });

  it('keeps the marker on the lane', () => {
    const state = createSim(3);
    for (let tick = 1; tick <= 1000; tick++) {
      run(state, tick);
      expect(state.marker.position).toBeGreaterThanOrEqual(0);
      expect(state.marker.position).toBeLessThanOrEqual(LANE_LENGTH);
    }
  });

  it('rejects a command scheduled for another tick', () => {
    expect(() => {
      step(createSim(1), [{ tick: 5, player: 0, command: { type: 'ping' } }]);
    }).toThrow('tick 5');
  });
});
