/** Lives inside the sim state so that saved and replayed matches continue the same sequence. */
export interface RngState {
  /** Unsigned 32-bit integer. */
  value: number;
}

export function createRng(seed: number): RngState {
  return { value: seed >>> 0 };
}

/** Advances the RNG and returns an unsigned 32-bit integer (mulberry32). */
export function nextUint32(rng: RngState): number {
  rng.value = (rng.value + 0x6d2b79f5) >>> 0;
  let t = rng.value;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
}

/** Advances the RNG and returns a whole number from 0 up to, but not including, `bound`. */
export function nextInt(rng: RngState, bound: number): number {
  if (!Number.isInteger(bound) || bound < 1 || bound > 0x1_0000_0000) {
    throw new RangeError(`bound must be a whole number from 1 to 2^32, got ${bound}`);
  }
  return Math.floor((nextUint32(rng) / 0x1_0000_0000) * bound);
}
