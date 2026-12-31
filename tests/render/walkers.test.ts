import { describe, expect, it } from 'vitest';
import { followWalkers } from '../../src/render/walkers';

const ONE_EACH = { fire: 1, water: 1, earth: 1, air: 1 };
const start = followWalkers({ gatherers: ONE_EACH, walking: [] }, null);

describe('followWalkers', () => {
  it('remembers where a gatherer came from until it arrives', () => {
    const away = { ...ONE_EACH, fire: 0 };
    const left = followWalkers(
      { gatherers: away, walking: [{ to: 'air', ticksLeft: 100 }] },
      start,
    );
    expect(left.walkers).toEqual([{ from: 'fire', to: 'air', ticksLeft: 100 }]);
    const later = followWalkers({ gatherers: away, walking: [{ to: 'air', ticksLeft: 40 }] }, left);
    expect(later.walkers).toEqual([{ from: 'fire', to: 'air', ticksLeft: 40 }]);
    const there = followWalkers({ gatherers: { ...away, air: 2 }, walking: [] }, later);
    expect(there.walkers).toEqual([]);
  });

  it('tells an arrival from a departure at the same moment', () => {
    const before = followWalkers(
      { gatherers: { ...ONE_EACH, fire: 0 }, walking: [{ to: 'air', ticksLeft: 1 }] },
      start,
    );
    const { walkers } = followWalkers(
      {
        gatherers: { fire: 0, water: 0, earth: 1, air: 2 },
        walking: [{ to: 'air', ticksLeft: 100 }],
      },
      before,
    );
    expect(walkers).toEqual([{ from: 'water', to: 'air', ticksLeft: 100 }]);
  });

  it('does not guess when it did not see the gatherer leave', () => {
    const { walkers } = followWalkers(
      { gatherers: ONE_EACH, walking: [{ to: 'air', ticksLeft: 50 }] },
      null,
    );
    expect(walkers).toEqual([{ from: null, to: 'air', ticksLeft: 50 }]);
  });
});
