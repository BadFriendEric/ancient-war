import type { Ability } from './data/abilities';
import type { ChampionPath } from './data/champion';
import type { BuildingType } from './buildings';
import type { ElementType } from './data/elements';
import type { UpgradeId } from './data/upgrades';

export type PlayerId = 0 | 1;

/** Everything a player can do. Must stay plain JSON data. Impossible commands are ignored. */
export type Command =
  /** Builds on an empty slot. */
  | { type: 'build'; building: BuildingType; slot: number }
  /** Removes a building for a partial refund. */
  | { type: 'sell'; slot: number }
  | { type: 'buyGatherer'; element: ElementType }
  /**
   * Sends one gatherer walking to another element, even if it is already on its way. While it
   * evolves, this decides where it goes afterwards.
   */
  | { type: 'moveGatherer'; gatherer: number; to: ElementType }
  /** Sends a gatherer to the great lodge for good. It brings back this upgrade. */
  | { type: 'evolve'; gatherer: number; upgrade: UpgradeId }
  /** Buys the next level of a path. */
  | { type: 'upgradeChampion'; path: ChampionPath }
  /** Picks one of the offered abilities during a choice. It cannot be changed. */
  | { type: 'chooseAbility'; ability: Ability }
  | { type: 'useAbility'; ability: Ability };

export interface PlayerCommand {
  /** The value of `state.tick` when the command is applied. */
  tick: number;
  player: PlayerId;
  command: Command;
}

/** Changes one value of the rules for both players. Separate, so that no player can send one. */
interface TuneCommand {
  tick: number;
  player: null;
  command: { type: 'tune'; stat: string; value: number };
}

export type ScheduledCommand = PlayerCommand | TuneCommand;
