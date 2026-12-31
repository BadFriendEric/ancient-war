import type { UnitType } from './data/units';

export type PlayerId = 0 | 1;

/** Adds a production building. Free for now; the economy will add costs. */
export interface BuildCommand {
  type: 'build';
  unit: UnitType;
}

/** Everything a player can do. Must stay plain JSON data. */
export type Command = BuildCommand;

export interface ScheduledCommand {
  /** The value of `state.tick` when the command is applied. */
  tick: number;
  player: PlayerId;
  command: Command;
}
