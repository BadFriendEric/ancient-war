import type { Command, PlayerId, ScheduledCommand } from './commands';
import { MAX_CATCH_UP_MS, TICK_MS } from './constants';
import { createSim, type DeepReadonly, type SimState } from './state';
import { step } from './step';

/** Turns uneven frame times into whole ticks, and records every command for replays. */
export class SimRunner {
  readonly #state: SimState;
  readonly #log: ScheduledCommand[] = [];
  #pending: ScheduledCommand[] = [];
  #accumulatedMs = 0;

  constructor(seed: number) {
    this.#state = createSim(seed);
  }

  /** Live view of the state. It changes on every tick, so copy anything you need to keep. */
  get state(): DeepReadonly<SimState> {
    return this.#state;
  }

  /** Every command so far. With the seed, this reproduces the match. */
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

  /** Adds real time and runs every tick that is now due. `onTick` is called after each one. */
  advance(elapsedMs: number, onTick?: (state: DeepReadonly<SimState>) => void): void {
    this.#accumulatedMs += Math.min(Math.max(elapsedMs, 0), MAX_CATCH_UP_MS);
    while (this.#accumulatedMs >= TICK_MS) {
      this.#accumulatedMs -= TICK_MS;
      const commands = this.#pending;
      this.#pending = [];
      step(this.#state, commands);
      onTick?.(this.#state);
    }
  }
}
