import type { PlayerId } from './commands';
import type { Ability, Passive, Power } from './data/ascensions';
import { DEFAULT_RULES, type Rules } from './data/rules';
import { eachElement, type ElementType, type Elements } from './data/elements';
import type { CombatantType, UnitType } from './data/units';
import type { UpgradeId } from './data/upgrades';
import { createGatherer } from './gatherers';
import { createRng, nextUint32, type RngState } from './rng';
import type { Tuning } from './tuning';

export interface Building {
  /** A building is named after the unit it sends out. */
  type: UnitType;
  /** From 1 up. The units it sends out have the same. */
  level: number;
  /** The second element of the lodge, from level 2 on. */
  infusion: ElementType | null;
  /** Selling returns a share of this, so a cheaper price can never be turned into a profit. */
  paid: Elements;
  /** Until its next unit. */
  ticksUntilDone: number;
}

export interface Unit {
  /** Unique per player, not across players. */
  id: number;
  type: CombatantType;
  /** Both are those of its lodge when it was sent out. Always 1 and `null` for a champion. */
  level: number;
  infusion: ElementType | null;
  health: number;
  /** Distance travelled from the unit's own base. */
  progress: number;
  ticksUntilAttack: number;
  /** How often it has attacked. */
  attacks: number;
  /** The damage comes once a second. `null` unless it burns. */
  burning: { damage: number; ticksLeft: number } | null;
}

export interface ChampionAbility {
  type: Ability;
  ticksUntilReady: number;
  /** Match time of the last use. */
  lastUsed: number | null;
}

/** What decides how strong a champion is. Everyone may know this. */
export interface ChampionStrength {
  /** How many times it has grown. */
  growth: number;
  /** In the order they were chosen. */
  passives: Passive[];
}

export interface Champion extends ChampionStrength {
  /** `null` while it is on the lane, where it is one of the player's units. */
  ticksUntilReturn: number | null;
  /** In the order they were chosen. */
  abilities: ChampionAbility[];
  /** Match time at which it got back up in this life, with Unbroken. */
  risenAt: number | null;
}

export interface Gatherer {
  /** Unique per player, and never changes. */
  id: number;
  /**
   * Where it works or is going, or where it will go after the great lodge or a building. `null`
   * until it is sent somewhere for the first time.
   */
  at: ElementType | null;
  /** `null` unless it is on its way to `at`. It brings in nothing until it arrives. */
  walking: { from: ElementType | 'lodge' | 'building'; ticksLeft: number } | null;
  /** In hundredths, so that it can grow at any speed. Read it with `experienceIn`. */
  experience: Elements;
  /** Elements it has full experience in, in the order it learned them. */
  learned: ElementType[];
  /** First it walks to the great lodge, and then it stays there. `null` otherwise. */
  evolving: { upgrade: UpgradeId; walkTicksLeft: number; ticksLeft: number } | null;
  /** The building it helps in or is walking to. `null` otherwise. Only after evolving. */
  fortifying: { slot: number; walkTicksLeft: number; arrived: boolean } | null;
  /** The upgrade it brought. Each gatherer evolves only once. */
  evolved: UpgradeId | null;
}

/** What a player owns besides units. */
export interface Economy {
  resources: Elements;
  /** Those who left or arrived last are at the end. */
  gatherers: Gatherer[];
  gatherersBought: number;
  /** Brought by evolved gatherers, in that order. They last for the whole match. */
  upgrades: UpgradeId[];
  /**
   * What each evolved gatherer had learned when it finished, in the same order. The enemy may know
   * this, but not the upgrades.
   */
  evolutions: ElementType[][];
  /** A fixed number of slots. `null` is empty. */
  buildings: (Building | null)[];
  champion: Champion;
}

export interface PlayerState extends Economy {
  /** What gatherers brought in beyond whole numbers, in hundredths. */
  fractions: Elements;
  baseHealth: number;
  /** In spawn order. */
  units: Unit[];
  nextUnitId: number;
  /** This player's luck. Separate, so one player's hits never change the other's rolls. */
  rng: RngState;
}

export interface MatchResult {
  /** `null` is a draw. */
  winner: PlayerId | null;
  reason: 'base' | 'time';
}

/**
 * An Ascension: the match is stopped for a clash that only the screen shows, while both players
 * choose a power, and while both choices are shown.
 */
export interface Choice {
  /** Which one, counted from 0. */
  ascension: number;
  phase: 'clash' | 'choosing' | 'reveal';
  ticksLeft: number;
  /** Can change until choosing ends. */
  picks: [Power | null, Power | null];
}

/** The whole match. Must stay plain JSON data: no classes, functions, Maps or undefined. */
export interface SimState {
  /** Number of completed ticks, including pauses. Commands and replays use this. */
  tick: number;
  /** Match time: ticks without pauses. Rules use this. */
  clock: number;
  /** Ticks until match time begins. */
  countdown: number;
  /** `null` unless the match is stopped for a choice. */
  choice: Choice | null;
  players: [PlayerState, PlayerState];
  /** Rules changed during the match, by path. Empty unless testing mode changed something. */
  tuning: Tuning;
  /** `null` while the match is running. */
  result: MatchResult | null;
}

export type DeepReadonly<T> = T extends object
  ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
  : T;

export function createSim(seed: number, rules: DeepReadonly<Rules> = DEFAULT_RULES): SimState {
  const seeds = createRng(seed);
  const createPlayer = (): PlayerState => ({
    baseHealth: rules.baseHealth,
    resources: eachElement(() => rules.startingAmount),
    fractions: eachElement(() => 0),
    gatherers: Array.from({ length: rules.startingGatherers }, (_, id) => createGatherer(id, null)),
    gatherersBought: 0,
    upgrades: [],
    evolutions: [],
    buildings: Array.from({ length: rules.buildingSlots }, () => null),
    champion: {
      growth: 0,
      passives: [],
      ticksUntilReturn: rules.ascensions.times[0] ?? rules.champion.returnTicks,
      abilities: [],
      risenAt: null,
    },
    units: [],
    nextUnitId: 0,
    rng: createRng(nextUint32(seeds)),
  });
  return {
    tick: 0,
    clock: 0,
    countdown: rules.countdownTicks,
    choice: null,
    players: [createPlayer(), createPlayer()],
    tuning: {},
    result: null,
  };
}
