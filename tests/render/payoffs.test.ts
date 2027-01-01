import { describe, expect, it } from 'vitest';
import { payoffs, rememberPayoffs } from '../../src/render/payoffs';
import {
  DEFAULT_RULES,
  eachElement,
  LANE_LENGTH,
  PLOT_PLACES,
  type SimState,
  step,
  viewFor,
} from '../../src/sim';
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
        struck: [],
        infusion: null,
        rained: [],
        done: 0,
        healed: 0,
      };
    }
    expect(after(state)).toEqual([
      { kind: 'hatch', player: 0, slot: 2, size: 3 },
      { kind: 'hatch', player: 1, slot: 2, size: 3 },
    ]);
    expect(after(state)).toEqual([]);
  });

  it('is a giant that wakes, and each of its blows', () => {
    const { firstBlowTicks } = DEFAULT_RULES.huts.sleepingGiant;
    const state = withUnits([], []);
    state.players[1].buildings[2] = {
      type: 'sleepingGiant',
      paid: eachElement(() => 0),
      ticksUntilDone: 0,
      stage: 0,
      unleashed: false,
      awakeTicks: 0,
      struck: [],
      infusion: null,
      rained: [],
      done: 0,
      healed: 0,
    };
    const place = LANE_LENGTH - (PLOT_PLACES[2] ?? 0);
    state.players[0].units = [makeUnit('champion', { progress: place })];
    state.players[0].champion.ticksUntilReturn = null;
    expect(after(state)).toEqual([{ kind: 'wake', player: 1, slot: 2 }]);
    for (let i = 1; i < firstBlowTicks; i++) expect(after(state)).toEqual([]);
    expect(after(state)).toEqual([{ kind: 'blow', player: 1, slot: 2 }]);
  });

  it('is a storm, and everyone it strikes, also those who fall', () => {
    const state = withUnits(
      [],
      [makeUnit('armored', { id: 7, progress: LANE_LENGTH - 1, health: 1 })],
    );
    state.players[0].buildings[2] = {
      type: 'thunderhead',
      paid: eachElement(() => 0),
      ticksUntilDone: 0,
      stage: 3,
      unleashed: false,
      awakeTicks: 0,
      struck: [],
      infusion: null,
      rained: [],
      done: 0,
      healed: 0,
    };
    expect(after(state)).toEqual([{ kind: 'storm', player: 0, slot: 2, infusion: null }]);
    expect(after(state)).toMatchObject([{ kind: 'strike', player: 1, isGiant: false }]);
    expect(state.players[1].units).toEqual([]);
    expect(after(state)).toEqual([]);
  });

  it('is someone who lands, but not while they fly', () => {
    const state = withUnits([makeUnit('armored', { progress: 50_000, landsIn: 2 })], []);
    expect(after(state)).toEqual([]);
    expect(after(state)).toMatchObject([{ kind: 'land', player: 0, heavy: true }]);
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
