/** Rapid flashing can cause seizures. Three flashes in any second is the accepted limit. */
export const MOST_FLASHES = 3;
const WINDOW_MS = 1000;

/** Decides whether something bright may appear now. One for the whole screen. */
export class FlashLimiter {
  #recent: number[] = [];

  /** Asks for a flash at this moment. Counts it when the answer is yes. */
  allow(now: number, calm: boolean): boolean {
    this.#recent = this.#recent.filter((at) => now - at < WINDOW_MS);
    if (calm || this.#recent.length >= MOST_FLASHES) return false;
    this.#recent.push(now);
    return true;
  }
}
