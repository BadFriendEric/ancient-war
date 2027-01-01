import { describe, expect, it } from 'vitest';
import {
  type BuildingType,
  canApply,
  DEFAULT_RULES,
  eachElement,
  HUT_TYPES,
  opensAt,
  step,
  UNIT_TYPES,
  viewFor,
  withStats,
} from '../../src/sim';
import { createSim } from './helpers';

const ALL = [...UNIT_TYPES, ...HUT_TYPES];
const SECOND = DEFAULT_RULES.ascensions.times[1] ?? 0;

function rich() {
  const state = createSim(1);
  state.players[0].resources = eachElement(() => 1_000);
  return state;
}

describe('chapters', () => {
  it('open half of everything from the start, and the rest with the second Ascension', () => {
    const later = ALL.filter((type) => opensAt(type, DEFAULT_RULES) > 0);
    expect(later).toEqual([
      ...['spiritHealer', 'hawkRider', 'ramBearer'],
      ...['thunderhead', 'sleepingGiant', 'mirrorPool', 'skySling'],
    ]);
    for (const type of later) expect(opensAt(type, DEFAULT_RULES)).toBe(SECOND);
  });

  it('let nobody build what is not open yet', () => {
    const state = rich();
    const possible = (building: BuildingType, rules = DEFAULT_RULES) =>
      canApply(viewFor(state, 0), { type: 'build', building, slot: 0 }, rules);
    state.clock = SECOND - 1;
    expect([possible('melee'), possible('hawkRider'), possible('mirrorPool')]).toEqual([
      true,
      false,
      false,
    ]);
    step(state, [
      { tick: state.tick, player: 0, command: { type: 'build', building: 'mirrorPool', slot: 0 } },
    ]);
    expect(state.players[0].buildings[0]).toBeNull();
    // The match stops now, and goes on once both have chosen.
    while (state.choice !== null) step(state, []);
    expect(state.clock).toBe(SECOND);
    expect([possible('hawkRider'), possible('mirrorPool')]).toEqual([true, true]);
  });

  it('are all open in the sandbox, and can be changed', () => {
    expect(opensAt('hawkRider', withStats(DEFAULT_RULES, { sandbox: 1 }))).toBe(0);
    expect(opensAt('hawkRider', withStats(DEFAULT_RULES, { 'units.hawkRider.chapter': 0 }))).toBe(
      0,
    );
    const third = withStats(DEFAULT_RULES, { 'huts.watchfire.chapter': 3 });
    expect(opensAt('watchfire', third)).toBe(DEFAULT_RULES.ascensions.times[2]);
  });
});
