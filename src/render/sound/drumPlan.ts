import { frontOf, LANE_LENGTH, type PlayerView, TICK_RATE } from '../../sim';
import type { Moment } from '../effects/moments';
import type { SoundName } from './sounds';

/** From silence to a fight at a castle. */
export type Tension = 0 | 1 | 2 | 3 | 4;

/** Who struck this recently still fights, in ticks. */
const RECENT = 2 * TICK_RATE;
/** So many who fight make each step. */
const FIGHTERS = [6, 12, 19] as const;
/** From this share of the road on, an army is near the castle. Then even a few are worth it. */
const NEAR = { share: 0.76, fighters: 3 };
/** The drums grow at once, but only calm down after this many ticks. */
const LINGERS = 2.5 * TICK_RATE;

/** Decides how much the drums do: nothing in quiet moments, and more the larger a fight is. */
export class DrumPlan {
  readonly #struck = new Map<string, number>();
  #tension: Tension = 0;
  #since = 0;

  get tension(): Tension {
    return this.#tension;
  }

  /** Call after every tick, with what happened in it. */
  record({ clock, own, enemy, choice, result }: PlayerView, moments: readonly Moment[]): void {
    for (const moment of moments) {
      if (moment.kind === 'attack') this.#struck.set(`${moment.player}-${moment.id}`, clock);
    }
    for (const [key, at] of this.#struck) if (clock - at > RECENT) this.#struck.delete(key);
    // An Ascension has its own sounds, and so does the end.
    if (choice !== null || result !== null) {
      this.#tension = 0;
      this.#struck.clear();
      return;
    }
    const size = FIGHTERS.filter((least) => this.#struck.size >= least).length;
    const isNear =
      this.#struck.size >= NEAR.fighters &&
      [own.units, enemy.units].some((units) => frontOf(units) >= NEAR.share * LANE_LENGTH);
    const now = (size + (isNear ? 1 : 0)) as Tension;
    if (now >= this.#tension) {
      this.#tension = now;
      this.#since = clock;
    } else if (clock - this.#since > LINGERS) {
      // One step after another.
      this.#tension = (this.#tension - 1) as Tension;
      this.#since = clock;
    }
  }
}

export interface Beat {
  sound: SoundName;
  /** From 0 to 1. */
  loud: number;
}

/** Beats in each round, which are eighths. */
export const ROUND = 8;
/** Seconds between two beats. */
export const beatLength = (tension: Tension): number => 60 / (70 + 9 * tension) / 2;

/** What the drums do on this beat. */
export function beatsAt(beat: number, tension: Tension): Beat[] {
  if (tension === 0) return [];
  const at = beat % ROUND;
  const beats: Beat[] = [];
  // A heart: one strong beat, and a softer one right after it.
  if (at % 4 === 0) beats.push({ sound: 'heartLow', loud: at === 0 ? 1 : 0.85 });
  if (at % 4 === 1) beats.push({ sound: 'heartLow', loud: 0.5 });
  if (tension >= 2 && (at === 3 || at === 6)) beats.push({ sound: 'heartHigh', loud: 0.75 });
  if (tension >= 3 && at % 2 === 0) beats.push({ sound: 'drumWood', loud: at === 4 ? 0.8 : 0.45 });
  if (tension >= 3 && at === 7) beats.push({ sound: 'heartHigh', loud: 0.9 });
  if (tension >= 4) beats.push({ sound: 'drumBones', loud: at % 2 === 0 ? 0.8 : 0.45 });
  return beats;
}
