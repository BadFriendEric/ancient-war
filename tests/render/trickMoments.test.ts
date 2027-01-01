import { describe, expect, it } from 'vitest';
import { battleMoments, snapshot } from '../../src/render/effects/moments';
import { wallSpans, withTricks } from '../../src/render/effects/trickMoments';
import {
  createEffects,
  type CombatantType,
  createSim,
  DEFAULT_RULES as rules,
  type ElementType,
  LANE_LENGTH,
  viewFor,
} from '../../src/sim';

const MIDDLE = LANE_LENGTH / 2;
const { nearby, whirlwindEvery } = rules.tricks;

interface Placed {
  type: CombatantType;
  level?: number;
  infusion?: ElementType | null;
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
      infusion: null,
      progress: MIDDLE,
      health: 100,
      ticksUntilAttack: 0,
      attacks: 0,
      burning: null,
      ...createEffects(),
      copy: false,
      mountain: false,
      risen: false,
      landsIn: null,
      swoop: null,
      beast: null,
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

  it('replaces every few throws of a slinger with a whirlwind', () => {
    const slinger = { type: 'ranged', level: 3 } as const;
    const whirl = { kind: 'whirlwind', player: 0, id: 0, targets: [1] };
    expect(attack(slinger, three, whirlwindEvery)).toEqual([whirl]);
    const kinds = (unit: Placed, attacks: number) =>
      attack(unit, three, attacks).map(({ kind }) => kind);
    expect(kinds(slinger, 1)).toEqual(['attack']);
    expect(kinds({ ...slinger, level: 2 }, whirlwindEvery)).toEqual(['attack']);
  });

  it('adds a blade to the enemy that Twin Blades adds, for every unit', () => {
    const blade = { kind: 'twinBlades', player: 0, id: 0 };
    for (const type of ['melee', 'armored', 'antiArmor'] as const) {
      const [usual, added] = attack({ type, level: 2, infusion: 'air' }, three);
      expect(usual).toMatchObject({ kind: 'attack', targets: [1, 2] });
      expect(added).toEqual({ ...blade, targets: [2] });
    }
    // Nobody else is close enough.
    expect(attack({ type: 'melee', level: 2, infusion: 'air' }, { 1: { type: 'melee' } })).toEqual([
      { kind: 'attack', player: 0, id: 0, type: 'melee', targets: [1] },
    ]);
  });

  it('adds a wave through the targets of a spear at level 3', () => {
    const kinds = (level: number) =>
      attack({ type: 'antiArmor', level }, three).map(({ kind }) => kind);
    expect(kinds(2)).toEqual(['attack']);
    expect(kinds(3)).toEqual(['attack', 'riptide']);
  });

  it('shows stone skin against everyone', () => {
    const skin: Record<number, Placed> = { 5: { type: 'melee', level: 2, infusion: 'earth' } };
    for (const type of ['ranged', 'melee', 'antiArmor'] as const) {
      expect(attack({ type }, skin).map(({ kind }) => kind)).toEqual(['attack', 'stoneSkin']);
    }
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
    expect(dies(2)).toEqual([
      { kind: 'death', player: 0, id: 0, type: 'melee', level: 2, infusion: null, copy: false },
    ]);
  });

  it('shields others near a Living Wall, but not the one who makes it', () => {
    const wall = { type: 'armored', level: 3 } as const;
    const units = (health: number): Record<number, Placed> => ({
      1: { ...wall, health },
      2: { type: 'melee', progress: MIDDLE - nearby, health },
      3: { type: 'melee', progress: MIDDLE - nearby - 1, health },
    });
    const guarded = moments([{}, units(100)], [{}, units(90)]).flatMap((one) =>
      one.kind === 'livingWall' ? one.id : [],
    );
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
