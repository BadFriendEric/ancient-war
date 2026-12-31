import type { Command, PlayerId, ScheduledCommand } from './commands';
import { MAX_CATCH_UP_MS, TICK_MS } from './constants';
import { DEFAULT_RULES, type Rules } from './data/rules';
import { createSim, type DeepReadonly, type SimState } from './state';
import { step } from './step';
import { currentRules } from './tuning';

type OnTick = (state: DeepReadonly<SimState>) => void;

/** Turns uneven frame times into whole ticks, and records every command for replays. */
export class SimRunner {
  readonly #state: SimState;
  readonly #log: ScheduledCommand[] = [];
  readonly #startRules: DeepReadonly<Rules>;
  #rules: DeepReadonly<Rules>;
  #pending: ScheduledCommand[] = [];
  #accumulatedMs = 0;

  constructor(seed: number, rules: DeepReadonly<Rules> = DEFAULT_RULES) {
    this.#startRules = rules;
    this.#rules = rules;
    this.#state = createSim(seed, rules);
  }

  /** Live view of the state. It changes on every tick, so copy anything you need to keep. */
  get state(): DeepReadonly<SimState> {
    return this.#state;
  }

  /** The rules that apply now, including changes by `tune`. */
  get rules(): DeepReadonly<Rules> {
    return this.#rules;
  }

  /** Every command so far. With the seed and starting rules, this reproduces the match. */
  get log(): readonly ScheduledCommand[] {
    return this.#log;
  }

  /** How far real time is between the last tick (0) and the next one (1), for interpolation. */
  get alpha(): number {
    return this.#accumulatedMs / TICK_MS;
  }

  /** Queues a command for the next tick. */
  send(player: PlayerId, command: Command): void {
    this.#queue({ tick: this.#state.tick, player, command });
  }

  /** Queues a change of the rules for the next tick. For testing mode. */
  tune(stat: string, value: number): void {
    const command = { type: 'tune', stat, value } as const;
    this.#queue({ tick: this.#state.tick, player: null, command });
  }

  /**
   * Adds real time and runs every tick that is now due, until the match has a result.
   * `onTick` is called after each tick. `speed` changes how many ticks run, never their length.
   */
  advance(elapsedMs: number, onTick?: OnTick, speed = 1): void {
    this.#accumulatedMs += Math.min(Math.max(elapsedMs, 0), MAX_CATCH_UP_MS) * speed;
    while (this.#state.result === null && this.#accumulatedMs >= TICK_MS) {
      this.#accumulatedMs -= TICK_MS;
      this.stepOnce(onTick);
    }
  }

  /** Runs exactly one tick, whatever the time. Does nothing once the match has a result. */
  stepOnce(onTick?: OnTick): void {
    if (this.#state.result !== null) return;
    const commands = this.#pending;
    this.#pending = [];
    step(this.#state, commands, this.#startRules);
    if (commands.some(({ player }) => player === null)) {
      this.#rules = currentRules(this.#state, this.#startRules);
    }
    onTick?.(this.#state);
  }

  #queue(command: ScheduledCommand): void {
    this.#pending.push(command);
    this.#log.push(command);
  }
}
