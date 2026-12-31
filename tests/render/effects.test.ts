import { describe, expect, it } from 'vitest';
import { type CombatantType, createSim, DEFAULT_RULES, LANE_LENGTH, viewFor } from '../../src/sim';
import { FlashLimiter, MOST_FLASHES } from '../../src/render/effects/FlashLimiter';
import { battleMoments, snapshot } from '../../src/render/effects/moments';
import { divide, mixOf } from '../../src/render/effects/recipes';

type Placed = [type: CombatantType, progress: number, health?: number, wait?: number];

const FRESH = { attacks: 0, burning: null };

/** A match with these units on the road. Their ids count up from 0 for each player. */
function battle(own: Placed[], enemy: Placed[]) {
  const state = createSim(1);
  [own, enemy].forEach((units, player) => {
    const side = state.players[player];
    if (side === undefined) throw new Error('No such player');
    side.units = units.map(([type, progress, health = 100, ticksUntilAttack = 0], id) => ({
      id,
      type,
      level: 1,
      progress,
      health,
      ticksUntilAttack,
      ...FRESH,
    }));
  });
  return snapshot(viewFor(state, 0));
}

const MIDDLE = LANE_LENGTH / 2;

describe('battle moments', () => {
  it('sees an attack on the enemy furthest along the road', () => {
    const before = battle(
      [['melee', MIDDLE]],
      [
        ['ranged', 40_000],
        ['melee', MIDDLE],
      ],
    );
    const after = battle(
      [['melee', MIDDLE, 100, 20]],
      [
        ['ranged', 40_000],
        ['melee', MIDDLE, 80],
      ],
    );
    expect(battleMoments(before, after, DEFAULT_RULES)).toEqual([
      { kind: 'attack', player: 0, id: 0, type: 'melee', targets: [1] },
      { kind: 'hit', player: 1, id: 1, type: 'melee' },
    ]);
  });

  it('sees an attack on the castle when no enemy is in range', () => {
    const before = battle([['ranged', 95_000]], []);
    const after = battle([['ranged', 95_000, 100, 20]], []);
    expect(battleMoments(before, after, DEFAULT_RULES)).toEqual([
      { kind: 'attack', player: 0, id: 0, type: 'ranged', targets: [] },
    ]);
  });

  it('sees a death, and does not mix up the ids of the players', () => {
    const before = battle([['armored', MIDDLE]], [['antiArmor', MIDDLE]]);
    const after = battle([['armored', MIDDLE]], []);
    expect(battleMoments(before, after, DEFAULT_RULES)).toEqual([
      { kind: 'death', player: 1, id: 0, type: 'antiArmor', level: 1 },
    ]);
  });

  it('sees nothing when units march, wait or appear', () => {
    const before = battle([['melee', 1000, 100, 5]], []);
    const after = battle(
      [
        ['melee', 1300, 100, 4],
        ['ranged', 0],
      ],
      [['melee', 0]],
    );
    expect(battleMoments(before, after, DEFAULT_RULES)).toEqual([]);
  });

  it('keeps a copy, because the match changes its units in place', () => {
    const state = createSim(1);
    state.players[0].units = [
      { id: 0, type: 'melee', level: 1, health: 100, progress: 0, ticksUntilAttack: 0, ...FRESH },
    ];
    const before = snapshot(viewFor(state, 0));
    const [unit] = state.players[0].units;
    if (unit !== undefined) unit.health = 1;
    expect(before[0].units[0]?.health).toBe(100);
  });
});

describe('abilities', () => {
  /** You have a champion halfway, and use an ability at match time 50. */
  function use(ability: 'heavyStrike' | 'rally' | 'stampede', player: 0 | 1 = 0) {
    const state = createSim(1);
    const champion = {
      id: 7,
      type: 'champion',
      level: 1,
      health: 500,
      progress: MIDDLE,
      ...FRESH,
    } as const;
    const unit = { type: 'melee', level: 1, health: 50, ticksUntilAttack: 9, ...FRESH } as const;
    state.players[player].units = [
      { ...champion, ticksUntilAttack: 9 },
      { ...unit, id: 1, progress: MIDDLE - 5000 },
      { ...unit, id: 2, progress: 1000 },
    ];
    state.players[player === 0 ? 1 : 0].units = [
      { ...unit, id: 3, progress: MIDDLE - 5000 },
      { ...unit, id: 4, progress: 1000 },
    ];
    const known = { type: ability, ticksUntilReady: 0, lastUsed: null as number | null };
    state.players[player].champion.abilities = [known];
    const before = snapshot(viewFor(state, 0));
    known.lastUsed = 50;
    const after = snapshot(viewFor(state, 0));
    const again = battleMoments(after, snapshot(viewFor(state, 0)), DEFAULT_RULES);
    return { moments: battleMoments(before, after, DEFAULT_RULES), again };
  }
  const moment = { kind: 'use', id: 7, type: 'champion', progress: MIDDLE };

  it('sees which enemies a heavy strike reached, and only once', () => {
    const { moments, again } = use('heavyStrike');
    expect(moments).toEqual([{ ...moment, player: 0, ability: 'heavyStrike', touched: [3] }]);
    expect(again).toEqual([]);
  });

  it('sees a stampede, although the enemies it hit have moved', () => {
    expect(use('stampede').moments).toEqual([
      { ...moment, player: 0, ability: 'stampede', touched: [3] },
    ]);
  });

  it('sees a champion get back up, once each life', () => {
    const state = createSim(1);
    state.players[1].units = [
      {
        id: 7,
        type: 'champion',
        level: 1,
        health: 1,
        progress: MIDDLE,
        ticksUntilAttack: 0,
        ...FRESH,
      },
    ];
    const see = () => snapshot(viewFor(state, 0));
    const before = see();
    state.players[1].champion.risenAt = 50;
    const after = see();
    expect(battleMoments(before, after, DEFAULT_RULES)).toEqual([
      { ...moment, player: 1, ability: 'unbroken', touched: [7] },
    ]);
    expect(battleMoments(after, see(), DEFAULT_RULES)).toEqual([]);
    state.players[1].champion.risenAt = null;
    expect(battleMoments(after, see(), DEFAULT_RULES)).toEqual([]);
  });

  it('sees which units a rally reached, but not the champion itself', () => {
    expect(use('rally', 1).moments).toEqual([
      { ...moment, player: 1, ability: 'rally', touched: [1] },
    ]);
  });
});

describe('recipes', () => {
  it('puts the main element first', () => {
    const mix = mixOf('ranged', DEFAULT_RULES);
    expect(mix.map(({ element }) => element)).toEqual(['air', 'fire']);
    expect(mix[0]?.share).toBeCloseTo(2 / 3);
    expect(mixOf('champion', DEFAULT_RULES)).toHaveLength(4);
  });

  it('divides pieces by share, and includes every element of a small effect', () => {
    const mix = mixOf('ranged', DEFAULT_RULES);
    const pieces = divide(mix, 9);
    expect(pieces.filter((element) => element === 'air')).toHaveLength(6);
    expect(new Set(divide(mix, 2)).size).toBe(2);
  });
});

describe('flash limit', () => {
  it('never allows more than three in any second', () => {
    const limiter = new FlashLimiter();
    const flashes: number[] = [];
    for (let now = 0; now < 10_000; now += 16) if (limiter.allow(now, false)) flashes.push(now);
    for (const start of flashes) {
      const inWindow = flashes.filter((at) => at >= start && at < start + 1000);
      expect(inWindow.length).toBeLessThanOrEqual(MOST_FLASHES);
    }
    expect(flashes.length).toBeGreaterThan(MOST_FLASHES);
  });

  it('allows none in the calm version', () => {
    expect(new FlashLimiter().allow(0, true)).toBe(false);
  });
});

it('sees everyone a Stormcaller hits', () => {
  const enemies: Placed[] = [
    ['melee', MIDDLE - 20_000],
    ['melee', MIDDLE],
    ['melee', MIDDLE - 1000],
  ];
  const before = battle([['stormcaller', MIDDLE]], enemies);
  const after = battle([['stormcaller', MIDDLE, 100, 40]], enemies);
  expect(battleMoments(before, after, DEFAULT_RULES)).toEqual([
    { kind: 'attack', player: 0, id: 0, type: 'stormcaller', targets: [1, 2] },
  ]);
});
