/** A whole sheet that is in memory now. */
export interface Kept {
  key: string;
  bytes: number;
  /** When it was last on screen or asked for, in milliseconds. */
  usedAt: number;
  /** Whether it may never be let go. */
  stays: boolean;
}

/** Nobody is let go sooner than this after they left the screen, because many come right back. */
const REST_MS = 8000;

/** Which sheets to let go so that all of them fit below the limit, those unused for longest first. */
export function releasable(kept: readonly Kept[], now: number, limit: number): string[] {
  let bytes = kept.reduce((sum, one) => sum + one.bytes, 0);
  if (bytes <= limit) return [];
  const gone: string[] = [];
  const idle = kept.filter(({ usedAt, stays }) => !stays && now - usedAt > REST_MS);
  for (const { key, bytes: own } of idle.sort((a, b) => a.usedAt - b.usedAt)) {
    if (bytes <= limit) break;
    bytes -= own;
    gone.push(key);
  }
  return gone;
}

const MB = 1_000_000;
let limit: number | undefined;

/**
 * How much memory all pictures together should take. Phones stop a page that needs too much. What is on
 * screen always stays, even above the limit.
 */
export function memoryLimit(): number {
  limit ??= matchMedia('(pointer: coarse)').matches ? 150 * MB : 250 * MB;
  return limit;
}

/** For testing mode, to try the limit of phones on any computer. */
export function limitMemory(megabytes: number): void {
  limit = megabytes * MB;
}
