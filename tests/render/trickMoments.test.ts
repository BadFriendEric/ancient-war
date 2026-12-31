import { describe, expect, it } from 'vitest';
import { battleMoments, snapshot } from '../../src/render/effects/moments';
import { wallSpans, withTricks } from '../../src/render/effects/trickMoments';
import {
  type CombatantType,
  createSim,
  DEFAULT_RULES as rules,
  LANE_LENGTH,
  viewFor,
} from '../../src/sim';

const MIDDLE = LANE_LENGTH / 2;
const { nearby, whirlwindEvery } = rules.tricks;

interface Placed {
  type: CombatantType;
  level?: number;
  progress?: number;
  health?: number;
  ticksUntilAttack?: number;
  attacks?: number;
}
type Sides = readonly [Record<number, Placed>, Record<number, Placed>];

/** Units by id, for both players. */
function look(sides: Sides) {
  const state = createSim(1);
  sides.forEach((units, player) => {
    const side = state.players[player];
    if (side === undefined) throw new Error('No such player');
    side.units = Object.entries(units).map(([id, unit]) => ({
      level: 1,
      progress: MIDDLE,
      health: 100,
      ticksUntilAttack: 0,
      attacks: 0,
      burning: null,
      ...unit,
      id: Number(id),
    }));
  });
  return snapshot(viewFor(state, 0));
}

function moments(before: Sides, after: Sides) {
  const [old, now] = [look(before), look(after)];
  return withTricks(battleMoments(old, now, rules), old, now, rules);
}

/** Unit 0 of the first player attacks for the `attacks`-th time. */
function attack(attacker: Placed, enemies: Record<number, Placed>, attacks = 1) {
  const ready = { ...attacker, attacks: attacks - 1 };
  const done = { ...attacker, attacks, ticksUntilAttack: 20 };
  return moments([{ 0: ready }, enemies], [{ 0: done }, enemies]);
}

const three: Record<number, Placed> = {
  1: { type: 'melee' },
  2: { type: 'armored', progress: MIDDLE - 100 },
  3: { type: 'melee', progress: MIDDLE - 200 },
};

describe('the moments of tricks', () => {
  it('leaves units at level 1 as they are', () => {
    expect(attack({ type: 'ranged' }, three)).toEqual([
      { kind: 'attack', player: 0, id: 0, type: 'ranged', targets: [1] },
    ]);
  });

  it('replaces the shot of a slinger with two blades, and every few throws with a whirlwind', () => {
    const slinger = { type: 'ranged', level: 3 } as const;
    const blades = { player: 0, id: 0, targets: [1, 2] };
    expect(attack(slinger, three, 1)).toEqual([{ kind: 'twinBlades', ...blades }]);
    expect(attack(slinger, three, whirlwindEvery)).toEqual([{ kind: 'whirlwind', ...blades }]);
    expect(attack({ ...slinger, level: 2 }, three, whirlwindEvery)).toEqual([
      { kind: 'twinBlades', ...blades },
    ]);
  });

  it('adds an undertow under every target of a spear, and a wave through them at level 3', () => {
    const kinds = (level: number) =>
      attack({ type: 'antiArmor', level }, three).map(({ kind, player, id }) => [kind, player, id]);
    expect(kinds(1)).toEqual([['attack', 0, 0]]);
    expect(kinds(2)).toEqual([
      ['attack', 0, 0],
      ['undertow', 1, 1],
    ]);
    expect(kinds(3)).toEqual([
      ['attack', 0, 0],
      ['riptide', 0, 0],
      ['undertow', 1, 1],
      ['undertow', 1, 2],
      ['undertow', 1, 3],
    ]);
  });

  it('shows stone skin only against those who count as ranged', () => {
    const bearer: Record<number, Placed> = { 5: { type: 'armored', level: 2 } };
    const hasSlabs = (type: CombatantType) =>
      attack({ type }, bearer).some(({ kind }) => kind === 'stoneSkin');
    expect(hasSlabs('ranged')).toBe(true);
    expect(hasSlabs('stormcaller')).toBe(true);
    expect(hasSlabs('melee')).toBe(false);
    expect(hasSlabs('champion')).toBe(false);
  });

  it('keeps ordinary attacks on the castle', () => {
    const close = { type: 'ranged', level: 3, progress: LANE_LENGTH - 1000 } as const;
    expect(attack(close, {}, whirlwindEvery)).toEqual([
      { kind: 'attack', player: 0, id: 0, type: 'ranged', targets: [] },
    ]);
  });

  it('replaces the death of a dancer with its last blaze, which reaches exactly as far as it hurts', () => {
    const enemies: Record<number, Placed> = {
      1: { type: 'melee', progress: MIDDLE - nearby },
      2: { type: 'melee', progress: MIDDLE - nearby - 1 },
    };
    const dies = (level: number) =>
      moments([{ 0: { type: 'melee', level } }, enemies], [{}, enemies]);
    expect(dies(3)).toEqual([{ kind: 'lastBlaze', player: 0, id: 0, reached: [1] }]);
    expect(dies(2)).toEqual([{ kind: 'death', player: 0, id: 0, type: 'melee', level: 2 }]);
  });

  it('shields others near a Living Wall, but not the one who makes it', () => {
    const wall = { type: 'armored', level: 3 } as const;
    const units = (health: number): Record<number, Placed> => ({
      1: { ...wall, health },
      2: { type: 'melee', progress: MIDDLE - nearby, health },
      3: { type: 'melee', progress: MIDDLE - nearby - 1, health },
    });
    const guarded = moments([{}, units(100)], [{}, units(90)])
      .filter(({ kind }) => kind === 'livingWall')
      .map(({ id }) => id);
    expect(guarded).toEqual([2]);
  });
});

describe('the reach of Living Walls', () => {
  it('joins those that overlap, and ends at the castles', () => {
    expect(wallSpans([20_000, 1_000, 24_000], 5_000)).toEqual([
      { from: 0, to: 6_000 },
      { from: 15_000, to: 29_000 },
    ]);
    expect(wallSpans([LANE_LENGTH], 5_000)).toEqual([
      { from: LANE_LENGTH - 5_000, to: LANE_LENGTH },
    ]);
    expect(wallSpans([], 5_000)).toEqual([]);
  });
});
