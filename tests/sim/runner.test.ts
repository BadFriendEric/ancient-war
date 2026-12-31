import { describe, expect, it } from 'vitest';
import {
  createSim,
  DEFAULT_RULES,
  eachElement,
  MAX_CATCH_UP_MS,
  SimRunner,
  step,
  TICK_MS,
} from '../../src/sim';

describe('SimRunner', () => {
  it('gives the same state whatever the frame rate', () => {
    const smooth = new SimRunner(9);
    const choppy = new SimRunner(9);
    for (let i = 0; i < 800; i++) smooth.advance(12.5);
    for (let i = 0; i < 50; i++) choppy.advance(200);
    expect(smooth.state.tick).toBe(200);
    expect(choppy.state).toEqual(smooth.state);
  });

  it('runs only whole ticks and reports the remainder', () => {
    const runner = new SimRunner(1);
    runner.advance(TICK_MS * 1.5);
    expect(runner.state.tick).toBe(1);
    expect(runner.alpha).toBeCloseTo(0.5);
  });

  it('caps catch-up after a long frame and ignores negative time', () => {
    const runner = new SimRunner(1);
    runner.advance(60_000);
    runner.advance(-1000);
    expect(runner.state.tick).toBe(MAX_CATCH_UP_MS / TICK_MS);
  });

  it('applies a command once, on the next tick', () => {
    const startingResources = eachElement(() => 1000);
    const runner = new SimRunner(1, { ...DEFAULT_RULES, startingResources });
    runner.send(0, { type: 'build', building: 'melee', slot: 0 });
    expect(runner.state.players[0].buildings[0]).toBeNull();
    runner.advance(TICK_MS * 3);
    expect(runner.state.players[0].buildings.filter(Boolean)).toHaveLength(1);
  });

  it('stops when the match has a result', () => {
    const runner = new SimRunner(1, { ...DEFAULT_RULES, matchTicks: 3 });
    runner.advance(TICK_MS * 5);
    runner.advance(TICK_MS * 5);
    expect(runner.state.tick).toBe(3);
    expect(runner.state.result).toEqual({ winner: null, reason: 'time' });
  });

  it('can be replayed from its seed and command log', () => {
    const runner = new SimRunner(5);
    for (let i = 0; i < 1000; i++) {
      if (i % 70 === 0) runner.send(i % 2 === 0 ? 0 : 1, { type: 'buyGatherer', element: 'fire' });
      runner.advance(33);
    }

    const replay = createSim(5);
    while (replay.tick < runner.state.tick) {
      step(
        replay,
        runner.log.filter((c) => c.tick === replay.tick),
      );
    }
    expect(replay).toEqual(runner.state);
  });
});
