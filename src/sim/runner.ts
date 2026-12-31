import type { Command, PlayerId, ScheduledCommand } from './commands';
import { MAX_CATCH_UP_MS, TICK_MS } from './constants';
import { DEFAULT_RULES, type Rules } from './data/rules';
import { createSim, type DeepReadonly, type SimState } from './state';
import { step } from './step';

/** Turns uneven frame times into whole ticks, and records every command for replays. */
export class SimRunner {
  readonly #state: SimState;
  readonly #log: ScheduledCommand[] = [];
  readonly #rules: DeepReadonly<Rules>;
  #pending: ScheduledCommand[] = [];
  #accumulatedMs = 0;

  constructor(seed: number, rules: DeepReadonly<Rules> = DEFAULT_RULES) {
    this.#rules = rules;
    this.#state = createSim(seed, rules);
  }

  /** Live view of the state. It changes on every tick, so copy anything you need to keep. */
  get state(): DeepReadonly<SimState> {
    return this.#state;
  }

  /** Every command so far. With the seed and rules, this reproduces the match. */
  get log(): readonly ScheduledCommand[] {
    return this.#log;
  }

  /** How far real time is between the last tick (0) and the next one (1), for interpolation. */
  get alpha(): number {
    return this.#accumulatedMs / TICK_MS;
  }

  /** Queues a command for the next tick. */
  send(player: PlayerId, command: Command): void {
    const scheduled = { tick: this.#state.tick, player, command };
    this.#pending.push(scheduled);
    this.#log.push(scheduled);
  }

  /**
   * Adds real time and runs every tick that is now due, until the match has a result.
   * `onTick` is called after each tick.
   */
  advance(elapsedMs: number, onTick?: (state: DeepReadonly<SimState>) => void): void {
    this.#accumulatedMs += Math.min(Math.max(elapsedMs, 0), MAX_CATCH_UP_MS);
    while (this.#state.result === null && this.#accumulatedMs >= TICK_MS) {
      this.#accumulatedMs -= TICK_MS;
      const commands = this.#pending;
      this.#pending = [];
      step(this.#state, commands, this.#rules);
      onTick?.(this.#state);
    }
  }
}
