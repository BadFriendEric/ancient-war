import { describe, expect, it } from 'vitest';
import {
  type Building,
  type BuildingType,
  buildingStats,
  type Command,
  DEFAULT_RULES,
  type DeepReadonly,
  eachElement,
  HUT_TYPES,
  infusionsFor,
  isLodge,
  LANE_LENGTH,
  refund,
  type Rules,
  type SimState,
  SPECIAL_TYPES,
  step,
  swapCost,
  TUNABLES,
  type Tuning,
  UNIT_TYPES,
  unitStats,
  withStats,
} from '../../src/sim';
import { hut, makeUnit, mirrored, stepWithoutGifts, withUnits } from './helpers';

const isHut = (type: BuildingType) => HUT_TYPES.some((one) => one === type);

/** The n-th element that it can take. */
function infused(type: BuildingType, n: number, ticksUntilDone: number): Building {
  const possible = infusionsFor(type, DEFAULT_RULES);
  const infusion = possible[n % Math.max(1, possible.length)] ?? null;
  const made = HUT_TYPES.find((one) => one === type);
  if (made !== undefined) return { ...hut(made, ticksUntilDone), infusion };
  const unit = UNIT_TYPES.find((one) => one === type) ?? 'melee';
  const level = infusion === null ? 1 : 2;
  return { type: unit, level, infusion, paid: eachElement(() => 0), ticksUntilDone, sent: 0 };
}

const TYPES: readonly BuildingType[] = [...UNIT_TYPES, ...HUT_TYPES];

/** Every building in turn, all infused. The two players never have the same. */
function scene(round: number): SimState {
  const state = withUnits([], [], round + 1);
  // So that everything can happen soon.
  state.clock = 3_700;
  state.players.forEach((player, side) => {
    player.buildings = player.buildings.map((_, slot) => {
      const type = TYPES[(round * 5 + slot * (side + 1) + side * 3) % TYPES.length] ?? 'melee';
      return infused(type, round + slot + side, 30 + 35 * slot);
    });
    player.tree.grown = ['returnOfTheTide', 'walkingMountain', 'thunder', 'tailwind'];
  });
  return state;
}

/** What must be true of every match, whatever the rules. */
function check({ players }: SimState, rules: DeepReadonly<Rules>): void {
  for (const player of players) {
    expect(Number.isInteger(player.baseHealth)).toBe(true);
    for (const unit of player.units) {
      const { health } = unitStats(unit, player, rules);
      const numbers = [unit.health, unit.progress, unit.stood, unit.gust, unit.ticksUntilAttack];
      expect(numbers.every((one) => Number.isInteger(one) && one >= 0)).toBe(true);
      expect(unit.health).toBeLessThanOrEqual(health);
      expect(unit.progress).toBeLessThanOrEqual(LANE_LENGTH);
      expect(unit.embers?.count ?? 1).toBeGreaterThanOrEqual(1);
      expect(unit.embers?.count ?? 1).toBeLessThanOrEqual(5);
    }
  }
}

describe('matches full of infusions', () => {
  it.each([0, 1, 2, 3, 4, 5])('are exact mirror images, and can be saved (%d)', (round) => {
    const state = scene(round);
    let other = mirrored(scene(round));
    for (let i = 0; i < 1_500; i++) {
      stepWithoutGifts(state);
      stepWithoutGifts(other);
      if (i === 700) other = JSON.parse(JSON.stringify(other)) as SimState;
    }
    check(state, DEFAULT_RULES);
    expect(other).toEqual(mirrored(state));
  });

  const isNew = ({ path }: { path: string }) =>
    /^tricks\.(ember|wellspring|gust|rooted|passed)/.test(path) ||
    /^huts\..*(heal|slow|gust|embers|airPush|lent)/.test(path);
  const fresh = TUNABLES.filter(isNew);

  const play = (changes: Tuning, round: number) => {
    const rules = withStats(DEFAULT_RULES, changes);
    const state = scene(round);
    // Also changes the rules halfway, as testing mode does.
    const commands = Object.entries(changes).map(([stat, value]) => ({
      tick: state.tick + 200,
      player: null,
      command: { type: 'tune' as const, stat, value },
    }));
    for (let i = 0; i < 450; i++) step(state, i === 200 ? commands : []);
    check(state, rules);
  };

  it.each(fresh.map((one) => [one.path, one] as const))('hold at the limits of %s', (path, one) => {
    for (const value of [one.min, one.max])
      for (const round of [0, 3]) play({ [path]: value }, round);
  });

  it('hold with all new numbers at their limits together', () => {
    for (const limit of ['min', 'max'] as const) {
      const all = Object.fromEntries(fresh.map((one) => [one.path, one[limit]]));
      for (const round of [0, 1, 2, 3]) play(all, round);
    }
  });
});

describe('an infused building', () => {
  const send = (state: SimState, command: Command) => {
    step(state, [{ tick: state.tick, player: 0, command }]);
  };

  const rich = (type: BuildingType) => {
    const state = withUnits([], []);
    state.clock = 3_700;
    const [player] = state.players;
    player.resources = eachElement(() => 1_000);
    send(state, { type: 'build', building: type, slot: 0 });
    const [infusion] = infusionsFor(type, DEFAULT_RULES);
    if (infusion === undefined) throw new Error('Cannot be infused');
    send(
      state,
      isHut(type)
        ? { type: 'infuse', slot: 0, element: infusion }
        : { type: 'levelUp', slot: 0, infusion },
    );
    const [building] = player.buildings;
    if (!building) throw new Error('Not built');
    expect(building.infusion).toBe(infusion);
    return { state, player, building, infusion };
  };

  it('counts all that was paid when it is sold or swapped', () => {
    for (const type of [...HUT_TYPES, ...SPECIAL_TYPES]) {
      const { state, player, building, infusion } = rich(type);
      const { cost } = buildingStats(type, DEFAULT_RULES);
      const { lodgePrice, refundPercent } = DEFAULT_RULES;
      const paid = eachElement((one) => cost[one] + (one === infusion ? lodgePrice : 0));
      expect(building.paid).toEqual(paid);
      expect(refund(building, DEFAULT_RULES)).toEqual(
        eachElement((one) => Math.floor((paid[one] * refundPercent) / 100)),
      );
      // Its two elements pay for a basic lodge.
      expect(Object.values(swapCost(building, 'antiArmor', DEFAULT_RULES))).toEqual([0, 0, 0, 0]);
      send(state, { type: 'swap', slot: 0, building: 'antiArmor' });
      expect(player.buildings[0]).toMatchObject({ type: 'antiArmor', infusion: null, level: 1 });
    }
  });

  it('cannot be infused with the command for the other kind', () => {
    const { state, player } = rich('hawkRider');
    send(state, { type: 'swap', slot: 0, building: 'hawkRider' });
    send(state, { type: 'build', building: 'skySling', slot: 1 });
    send(state, { type: 'levelUp', slot: 1, infusion: 'fire' });
    expect(player.buildings[1]).toMatchObject({ infusion: null });
    send(state, { type: 'build', building: 'melee', slot: 2 });
    send(state, { type: 'infuse', slot: 2, element: 'water' });
    expect(player.buildings[2]).toMatchObject({ infusion: null, level: 1 });
  });

  it('keeps its gift through Reforge, and swaps it if it is the new element', () => {
    const { state, player } = rich('melee');
    player.champion.powers = [{ kind: 'wildCard', card: 'reforge' }];
    const [lodge] = player.buildings;
    if (!lodge || !isLodge(lodge)) throw new Error('No lodge');
    lodge.infusion = 'water';
    send(state, { type: 'reforge', slot: 0, to: 'antiArmor' });
    expect(lodge).toMatchObject({ type: 'antiArmor', infusion: 'fire', level: 2 });
  });
});

it('Return of the Tide keeps lasting gifts, but nothing that was borrowed or burns', () => {
  const { returnEvery } = DEFAULT_RULES.tree;
  const unit = makeUnit('armored', {
    level: 2,
    infusion: 'fire',
    second: 'water',
    lent: eachElement(() => 50),
    embers: { count: 5, heat: 100, ticksLeft: 1 },
    stood: 100,
    health: 1,
  });
  const state = withUnits([unit], []);
  state.players[0].tree.grown = ['returnOfTheTide'];
  state.players[0].tree.fallen = returnEvery - 1;
  step(state, []);
  expect(state.players[0].units).toMatchObject([
    { risen: true, infusion: 'fire', second: 'water', embers: null, stood: 0 },
  ]);
  expect(state.players[0].units[0]?.lent).toEqual(eachElement(() => 0));
});
