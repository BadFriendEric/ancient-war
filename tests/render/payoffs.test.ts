import { describe, expect, it } from 'vitest';
import { payoffs, rememberPayoffs } from '../../src/render/payoffs';
import { eachElement, type SimState, step, viewFor } from '../../src/sim';
import { makeUnit, withUnits } from '../sim/helpers';

/** What goes off in one tick, seen by the player on the left. */
function after(state: SimState) {
  const memory = rememberPayoffs(viewFor(state, 0));
  step(state, []);
  return payoffs(memory, viewFor(state, 0));
}

describe('the moment in which something goes off', () => {
  it('is an egg that hatches, for both players', () => {
    const state = withUnits([], []);
    for (const { buildings } of state.players) {
      buildings[2] = {
        type: 'beastNest',
        paid: eachElement(() => 0),
        ticksUntilDone: 0,
        stage: 5,
        unleashed: false,
        awakeTicks: 0,
        done: 0,
      };
    }
    expect(after(state)).toEqual([
      { kind: 'hatch', player: 0, slot: 2, size: 3 },
      { kind: 'hatch', player: 1, slot: 2, size: 3 },
    ]);
    expect(after(state)).toEqual([]);
  });

  it('is the fire of a beast, each time', () => {
    const beast = makeUnit('beast', { progress: 50_000, beast: { size: 3, ticksUntilBreath: 2 } });
    const state = withUnits([beast], [makeUnit('armored', { progress: 45_000 })]);
    expect(after(state)).toEqual([]);
    expect(after(state)).toMatchObject([{ kind: 'breath', player: 0 }]);
    expect(after(state)).toEqual([]);
  });
});
