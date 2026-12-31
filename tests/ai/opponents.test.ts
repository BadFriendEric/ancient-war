import { describe, expect, it } from 'vitest';
import { createPlayers, playMatch, playOpponents } from '../../balance/scenarios';
import { OPPONENT_NAMES, type Opponent, type Preferences } from '../../src/ai/opponents';
import {
  canApply,
  type Command,
  createSim,
  DEFAULT_RULES,
  type PlayerId,
  step,
  viewFor,
  withStats,
} from '../../src/sim';

const pairs = OPPONENT_NAMES.flatMap((a) => OPPONENT_NAMES.map((b) => [a, b] as const));

describe('opponents', () => {
  it.each(pairs)('%s against %s finishes, using only possible commands', (a, b) => {
    const checked =
      (opponent: Opponent): Opponent =>
      (view, rules) => {
        const command = opponent(view, rules);
        if (command) expect(canApply(view, command, rules)).toBe(true);
        return command;
      };
    const [first, second] = createPlayers([a, b], 3);
    const { state, commands } = playMatch(createSim(3), [checked(first), checked(second)]);
    expect(state.result).not.toBeNull();
    expect(new Set(commands.map(({ player }) => player)).size).toBe(2);
  });

  it.each([20, 40, 140])('choose in time, with %i ticks to choose', (choiceTicks) => {
    const rules = withStats(DEFAULT_RULES, { 'ascensions.choiceTicks': choiceTicks });
    for (let seed = 0; seed < 20; seed++) {
      const state = createSim(seed, rules);
      state.clock = (rules.ascensions.times[0] ?? 0) - 1;
      const players = createPlayers(['adapter', 'economist'], seed);
      const chosen = new Set<PlayerId>();
      while (state.choice?.phase !== 'reveal') {
        const commands = ([0, 1] as const).flatMap((player) => {
          const command = players[player](viewFor(state, player), rules);
          if (command?.type === 'choosePower') chosen.add(player);
          return command === null ? [] : [{ tick: state.tick, player, command }];
        });
        step(state, commands, rules);
      }
      expect(chosen.size).toBe(2);
    }
  });

  it('infuse the same unit in different ways, or as preferred', () => {
    const chosen = (preferences: Preferences) => {
      const seen = new Set<string>();
      for (let seed = 0; seed < 8; seed++) {
        const players = createPlayers(['adapter', 'adapter'], seed, [preferences, preferences]);
        for (const { buildings } of playMatch(createSim(seed), players).state.players) {
          for (const one of buildings) {
            if (one?.type === 'melee' && one.infusion !== null) seen.add(one.infusion);
          }
        }
      }
      return [...seen].sort();
    };
    expect(chosen({})).toEqual(['air', 'earth', 'water']);
    // Without Reforge, which can bring other infusions to a unit.
    expect(chosen({ infusions: { melee: 'water' }, power: 'devotion' })).toEqual(['water']);
  });

  it('open with what they prefer, and call gatherers before or after the first lodge', () => {
    const firstCommands = (preferences: Preferences) => {
      const players = createPlayers(['adapter', 'adapter'], 1, [preferences, preferences]);
      const { commands } = playMatch(createSim(1), players);
      return commands
        .filter(({ player, command }) => player === 0 && command.type !== 'choosePower')
        .map(({ command }) => command);
    };
    const isPurchase = ({ type }: Command) => type === 'build' || type === 'buyGatherer';
    const grows = firstCommands({ growsFirst: true, opening: 'earth' });
    expect(grows[0]).toMatchObject({ type: 'moveGatherer', to: 'earth' });
    expect(grows.find(isPurchase)?.type).toBe('buyGatherer');
    const builds = firstCommands({ growsFirst: false, opening: 'earth' });
    expect(builds.find(isPurchase)).toMatchObject({ type: 'build', building: 'armored' });
  });

  it('do at least about as well by adapting as by not adapting', () => {
    let wins = 0;
    for (let seed = 0; seed < 100; seed++) {
      if (playOpponents(seed, ['adapter', 'steady']).state.result?.winner === 0) wins += 1;
      if (playOpponents(seed, ['steady', 'adapter']).state.result?.winner === 1) wins += 1;
    }
    expect(wins).toBeGreaterThan(85);
    // 200 whole matches.
  });
});
