import { describe, expect, it } from 'vitest';
import { createPlayers, playMatch } from '../../balance/scenarios';
import type { Preferences } from '../../src/ai/opponents';
import {
  createSim,
  DEFAULT_RULES,
  frontOf,
  HUT_TYPES,
  isHutType,
  LANE_LENGTH,
  TICK_RATE,
  withStats,
} from '../../src/sim';
import { mirrored } from '../sim/helpers';

describe('opponents and huts', () => {
  it('build huts now and then, and one again and again if it is their favourite', () => {
    const built = (preferences: Preferences) => {
      const seen = new Set<string>();
      for (let seed = 0; seed < 12; seed++) {
        const players = createPlayers(['adapter', 'adapter'], seed, [preferences, preferences]);
        for (const { command } of playMatch(createSim(seed), players).commands) {
          if (command.type === 'build' && isHutType(command.building)) seen.add(command.building);
        }
      }
      return [...seen].sort();
    };
    expect(built({})).toEqual([...HUT_TYPES].sort());
    expect(built({ huts: false })).toEqual([]);
    expect(built({ favourite: 'warDrums' })).toEqual(['warDrums']);
  });

  it('hatch their eggs at different sizes', () => {
    const rules = withStats(DEFAULT_RULES, { sandbox: 1 });
    const sizes = new Set<number>();
    for (let seed = 0; seed < 8; seed++) {
      const preferences = { favourite: 'beastNest' } as const;
      const [first, second] = createPlayers(['adapter', 'adapter'], seed, [preferences, {}]);
      const watched: typeof first = (view, now) => {
        for (const { beast } of view.own.units) if (beast !== null) sizes.add(beast.size);
        return first(view, now);
      };
      playMatch(createSim(seed, rules), [watched, second], rules);
    }
    expect([...sizes].sort()).toEqual([1, 2, 3]);
  });

  it('build one thing at a time in the sandbox, and nothing while asleep', () => {
    const rules = withStats(DEFAULT_RULES, { sandbox: 1 });
    const purchases = (preferences: Preferences) => {
      const players = createPlayers(['adapter', 'adapter'], 1, [preferences, preferences]);
      const { commands } = playMatch(createSim(1, rules), players, rules);
      return commands
        .filter(
          ({ player, command }) => player === 0 && ['build', 'buyGatherer'].includes(command.type),
        )
        .map(({ tick }) => tick);
    };
    const ticks = purchases({});
    expect(ticks.length).toBeGreaterThan(4);
    ticks.slice(1).forEach((tick, i) => {
      expect(tick - (ticks[i] ?? 0)).toBeGreaterThanOrEqual(10 * TICK_RATE);
    });
    expect(purchases({ asleep: true })).toEqual([]);
  });

  it.each(HUT_TYPES)('give an exact mirror image with %s, and never pass each other', (type) => {
    const rules = withStats(DEFAULT_RULES, { sandbox: 1 });
    const names = ['adapter', 'steady'] as const;
    const preferences = [{ favourite: type }, { favourite: type }] as const;
    for (let seed = 0; seed < 3; seed++) {
      let closest = LANE_LENGTH;
      const [first, second] = createPlayers(names, seed, preferences);
      const watched: typeof first = (view, now) => {
        // Hawk Riders fly over the enemy. Everyone else has to stay in front of them.
        closest = Math.min(
          closest,
          LANE_LENGTH - frontOf(view.own.units) - frontOf(view.enemy.units),
        );
        return first(view, now);
      };
      const { state } = playMatch(createSim(seed, rules), [watched, second], rules);
      const [third, fourth] = createPlayers(names, seed, preferences);
      const swapped = playMatch(mirrored(createSim(seed, rules)), [fourth, third], rules);
      expect(mirrored(swapped.state)).toEqual(state);
      expect(closest).toBeGreaterThan(0);
    }
  });
});
