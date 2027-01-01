import { describe, expect, it } from 'vitest';
import {
  gathererOptions,
  gathererTitle,
  placeOptions,
  popupTitle,
  wheel,
} from '../../src/render/placeOptions';
import {
  BEATS,
  createGatherer,
  createSim,
  DEFAULT_RULES,
  eachElement,
  ELEMENTS,
  type UpgradeId,
  viewFor,
} from '../../src/sim';

function start() {
  const state = createSim(1);
  state.countdown = 0;
  return { own: state.players[0], view: () => viewFor(state, 0) };
}

describe('placeOptions', () => {
  it('leaves an empty plot to the menu for building', () => {
    expect(placeOptions(4, start().view(), DEFAULT_RULES)).toEqual([]);
  });

  it('offers to sell a building for half of what was paid', () => {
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
    const [about, infuse, sell] = placeOptions(2, view(), DEFAULT_RULES);
    expect(about?.command).toBeNull();
    expect(infuse?.name).toBe('Infuse');
    expect(sell?.command).toEqual({ type: 'sell', slot: 2 });
    expect(sell?.amounts).toEqual(ELEMENTS.map((element) => ({ element, text: '+30' })));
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
      lines: ['weak to Water', 'Stone Skin'],
    });
    const command = { type: 'levelUp', slot: 2, infusion: null };
    expect(placeOptions(2, view(), DEFAULT_RULES)[1]).toMatchObject({ command, possible: true });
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
    expect(cards.map(({ name, lines, possible }) => [name, lines[0], possible])).toEqual([
      ['Water', 'Wellspring', true],
      ['Earth', 'Stone Skin', false],
      ['Air', 'Twin Blades', false],
    ]);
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
        done: 0,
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
    own.gatherers = [{ ...createGatherer(0, 'fire'), evolved: 'gathering' }];
    own.buildings[2] = {
      type: 'healingPool',
      paid,
      ticksUntilDone: 0,
      stage: 0,
      unleashed: false,
      awakeTicks: 0,
      struck: [],
      done: 1240,
    };
    const shown = () =>
      placeOptions(2, view(), DEFAULT_RULES)
        .map(({ name, lines }) => [name, ...lines].join(' '))
        .join(' / ');
    expect(shown()).toMatch(/Heals your units nearby.*Healed 1,240 health so far.*effect.*Sell/);
    own.buildings[4] = {
      type: 'watchfire',
      paid,
      ticksUntilDone: 0,
      stage: 0,
      unleashed: false,
      awakeTicks: 0,
      struck: [],
      done: 1240,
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
      done: 1,
    };
    expect(shown()).toMatch(/Sent 1 extra unit so far.*in 2 s.*speed.*Sell/);
    expect(placeOptions(2, view(), DEFAULT_RULES).at(-1)?.command).toEqual({
      type: 'sell',
      slot: 2,
    });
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
    const evolved = { ...createGatherer(3, 'fire'), evolved: 'damage' } as const;
    own.gatherers = [createGatherer(0, 'fire'), evolved];
    const [, , fortify] = placeOptions(2, view(), DEFAULT_RULES);
    expect(fortify).toMatchObject({
      command: { type: 'fortify', gatherer: 3, slot: 2 },
      possible: true,
    });
    const fortifying = { slot: 2, walkTicksLeft: 0, arrived: true };
    own.gatherers = [createGatherer(0, 'fire'), { ...evolved, fortifying }];
    expect(placeOptions(2, view(), DEFAULT_RULES)[2]).toMatchObject({
      command: null,
      opens: { kind: 'gatherer', id: 3 },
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
    expect(options()[1]?.lines).toEqual(['1200 health', '40 damage']);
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
      ['ranged', 'armored', 'antiArmor'].map((to) => ({ type: 'reforge', slot: 2, to })),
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

  it('shows all upgrades in the Spirit Tree, and whoever is evolving there', () => {
    const { own, view } = start();
    const evolving = { upgrade: 'health', walkTicksLeft: 0, ticksLeft: 190 } as const;
    own.gatherers = [{ ...createGatherer(3, 'earth'), learned: ['earth'], evolving }];
    own.upgrades = ['damage'];
    const options = placeOptions('tree', view(), DEFAULT_RULES);
    expect(options.filter(({ banner }) => !banner)).toHaveLength(10);
    expect(
      options
        .filter(({ opens }) => opens?.kind === 'gatherer' && opens.id === 3)
        .map(({ amounts }) => amounts),
    ).toEqual([[{ element: 'earth', text: '10 s' }]]);
    expect(
      options.flatMap(({ amounts }) => amounts).filter(({ text }) => text === 'Yours'),
    ).toEqual([{ element: 'fire', text: 'Yours' }]);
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
  function select(changes: Partial<ReturnType<typeof createGatherer>>, upgrades: UpgradeId[] = []) {
    const { own, view } = start();
    own.resources = eachElement(() => 1000);
    const gatherer = { ...createGatherer(0, 'fire'), ...changes };
    own.gatherers = [gatherer];
    own.upgrades = upgrades;
    return {
      options: gathererOptions(gatherer, view(), DEFAULT_RULES),
      title: gathererTitle(gatherer, view()),
    };
  }

  it('only has a title while it waits to start somewhere', () => {
    const { options, title } = select({ at: null });
    expect(options).toEqual([]);
    expect(title).toMatch(/^Tap where \w+ starts$/);
  });

  it('says where it starts during the countdown, while you can still change it', () => {
    const { view } = start();
    const counting = { ...view(), countdown: 20 };
    const gatherer = createGatherer(0, 'fire');
    expect(gathererOptions(gatherer, counting, DEFAULT_RULES)).toEqual([]);
    expect(gathererTitle(gatherer, counting)).toMatch(/starts at Fire/);
  });

  it('is offered both upgrades when it is ready, unless they are taken', () => {
    const { options, title } = select({ learned: ['fire'] }, ['damage']);
    const [economy, army] = options;
    expect(title).toContain('can evolve');
    expect(economy).toMatchObject({
      command: { type: 'evolve', gatherer: 0, upgrade: 'gathering' },
      possible: true,
      ready: true,
      closes: true,
    });
    expect(army).toMatchObject({ possible: false, ready: false, lines: ['Taken'] });
  });

  it('only has a title once it has evolved, so that no building is hidden', () => {
    const { options, title } = select({ learned: ['water'], evolved: 'healing' });
    expect(options).toEqual([]);
    expect(title).toContain('(Healing): tap a site or a building');
  });

  it('can be told where to go after evolving, but nobody can join it on the way', () => {
    const evolving = { upgrade: 'health', walkTicksLeft: 9, ticksLeft: 190 } as const;
    const { options, title } = select({ evolving });
    expect(options).toEqual([]);
    expect(title).toContain('afterwards');
  });
});
