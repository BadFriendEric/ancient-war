import { describe, expect, it } from 'vitest';
import {
  type Building,
  type Command,
  canApply,
  createGatherer,
  DEFAULT_RULES,
  eachElement,
  HUT_TYPES,
  type HutType,
  isHeld,
  isLodge,
  LANE_LENGTH,
  neighboursOf,
  PLOT_PLACES,
  type SimState,
  step,
  TICK_RATE,
  type Unit,
  viewFor,
} from '../../src/sim';
import { makeUnit, withUnits } from './helpers';

const { huts, evolving, counterPercent } = DEFAULT_RULES;

/** Beside the road at 41%. */
const MIDDLE = 2;
/** Across the river. */
const FAR = 3;

export function hut(type: HutType, ticksUntilDone = 0): Building {
  return { type, paid: eachElement(() => 0), ticksUntilDone };
}

/** An enemy that never moves, at this distance from your castle. */
function enemyAt(at: number, type: Unit['type'] = 'melee', id = 0): Unit {
  return makeUnit(type, { id, progress: LANE_LENGTH - at });
}

function withHut(type: HutType, own: Unit[], enemies: Unit[], slot = MIDDLE): SimState {
  const state = withUnits(own, enemies);
  state.players[0].buildings[slot] = hut(type);
  return state;
}

function run(state: SimState, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(state, []);
}

/** An evolved gatherer who already helps in this slot. */
function helper(slot: number) {
  return {
    ...createGatherer(0, 'fire'),
    evolved: 'gathering' as const,
    fortifying: { slot, walkTicksLeft: 0, arrived: true },
  };
}

describe('huts', () => {
  it('are built, paid for in their element, and sold like lodges', () => {
    for (const type of HUT_TYPES) {
      const state = withUnits([], []);
      const [player] = state.players;
      player.resources = eachElement(() => 500);
      const send = (command: Command) => {
        step(state, [{ tick: state.tick, player: 0, command }]);
      };
      const { element, price } = huts[type];
      send({ type: 'build', building: type, slot: 1 });
      expect(player.buildings[1]).toMatchObject({ type, paid: { [element]: price } });
      expect(player.resources[element]).toBe(500 - price);
      send({ type: 'sell', slot: 1 });
      expect(player.buildings[1]).toBeNull();
      expect(player.resources[element]).toBe(500 - price / 2);
    }
  });

  it('have no levels, infusions or other types', () => {
    const state = withHut('watchfire', [], []);
    state.players[0].resources = eachElement(() => 500);
    state.players[0].champion.powers = [{ kind: 'wildCard', card: 'reforge' }];
    const possible = (command: Command) => canApply(viewFor(state, 0), command, DEFAULT_RULES);
    expect(possible({ type: 'levelUp', slot: MIDDLE, infusion: 'air' })).toBe(false);
    expect(possible({ type: 'reforge', slot: MIDDLE, to: 'melee' })).toBe(false);
  });

  it('show the enemy only what they may see', () => {
    for (const type of HUT_TYPES) {
      const { huts: seen } = viewFor(withHut(type, [], []), 1).enemy;
      if (huts[type].seen) expect(seen).toEqual([{ type, slot: MIDDLE }]);
      else expect(seen).toEqual([]);
    }
  });

  it('are neighbours only within their row', () => {
    expect([0, 1, 3, 4, 7].map(neighboursOf)).toEqual([[1], [0, 2], [2], [5], [6]]);
  });

  it('work across the river only while one of your units is further forward', () => {
    const at = PLOT_PLACES[FAR] ?? 0;
    expect(isHeld(MIDDLE, [])).toBe(true);
    expect(isHeld(FAR, [])).toBe(false);
    expect(isHeld(FAR, [makeUnit('melee', { progress: at - 1 })])).toBe(false);
    expect(isHeld(FAR, [makeUnit('melee', { progress: at + 1 })])).toBe(true);
  });
});

describe('a Watchfire', () => {
  const at = PLOT_PLACES[MIDDLE] ?? 0;
  const { percent, giantPercent } = huts.watchfire;
  const reach = huts.watchfire.reach ?? 0;
  /** What the first second does to this enemy, in percent of its health. */
  const burnt = (type: Unit['type'], setup?: (state: SimState) => void): number => {
    const state = withHut('watchfire', [], [enemyAt(at, type)]);
    setup?.(state);
    const [enemy] = state.players[1].units;
    if (!enemy) throw new Error('No enemy');
    const full = enemy.health;
    run(state, TICK_RATE);
    return ((full - enemy.health) * 100) / full;
  };

  it('burns enemies on its stretch of road, and those it beats twice as much', () => {
    expect(burnt('armored')).toBeCloseTo(percent, 0);
    expect(burnt('stormcaller')).toBeCloseTo((percent * counterPercent) / 100, 0);
    expect(burnt('champion')).toBeCloseTo((percent * giantPercent) / 100, 0);
  });

  it('burns half as much again with a helper', () => {
    const more = burnt('armored', ({ players: [player] }) => {
      player.gatherers = [helper(MIDDLE)];
    });
    expect(more).toBeCloseTo((percent * (100 + evolving.fortifyPercent)) / 100, 0);
  });

  it('only burns the closest one, and nobody out of reach', () => {
    const enemies = [
      enemyAt(at + reach / 2, 'armored', 0),
      enemyAt(at + 100, 'armored', 1),
      enemyAt(at + 3 * reach, 'armored', 2),
    ];
    const state = withHut('watchfire', [], enemies);
    const full = enemies.map(({ health }) => health);
    run(state, TICK_RATE);
    expect(enemies.map(({ health }, i) => health < (full[i] ?? 0))).toEqual([false, true, false]);
  });

  it('treats both players the same', () => {
    const state = withHut('watchfire', [enemyAt(at)], [enemyAt(at)]);
    state.players[1].buildings[MIDDLE] = hut('watchfire');
    state.players.forEach(({ rng }) => Object.assign(rng, state.players[0].rng));
    run(state, 5 * TICK_RATE);
    const [a, b] = state.players;
    expect(a.units).toEqual(b.units);
    expect(a.buildings.filter((one) => one && !isLodge(one))).toHaveLength(1);
  });
});
