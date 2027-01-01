import { describe, expect, it } from 'vitest';
import { BUILD_TABS, buildCards, swapInfo } from '../../src/render/buildTabs';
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
  // Everything is open.
  state.clock = 7_300;
  const cards = (tab: (typeof BUILD_TABS)[number]) => buildCards(tab, 4, viewFor(state, 0), rules);
  return { state, own: state.players[0], cards };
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

  it('shows what opens later, and how long that takes', () => {
    const { state, own, cards } = start();
    own.resources = eachElement(() => 1000);
    const card = () => cards('special').find(({ type }) => type === 'hawkRider');
    expect(card()).toMatchObject({ opensIn: null, isNews: true, possible: true });
    state.clock = 3_599 - 25;
    expect(card()).toMatchObject({ opensIn: '0:02', isNews: false, possible: false });
    expect(cards('units')[0]).toMatchObject({ opensIn: null, isNews: false, possible: true });
  });

  it('offers everything else for a plot that is taken, and what selling returns', () => {
    const { state, own, cards } = start();
    own.resources = eachElement(() => 1000);
    expect(swapInfo(4, viewFor(state, 0), DEFAULT_RULES)).toBeNull();
    const paid = { ...eachElement(() => 0), fire: 100 };
    own.buildings[4] = {
      type: 'melee',
      level: 1,
      infusion: null,
      paid,
      ticksUntilDone: 10,
      sent: 0,
    };
    expect(cards('units').map(({ type }) => type)).toEqual(['ranged', 'armored', 'antiArmor']);
    const ram = cards('special').find(({ type }) => type === 'ramBearer');
    expect(ram).toMatchObject({
      command: { type: 'swap', slot: 4, building: 'ramBearer' },
      price: [{ element: 'earth', text: '100' }],
      possible: true,
    });
    expect(swapInfo(4, viewFor(state, 0), DEFAULT_RULES)).toEqual({
      name: 'Ember Dancer',
      paid: [{ element: 'fire', text: '100' }],
      sell: {
        command: { type: 'sell', slot: 4 },
        line: 'Get back half',
        back: [{ element: 'fire', text: '+50' }],
      },
    });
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
