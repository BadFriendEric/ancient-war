import type { PowerKind } from './data/ascensions';
import type { ChampionForm } from './data/forms';
import type { ElementType } from './data/elements';
import type { BuildingType } from './buildings';
import type { SummonType, UnitType } from './data/units';
import type { FruitId, Growth } from './data/tree';

export type PlayerId = 0 | 1;

/** Everything a player can do. Must stay plain JSON data. Impossible commands are ignored. */
export type Command =
  /** Builds on an empty slot. */
  | { type: 'build'; building: BuildingType; slot: number }
  /**
   * Raises the level of a lodge by one. Level 2 infuses it for good with a second element.
   * `infusion` must be `null` for every other level.
   */
  | { type: 'levelUp'; slot: number; infusion: ElementType | null }
  /** Infuses a hut for good with a second element. Lodges use `levelUp` for that. */
  | { type: 'infuse'; slot: number; element: ElementType }
  /** Lets a building that is ready act now, such as an egg that can hatch. */
  | { type: 'unleash'; slot: number }
  /**
   * Replaces a building with another type. Everything paid for the old one counts, but the new one
   * starts from nothing.
   */
  | { type: 'swap'; slot: number; building: BuildingType }
  /** Removes a building for a partial refund. */
  | { type: 'sell'; slot: number }
  /** Calls a new gatherer with an offering of every element. They begin to work there at once. */
  | { type: 'buyGatherer'; to: ElementType }
  /**
   * Sends one gatherer walking to another element, even if it is already on its way. While it
   * plants a seed or dances, this decides where it goes afterwards. Whoever was never sent anywhere begins to work
   * at once. During the countdown, this only chooses where to start.
   */
  | { type: 'moveGatherer'; gatherer: number; to: ElementType }
  /** Sends a gatherer with a seed to the Spirit Tree, to open this. */
  | { type: 'plant'; gatherer: number; bud: Growth }
  /** Uses a ripe fruit now, instead of waiting until that happens by itself. */
  | { type: 'useFruit'; bud: FruitId }
  /** Sends any gatherer to help in a building. `moveGatherer` calls it back. */
  | { type: 'fortify'; gatherer: number; slot: number }
  /** Pays for a creature at the ritual circle, and sends the first gatherer there to dance for it. */
  | { type: 'summon'; summon: SummonType; gatherer: number }
  /** Sends one more gatherer to the dance that is under way. */
  | { type: 'dance'; gatherer: number }
  /** Pays for the relic of a form, or for the transformation if the champion has the relic. */
  | { type: 'takeForm'; form: ChampionForm }
  /** Picks one of the offered powers during an Ascension. Can be changed until time runs out. */
  | { type: 'choosePower'; kind: PowerKind }
  /** Uses the order of an element: from now on, its spots can be placed. */
  | { type: 'giveOrder'; element: ElementType }
  /** Lets a spot of that order land here, as distance from the player's own castle. */
  | { type: 'placeSpot'; at: number }
  /** Turns a lodge into another type, with the wild card Reforge. */
  | { type: 'reforge'; slot: number; to: UnitType };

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
