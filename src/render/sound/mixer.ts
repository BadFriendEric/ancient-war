import type { Cue } from './soundPlan';
import { SOUNDS, type SoundSize } from './sounds';

/** Together with the river and the wind, these are about 12 sounds. */
export const MOST = 10;
/** The same sound never starts twice within this time, in seconds. */
export const APART = 0.06;
/** How loud the enemy's sounds are, compared with yours. */
const THEIRS = 0.55;
/** The larger it is, the less it gives way. */
const RANKS: Record<SoundSize, number> = { valley: 0, drum: 1, small: 2, medium: 4, large: 6 };
/** How much its tone varies, as a share in both directions. */
const VARIES: Record<SoundSize, number> = {
  valley: 0.1,
  drum: 0.015,
  small: 0.08,
  medium: 0.06,
  large: 0.025,
};

export interface Voice {
  id: number;
  gain: number;
  pitch: number;
  /** From -1 on the left to 1 on the right. Never far, so that it works with one ear too. */
  side: number;
  /** The voice that has to stop for this one. */
  instead: number | null;
}

/** Keeps the sounds few enough to tell them apart. */
export class Mixer {
  readonly #last = new Map<string, number>();
  #voices: { id: number; rank: number; until: number }[] = [];
  #next = 0;

  get count(): number {
    return this.#voices.length;
  }

  /**
   * Whether and how a sound may play. `now` is in seconds, and `random` from 0 up to 1. `start` is
   * later than now for a drum that is planned ahead.
   */
  admit({ sound, theirs, at }: Cue, now: number, random: number, start = now): Voice | null {
    const { size, length, apart = APART } = SOUNDS[sound];
    if (start - (this.#last.get(sound) ?? -Infinity) < apart) return null;
    this.#voices = this.#voices.filter(({ until }) => until > now);
    const rank = RANKS[size] + (theirs ? 0 : 1);
    let instead: number | null = null;
    if (this.#voices.length >= MOST) {
      // The least important one gives way, and among equals the one that ends first.
      const [least] = [...this.#voices].sort((a, b) => a.rank - b.rank || a.until - b.until);
      if (least === undefined || least.rank > rank) return null;
      instead = least.id;
      this.#voices = this.#voices.filter(({ id }) => id !== instead);
    }
    const pitch = 1 + VARIES[size] * (2 * random - 1);
    const id = this.#next++;
    this.#last.set(sound, start);
    this.#voices.push({ id, rank, until: start + length / pitch });
    return { id, gain: theirs ? THEIRS : 1, pitch, side: 0.55 * (2 * at - 1), instead };
  }
}
