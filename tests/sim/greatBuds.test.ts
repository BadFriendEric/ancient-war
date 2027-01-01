import { describe, expect, it } from 'vitest';
import {
  BUD_IDS,
  type BudId,
  BUDS,
  canApply,
  type Command,
  createGatherer,
  DEFAULT_RULES,
  ELEMENTS,
  FRUIT_IDS,
  type FruitId,
  fruitTicks,
  type Growth,
  isClosed,
  isFinished,
  isUnlocked,
  LANE_LENGTH,
  offeredBy,
  openBuds,
  recipe,
  rivalOf,
  seedFor,
  type SimState,
  step,
  type Unit,
  unitStats,
  viewFor,
  withStats,
} from '../../src/sim';
import { createPlayers, playMatch } from '../../balance/scenarios';
import { createSim, hut, makeUnit, mirrored, stepWithoutGifts } from './helpers';

const { tree, orders, gathererWalkTicks: walk, units } = DEFAULT_RULES;
const QUIET = { ticksUntilAttack: 10_000 };
const ORDER = { kind: 'order', element: 'air' } as const;

/** Player 0 has these buds, and there are no champions. */
function match(grown: readonly Growth[], own: Unit[] = [], enemies: Unit[] = []): SimState {
  const state = createSim(1);
  const [player, enemy] = state.players;
  player.tree.grown = [...grown];
  player.units = own;
  player.nextUnitId = 100;
  enemy.units = enemies;
  for (const { champion } of state.players) champion.ticksUntilReturn = Infinity;
  return state;
}

const lodge = (type: Unit['type'] & 'melee', ticksUntilDone: number) =>
  ({
    type,
    level: 1,
    infusion: null,
    paid: recipe({}),
    ticksUntilDone,
    sent: 0,
  }) as const;

function withFruit(bud: FruitId, own: Unit[] = [], enemies: Unit[] = []) {
  const state = match([bud], own, enemies);
  const fruit = { bud, ripensIn: 0, waitsFor: tree.fruitWaitTicks, picked: false };
  state.players[0].tree.fruit = [fruit];
  return { state, fruit, player: state.players[0], enemy: state.players[1] };
}

const send = (state: SimState, command: Command) => {
  step(state, [{ tick: state.tick, player: 0, command }]);
};
const possible = (state: SimState, command: Command) =>
  canApply(viewFor(state, 0), command, DEFAULT_RULES);
const use = (bud: FruitId): Command => ({ type: 'useFruit', bud });
const run = (state: SimState, ticks: number) => {
  for (let i = 0; i < ticks; i++) stepWithoutGifts(state);
};
const pick = (id: BudId) => BUDS[id];

describe('great buds', () => {
  it('need the small bud of their own twig, and close their rival', () => {
    const village = (grown: BudId[]) => match(grown).players[0];
    expect(openBuds(village([]), 'earth').sort()).toEqual(['longArms', 'thickHides']);
    expect(openBuds(village(['thickHides']), 'earth').sort()).toEqual([
      'longArms',
      'walkingMountain',
    ]);
    const both = village(['thickHides', 'longArms']);
    expect(openBuds(both, 'earth').sort()).toEqual(['walkingMountain', 'wallOfAncestors']);
    const closed = village(['thickHides', 'walkingMountain']);
    expect(openBuds(closed, 'earth')).toEqual(['longArms']);
    expect(isClosed(closed, 'wallOfAncestors')).toBe(true);
    expect(isFinished(closed, 'earth')).toBe(false);
    const done = village(['thickHides', 'walkingMountain', 'longArms']);
    expect(openBuds(done, 'earth')).toEqual([]);
    expect(isFinished(done, 'earth')).toBe(true);
  });

  it('come in pairs, one for the army and one for the village', () => {
    for (const element of ELEMENTS) {
      const great = BUD_IDS.filter(
        (id) => pick(id).element === element && pick(id).size === 'great',
      );
      expect(great.map((id) => pick(id).twig).sort()).toEqual(['army', 'village']);
      expect(rivalOf(great[0] ?? 'echo')).toBe(great[1]);
    }
  });

  it('always leave something to open on a bough that is not finished', () => {
    /** Every order in which a bough can grow, without any Command. */
    const grow = (grown: BudId[]): void => {
      const { players } = match(grown);
      for (const element of ELEMENTS) {
        const open = openBuds(players[0], element);
        expect(open.length === 0, `${element} after ${grown.join()}`).toBe(
          isFinished(players[0], element),
        );
      }
    };
    for (const element of ELEMENTS) {
      const visit = (grown: BudId[]) => {
        grow(grown);
        for (const bud of openBuds(match(grown).players[0], element)) visit([...grown, bud]);
      };
      visit([]);
    }
  });

  it('Echo is only offered to whoever has a Command', () => {
    const { players } = match(['tailwind', 'eaglesEye']);
    expect(openBuds(players[0], 'air')).toEqual(['thunder']);
    players[0].champion.powers.push(ORDER);
    expect(openBuds(players[0], 'air').sort()).toEqual(['echo', 'thunder']);
  });

  it('a storm seed unlocks the Stormcaller, and counts as one seed', () => {
    const state = match([]);
    const [player] = state.players;
    player.gatherers = [
      { ...createGatherer(0, 'air'), experience: recipe({ fire: 5_000, air: 5_000 }) },
    ];
    expect(isUnlocked('stormcaller', player, DEFAULT_RULES)).toBe(false);
    expect(offeredBy(player, 'storm')).toEqual(['stormcaller']);
    send(state, { type: 'plant', gatherer: 0, bud: 'stormcaller' });
    run(state, walk);
    expect(player.tree).toMatchObject({ grown: ['stormcaller'], ticksUntilReady: tree.growTicks });
    expect(isUnlocked('stormcaller', player, DEFAULT_RULES)).toBe(true);
    expect(viewFor(state, 1).enemy.boughs).toEqual(recipe({}));
    for (const id of [...BUD_IDS, 'stormcaller'] as const) {
      expect(offeredBy(match(firsts(id)).players[0], seedFor(id))).toBeDefined();
    }
  });

  const firsts = (id: Growth): BudId[] =>
    id === 'stormcaller' || BUDS[id].size === 'small'
      ? []
      : BUD_IDS.filter(
          (one) => BUDS[one].element === BUDS[id].element && BUDS[one].size === 'small',
        );

  it('Bloodlust: each fallen enemy hurries all your lodges', () => {
    const left = (grown: BudId[]) => {
      const fallen = [1, 2].map((id) => makeUnit('melee', { id, health: 0, progress: 20_000 }));
      const state = match(grown, [], fallen);
      const [player] = state.players;
      player.buildings[0] = lodge('melee', 300);
      player.buildings[1] = lodge('melee', 5);
      step(state, []);
      return player.buildings.slice(0, 2).map((building) => building?.ticksUntilDone);
    };
    expect(left([])).toEqual([299, 4]);
    expect(left(['bloodlust'])).toEqual([299 - 2 * tree.bloodlustTicks, 0]);
  });

  it('Walking Mountain: every fifth unit from a lodge is a giant that keeps its element', () => {
    const state = match(['walkingMountain']);
    const [player, enemy] = state.players;
    player.buildings[0] = lodge('melee', 0);
    for (let i = 0; i < tree.mountainEvery; i++) {
      player.buildings[0] = lodge('melee', 0);
      step(state, []);
    }
    const sent = player.units.filter(({ type }) => type === 'melee');
    expect(sent.map(({ mountain }) => mountain)).toEqual([false, false, false, false, true]);
    expect(sent.at(-1)?.health).toBe(units.melee.health * tree.mountainHealth);
    // Everyone sees how strong it is, and a copy of it is an ordinary one.
    const [giant] = sent.slice(-1);
    if (giant === undefined) throw new Error('No giant');
    expect(unitStats(giant, enemy, DEFAULT_RULES).health).toBe(giant.health);
  });

  it('Return of the Tide: every third that falls stands up once, as someone new', () => {
    const fallen = [1, 2, 3].map((id) => makeUnit('armored', { id, health: 0, progress: 9_000 }));
    const state = match(['returnOfTheTide'], fallen);
    const [player] = state.players;
    step(state, []);
    const health = Math.floor((units.armored.health * tree.returnPercent) / 100);
    expect(player.units).toHaveLength(1);
    const [risen] = player.units;
    expect(risen).toMatchObject({ id: 100, health, risen: true, type: 'armored' });
    if (risen !== undefined) risen.health = 0;
    player.tree.fallen = tree.returnEvery - 1;
    step(state, []);
    expect(player.units).toEqual([]);
    expect(player.tree.fallen).toBe(tree.returnEvery - 1);
  });

  it('Return of the Tide: never for champions, beasts or copies', () => {
    const state = match(['returnOfTheTide'], [makeUnit('melee', { health: 0, copy: true })]);
    const [player] = state.players;
    player.tree.fallen = tree.returnEvery - 1;
    step(state, []);
    expect(player.units).toEqual([]);
  });

  it('Thunder: every tenth hit strikes the three closest enemies as hard', () => {
    const foes = [0, 500, 900, 30_000].map((behind, id) =>
      makeUnit('armored', { id, progress: 50_000 - behind, ...QUIET }),
    );
    const state = match(['thunder'], [makeUnit('melee', { progress: 49_000 })], foes);
    const [player, enemy] = state.players;
    const full = units.armored.health;
    const lost = () => enemy.units.map(({ health }) => full - health);
    player.tree.hits = tree.thunderEvery - 2;
    step(state, []);
    expect(lost().filter((damage) => damage > 0)).toHaveLength(1);
    expect(player.tree.lightning).toBeNull();
    for (const unit of enemy.units) unit.health = full;
    for (const unit of player.units) unit.ticksUntilAttack = 0;
    step(state, []);
    const [near = 0, second, third, far] = lost();
    expect(near).toBeGreaterThan(0);
    expect([near / 2, second, third, far]).toEqual([near / 2, near / 2, near / 2, 0]);
    expect(viewFor(state, 1).enemy.lightning).toEqual({ clock: 1, struck: [0, 1, 2] });
  });

  it('Echo: one more spot, and Commands are ready sooner', () => {
    const start = (grown: BudId[]) => {
      const state = match(grown, [], [makeUnit('armored', { progress: 30_000, ...QUIET })]);
      const [player] = state.players;
      player.orders = [{ element: 'air', ticksUntilReady: 0 }];
      send(state, { type: 'giveOrder', element: 'air' });
      return [player.placing?.spotsLeft, player.orders[0]?.ticksUntilReady];
    };
    expect(start([])).toEqual([orders.spots, orders.placeTicks + orders.cooldownTicks - 1]);
    expect(start(['echo'])).toEqual([
      orders.spots + tree.echoSpots,
      orders.placeTicks + tree.echoCooldownTicks - 1,
    ]);
  });
});

describe('fruit', () => {
  it('begins to ripen once its bud opens, and sooner in the sandbox', () => {
    const state = match(['spoils']);
    const [player] = state.players;
    player.gatherers = [{ ...createGatherer(0, 'fire'), experience: recipe({ fire: 10_000 }) }];
    send(state, { type: 'plant', gatherer: 0, bud: 'burningDrums' });
    run(state, walk);
    expect(player.tree.fruit).toMatchObject([{ bud: 'burningDrums' }]);
    const sandbox = withStats(DEFAULT_RULES, { sandbox: 1 });
    expect(fruitTicks(sandbox)).toBe(tree.sandboxFruitTicks);
    expect(fruitTicks(DEFAULT_RULES)).toBe(tree.fruitTicks);
  });

  it('can only be used when ripe and useful, and then ripens again', () => {
    const { state, player, fruit } = withFruit('burningDrums');
    expect(possible(state, use('burningDrums'))).toBe(false);
    player.buildings[0] = lodge('melee', 400);
    expect(possible(state, use('burningDrums'))).toBe(true);
    expect(possible(state, use('highTide'))).toBe(false);
    fruit.ripensIn = 1;
    expect(possible(state, use('burningDrums'))).toBe(false);
    fruit.ripensIn = 0;
    send(state, use('burningDrums'));
    expect(fruit).toMatchObject({ ripensIn: tree.fruitTicks, picked: false });
    expect(player.tree.atWork.burningDrums).toBe(tree.drumsTicks);
  });

  it('is used by itself after a while, but waits while it would do nothing', () => {
    const { state, player, fruit } = withFruit('burningDrums');
    run(state, 2 * tree.fruitWaitTicks);
    expect(fruit).toMatchObject({ ripensIn: 0, waitsFor: 0 });
    player.buildings[0] = lodge('melee', 400);
    run(state, 1);
    expect(fruit.ripensIn).toBe(tree.fruitTicks);
  });

  it('Burning Drums: lodges work faster for a while', () => {
    const { state, player } = withFruit('burningDrums');
    player.buildings[0] = lodge('melee', 5_000);
    send(state, use('burningDrums'));
    run(state, tree.drumsTicks + 99);
    const passed = tree.drumsTicks * tree.drumsPace + 100;
    expect(player.buildings[0].ticksUntilDone).toBe(5_000 - passed);
  });

  it('High Tide: no unit of yours falls while it lasts, except champions and copies', () => {
    const own = [
      makeUnit('melee', { id: 0, progress: 50_000 }),
      makeUnit('melee', { id: 1, progress: 50_000, copy: true }),
    ];
    const { state, player } = withFruit('highTide', own, [
      makeUnit('armored', { progress: 48_000, ...QUIET }),
    ]);
    send(state, use('highTide'));
    for (const unit of player.units) unit.health = -500;
    step(state, []);
    expect(player.units.map(({ id, health }) => [id, health])).toEqual([[0, 1]]);
    run(state, tree.highTideTicks - 3);
    const [kept] = player.units;
    if (kept === undefined) throw new Error('It fell too soon');
    kept.health = 0;
    step(state, []);
    expect(player.units).toHaveLength(1);
    run(state, 1);
    kept.health = 0;
    step(state, []);
    expect(player.units).toEqual([]);
  });

  it('Wall of Ancestors: throws back whoever stands there, and lets nobody walk through', () => {
    const at = 40_000;
    const wall = at + tree.wallAhead;
    const foe = (id: number, away: number, type: Unit['type'] = 'melee') =>
      makeUnit(type, { id, progress: LANE_LENGTH - away, ...QUIET });
    const foes = [
      foe(0, at + 1_000),
      foe(1, at - 10_000),
      foe(2, wall + tree.wallThrow + 1_000, 'ramBearer'),
      foe(3, at + 1_000, 'beast'),
    ];
    const { state, player, enemy } = withFruit(
      'wallOfAncestors',
      [makeUnit('spiritHealer', { progress: at }), makeUnit('armored', { id: 1, progress: at })],
      foes,
    );
    const away = (id: number) =>
      LANE_LENGTH - (enemy.units.find((unit) => unit.id === id)?.progress ?? NaN);
    send(state, use('wallOfAncestors'));
    expect(player.tree.wallAt).toBe(wall);
    expect(away(0)).toBeGreaterThan(wall + tree.wallThrow - 1_000);
    expect(away(1)).toBeLessThan(at);
    const lost = enemy.units.map(({ health, type }) =>
      type === 'melee' ? units.melee.health - health : 0,
    );
    expect(lost.slice(0, 2)).toEqual([units.melee.health * (tree.wallHitPercent / 100), 0]);
    expect(away(3)).toBeLessThan(at + 1_001);
    expect(viewFor(state, 1).enemy).toMatchObject({ wallAt: wall });
    player.units = [];
    run(state, tree.wallTicks - 1);
    expect(away(0)).toBe(wall);
    expect(away(2)).toBe(wall);
    run(state, 2);
    expect(away(0)).toBeLessThan(wall);
    expect(away(2)).toBeLessThan(wall);
  });

  it('Wall of Ancestors: waits without anyone to stop', () => {
    const { state } = withFruit('wallOfAncestors', [makeUnit('armored', { progress: 30_000 })]);
    expect(possible(state, use('wallOfAncestors'))).toBe(false);
    state.players[1].units = [makeUnit('melee', { progress: LANE_LENGTH - 40_000 })];
    expect(possible(state, use('wallOfAncestors'))).toBe(true);
  });
});

it('treats both players the same, with every great bud, fruit and the Stormcaller', () => {
  const greats = BUD_IDS.filter((id) => BUDS[id].size === 'great');
  for (let at = 0; at < 3; at++) {
    const start = () => {
      const state = createSim(at);
      for (const player of state.players) {
        player.tree.grown = [...greats, 'stormcaller'];
        player.tree.fruit = FRUIT_IDS.map((bud, i) => ({
          bud,
          ripensIn: 200 * (i + 1),
          waitsFor: tree.fruitWaitTicks,
          picked: false,
        }));
        player.buildings[1] = hut('sleepingGiant');
      }
      return state;
    };
    const names = ['adapter', 'adapter'] as const;
    const [first, second] = createPlayers(names, at);
    const played = playMatch(start(), [first, second]);
    expect(played.fruitUsed[0]).toBeGreaterThan(0);
    const [third, fourth] = createPlayers(names, at);
    const swapped = playMatch(mirrored(start()), [fourth, third]);
    expect(mirrored(swapped.state)).toEqual(played.state);
  }
});
