/** Rapid flashing can cause seizures. Three flashes in any second is the accepted limit. */
export const MOST_FLASHES = 3;
const WINDOW_MS = 1000;

/** Decides whether something bright may appear now. One for the whole screen. */
export class FlashLimiter {
  #recent: number[] = [];

  /**
   * Asks for a flash at this moment. Counts it when the answer is yes. What matters less asks for a
   * lower `most`, so that something is left for what matters more.
   */
  allow(now: number, calm: boolean, most = MOST_FLASHES): boolean {
    this.#recent = this.#recent.filter((at) => now - at < WINDOW_MS);
    if (calm || this.#recent.length >= Math.min(most, MOST_FLASHES)) return false;
    this.#recent.push(now);
    return true;
  }
}
