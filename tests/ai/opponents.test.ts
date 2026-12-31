import { describe, expect, it } from 'vitest';
import { createPlayers, playMatch, playOpponents } from '../../balance/scenarios';
import { OPPONENT_NAMES, type Opponent } from '../../src/ai/opponents';
import { canApply, createSim, DEFAULT_RULES } from '../../src/sim';

const pairs = OPPONENT_NAMES.flatMap((a) => OPPONENT_NAMES.map((b) => [a, b] as const));

describe('opponents', () => {
  it.each(pairs)('%s against %s finishes, using only possible commands', (a, b) => {
    const checked =
      (opponent: Opponent): Opponent =>
      (view) => {
        const command = opponent(view);
        if (command) expect(canApply(view.own, command, DEFAULT_RULES)).toBe(true);
        return command;
      };
    const [first, second] = createPlayers([a, b], 3);
    const { state, commands } = playMatch(createSim(3), [checked(first), checked(second)]);
    expect(state.result).not.toBeNull();
    expect(new Set(commands.map(({ player }) => player)).size).toBe(2);
  });

  it('do better by adapting than by not adapting', () => {
    let wins = 0;
    for (let seed = 0; seed < 100; seed++) {
      if (playOpponents(seed, ['adapter', 'steady']).state.result?.winner === 0) wins += 1;
      if (playOpponents(seed, ['steady', 'adapter']).state.result?.winner === 1) wins += 1;
    }
    expect(wins).toBeGreaterThan(100);
  });
});
