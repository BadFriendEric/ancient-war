export type PlayerId = 0 | 1;

/** PLACEHOLDER: proves the command path works. Replace with real player actions. */
export interface PingCommand {
  type: 'ping';
}

/** Everything a player can do. Must stay plain JSON data. */
export type Command = PingCommand;

export interface ScheduledCommand {
  /** The value of `state.tick` when the command is applied. */
  tick: number;
  player: PlayerId;
  command: Command;
}
