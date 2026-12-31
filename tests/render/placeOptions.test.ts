import { describe, expect, it } from 'vitest';
import { placeOptions } from '../../src/render/placeOptions';
import {
  createGatherer,
  createSim,
  DEFAULT_RULES,
  eachElement,
  ELEMENTS,
  viewFor,
} from '../../src/sim';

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
    const { shrineCost } = DEFAULT_RULES.favor;
    own.buildings[2] = { type: 'shrine', paid: shrineCost, ticksUntilDone: 10 };
    const [about, sell] = placeOptions(2, view(), DEFAULT_RULES);
    expect(about?.command).toBeNull();
    expect(sell?.command).toEqual({ type: 'sell', slot: 2 });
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

  it('shows everyone at a site, those on their way, and room for one more', () => {
    const { own, view } = start();
    own.resources = eachElement(() => 1000);
    own.gatherers = [
      { ...createGatherer(7, 'air'), walking: { from: 'fire', ticksLeft: 10 } },
      { ...createGatherer(5, 'air'), learned: ['fire'] },
      createGatherer(6, 'earth'),
    ];
    const options = placeOptions('air', view(), DEFAULT_RULES);
    expect(options.map(({ opens }) => opens)).toEqual([5, 7, null]);
    expect(options.map(({ ready }) => ready)).toEqual([true, false, false]);
    expect(options[0]?.experience).toEqual([{ element: 'fire', share: 1 }]);
    expect(options[2]?.command).toEqual({ type: 'buyGatherer', element: 'air' });
  });

  it('offers to move the chosen gatherer to every other site', () => {
    const { view } = start();
    const options = placeOptions('fire', view(), DEFAULT_RULES, 0);
    expect(options.map(({ command }) => command)).toEqual(
      (['water', 'earth', 'air'] as const).map((to) => ({
        type: 'moveGatherer',
        gatherer: 0,
        to,
      })),
    );
    expect(options.every(({ possible }) => possible)).toBe(true);
  });

  it('offers both upgrades to a gatherer who is ready, unless they are taken', () => {
    const { own, view } = start();
    own.gatherers = [{ ...createGatherer(0, 'fire'), learned: ['fire'] }];
    own.upgrades = ['damage'];
    const [economy, army, ...moves] = placeOptions('fire', view(), DEFAULT_RULES, 0);
    expect(economy).toMatchObject({
      command: { type: 'evolve', gatherer: 0, upgrade: 'gathering' },
      possible: true,
      ready: true,
    });
    expect(army).toMatchObject({ possible: false, ready: false });
    expect(army?.amounts).toEqual([{ currency: 'fire', text: 'Taken' }]);
    expect(moves).toHaveLength(3);
  });

  it('shows all upgrades in the great lodge, and whoever is evolving there', () => {
    const { own, view } = start();
    const evolving = { upgrade: 'health', walkTicksLeft: 0, ticksLeft: 190 } as const;
    own.gatherers = [{ ...createGatherer(3, 'earth'), learned: ['earth'], evolving }];
    own.upgrades = ['damage'];
    const options = placeOptions('lodge', view(), DEFAULT_RULES);
    expect(options).toHaveLength(8);
    expect(options.filter(({ opens }) => opens === 3).map(({ amounts }) => amounts)).toEqual([
      [{ currency: 'earth', text: '10 s' }],
    ]);
    expect(
      options.flatMap(({ amounts }) => amounts).filter(({ text }) => text === 'Yours'),
    ).toEqual([{ currency: 'fire', text: 'Yours' }]);
    // It is in the lodge now, not at its site.
    expect(placeOptions('earth', view(), DEFAULT_RULES)).toHaveLength(1);
    expect(placeOptions('lodge', view(), DEFAULT_RULES, 3).map(({ name }) => name)).toEqual([
      'Then to',
      'Then to',
      'Then to',
    ]);
  });

  it('goes back to the site once the chosen gatherer has left it', () => {
    const { view } = start();
    const elsewhere = placeOptions('water', view(), DEFAULT_RULES, 0);
    expect(elsewhere).toEqual(placeOptions('water', view(), DEFAULT_RULES));
  });
});
