import { describe, expect, it } from 'vitest';
import {
  type CombatantType,
  DEFAULT_RULES,
  ELEMENTS,
  type ElementType,
  GIFTS,
  hasTrick,
  LANE_LENGTH,
  type SimState,
  step,
  TICK_RATE,
  type Unit,
  type BudId,
} from '../../src/sim';
import { makeUnit, withUnits } from './helpers';

const { tricks } = DEFAULT_RULES;
const middle = LANE_LENGTH / 2;
/** So that everyone survives what is being measured. */
const HEALTH = 10_000;
/** No luck, so that damage can be compared exactly. */
const RULES = { ...DEFAULT_RULES, damageVariancePercent: 0 };

/** Stands ready to attack. */
function fighter(type: CombatantType, level: number, more: Partial<Unit> = {}): Unit {
  return makeUnit(type, { level, health: HEALTH, progress: middle, ...more });
}

/** Never attacks during a test. */
function target(type: CombatantType, level = 1, more: Partial<Unit> = {}): Unit {
  return fighter(type, level, { ticksUntilAttack: 9_999, ...more });
}

function battle(own: Unit[], enemy: Unit[]): SimState {
  const state = withUnits(own, enemy);
  for (const { champion, units } of state.players) {
    if (!units.some(({ type }) => type === 'champion')) champion.ticksUntilReturn = Infinity;
  }
  return state;
}

function run(state: SimState, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(state, [], RULES);
}

const lost = (state: SimState, player: 0 | 1) =>
  state.players[player].units.map(({ health }) => HEALTH - health);

/** What the first hit of a unit does. */
function firstHit(own: Unit, enemy: Unit[]): number[] {
  const state = battle([own], enemy);
  run(state, 1);
  return lost(state, 1);
}

const NO_POWERS = { growth: 0, powers: [] };

describe('learning tricks', () => {
  it('takes an infusion for the gift, and level 3 for the great trick', () => {
    const has = (level: number, infusion: ElementType | null) =>
      (['rooted', 'lastBlaze'] as const).map((trick) =>
        hasTrick({ type: 'melee', level, infusion }, NO_POWERS, trick, DEFAULT_RULES),
      );
    expect(has(1, null)).toEqual([false, false]);
    expect(has(2, 'earth')).toEqual([true, false]);
    expect(has(3, 'earth')).toEqual([true, true]);
    expect(has(3, 'water')).toEqual([false, true]);
  });

  it('gives every unit the same gift for the same element', () => {
    for (const type of ['melee', 'ranged', 'armored', 'antiArmor'] as const) {
      for (const element of ELEMENTS) {
        const unit = { type, level: 2, infusion: element };
        const gifts = ELEMENTS.filter((one) =>
          hasTrick(unit, NO_POWERS, GIFTS[one], DEFAULT_RULES),
        );
        expect(gifts).toEqual([element]);
      }
    }
  });
});

describe('Embers', () => {
  const { emberDamage, emberTicks, emberHeatPercent } = tricks;
  const fire = (type: CombatantType = 'melee', level = 2, more: Partial<Unit> = {}) =>
    fighter(type, level, { infusion: 'fire', ...more });
  const pile = (count: number, ticksLeft = emberTicks, heat = 100) => ({ count, heat, ticksLeft });

  it('leaves the same one with every hit, whoever it comes from', () => {
    for (const type of ['melee', 'ranged', 'armored', 'antiArmor', 'ashHound'] as const) {
      const state = battle([fire(type)], [target('armored')]);
      run(state, 1);
      expect(state.players[1].units[0]?.embers).toEqual(pile(1));
    }
  });

  it('adds up to five, shared by everyone, and the pile burns hotter', () => {
    const state = battle(
      [0, 1, 2].map((id) => fire('melee', 2, { id })),
      [target('armored')],
    );
    run(state, 1);
    const [enemy] = state.players[1].units;
    expect(enemy?.embers?.count).toBe(3);
    state.players[0].units = [];
    const before = enemy?.health ?? 0;
    run(state, TICK_RATE);
    expect(before - (enemy?.health ?? 0)).toBe(emberDamage[2]);

    const many = battle(
      [0, 1, 2, 3, 4, 5, 6].map((id) => fire('melee', 2, { id })),
      [target('armored')],
    );
    run(many, 1);
    expect(many.players[1].units[0]?.embers?.count).toBe(5);
  });

  it('goes out all at once if no new one arrives', () => {
    const state = battle([], [target('armored', 1, { embers: pile(4) })]);
    run(state, emberTicks - 1);
    expect(state.players[1].units[0]?.embers?.count).toBe(4);
    run(state, 1);
    expect(state.players[1].units[0]?.embers).toBeNull();
    const seconds = emberTicks / TICK_RATE;
    expect(lost(state, 1)).toEqual([seconds * emberDamage[3]]);
    run(state, 40);
    expect(lost(state, 1)).toEqual([seconds * emberDamage[3]]);
  });

  it('keeps hurting once a second under constant attacks', () => {
    const state = battle([fire()], [target('armored', 1, { embers: pile(1, 45) })]);
    run(state, 1);
    // The next damage was 4 ticks away, and still is.
    expect((state.players[1].units[0]?.embers?.ticksLeft ?? 0) % TICK_RATE).toBe(4);
  });

  it('burns hotter from level 3, and the hottest decides for the pile', () => {
    const state = battle([fire('melee', 3)], [target('armored', 1, { embers: pile(2, 45) })]);
    run(state, 1);
    expect(state.players[1].units[0]?.embers).toMatchObject({ count: 3, heat: emberHeatPercent });
    const weaker = battle([fire()], [target('armored', 1, { embers: pile(1, 45, 140) })]);
    run(weaker, 1);
    expect(weaker.players[1].units[0]?.embers).toMatchObject({ count: 2, heat: 140 });
  });

  it('burns castles too', () => {
    const state = battle([fire('melee', 2, { progress: LANE_LENGTH - 1 })], []);
    run(state, 1);
    const { baseHealth } = state.players[1];
    state.players[0].units = [];
    run(state, emberTicks + 20);
    const burnt = (emberTicks / TICK_RATE) * emberDamage[0];
    expect(baseHealth - state.players[1].baseHealth).toBe(burnt);
    expect(state.players[1].baseEmbers).toBeNull();
  });
});

describe('Gust', () => {
  const { gustTicks, gustPercent, gustRestTicks } = tricks;
  const air = (more: Partial<Unit> = {}) => fighter('armored', 2, { infusion: 'air', ...more });
  const interval = DEFAULT_RULES.units.armored.attackInterval;
  const attacks = (state: SimState) => state.players[0].units[0]?.attacks ?? 0;

  it('doubles the speed of attacks at the start of a fight, and then ends', () => {
    const usual = battle([fighter('armored', 2)], [target('armored')]);
    const quick = battle([air()], [target('armored')]);
    run(usual, gustTicks);
    run(quick, gustTicks);
    expect(attacks(usual)).toBe(Math.ceil(gustTicks / interval));
    expect(attacks(quick)).toBe(Math.ceil(gustTicks / ((interval * 100) / gustPercent)));
    const gained = attacks(quick) - attacks(usual);
    run(usual, 300);
    run(quick, 300);
    expect(attacks(quick) - attacks(usual)).toBeLessThanOrEqual(gained + 1);
    expect(quick.players[0].units[0]?.gust).toBe(0);
  });

  it('comes back after a rest, but not after the pause between two slow attacks', () => {
    const state = battle([air()], [target('armored')]);
    run(state, 200);
    const alone = (ticks: number) => {
      const enemies = state.players[1].units;
      state.players[1].units = [];
      run(state, ticks);
      const [unit] = state.players[0].units;
      if (unit) unit.progress = middle;
      state.players[1].units = enemies;
      run(state, interval);
      return unit?.gust ?? 0;
    };
    expect(alone(gustRestTicks - 1)).toBe(0);
    expect(alone(gustRestTicks)).toBeGreaterThan(0);
  });

  it('works against a castle', () => {
    const state = battle([air({ progress: LANE_LENGTH - 1 })], []);
    run(state, 1);
    expect(state.players[0].units[0]?.gust).toBe(gustTicks);
  });
});

describe('Last Blaze', () => {
  const dying = (level: number, more: Partial<Unit> = {}) =>
    target('melee', level, { health: 0, ...more });

  it('hurts enemies nearby, on both sides, but nobody else', () => {
    const near = LANE_LENGTH - middle;
    const state = battle(
      [dying(3), target('armored', 1, { id: 1 })],
      [
        target('armored', 1, { progress: near + tricks.nearby }),
        target('champion', 1, { id: 1, progress: near - tricks.nearby }),
        target('armored', 1, { id: 2, progress: near - tricks.nearby - 500 }),
      ],
    );
    run(state, 1);
    const { attack } = DEFAULT_RULES.units.melee;
    // Level 3 multiplies by 1.4 twice, rounded down.
    const expected = Math.floor(
      (Math.floor(Math.floor(attack * 1.4) * 1.4) * tricks.lastBlazePercent) / 100,
    );
    expect(lost(state, 1)).toEqual([expected, expected, 0]);
    expect(lost(state, 0)).toEqual([0]);
    expect(state.players[1].baseHealth).toBe(DEFAULT_RULES.baseHealth);
  });

  it('needs level 3', () => {
    const state = battle([dying(2)], [target('armored')]);
    run(state, 1);
    expect(lost(state, 1)).toEqual([0]);
  });

  it('can set off explosions of the enemy, whichever side starts', () => {
    for (const starts of [0, 1] as const) {
      const first = [dying(3), target('armored', 1, { id: 1 })];
      const second = [target('melee', 3, { health: 1 }), target('armored', 1, { id: 1 })];
      const state = starts === 0 ? battle(first, second) : battle(second, first);
      run(state, 1);
      const [a, b] = state.players.map(({ units }) => units);
      expect(a).toHaveLength(1);
      expect(b).toHaveLength(1);
      expect(lost(state, 0)).toEqual(lost(state, 1));
    }
  });
});

describe('tricks that hit several enemies', () => {
  const crowd = [0, 1, 2, 3].map((id) => target('stormcaller', 1, { id }));
  const struck = (type: CombatantType, level: number, infusion: ElementType | null) =>
    firstHit(
      fighter(type, level, { infusion }),
      crowd.map((unit) => ({ ...unit })),
    ).filter((damage) => damage > 0).length;

  it('are only Riptide', () => {
    expect(struck('melee', 3, 'air')).toBe(1);
    expect(struck('antiArmor', 2, 'air')).toBe(1);
    expect(struck('antiArmor', 3, 'air')).toBe(3);
  });
});

describe('Whirlwind', () => {
  /** How far the targets of an attack are pushed. */
  function pushed(level: number, attacks: number, targets: Unit[]): number[] {
    const state = battle([fighter('ranged', level, { attacks, infusion: 'air' })], targets);
    const before = targets.map(({ progress }) => progress);
    run(state, 1);
    return state.players[1].units.map(({ progress }, i) => (before[i] ?? 0) - progress);
  }

  it('pushes its target back with every fourth throw', () => {
    const { whirlwindEvery, whirlwindPush } = tricks;
    const targets = () => [target('armored')];
    const last = whirlwindEvery - 1;
    expect(pushed(3, last, targets())).toEqual([whirlwindPush]);
    expect(pushed(3, last - 1, targets())).toEqual([0]);
    expect(pushed(2, last, targets())).toEqual([0]);
  });

  it('does not move champions', () => {
    expect(pushed(3, tricks.whirlwindEvery - 1, [target('champion')])).toEqual([0]);
  });
});

describe('Rooted', () => {
  const { rootedPercent, rootedTicks, rootedSteps } = tricks;
  const reduced = (damage: number, steps = rootedSteps) =>
    Math.ceil((damage * (100 - steps * rootedPercent)) / 100);
  const rooted = (more: Partial<Unit> = {}) =>
    target('melee', 2, { infusion: 'earth', stood: rootedSteps * rootedTicks, ...more });

  it('takes less damage with every step, from everyone', () => {
    for (const type of ['ranged', 'antiArmor', 'armored', 'stormcaller', 'champion'] as const) {
      const [normal = 0] = firstHit(fighter(type, 1), [target('melee', 2)]);
      expect(firstHit(fighter(type, 1), [rooted({ stood: 0 })])).toEqual([normal]);
      expect(firstHit(fighter(type, 1), [rooted({ stood: 3 * rootedTicks })])).toEqual([
        reduced(normal, 3),
      ]);
      expect(firstHit(fighter(type, 1), [rooted()])).toEqual([reduced(normal)]);
    }
  });

  it('also works against embers and explosions', () => {
    const embers = { count: 5, heat: 100, ticksLeft: 1 };
    const state = battle([], [rooted({ embers })]);
    run(state, 1);
    expect(lost(state, 1)).toEqual([reduced(tricks.emberDamage[4])]);

    const blast = (unit: Unit) => {
      const exploded = battle([target('melee', 3, { health: 0 })], [unit]);
      run(exploded, 1);
      return lost(exploded, 1)[0] ?? 0;
    };
    expect(blast(rooted())).toBe(reduced(blast(target('melee', 2))));
  });

  it('grows while it fights in one place, and ends when it walks or is thrown back', () => {
    const state = battle([target('melee', 2)], [rooted({ stood: 0 })]);
    const stood = () => state.players[1].units[0]?.stood;
    run(state, 50);
    expect(stood()).toBe(50);
    run(state, 150);
    expect(stood()).toBe(rootedSteps * rootedTicks);
    state.players[0].units = [];
    run(state, 1);
    expect(stood()).toBe(0);

    const thrower = fighter('ranged', 3, { attacks: tricks.whirlwindEvery - 1 });
    const thrown = battle([thrower], [rooted()]);
    run(thrown, 1);
    expect(thrown.players[1].units[0]?.stood).toBeLessThanOrEqual(1);
  });

  it('multiplies with a Living Wall', () => {
    const wall = target('armored', 3, { id: 1, progress: middle - 1 });
    const [normal = 0] = firstHit(fighter('antiArmor', 1), [target('melee', 2), wall]);
    const [both = 0] = firstHit(fighter('antiArmor', 1), [rooted(), { ...wall, health: HEALTH }]);
    expect(Math.abs(both - reduced(normal))).toBeLessThanOrEqual(1);
  });
});

describe('Living Wall', () => {
  /** What a unit loses that has these others around it. */
  const withOthers = (others: Unit[], type: CombatantType = 'melee') =>
    firstHit(fighter('antiArmor', 1), [target(type), ...others])[0] ?? 0;
  const wall = (id: number, progress = middle - 1) => target('armored', 3, { id, progress });
  const reduced = (damage: number) => Math.ceil((damage * (100 - tricks.livingWallPercent)) / 100);

  it('protects others nearby, including the champion, and several do not add up', () => {
    for (const type of ['melee', 'champion'] as const) {
      const normal = withOthers([], type);
      expect(withOthers([wall(1)], type)).toBe(reduced(normal));
      expect(withOthers([wall(1), wall(2)], type)).toBe(reduced(normal));
      expect(withOthers([wall(1, middle - tricks.nearby - 1)], type)).toBe(normal);
    }
  });

  it('protects itself only if there are two', () => {
    const alone = firstHit(fighter('antiArmor', 1), [target('armored', 3)])[0] ?? 0;
    expect(alone).toBe(firstHit(fighter('antiArmor', 1), [target('armored', 1)])[0]);
    const pair = firstHit(fighter('antiArmor', 1), [target('armored', 3), wall(1)]);
    expect(pair[0]).toBe(reduced(alone));
  });
});

describe('Wellspring', () => {
  it('heals a share of full health each second, never above it, on top of Calm Blood', () => {
    const healed = (grown: BudId[], health = 1) => {
      const unit = makeUnit('armored', { level: 2, infusion: 'water', health });
      const state = battle([unit, makeUnit('armored', { id: 1, health })], []);
      state.players[0].tree.grown = grown;
      run(state, 10 * TICK_RATE);
      return state.players[0].units.map((one) => one.health - health);
    };
    const { health: plain } = makeUnit('armored');
    const { health: full } = makeUnit('armored', { level: 2 });
    const share = (health: number, percent: number) => Math.floor((health * percent * 10) / 100);
    expect(healed([])).toEqual([share(full, tricks.wellspringPercent), 0]);
    const { calmBloodPercent: healing } = DEFAULT_RULES.tree;
    expect(healed(['calmBlood'])).toEqual([
      share(full, tricks.wellspringPercent + healing),
      share(plain, healing),
    ]);
    expect(healed([], full)[0]).toBe(0);
  });
});
