import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULES,
  type ElementType,
  experienceIn,
  gatherPercent,
  isReady,
  learningShare,
  type SimState,
  step,
} from '../../src/sim';
import { createStarted, freeIncome, stepWithoutGifts } from './helpers';

const { experienceInterval, skilledAt, learnedAt } = DEFAULT_RULES.gatherers;

/** Runs until this much match time has passed. */
function runTo(state: SimState, clock: number): void {
  while (state.clock < clock) stepWithoutGifts(state);
}

function gatherer(state: SimState, id: number) {
  const found = state.players[0].gatherers.find((candidate) => candidate.id === id);
  if (found === undefined) throw new Error(`There is no gatherer ${id}`);
  return found;
}

const move = (state: SimState, id: number, to: ElementType) => {
  const command = { type: 'moveGatherer', gatherer: id, to } as const;
  step(state, [{ tick: state.tick, player: 0, command }]);
};

describe('experience', () => {
  it('grows by 1 a second, only in the element that is gathered', () => {
    const state = createStarted(1);
    runTo(state, 10 * experienceInterval);
    expect(gatherer(state, 0).experience).toEqual({ fire: 1000, water: 0, earth: 0, air: 0 });
    expect(experienceIn(gatherer(state, 0), 'fire')).toBe(10);
  });

  it('does not grow while walking, and is kept when leaving', () => {
    const state = createStarted(1);
    runTo(state, 5 * experienceInterval);
    move(state, 0, 'air');
    while (gatherer(state, 0).walking !== null) step(state, []);
    const before = experienceIn(gatherer(state, 0), 'air');
    expect(before).toBeLessThanOrEqual(1);
    runTo(state, state.clock + 5 * experienceInterval);
    expect(experienceIn(gatherer(state, 0), 'fire')).toBe(5);
    expect(experienceIn(gatherer(state, 0), 'air')).toBe(before + 5);
  });

  it('makes gathering faster twice, then stops', () => {
    const state = createStarted(1);
    runTo(state, skilledAt * experienceInterval - 1);
    expect(gatherPercent(gatherer(state, 0), DEFAULT_RULES, 'fire')).toBe(100);
    step(state, []);
    expect(gatherPercent(gatherer(state, 0), DEFAULT_RULES, 'fire')).toBe(110);
    runTo(state, learnedAt * experienceInterval - 1);
    expect(isReady(gatherer(state, 0), state.players[0])).toBe(false);
    step(state, []);
    expect(gatherPercent(gatherer(state, 0), DEFAULT_RULES, 'fire')).toBe(120);
    expect(isReady(gatherer(state, 0), state.players[0])).toBe(true);
    runTo(state, (learnedAt + 20) * experienceInterval);
    expect(experienceIn(gatherer(state, 0), 'fire')).toBe(learnedAt);
    expect(learningShare(gatherer(state, 0), 'fire', DEFAULT_RULES)).toBe(1);
  });

  it('adds up fractions of an element exactly', () => {
    const state = createStarted(1);
    const before = state.players[0].resources.fire;
    runTo(state, (skilledAt + 10) * experienceInterval);
    const perSecond = experienceInterval / DEFAULT_RULES.gatherInterval;
    // 60 seconds, of which the last 10 bring in 10% more.
    expect(state.players[0].resources.fire - before).toBe(
      (skilledAt + 11) * perSecond + freeIncome(state.clock),
    );
  });

  it('remembers the order in which elements were learned', () => {
    const state = createStarted(1);
    gatherer(state, 0).experience.air = 9_900;
    gatherer(state, 0).experience.fire = 9_900;
    move(state, 0, 'air');
    runTo(state, 200);
    move(state, 0, 'fire');
    runTo(state, 400);
    expect(gatherer(state, 0).learned).toEqual(['air', 'fire']);
  });
});
