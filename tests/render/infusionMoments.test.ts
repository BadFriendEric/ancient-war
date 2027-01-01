import { describe, expect, it } from 'vitest';
import { infusionMoments, rememberInfusions } from '../../src/render/effects/infusionMoments';
import {
  DEFAULT_RULES as rules,
  eachElement,
  type ElementType,
  type Hut,
  type HutType,
  LANE_LENGTH,
  PLOT_PLACES,
  type SimState,
  step,
  TICK_RATE,
  viewFor,
} from '../../src/sim';
import { makeUnit, withUnits } from '../sim/helpers';

const SLOT = 2;
const place = PLOT_PLACES[SLOT] ?? 0;

const hut = (type: HutType, infusion: ElementType | null, more: Partial<Hut> = {}): Hut => ({
  type,
  paid: eachElement(() => 0),
  ticksUntilDone: 0,
  stage: 0,
  unleashed: false,
  awakeTicks: 0,
  struck: [],
  infusion,
  rained: [],
  done: 0,
  healed: 0,
  ...more,
});

/** Everything that infused buildings do within a second, seen by the player on the left. */
function second(state: SimState, ticks = TICK_RATE) {
  return Array.from({ length: ticks }, () => {
    const memory = rememberInfusions(viewFor(state, 0));
    step(state, []);
    return infusionMoments(memory, viewFor(state, 0), rules);
  }).flat();
}

/** A friend who is hurt and an enemy, both beside the hut of the first player. */
const facing = () =>
  withUnits(
    [makeUnit('armored', { id: 1, progress: place, health: 50 })],
    [makeUnit('armored', { id: 2, progress: LANE_LENGTH - place - 1_500 })],
  );

describe('what infused buildings do', () => {
  it('is a gust of a Watchfire with Air, seen by both players', () => {
    for (const owner of [0, 1] as const) {
      const state = facing();
      state.players[owner].buildings[SLOT] = hut('watchfire', 'air');
      const other = state.players[owner === 0 ? 1 : 0];
      other.units = [makeUnit('armored', { id: 2, progress: LANE_LENGTH - place })];
      state.players[owner].units = [makeUnit('armored', { id: 1, progress: place })];
      const gusts = second(state).filter(({ kind }) => kind === 'gust');
      expect(gusts).toEqual([
        { kind: 'gust', player: owner, at: place, reach: rules.huts.watchfire.reach },
      ]);
    }
  });

  it('is healing at a Watchfire with Water, and nothing without an infusion', () => {
    const state = facing();
    state.players[0].buildings[SLOT] = hut('watchfire', 'water');
    expect(second(state).map(({ kind }) => kind)).toEqual(['heal']);
    const plain = facing();
    plain.players[0].buildings[SLOT] = hut('watchfire', null);
    expect(second(plain)).toEqual([]);
  });

  it('is rain that falls once on everyone it passes', () => {
    const state = facing();
    state.players[0].buildings[SLOT] = hut('thunderhead', 'water');
    const { crossTicks } = rules.huts.thunderhead;
    const rained = second(state, crossTicks + 2).filter(({ kind }) => kind === 'rain');
    expect(rained).toHaveLength(1);
    expect(rained[0]).toMatchObject({ player: 0 });
  });

  it('is each blow of a giant, in the colour of its element', () => {
    const state = facing();
    state.players[0].buildings[SLOT] = hut('sleepingGiant', 'water', { unleashed: true });
    const { firstBlowTicks } = rules.huts.sleepingGiant;
    const moments = second(state, firstBlowTicks + 2);
    expect(moments[0]).toEqual({ kind: 'blow', player: 0, at: place, element: 'water' });
    expect(moments.slice(1).map(({ kind }) => kind)).toEqual(['heal']);
  });
});
