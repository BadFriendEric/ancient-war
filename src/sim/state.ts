import type { PlayerId } from './commands';
import type { ChampionLevels } from './data/champion';
import { DEFAULT_RULES, type Rules } from './data/rules';
import type { CombatantType, Resources, UnitType } from './data/units';
import { createRng, nextUint32, type RngState } from './rng';

export interface Building {
  unit: UnitType;
  ticksUntilSpawn: number;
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

export interface Champion {
  levels: ChampionLevels;
  /** `null` while it is on the lane, where it is one of the player's units. */
  ticksUntilReturn: number | null;
}

/** What a player owns besides units. */
export interface Economy {
  resources: Resources;
  /** Harvesters working on each resource. */
  harvesters: Resources;
  harvestersBought: number;
  /** A fixed number of slots. `null` is empty. */
  buildings: (Building | null)[];
  champion: Champion;
}

export interface PlayerState extends Economy {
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

/** The whole match. Must stay plain JSON data: no classes, functions, Maps or undefined. */
export interface SimState {
  /** Number of completed ticks. */
  tick: number;
  players: [PlayerState, PlayerState];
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
    harvesters: { ...rules.startingHarvesters },
    harvestersBought: 0,
    buildings: Array.from({ length: rules.buildingSlots }, () => null),
    champion: {
      levels: { fighter: 0, commander: 0 },
      ticksUntilReturn: rules.champion.returnTicks,
    },
    units: [],
    nextUnitId: 0,
    rng: createRng(nextUint32(seeds)),
  });
  return { tick: 0, players: [createPlayer(), createPlayer()], result: null };
}
