import { describe, expect, it } from 'vitest';
import { choicesRisen, cinematicMoment, isAscensionNear } from '../../src/render/ascensionTiming';
import {
  type DeepReadonly,
  DEFAULT_RULES,
  type Rules,
  type SimState,
  step,
  TICK_RATE,
  viewFor,
  withStats,
} from '../../src/sim';
import { createSim } from '../sim/helpers';

const moment = (state: SimState, alpha: number, rules: DeepReadonly<Rules> = DEFAULT_RULES) =>
  cinematicMoment(viewFor(state, 0), rules, alpha, false);

function atFirstAscension(): SimState {
  const state = createSim(1);
  state.clock = (DEFAULT_RULES.ascensions.times[0] ?? 0) - 1;
  step(state, []);
  return state;
}

describe('cinematicMoment', () => {
  it('is null outside an Ascension', () => {
    expect(moment(createSim(1), 0)).toBeNull();
  });

  it('runs smoothly from 0 to 1 through every phase', () => {
    const state = atFirstAscension();
    const phases: string[] = [];
    let last = 1;
    while (state.choice !== null) {
      const { phase, progress } = moment(state, 0) ?? {};
      if (phase !== phases.at(-1)) {
        phases.push(phase ?? '');
        expect(last).toBe(1);
        expect(progress).toBe(0);
      } else expect(progress).toBeCloseTo(last);
      last = moment(state, 1)?.progress ?? NaN;
      expect(last).toBeGreaterThan(progress ?? NaN);
      step(state, []);
    }
    expect(phases).toEqual(['clash', 'choosing', 'reveal']);
    expect(last).toBe(1);
  });

  it('stays between 0 and 1 when a length changes during the phase', () => {
    const state = atFirstAscension();
    for (const clashTicks of [0, 5, 200]) {
      const rules = withStats(DEFAULT_RULES, { 'ascensions.clashTicks': clashTicks });
      const { progress = NaN } = moment(state, 0.5, rules) ?? {};
      expect(progress).toBeGreaterThanOrEqual(0);
      expect(progress).toBeLessThanOrEqual(1);
    }
  });
});

describe('choicesRisen', () => {
  const risen = (
    phase: 'clash' | 'choosing' | 'reveal',
    ticksLeft: number,
    alpha: number,
    clashTicks = 60,
  ) =>
    choicesRisen(
      {
        ascension: 0,
        phase,
        ticksLeft,
        offered: {
          devotion: { kind: 'devotion', form: 'unbowed', element: 'fire' },
          order: { kind: 'order', element: 'fire' },
          wildCard: { kind: 'wildCard', card: 'reforge' },
        },
        own: null,
        enemy: null,
      },
      withStats(DEFAULT_RULES, { 'ascensions.clashTicks': clashTicks }),
      alpha,
    );

  it('starts near the end of the clash and is complete when choosing starts', () => {
    expect(risen('clash', 60, 0)).toBe(0);
    expect(risen('clash', 16, 0)).toBe(0);
    expect(risen('clash', 8, 0)).toBe(0.5);
    expect(risen('clash', 1, 1)).toBe(1);
    expect(risen('choosing', 140, 0)).toBe(1);
  });

  it('sinks during the last 0.45 seconds of the reveal', () => {
    expect(risen('reveal', 30, 0)).toBe(1);
    expect(risen('reveal', 9, 0)).toBe(1);
    expect(risen('reveal', 4.5, 0)).toBe(0.5);
    expect(risen('reveal', 1, 1)).toBe(0);
  });

  it('takes all of a short clash, and no time without one', () => {
    expect(risen('clash', 5, 0, 5)).toBe(0);
    expect(risen('clash', 1, 1, 5)).toBe(1);
    expect(risen('choosing', 140, 0, 0)).toBe(1);
  });
});

describe('isAscensionNear', () => {
  const [first = 0] = DEFAULT_RULES.ascensions.times;
  const isNear = (clock: number) => isAscensionNear({ clock, choice: null }, DEFAULT_RULES);

  it('is true shortly before an Ascension, so that its pictures can be loaded', () => {
    expect(isNear(0)).toBe(false);
    expect(isNear(first - 16 * TICK_RATE)).toBe(false);
    expect(isNear(first - 15 * TICK_RATE)).toBe(true);
    expect(isNear(first)).toBe(true);
    expect(isNear(first + 1)).toBe(false);
  });

  it('stays true while you choose', () => {
    const { clock, choice } = viewFor(atFirstAscension(), 0);
    expect(choice).not.toBeNull();
    expect(isAscensionNear({ clock: clock + 1, choice }, DEFAULT_RULES)).toBe(true);
  });
});
