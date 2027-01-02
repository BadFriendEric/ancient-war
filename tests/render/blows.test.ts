import { describe, expect, it } from 'vitest';
import { blowsOf } from '../../src/render/effects/blows';
import { battleMoments, type Snapshot, snapshot } from '../../src/render/effects/moments';
import { throwsAhead } from '../../src/render/effects/trickMoments';
import {
  createEffects,
  type CombatantType,
  createSim,
  DEFAULT_RULES,
  LANE_LENGTH,
  type PlayerView,
  viewFor,
} from '../../src/sim';

type Unit = PlayerView['own']['units'][number];
type Placed = Partial<Unit> & { type: CombatantType };

const MIDDLE = LANE_LENGTH / 2;

/** One side each, with ids that count up from 0. */
function battle(own: Placed[], enemy: Placed[], change: { clock?: number; base?: number } = {}) {
  const state = createSim(1);
  state.clock = change.clock ?? 1;
  [own, enemy].forEach((units, player) => {
    const side = state.players[player];
    if (side === undefined) throw new Error('No such player');
    side.units = units.map((unit, id) => ({
      id,
      level: 1,
      infusion: null,
      progress: MIDDLE,
      health: 100,
      ticksUntilAttack: 0,
      attacks: 0,
      ...createEffects(),
      copy: false,
      mountain: false,
      risen: false,
      landsIn: null,
      beast: null,
      swoop: null,
      ...unit,
    }));
  });
  state.players[1].baseHealth = change.base ?? 1_000;
  return snapshot(viewFor(state, 0));
}

function blows(before: readonly [Snapshot, Snapshot], after: readonly [Snapshot, Snapshot]) {
  return blowsOf(before, after, battleMoments(before, after, DEFAULT_RULES), DEFAULT_RULES);
}

describe('blows', () => {
  it('knows a blow that beats the element of its target', () => {
    const after = (type: CombatantType) =>
      blows(
        battle([{ type }], [{ type: 'ranged' }]),
        battle([{ type, ticksUntilAttack: 20 }], [{ type: 'ranged', health: 70 }]),
      );
    expect(after('melee')).toEqual([
      {
        player: 1,
        id: 0,
        type: 'ranged',
        damage: 30,
        size: 'double',
        tone: 'fire',
        element: 'fire',
        fatal: false,
        away: 1,
      },
    ]);
    expect(after('armored')).toMatchObject([{ size: 'normal', tone: 'plain', element: 'earth' }]);
    expect(after('champion')).toMatchObject([{ size: 'double', tone: 'gold', element: null }]);
    expect(after('beast')).toMatchObject([{ size: 'huge', tone: 'gold', element: null }]);
  });

  it('only counts a mixed blow as double if at least half of it was', () => {
    const before = battle(
      [{ type: 'melee' }, { type: 'antiArmor' }],
      [{ type: 'ranged', health: 200 }],
    );
    const after = battle(
      [
        { type: 'melee', ticksUntilAttack: 20 },
        { type: 'antiArmor', ticksUntilAttack: 60 },
      ],
      [{ type: 'ranged', health: 100 }],
    );
    expect(blows(before, after)).toMatchObject([{ damage: 100, size: 'normal' }]);
  });

  it('shows what was left for a last blow', () => {
    const before = battle([{ type: 'melee' }], [{ type: 'melee', health: 7 }]);
    const after = battle([{ type: 'melee', ticksUntilAttack: 20 }], []);
    expect(blows(before, after)).toMatchObject([{ damage: 7, fatal: true }]);
  });

  it('sees damage to the castle, and to your own units', () => {
    const before = battle([{ type: 'melee', progress: 98_000 }], [], { base: 500 });
    const after = battle([{ type: 'melee', progress: 98_000, ticksUntilAttack: 20 }], [], {
      base: 490,
    });
    expect(blows(before, after)).toMatchObject([{ player: 1, id: null, damage: 10 }]);
    const hurt = blows(
      battle([{ type: 'melee' }], []),
      battle([{ type: 'melee', health: 90 }], []),
    );
    expect(hurt).toMatchObject([{ player: 0, damage: 10, size: 'normal' }]);
  });

  it('throws whoever is hit from behind the other way', () => {
    const at = (progress: number, ticksUntilAttack: number, health: number) =>
      battle(
        [{ type: 'hawkRider', progress, ticksUntilAttack }],
        [{ type: 'ranged', health, ticksUntilAttack: 9 }],
      );
    const from = (progress: number) => blows(at(progress, 0, 200), at(progress, 40, 100));
    expect(from(MIDDLE - 2_000)).toMatchObject([{ damage: 100, away: 1 }]);
    expect(from(MIDDLE + 2_000)).toMatchObject([{ damage: 100, away: -1 }]);
  });

  it('knows that embers are fire, in the tick in which they burn', () => {
    const burning = (ticksLeft: number, health: number) =>
      battle([], [{ type: 'melee', health, embers: { count: 2, heat: 100, ticksLeft } }], {
        clock: 100 - ticksLeft,
      });
    expect(blows(burning(41, 100), burning(40, 95))).toMatchObject([{ element: 'fire' }]);
    expect(blows(burning(40, 100), burning(39, 95))).toMatchObject([{ element: null }]);
  });

  it('ignores healing', () => {
    const before = battle([], [{ type: 'melee', health: 50 }]);
    expect(blows(before, battle([], [{ type: 'melee', health: 60 }]))).toEqual([]);
  });

  it('makes the damage of a Command huge, and throws everyone away from its middle', () => {
    const scene = (health: number, clock: number) => {
      const state = battle(
        [],
        [
          { type: 'melee', progress: MIDDLE - 2_000, health },
          { type: 'melee', progress: MIDDLE + 2_000, health },
        ],
        { clock },
      );
      const spot = { element: 'earth', at: MIDDLE, landsAt: 10 } as const;
      state[0].spots = [spot];
      state[0].landed = clock === 11 ? [spot] : [];
      return state;
    };
    expect(blows(scene(100, 10), scene(40, 11))).toMatchObject([
      { id: 0, size: 'huge', tone: 'gold', element: 'earth', away: 1 },
      { id: 1, size: 'huge', tone: 'gold', element: 'earth', away: -1 },
    ]);
  });

  it('notices whom a storm has struck', () => {
    const scene = (health: number, struck: number[], clock: number) => {
      const state = battle([], [{ type: 'melee', health }], { clock });
      state[0].huts = [
        {
          type: 'thunderhead',
          slot: 0,
          stage: 4,
          struck,
          infusion: null,
          rained: [],
          longArms: false,
        },
      ];
      return state;
    };
    expect(blows(scene(100, [], 1), scene(50, [0], 2))).toMatchObject([
      { size: 'huge', element: 'air' },
    ]);
    expect(blows(scene(100, [0], 1), scene(50, [0], 2))).toMatchObject([{ size: 'normal' }]);
  });
});

describe('blades that leave early', () => {
  const scene = (ticksUntilAttack: number, progress = MIDDLE) =>
    battle([{ type: 'ranged', ticksUntilAttack }], [{ type: 'melee', progress }]);

  it('are thrown the given time before the damage', () => {
    expect(throwsAhead(scene(3), 3, DEFAULT_RULES)).toEqual([
      { kind: 'attack', player: 0, id: 0, type: 'ranged', targets: [0] },
    ]);
    expect(throwsAhead(scene(4), 3, DEFAULT_RULES)).toEqual([]);
  });

  it('are only thrown by the type that is asked for', () => {
    const now = battle(
      [{ type: 'antiArmor', ticksUntilAttack: 6 }],
      [{ type: 'melee', progress: MIDDLE }],
    );
    expect(throwsAhead(now, 6, DEFAULT_RULES)).toEqual([]);
    expect(throwsAhead(now, 6, DEFAULT_RULES, 'antiArmor')).toMatchObject([
      { kind: 'attack', player: 0, type: 'antiArmor', targets: [0] },
    ]);
  });

  it('are not thrown at nobody', () => {
    expect(throwsAhead(scene(3, 0), 3, DEFAULT_RULES)).toEqual([]);
  });
});
