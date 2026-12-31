import type { PlayerId } from './commands';
import { DEFAULT_RULES, type Rules } from './data/rules';
import type { UnitType } from './data/units';
import { createRng, nextUint32, type RngState } from './rng';

export interface Building {
  unit: UnitType;
  ticksUntilSpawn: number;
}

export interface Unit {
  /** Unique per player, not across players. */
  id: number;
  type: UnitType;
  health: number;
  /** Distance travelled from the unit's own base. */
  progress: number;
  ticksUntilAttack: number;
}

export interface PlayerState {
  baseHealth: number;
  buildings: Building[];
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
    buildings: [],
    units: [],
    nextUnitId: 0,
    rng: createRng(nextUint32(seeds)),
  });
  return { tick: 0, players: [createPlayer(), createPlayer()], result: null };
}
