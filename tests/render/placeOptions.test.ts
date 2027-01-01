import { describe, expect, it } from 'vitest';
import { gathererTitle, placeOptions, popupTitle, wheel } from '../../src/render/placeOptions';
import {
  BEATS,
  BUD_IDS,
  createGatherer,
  createSim,
  DEFAULT_RULES,
  eachElement,
  ELEMENTS,
  type ElementType,
  type Gatherer,
  HUT_TYPES,
  type Hut,
  viewFor,
} from '../../src/sim';
import { hut } from '../sim/helpers';

/** A gatherer whose whole ring has one element. */
const full = (id: number, element: ElementType): Gatherer => ({
  ...createGatherer(id, element),
  experience: { ...eachElement(() => 0), [element]: DEFAULT_RULES.gatherers.learnedAt * 100 },
});

function start() {
  const state = createSim(1);
  state.countdown = 0;
  return { own: state.players[0], view: () => viewFor(state, 0) };
}

describe('placeOptions', () => {
  it('leaves an empty plot to the menu for building', () => {
    expect(placeOptions(4, start().view(), DEFAULT_RULES)).toEqual([]);
  });

  it('offers to swap or sell a building, which the menu for building shows', () => {
    const { own, view } = start();
    const paid = eachElement(() => 60);
    own.buildings[2] = {
      type: 'melee',
      level: 1,
      infusion: null,
      paid,
      ticksUntilDone: 10,
      sent: 0,
    };
    const [about, infuse, , swap] = placeOptions(2, view(), DEFAULT_RULES);
    expect(about?.command).toBeNull();
    expect(infuse?.name).toBe('Infuse');
    expect(swap?.opens).toEqual({ kind: 'place', place: 2, menu: 'swap' });
    expect(placeOptions(2, view(), DEFAULT_RULES, 'swap')).toEqual([]);
  });

  it('names the level of a lodge and offers the next one, until the last', () => {
    const { own, view } = start();
    own.resources = eachElement(() => 1000);
    const paid = eachElement(() => 60);
    own.buildings[2] = {
      type: 'melee',
      level: 2,
      infusion: 'earth',
      paid,
      ticksUntilDone: 10,
      sent: 0,
    };
    expect(popupTitle(2, view(), DEFAULT_RULES)).toBe('Ember Dancer, level 2 of 3');
    expect(placeOptions(2, view(), DEFAULT_RULES)[0]).toMatchObject({
      name: 'Beats Air',
      lines: ['weak to Water'],
    });
    expect(placeOptions(2, view(), DEFAULT_RULES)[1]).toMatchObject({
      name: 'Rooted',
      element: 'earth',
      command: null,
    });
    const command = { type: 'levelUp', slot: 2, infusion: null };
    expect(placeOptions(2, view(), DEFAULT_RULES)[2]).toMatchObject({ command, possible: true });
    own.buildings[2].level = 3;
    expect(placeOptions(2, view(), DEFAULT_RULES)).not.toContainEqual(
      expect.objectContaining({ command }),
    );
  });

  it('lets you choose one of three infusions for a lodge of level 1', () => {
    const { own, view } = start();
    own.resources = { ...eachElement(() => 0), water: 1000 };
    const paid = eachElement(() => 60);
    own.buildings[2] = {
      type: 'melee',
      level: 1,
      infusion: null,
      paid,
      ticksUntilDone: 10,
      sent: 0,
    };
    const infuse = placeOptions(2, view(), DEFAULT_RULES)[1];
    expect(infuse?.opens).toEqual({ kind: 'place', place: 2, menu: 'infuse' });
    const cards = placeOptions(2, view(), DEFAULT_RULES, 'infuse');
    expect(cards.map(({ name, possible }) => [name, possible])).toEqual([
      ['Water: Wellspring', true],
      ['Earth: Rooted', false],
      ['Air: Gust', false],
    ]);
    expect(cards.every(({ details }) => details !== null)).toBe(true);
    expect(cards[0]?.command).toEqual({ type: 'levelUp', slot: 2, infusion: 'water' });
    // Once it is infused, the usual cards are back.
    Object.assign(own.buildings[2], { level: 2, infusion: 'water' });
    expect(placeOptions(2, view(), DEFAULT_RULES, 'infuse')[0]?.name).toBe('Beats Air');
  });

  it('offers to hatch an egg once it is large enough, and says what waiting brings', () => {
    const { own, view } = start();
    const { interval } = DEFAULT_RULES.huts.beastNest;
    const cards = (stage: number, grown: number) => {
      own.buildings[2] = {
        type: 'beastNest',
        paid: eachElement(() => 0),
        ticksUntilDone: ((interval ?? 0) * (100 - grown)) / 100,
        stage,
        unleashed: false,
        awakeTicks: 0,
        struck: [],
        infusion: null,
        rained: [],
        done: 0,
        healed: 0,
      };
      return placeOptions(2, view(), DEFAULT_RULES).slice(0, 2);
    };
    expect(cards(1, 25)).toMatchObject([
      { name: 'What it does', command: null },
      { name: 'Beast', lines: ['in 60 s', '2× champion'] },
    ]);
    expect(cards(3, 50)).toMatchObject([
      { ready: true, possible: true, command: { type: 'unleash', slot: 2 } },
      { name: 'Great Beast', lines: ['in 60 s', '3× champion'] },
    ]);
    expect(cards(4, 75)).toMatchObject([
      { lines: ['Great Beast:', '3× champion'] },
      { name: 'Ancient One', lines: ['in 60 s', '4× champion'] },
    ]);
  });

  it('explains a hut, offers a helper what it improves, and sells it', () => {
    const { own, view } = start();
    const paid = { ...eachElement(() => 0), water: 100 };
    own.gatherers = [createGatherer(0, 'fire')];
    own.buildings[2] = {
      type: 'healingPool',
      paid,
      ticksUntilDone: 0,
      stage: 0,
      unleashed: false,
      awakeTicks: 0,
      struck: [],
      infusion: null,
      rained: [],
      done: 1240,
      healed: 0,
    };
    const shown = () =>
      placeOptions(2, view(), DEFAULT_RULES)
        .map(({ name, lines }) => [name, ...lines].join(' '))
        .join(' / ');
    expect(shown()).toMatch(/Heals your units nearby.*Infuse.*effect.*Swap or sell/);
    expect(popupTitle(2, view(), DEFAULT_RULES)).toBe('Healing Pool: healed 1,240 health so far');
    own.buildings[4] = {
      type: 'watchfire',
      paid,
      ticksUntilDone: 0,
      stage: 0,
      unleashed: false,
      awakeTicks: 0,
      struck: [],
      infusion: null,
      rained: [],
      done: 1240,
      healed: 0,
    };
    expect(placeOptions(4, view(), DEFAULT_RULES)[2]?.name).toBe('Waits');
    own.buildings[2] = {
      type: 'warDrums',
      paid,
      ticksUntilDone: 30,
      stage: 0,
      unleashed: false,
      awakeTicks: 0,
      struck: [],
      infusion: null,
      rained: [],
      done: 1,
      healed: 0,
    };
    expect(shown()).toMatch(/in 2 s.*speed.*Swap or sell/);
    expect(popupTitle(2, view(), DEFAULT_RULES)).toBe('War Drums: sent 1 extra unit so far');
  });

  it('says what strikes healed, if a hut was infused with Water', () => {
    const { own, view } = start();
    const struck = { done: 1240, healed: 980, infusion: 'water' } as const;
    own.buildings[2] = { ...hut('sleepingGiant'), ...struck };
    expect(popupTitle(2, view(), DEFAULT_RULES)).toBe(
      'Sleeping Giant: crushed 1,240 damage, healed 980 health',
    );
    own.buildings[2] = { ...hut('watchfire'), ...struck, done: 0 } as (typeof own.buildings)[2];
    expect(popupTitle(2, view(), DEFAULT_RULES)).toBe('Watchfire: healed 980 health so far');
    own.buildings[2] = hut('watchfire');
    expect(popupTitle(2, view(), DEFAULT_RULES)).toBe('Watchfire');
  });

  it('lets you infuse a hut, and then says what that does here', () => {
    const { own, view } = start();
    own.buildings[2] = hut('healingPool');
    own.resources = { ...eachElement(() => 0), fire: 100 };
    const find = (name: string) =>
      placeOptions(2, view(), DEFAULT_RULES).find((one) => one.name === name);
    expect(find('Infuse')?.opens).toEqual({ kind: 'place', place: 2, menu: 'infuse' });
    expect(popupTitle(2, view(), DEFAULT_RULES, 'infuse')).toMatch(/^Infuse this Healing Pool/);
    const cards = placeOptions(2, view(), DEFAULT_RULES, 'infuse');
    expect(cards.map(({ element, possible }) => [element, possible])).toEqual([
      ['fire', true],
      ['earth', false],
      ['air', false],
    ]);
    expect(cards[0]).toMatchObject({
      command: { type: 'infuse', slot: 2, element: 'fire' },
      amounts: [{ element: 'fire', text: '100' }],
      lines: ['Nearby units burn enemies,', 'hotter each hit'],
    });
    own.buildings[2].infusion = 'fire';
    expect(find('Infuse')).toBeUndefined();
    expect(find('Embers')).toMatchObject({ command: null, element: 'fire' });
    // The choice is over, so its usual cards are back.
    expect(placeOptions(2, view(), DEFAULT_RULES, 'infuse')[0]?.name).toBe('What it does');
  });

  it('never needs more than one row for the panel of a building', () => {
    const { own, view } = start();
    for (const type of HUT_TYPES) {
      for (const infusion of [null, ...ELEMENTS]) {
        own.buildings[2] = { ...hut(type), infusion, done: 9 } as Hut;
        const cards = placeOptions(2, view(), DEFAULT_RULES);
        expect(cards.length, type).toBeLessThanOrEqual(5);
      }
    }
  });

  it('offers to fortify a building, and then selects whoever helps there', () => {
    const { own, view } = start();
    const paid = eachElement(() => 60);
    own.buildings[2] = {
      type: 'melee',
      level: 1,
      infusion: null,
      paid,
      ticksUntilDone: 10,
      sent: 0,
    };
    // From the site where most work, whoever has the least to lose.
    const learned = { ...createGatherer(3, 'fire'), experience: eachElement(() => 900) };
    const [alone, helper] = [createGatherer(0, 'air'), createGatherer(5, 'fire')];
    own.gatherers = [alone, learned, helper];
    const [, , fortify] = placeOptions(2, view(), DEFAULT_RULES);
    expect(fortify).toMatchObject({
      command: { type: 'fortify', gatherer: 5, slot: 2 },
      possible: true,
    });
    helper.fortifying = { slot: 2, walkTicksLeft: 0, arrived: true };
    expect(placeOptions(2, view(), DEFAULT_RULES)[2]).toMatchObject({
      command: null,
      opens: { kind: 'gatherer', id: 5 },
    });
  });

  it('shows your element, how strong your champion is, and everything you chose', () => {
    const { own, view } = start();
    const options = () => placeOptions('champion', view(), DEFAULT_RULES);
    expect(options().map(({ name }) => name)).toEqual(['No element yet', 'Champion']);
    own.gathered = { ...eachElement(() => 0), air: 1000, fire: 500 };
    own.champion.powers = [
      { kind: 'order', element: 'air' },
      { kind: 'wildCard', card: 'reforge' },
    ];
    own.champion.growth = 1;
    expect(options().map(({ name }) => name)).toEqual([
      'Your element: Air',
      'Champion',
      'Sky\u2019s Wrath',
      'Reforge',
    ]);
    expect(options()[0]?.experience).toContainEqual({ element: 'fire', share: 0.5 });
    expect(options()[0]?.amounts).toContainEqual({ element: 'air', text: '10' });
    expect(options()[1]?.lines).toEqual(['2400 health', '80 damage']);
    expect(options().every(({ command }) => command === null)).toBe(true);
  });

  it('offers to turn a lodge into another type, while some are left', () => {
    const { own, view } = start();
    const paid = eachElement(() => 60);
    own.buildings[2] = {
      type: 'melee',
      level: 1,
      infusion: null,
      paid,
      ticksUntilDone: 10,
      sent: 0,
    };
    const names = () => placeOptions(2, view(), DEFAULT_RULES).map(({ name }) => name);
    expect(names()).not.toContain('Reforge');
    own.champion.powers = [{ kind: 'wildCard', card: 'reforge' }];
    const card = placeOptions(2, view(), DEFAULT_RULES).find(({ name }) => name === 'Reforge');
    expect(card?.opens).toEqual({ kind: 'place', place: 2, menu: 'reforge' });
    const cards = placeOptions(2, view(), DEFAULT_RULES, 'reforge');
    expect(cards.map(({ command }) => command)).toEqual(
      ['ranged', 'armored', 'antiArmor', 'ashHound'].map((to) => ({
        type: 'reforge',
        slot: 2,
        to,
      })),
    );
    expect(cards.every(({ possible, closes }) => possible && closes)).toBe(true);
    own.reforged = DEFAULT_RULES.wildCards.reforges;
    expect(names()).not.toContain('Reforge');
  });

  it('calls a gatherer at the Spirit Tree, names what is missing most, and stops at five', () => {
    const { own, view } = start();
    own.resources = { ...eachElement(() => 1000), water: 10 };
    const call = () => placeOptions('tree', view(), DEFAULT_RULES).find(({ banner }) => banner);
    expect(call()).toMatchObject({
      possible: false,
      command: { type: 'buyGatherer' },
      lines: ['needs Water most'],
    });
    const missing = call()?.amounts.filter((amount) => amount.missing);
    expect(missing).toEqual([{ element: 'water', text: '10/75', missing: true }]);
    own.resources.water = 75;
    expect(call()?.possible).toBe(true);
    own.gatherers = [0, 1, 2, 3, 4].map((id) => createGatherer(id, 'air'));
    expect(call()).toBeUndefined();
    own.champion.powers = [{ kind: 'wildCard', card: 'sixthSoul' }];
    own.freeGatherers = 1;
    expect(call()).toMatchObject({ possible: true, lines: ['for free'], amounts: [] });
    // The sites no longer sell any.
    expect(placeOptions('air', view(), DEFAULT_RULES)).toEqual([]);
  });

  it('shows all buds of the Spirit Tree, and leads to those that a seed can open', () => {
    const { own, view } = start();
    const buds = () =>
      placeOptions('tree', view(), DEFAULT_RULES).filter(({ banner, aside }) => !banner && !aside);
    expect(buds()).toHaveLength(BUD_IDS.length);
    // One column for each element.
    expect(buds().map(({ element }) => element)).toEqual([0, 1, 2, 3].flatMap(() => [...ELEMENTS]));
    expect(buds().every(({ opens, open }) => opens === null && !open)).toBe(true);
    expect(buds().every(({ lines }) => lines.every((line) => line.length <= 24))).toBe(true);

    own.gatherers = [full(3, 'water')];
    own.tree.grown = ['calmBlood'];
    expect(buds().flatMap(({ name, open }) => (open ? [name] : []))).toEqual(['Calm Blood ✓']);
    expect(buds().flatMap(({ name, opens }) => (opens ? [[name, opens]] : []))).toEqual([
      // Its small bud is open, so the great one can follow.
      ['Return of the Tide', { kind: 'seed', id: 3 }],
      ['Flowing Wisdom', { kind: 'seed', id: 3 }],
    ]);
    own.tree.grown = ['calmBlood', 'flowingWisdom', 'highTide'];
    const closed = buds().filter(({ possible }) => !possible);
    expect(closed).toMatchObject([
      { name: 'Return of the Tide', lines: ['Closed by', 'High Tide'] },
    ]);
    own.tree.ticksUntilReady = 200;
    expect(buds().every(({ opens }) => opens === null)).toBe(true);
    expect(popupTitle('tree', view(), DEFAULT_RULES)).toContain('takes a seed in 10 s');
  });
});

describe('the wheel', () => {
  it('names every element right before the one it beats, and closes the circle', () => {
    const shown = wheel();
    expect(shown).toHaveLength(ELEMENTS.length + 1);
    expect(new Set(shown).size).toBe(ELEMENTS.length);
    expect(shown.slice(1)).toEqual(shown.slice(0, -1).map((element) => BEATS[element]));
  });
});

describe('a selected gatherer', () => {
  function titleOf(gatherer: Gatherer, countdown = 0, ticksUntilReady = 0) {
    const { own, view } = start();
    own.gatherers = [gatherer];
    own.tree.ticksUntilReady = ticksUntilReady;
    return gathererTitle(gatherer, { ...view(), countdown }, DEFAULT_RULES);
  }

  it('says what to tap', () => {
    expect(titleOf(createGatherer(0, null))).toMatch(/^Tap where \w+ starts$/);
    expect(titleOf(createGatherer(0, 'fire'), 20)).toMatch(/starts at Fire/);
    expect(titleOf(createGatherer(0, 'fire'))).toMatch(/^Tap a site or a building for/);
    expect(titleOf(full(0, 'earth'))).toMatch(/has an Earth seed/);
    expect(titleOf(full(0, 'fire'))).toMatch(/has a Fire seed. Tap the tree to plant it/);
    expect(titleOf(full(0, 'fire'), 0, 100)).toMatch(/The tree is ready in 5 s/);
    const planting = { bud: 'frenzy', ticksLeft: 9 } as const;
    expect(titleOf({ ...full(0, 'fire'), planting })).toContain('afterwards');
  });
});
