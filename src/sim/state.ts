import type { PlayerId } from './commands';
import type { Ability } from './data/abilities';
import type { BuildingType } from './buildings';
import type { ChampionLevels } from './data/champion';
import { DEFAULT_RULES, type Rules } from './data/rules';
import { eachElement, type ElementType, type Elements } from './data/elements';
import type { CombatantType } from './data/units';
import type { UpgradeId } from './data/upgrades';
import { createGatherers } from './gatherers';
import { createRng, nextUint32, type RngState } from './rng';
import type { Tuning } from './tuning';

export interface Building {
  type: BuildingType;
  /** Selling returns a share of this, so a cheaper price can never be turned into a profit. */
  paid: Elements;
  /** Until its next unit, or its next Favor. */
  ticksUntilDone: number;
}

export interface Unit {
  /** Unique per player, not across players. */
  id: number;
  type: CombatantType;
  health: number;
  /** Distance travelled from the unit's own base. */
  progress: number;
  ticksUntilAttack: number;
}

export interface ChampionAbility {
  type: Ability;
  ticksUntilReady: number;
  /** Match time of the last use. */
  lastUsed: number | null;
}

export interface Champion {
  levels: ChampionLevels;
  /** `null` while it is on the lane, where it is one of the player's units. */
  ticksUntilReturn: number | null;
  /** In the order they were chosen. */
  abilities: ChampionAbility[];
}

export interface Gatherer {
  /** Unique per player, and never changes. */
  id: number;
  /** Where it works or is going, or where it will go after evolving. */
  at: ElementType;
  /** `null` unless it is on its way to `at`. It brings in nothing until it arrives. */
  walking: { from: ElementType | 'lodge'; ticksLeft: number } | null;
  /** In hundredths, so that it can grow at any speed. Read it with `experienceIn`. */
  experience: Elements;
  /** Elements it has full experience in, in the order it learned them. */
  learned: ElementType[];
  /** First it walks to the great lodge, and then it stays there. `null` otherwise. */
  evolving: { upgrade: UpgradeId; walkTicksLeft: number; ticksLeft: number } | null;
  /** The upgrade it brought. Each gatherer evolves only once. */
  evolved: UpgradeId | null;
}

/** What a player owns besides units. */
export interface Economy {
  resources: Elements;
  /** Pays for champion upgrades. Separate, because gatherers cannot collect it. */
  favor: number;
  /** Those who left or arrived last are at the end. */
  gatherers: Gatherer[];
  gatherersBought: number;
  /** Brought by evolved gatherers, in that order. They last for the whole match. */
  upgrades: UpgradeId[];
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

/** The match is stopped while both players choose an ability. */
export interface Choice {
  phase: 'choosing' | 'reveal';
  ticksLeft: number;
  picks: [Ability | null, Ability | null];
}

/** The whole match. Must stay plain JSON data: no classes, functions, Maps or undefined. */
export interface SimState {
  /** Number of completed ticks, including pauses. Commands and replays use this. */
  tick: number;
  /** Match time: ticks without pauses. Rules use this. */
  clock: number;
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
    resources: { ...rules.startingResources },
    fractions: eachElement(() => 0),
    favor: 0,
    gatherers: createGatherers(rules.startingGatherers),
    gatherersBought: 0,
    upgrades: [],
    buildings: Array.from({ length: rules.buildingSlots }, () => null),
    champion: {
      levels: { fighter: 0, commander: 0 },
      ticksUntilReturn: rules.champion.returnTicks,
      abilities: [],
    },
    units: [],
    nextUnitId: 0,
    rng: createRng(nextUint32(seeds)),
  });
  return {
    tick: 0,
    clock: 0,
    choice: null,
    players: [createPlayer(), createPlayer()],
    tuning: {},
    result: null,
  };
}
