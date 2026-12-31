import type { Ability } from './data/abilities';
import type { ChampionPath } from './data/champion';
import type { BuildingType } from './buildings';
import type { Resource } from './data/units';

export type PlayerId = 0 | 1;

/** Everything a player can do. Must stay plain JSON data. Impossible commands are ignored. */
export type Command =
  /** Builds on an empty slot. */
  | { type: 'build'; building: BuildingType; slot: number }
  /** Removes a building for a partial refund. */
  | { type: 'sell'; slot: number }
  | { type: 'buyHarvester'; resource: Resource }
  /** Moves one harvester to `to` from the other resource. */
  | { type: 'moveHarvester'; to: Resource }
  /** Buys the next level of a path. */
  | { type: 'upgradeChampion'; path: ChampionPath }
  /** Picks one of the offered abilities during a choice. It cannot be changed. */
  | { type: 'chooseAbility'; ability: Ability }
  | { type: 'useAbility'; ability: Ability };

export interface ScheduledCommand {
  /** The value of `state.tick` when the command is applied. */
  tick: number;
  player: PlayerId;
  command: Command;
}
