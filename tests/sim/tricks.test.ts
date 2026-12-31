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
  type UpgradeId,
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
      (['stoneSkin', 'lastBlaze'] as const).map((trick) =>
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

describe('Kindle', () => {
  it('burns for half the damage of the hit again, once a second', () => {
    const state = battle([fighter('melee', 2, { infusion: 'fire' })], [target('armored')]);
    run(state, 1);
    const [hit = 0] = lost(state, 1);
    state.players[0].units = [];
    run(state, tricks.kindleTicks);
    const [total = 0] = lost(state, 1);
    // Each of the three parts is rounded.
    expect(Math.abs(total - hit * 1.5)).toBeLessThanOrEqual(1.5);
    expect(state.players[1].units[0]?.burning).toBeNull();
    run(state, 40);
    expect(lost(state, 1)).toEqual([total]);
  });

  it('does not add up, and a weaker hit leaves a stronger fire alone', () => {
    const burning = { damage: 50, ticksLeft: 45 };
    const state = battle(
      [fighter('melee', 2, { infusion: 'fire' }), fighter('melee', 2, { infusion: 'fire', id: 1 })],
      [target('armored', 1, { burning }), target('armored', 1, { id: 1, progress: 40_000 })],
    );
    run(state, 1);
    expect(state.players[1].units[0]?.burning).toEqual({ damage: 50, ticksLeft: 44 });
  });

  it('keeps hurting once a second under constant attacks', () => {
    const burning = { damage: 1, ticksLeft: 45 };
    const state = battle(
      [fighter('melee', 3, { infusion: 'fire' })],
      [target('armored', 1, { burning })],
    );
    run(state, 1);
    // The next damage was 4 ticks away, and still is.
    expect((state.players[1].units[0]?.burning?.ticksLeft ?? 0) % 20).toBe(4);
  });

  it('never burns a base', () => {
    const state = battle(
      [fighter('melee', 2, { infusion: 'fire', progress: LANE_LENGTH - 1 })],
      [],
    );
    run(state, 1);
    const { baseHealth } = state.players[1];
    state.players[0].units = [];
    run(state, 60);
    expect(state.players[1].baseHealth).toBe(baseHealth);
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

  it('are Riptide, and Twin Blades with one more', () => {
    expect(struck('melee', 2, 'air')).toBe(2);
    expect(struck('melee', 2, 'earth')).toBe(1);
    expect(struck('antiArmor', 2, 'air')).toBe(2);
    expect(struck('antiArmor', 3, 'earth')).toBe(3);
    expect(struck('antiArmor', 3, 'air')).toBe(4);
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

  it('pushes both targets back with every fourth throw', () => {
    const { whirlwindEvery, whirlwindPush } = tricks;
    const targets = () => [target('armored'), target('armored', 1, { id: 1 })];
    const last = whirlwindEvery - 1;
    expect(pushed(3, last, targets())).toEqual([whirlwindPush, whirlwindPush]);
    expect(pushed(3, last - 1, targets())).toEqual([0, 0]);
    expect(pushed(2, last, targets())).toEqual([0, 0]);
  });

  it('does not move champions', () => {
    expect(pushed(3, tricks.whirlwindEvery - 1, [target('champion')])).toEqual([0]);
  });
});

describe('Stone Skin', () => {
  const reduced = (damage: number) => Math.ceil((damage * (100 - tricks.stoneSkinPercent)) / 100);
  const skin = (more: Partial<Unit> = {}) => target('melee', 2, { infusion: 'earth', ...more });

  it('takes less damage from every unit, also the champion', () => {
    for (const type of ['ranged', 'antiArmor', 'armored', 'stormcaller', 'champion'] as const) {
      const [normal = 0] = firstHit(fighter(type, 1), [target('melee', 2)]);
      expect(firstHit(fighter(type, 1), [skin()])).toEqual([reduced(normal)]);
    }
  });

  it('also works against burning and explosions', () => {
    const burning = { damage: 40, ticksLeft: 1 };
    const state = battle([], [skin({ burning })]);
    run(state, 1);
    expect(lost(state, 1)).toEqual([reduced(40)]);

    const blast = (unit: Unit) => {
      const exploded = battle([target('melee', 3, { health: 0 })], [unit]);
      run(exploded, 1);
      return lost(exploded, 1)[0] ?? 0;
    };
    expect(blast(skin())).toBe(reduced(blast(target('melee', 2))));
  });

  it('multiplies with a Living Wall', () => {
    const wall = target('armored', 3, { id: 1, progress: middle - 1 });
    const [normal = 0] = firstHit(fighter('antiArmor', 1), [target('melee', 2), wall]);
    const [both = 0] = firstHit(fighter('antiArmor', 1), [skin(), { ...wall, health: HEALTH }]);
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
  it('heals a share of full health each second, never above it, on top of the upgrade', () => {
    const healed = (upgrades: UpgradeId[], health = 1) => {
      const unit = makeUnit('armored', { level: 2, infusion: 'water', health });
      const state = battle([unit, makeUnit('armored', { id: 1, health })], []);
      state.players[0].upgrades = upgrades;
      run(state, 10 * TICK_RATE);
      return state.players[0].units.map((one) => one.health - health);
    };
    const { health: plain } = makeUnit('armored');
    const { health: full } = makeUnit('armored', { level: 2 });
    const share = (health: number, percent: number) => Math.floor((health * percent * 10) / 100);
    expect(healed([])).toEqual([share(full, tricks.wellspringPercent), 0]);
    const { healing } = DEFAULT_RULES.evolving.percent;
    expect(healed(['healing'])).toEqual([
      share(full, tricks.wellspringPercent + healing),
      share(plain, healing),
    ]);
    expect(healed([], full)[0]).toBe(0);
  });
});
