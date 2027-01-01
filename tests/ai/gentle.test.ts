import { describe, expect, it } from 'vitest';
import { playMatch } from '../../balance/scenarios';
import { createGentleOpponent } from '../../src/ai/gentle';
import { createOpponent, type Opponent } from '../../src/ai/opponents';
import { canApply, createSim } from '../../src/sim';

describe('the gentle opponent', () => {
  it('loses at least 90% of its matches against the usual one', () => {
    const matches = 60;
    let won = 0;
    for (let seed = 0; seed < matches; seed++) {
      const gentle = createGentleOpponent(seed * 7 + 1);
      const usual = createOpponent('adapter', seed * 13 + 5);
      // Both begin on the left equally often.
      const usualPlayer = seed % 2 === 0 ? 0 : 1;
      const players = usualPlayer === 0 ? ([usual, gentle] as const) : ([gentle, usual] as const);
      const { state } = playMatch(createSim(seed), players);
      if (state.result?.winner === usualPlayer) won += 1;
    }
    expect(won / matches).toBeGreaterThanOrEqual(0.9);
  });

  it('attacks, and destroys a castle that nobody defends', () => {
    for (let seed = 0; seed < 4; seed++) {
      const asleep = createOpponent('adapter', seed, { asleep: true });
      const { state } = playMatch(createSim(seed), [asleep, createGentleOpponent(seed)]);
      expect(state.result).toEqual({ winner: 1, reason: 'base' });
    }
  });

  it('only uses possible commands, and chooses a power at every Ascension', () => {
    let chosen = 0;
    const checked =
      (opponent: Opponent): Opponent =>
      (view, rules) => {
        const command = opponent(view, rules);
        if (command) expect(canApply(view, command, rules)).toBe(true);
        if (command?.type === 'choosePower') chosen += 1;
        return command;
      };
    const usual = createOpponent('adapter', 2);
    const { state } = playMatch(createSim(2), [checked(createGentleOpponent(2)), usual]);
    expect(chosen).toBeGreaterThanOrEqual(state.players[0].champion.powers.length);
    expect(chosen).toBeGreaterThan(1);
  });
});
