import { describe, expect, it } from 'vitest';
import { playMatch } from '../../balance/scenarios';
import { createOpponent, type Opponent } from '../../src/ai/opponents';
import { wishOf } from '../../src/ai/summoning';
import { canApply, createSim, SUMMON_TYPES, TICK_RATE } from '../../src/sim';

const play = (seed: number, preferences: Parameters<typeof createOpponent>[2]) =>
  playMatch(createSim(seed), [
    createOpponent('adapter', seed, preferences),
    createOpponent('adapter', seed + 100),
  ]);

describe('opponents and the ritual circle', () => {
  it('wish for every creature within a match', () => {
    const wishes = Array.from({ length: 20 }, (_, i) => wishOf(7, i * 30 * TICK_RATE));
    expect(new Set(wishes).size).toBe(SUMMON_TYPES.length);
  });

  it('call creatures in most matches, more than one kind of them', () => {
    const called = [0, 1, 2, 3, 4, 5].map((seed) => play(seed, {}).summoned.flat());
    expect(called.filter((one) => one.length > 0).length).toBeGreaterThan(3);
    expect(new Set(called.flat()).size).toBeGreaterThan(1);
  });

  it('can be told what to call', () => {
    const none = [0, 1, 2].flatMap((seed) => play(seed, { summon: null }).summoned[0]);
    expect(none).toEqual([]);
    const worms = [0, 1, 2].flatMap((seed) => play(seed, { summon: 'sandWorm' }).summoned[0]);
    expect(worms.length).toBeGreaterThan(0);
    expect(worms.every((one) => one === 'sandWorm')).toBe(true);
  });

  it('only ever do what is possible', () => {
    const checked =
      (opponent: Opponent): Opponent =>
      (view, rules) => {
        const command = opponent(view, rules);
        if (command) expect(canApply(view, command, rules)).toBe(true);
        return command;
      };
    playMatch(createSim(3), [
      checked(createOpponent('adapter', 3)),
      checked(createOpponent('steady', 4)),
    ]);
  });
});
