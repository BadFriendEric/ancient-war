import { describe, expect, it } from 'vitest';
import { BUILD_TABS, buildCards } from '../../src/render/buildTabs';
import {
  createSim,
  DEFAULT_RULES,
  type DeepReadonly,
  eachElement,
  HUT_TYPES,
  type Rules,
  SPECIAL_TYPES,
  UNIT_TYPES,
  viewFor,
  withStats,
} from '../../src/sim';

function start(rules: DeepReadonly<Rules> = DEFAULT_RULES) {
  const state = createSim(1);
  state.countdown = 0;
  const cards = (tab: (typeof BUILD_TABS)[number]) => buildCards(tab, 4, viewFor(state, 0), rules);
  return { own: state.players[0], cards };
}

describe('buildCards', () => {
  it('offers every building in one of the tabs, and builds on that plot', () => {
    const { own, cards } = start();
    own.resources = eachElement(() => 1000);
    own.tree.grown = ['stormcaller'];
    const all = BUILD_TABS.flatMap(cards);
    expect(all.map(({ type }) => type).sort()).toEqual([...UNIT_TYPES, ...HUT_TYPES].sort());
    for (const { type, command, possible } of all) {
      expect(command).toEqual({ type: 'build', building: type, slot: 4 });
      expect(possible).toBe(true);
    }
    expect(cards('defence')[0]).toMatchObject({ type: 'watchfire', element: 'fire' });
    expect(cards('village')[0]).toMatchObject({ type: 'warDrums', element: 'earth' });
  });

  it('says what the element of a lodge is strong and weak against', () => {
    const about = { kind: 'lodge', unit: 'melee', beats: 'air', weakTo: 'water' };
    expect(start().cards('units')[0]?.about).toEqual(about);
  });

  it('says what a special unit does instead', () => {
    const abouts = start()
      .cards('special')
      .map(({ about }) => about);
    expect(abouts).toHaveLength(SPECIAL_TYPES.length);
    for (const about of abouts) expect(about).toMatchObject({ kind: 'special' });
  });

  it('marks what you cannot afford as impossible', () => {
    const { own, cards } = start();
    own.resources = { ...eachElement(() => 0), fire: DEFAULT_RULES.lodgePrice };
    const possible = cards('units').filter((card) => card.possible);
    expect(possible.map(({ type }) => type)).toEqual(['melee']);
  });

  it('offers the Stormcaller only once it is unlocked, or in the sandbox', () => {
    const types = ({ cards }: ReturnType<typeof start>) => cards('units').map(({ type }) => type);
    expect(types(start())).not.toContain('stormcaller');
    const sandbox = start(withStats(DEFAULT_RULES, { sandbox: 1 }));
    expect(types(sandbox)).toContain('stormcaller');
    expect(sandbox.cards('village')[0]?.price).toEqual([]);
  });
});
