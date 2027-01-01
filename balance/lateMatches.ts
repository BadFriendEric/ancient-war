import {
  type Building,
  type BuildingType,
  type BudId,
  createSim,
  DEFAULT_RULES,
  type DeepReadonly,
  eachElement,
  type ElementType,
  HUT_TYPES,
  infusionsFor,
  isSpecial,
  type PlayerId,
  type Rules,
  step,
  topLevel,
  UNIT_TYPES,
  type UnitType,
} from '../src/sim';

/** From here on, everything can be built. */
const START = 3_700;

/** A building that is there from the start of such a match. */
export interface Placed {
  type: BuildingType;
  level?: number;
  infusion?: ElementType | null;
}

/** What a player has all match long. Nobody buys anything or gives any command. */
export interface Village {
  buildings: readonly (Placed | null)[];
  buds?: readonly BudId[];
}

function build({ type, level = 1, infusion = null }: Placed, slot: number): Building {
  const rest = { infusion, paid: eachElement(() => 0) };
  const hut = HUT_TYPES.find((one) => one === type);
  if (hut !== undefined) {
    const nothing = {
      stage: 0,
      unleashed: false,
      awakeTicks: 0,
      struck: [],
      rained: [],
      done: 0,
      healed: 0,
    };
    return { type: hut, ticksUntilDone: 300 + slot * 60, ...rest, ...nothing };
  }
  const unit = UNIT_TYPES.find((one) => one === type) ?? 'melee';
  return { type: unit, level, ticksUntilDone: 300 + slot * 60, sent: 0, ...rest };
}

/** Plays a match between two finished villages. Returns the winner, or `null` for a draw. */
export function playLate(
  seed: number,
  villages: readonly [Village, Village],
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): PlayerId | null {
  const state = createSim(seed, rules);
  state.countdown = 0;
  state.clock = START;
  state.players.forEach((player, side) => {
    const { buildings, buds = [] } = villages[side as PlayerId];
    player.buildings = player.buildings.map((_, slot) => {
      const placed = buildings[slot] ?? null;
      return placed && build(placed, slot);
    });
    player.tree.grown = [...buds];
  });
  while (state.result === null) step(state, [], rules);
  return state.result.winner;
}

/** How often the first village wins, from 0 to 1. Draws count as half. Both play on both sides. */
export function winRate(
  first: Village,
  second: Village,
  matches: number,
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): number {
  let wins = 0;
  for (let i = 0; i < matches; i++) {
    const isLeft = i % 2 === 0;
    const winner = playLate(1_000 + i, isLeft ? [first, second] : [second, first], rules);
    wins += winner === null ? 0.5 : winner === (isLeft ? 0 : 1) ? 1 : 0;
  }
  return wins / matches;
}

/** What stands around the unit that is tested. Nothing of it is infused, so that it favours no gift. */
export const SURROUNDINGS = {
  alone: { buildings: [], buds: [] },
  holding: {
    buildings: [
      { type: 'armored', level: 2 },
      { type: 'antiArmor', level: 2 },
      { type: 'spiritHealer' },
      { type: 'healingPool' },
    ],
    buds: ['thickHides', 'calmBlood', 'walkingMountain'],
  },
  attacking: {
    buildings: [
      { type: 'melee', level: 2 },
      { type: 'ranged', level: 2 },
      { type: 'ashHound' },
      { type: 'skySling' },
    ],
    buds: ['tailwind', 'frenzy', 'bloodlust'],
  },
} as const satisfies Record<string, Village>;

export type Surrounding = keyof typeof SURROUNDINGS;

/** So many lodges of the tested unit. */
const TESTED = 3;

/** With a healer alone, there would be nobody to heal. */
const COMPANIONS: readonly Placed[] = [{ type: 'armored' }, { type: 'melee' }];

/** How often each infusion of a unit wins against its other two, if all else is equal. */
export function compareInfusions(
  unit: UnitType,
  surrounding: Surrounding,
  matches: number,
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): { infusion: ElementType; rate: number }[] {
  const { buildings, buds } = SURROUNDINGS[surrounding];
  const isLonely = surrounding === 'alone' && rules.units[unit].role === 'healer';
  const village = (infusion: ElementType): Village => ({
    buildings: [
      ...Array.from({ length: TESTED }, () => ({ type: unit, level: 2, infusion })),
      ...(isLonely ? COMPANIONS : buildings),
    ],
    buds,
  });
  const options = infusionsFor(unit, rules);
  const rates = options.map((one) =>
    options.map((other) =>
      // The same matches from the other side, so each pair is only played once.
      options.indexOf(one) < options.indexOf(other)
        ? winRate(village(one), village(other), matches, rules)
        : 0,
    ),
  );
  return options.map((infusion, i) => {
    const won = options.map((_, j) => {
      if (i === j) return 0;
      return i < j ? (rates[i]?.[j] ?? 0) : 1 - (rates[j]?.[i] ?? 0);
    });
    return { infusion, rate: won.reduce((sum, one) => sum + one, 0) / (options.length - 1) };
  });
}

const GIFTED: Partial<Record<UnitType, ElementType>> = {
  melee: 'earth',
  ranged: 'fire',
  armored: 'water',
  antiArmor: 'air',
};
const basic = (type: UnitType, level: number): Placed => ({
  type,
  level,
  infusion: level > 1 ? (GIFTED[type] ?? null) : null,
});

/**
 * The test of late plots: both have the same six basic lodges at level 3, and two more plots that
 * differ. Returns how often two of these win against two more basic lodges at level 3.
 */
export function lateRate(
  two: readonly [Placed, Placed],
  matches: number,
  rules: DeepReadonly<Rules> = DEFAULT_RULES,
): number {
  const six = (['melee', 'ranged', 'armored', 'antiArmor', 'armored', 'antiArmor'] as const).map(
    (type) => basic(type, 3),
  );
  const usual = { buildings: [...six, basic('melee', 3), basic('ranged', 3)] };
  return winRate({ buildings: [...six, ...two] }, usual, matches, rules);
}

/** Everything that this test tries. */
export function latePlots(): { name: string; two: [Placed, Placed] }[] {
  const specials = UNIT_TYPES.filter((type) => isSpecial(type));
  return [
    { name: 'level 2', two: [basic('melee', 2), basic('ranged', 2)] },
    ...specials.flatMap((type) => [
      { name: `${type}, level 1`, two: [{ type }, { type }] as [Placed, Placed] },
      ...infusionsFor(type, DEFAULT_RULES).map((infusion) => {
        const one = { type, level: topLevel(type, DEFAULT_RULES), infusion };
        return { name: `${type}, ${infusion}`, two: [one, one] as [Placed, Placed] };
      }),
    ]),
  ];
}
