import { describe, expect, it } from 'vitest';
import { placeOptions } from '../../src/render/placeOptions';
import { createSim, DEFAULT_RULES, eachElement, ELEMENTS, viewFor } from '../../src/sim';

function start() {
  const state = createSim(1);
  return { own: state.players[0], view: () => viewFor(state, 0) };
}

describe('placeOptions', () => {
  it('offers every building on an empty plot, and builds on that plot', () => {
    const { own, view } = start();
    own.resources = eachElement(() => 1000);
    const options = placeOptions(4, view(), DEFAULT_RULES);
    expect(options.map(({ building }) => building)).toEqual([
      'melee',
      'ranged',
      'armored',
      'antiArmor',
      'shrine',
    ]);
    for (const { building, command, possible } of options) {
      expect(command).toEqual({ type: 'build', building, slot: 4 });
      expect(possible).toBe(true);
    }
  });

  it('marks what you cannot afford as impossible', () => {
    const { own, view } = start();
    own.resources = { ...eachElement(() => 0), ...DEFAULT_RULES.units.melee.buildingCost };
    const possible = placeOptions(0, view(), DEFAULT_RULES).filter((option) => option.possible);
    expect(possible.map(({ building }) => building)).toEqual(['melee']);
  });

  it('offers to sell a shrine for half its cost', () => {
    const { own, view } = start();
    own.buildings[2] = { type: 'shrine', ticksUntilDone: 10 };
    const [about, sell] = placeOptions(2, view(), DEFAULT_RULES);
    expect(about?.command).toBeNull();
    expect(sell?.command).toEqual({ type: 'sell', slot: 2 });
    const { shrineCost } = DEFAULT_RULES.favor;
    expect(sell?.amounts).toEqual(
      ELEMENTS.map((element) => ({ currency: element, text: `+${shrineCost[element] / 2}` })),
    );
  });

  it('prices upgrades in Favor until a path is complete', () => {
    const { own, view } = start();
    const [first, second, third] = DEFAULT_RULES.champion.upgradeCosts;
    own.favor = 1000;
    for (const [level, cost] of [first, second, third].entries()) {
      own.champion.levels.fighter = level;
      const [fighter] = placeOptions('champion', view(), DEFAULT_RULES);
      expect(fighter?.amounts).toEqual([{ currency: 'favor', text: String(cost) }]);
      expect(fighter?.possible).toBe(true);
    }
    own.champion.levels.fighter = 3;
    const [complete] = placeOptions('champion', view(), DEFAULT_RULES);
    expect(complete?.amounts).toEqual([]);
    expect(complete?.possible).toBe(false);
  });

  it('offers to add a gatherer, or to move one from each other site', () => {
    const { own, view } = start();
    own.gatherers = (['water', 'water', 'earth', 'air'] as const).map((at, i) => {
      return { id: i + 5, at, walking: null };
    });
    const options = placeOptions('air', view(), DEFAULT_RULES);
    expect(options.map(({ command }) => command)).toEqual([
      { type: 'buyGatherer', element: 'air' },
      { type: 'moveGatherer', gatherer: -1, to: 'air' },
      { type: 'moveGatherer', gatherer: 5, to: 'air' },
      { type: 'moveGatherer', gatherer: 7, to: 'air' },
    ]);
    expect(options.map(({ possible }) => possible)).toEqual([true, false, true, true]);
  });
});
