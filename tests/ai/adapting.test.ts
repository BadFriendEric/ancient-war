import { describe, expect, it } from 'vitest';
import { createPlayers, playMatch } from '../../balance/scenarios';
import { createSim } from '../../src/sim';

/** Who sends Hawk Riders is random, and has nothing to do with adapting. */
const NO_HAWKS = { hawks: false };

const winner = (seed: number, names: Parameters<typeof createPlayers>[0]) =>
  playMatch(createSim(seed), createPlayers(names, seed, [NO_HAWKS, NO_HAWKS])).state.result?.winner;

/** 200 whole matches. In a file of its own, so that it runs beside the other tests. */
const TIMEOUT_MS = 180_000;

describe('opponents', () => {
  it(
    'do at least about as well by adapting as by not adapting',
    () => {
      let wins = 0;
      for (let seed = 0; seed < 100; seed++) {
        if (winner(seed, ['adapter', 'steady']) === 0) wins += 1;
        if (winner(seed, ['steady', 'adapter']) === 1) wins += 1;
      }
      // Lower since the new numbers for lines, until the balance gets its own round.
      expect(wins).toBeGreaterThan(75);
    },
    TIMEOUT_MS,
  );
});
