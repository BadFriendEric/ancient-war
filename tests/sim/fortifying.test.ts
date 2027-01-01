import { describe, expect, it } from 'vitest';
import {
  buildingStats,
  canApply,
  type Command,
  createGatherer,
  DEFAULT_RULES,
  eachElement,
  isFortified,
  type SimState,
  step,
  viewFor,
} from '../../src/sim';
import { createSim, freeIncome, stepWithoutGifts } from './helpers';

const { gathererWalkTicks: walk, units, refundPercent } = DEFAULT_RULES;
const { cost } = buildingStats('melee', DEFAULT_RULES);

/** Three gatherers, with buildings on the first two slots. */
function village(): SimState {
  const state = createSim(1);
  const [player] = state.players;
  player.gatherers = [0, 1, 2].map((id) => createGatherer(id, 'fire'));
  for (const slot of [0, 1]) {
    player.buildings[slot] = {
      type: 'melee',
      level: 1,
      infusion: null,
      paid: { ...cost },
      ticksUntilDone: units.melee.spawnInterval,
      sent: 0,
    };
  }
  return state;
}

const send = (state: SimState, command: Command) => {
  step(state, [{ tick: state.tick, player: 0, command }]);
};
const run = (state: SimState, ticks: number) => {
  const end = state.clock + ticks;
  while (state.clock < end) stepWithoutGifts(state);
};
const fortify = (gatherer: number, slot: number): Command => ({ type: 'fortify', gatherer, slot });
const possible = (state: SimState, command: Command) =>
  canApply(viewFor(state, 0), command, DEFAULT_RULES);
const find = (state: SimState, id: number) =>
  state.players[0].gatherers.find((gatherer) => gatherer.id === id);

describe('fortifying', () => {
  it('is for any gatherer except one who plants, one in each building', () => {
    const state = village();
    Object.assign(find(state, 2) ?? {}, { planting: { bud: 'frenzy', ticksLeft: 9 } });
    expect(possible(state, fortify(2, 0))).toBe(false);
    expect(possible(state, fortify(0, 5))).toBe(false);
    expect(possible(state, fortify(0, 99))).toBe(false);
    expect(possible(state, fortify(0, 0))).toBe(true);
    send(state, fortify(0, 0));
    expect(possible(state, fortify(1, 0))).toBe(false);
    expect(possible(state, fortify(1, 1))).toBe(true);
  });

  it('takes the usual walk, and then makes the building half as fast again', () => {
    const state = village();
    const [player] = state.players;
    send(state, fortify(0, 0));
    run(state, walk - 1);
    expect(isFortified(player, 0)).toBe(false);
    run(state, 1);
    expect(isFortified(player, 0)).toBe(true);
    const ticks = (slot: number) => player.buildings[slot]?.ticksUntilDone ?? 0;
    expect(ticks(0) / ticks(1)).toBeCloseTo(2 / 3, 1);

    const { interval } = buildingStats('melee', DEFAULT_RULES, true);
    const normal = units.melee.spawnInterval;
    expect(interval).toBe(Math.floor((normal * 2) / 3));
    const before = player.nextUnitId;
    run(state, 6 * interval);
    // Six from the fortified building and four from the other, with the champion.
    expect(player.nextUnitId - before).toBe(6 + 4 + 1);
  });

  it('gathers and learns nothing meanwhile', () => {
    const state = village();
    const [player] = state.players;
    player.gatherers = [createGatherer(0, 'water')];
    send(state, fortify(0, 0));
    const { resources } = player;
    const before = { ...resources };
    run(state, 380);
    // Only what comes in by itself.
    expect(resources).toEqual(eachElement((element) => before[element] + freeIncome(380)));
    expect(find(state, 0)?.experience.water).toBe(0);
  });

  it('can be ended at any time, without ever saving time by coming and going', () => {
    const state = village();
    const [player] = state.players;
    for (let i = 0; i < 40; i++) {
      send(state, fortify(0, 0));
      send(state, { type: 'moveGatherer', gatherer: 0, to: 'fire' });
    }
    expect(find(state, 0)).toMatchObject({ at: 'fire', fortifying: null });
    const [first, second] = player.buildings;
    expect(first?.ticksUntilDone).toBeGreaterThanOrEqual((second?.ticksUntilDone ?? 0) - 40);
    run(state, walk + 1);
    expect(find(state, 0)?.walking).toBeNull();
  });

  it('can move on to another building', () => {
    const state = village();
    const [player] = state.players;
    send(state, fortify(0, 0));
    run(state, walk + 1);
    send(state, fortify(0, 1));
    expect(isFortified(player, 0)).toBe(false);
    run(state, walk + 1);
    expect(isFortified(player, 1)).toBe(true);
  });

  it('sends the gatherer back to its last site when the building is sold', () => {
    const state = village();
    const [player] = state.players;
    player.resources = eachElement(() => 0);
    send(state, fortify(0, 0));
    run(state, walk + 1);
    const { fire } = player.resources;
    send(state, { type: 'sell', slot: 0 });
    expect(player.resources.fire - fire).toBeGreaterThanOrEqual((cost.fire * refundPercent) / 100);
    expect(find(state, 0)).toMatchObject({
      at: 'fire',
      fortifying: null,
      walking: { from: 'building' },
    });
    run(state, walk + 1);
    expect(find(state, 0)?.walking).toBeNull();
  });

  it('lets whoever never worked anywhere wait at the tree again once it is sold', () => {
    const state = village();
    state.players[0].gatherers = [createGatherer(0, null)];
    send(state, fortify(0, 0));
    run(state, walk + 1);
    expect(isFortified(state.players[0], 0)).toBe(true);
    send(state, { type: 'sell', slot: 0 });
    expect(find(state, 0)).toMatchObject({ at: null, fortifying: null, walking: null });
  });
});
