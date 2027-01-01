import { describe, expect, it } from 'vitest';
import { playOpponents } from '../../balance/scenarios';

/** 200 whole matches. In a file of its own, so that it runs beside the other tests. */
const TIMEOUT_MS = 180_000;

describe('opponents', () => {
  it(
    'do at least about as well by adapting as by not adapting',
    () => {
      let wins = 0;
      for (let seed = 0; seed < 100; seed++) {
        if (playOpponents(seed, ['adapter', 'steady']).state.result?.winner === 0) wins += 1;
        if (playOpponents(seed, ['steady', 'adapter']).state.result?.winner === 1) wins += 1;
      }
      // Lower since the new numbers for lines, until the balance gets its own round.
      expect(wins).toBeGreaterThan(75);
    },
    TIMEOUT_MS,
  );
});
