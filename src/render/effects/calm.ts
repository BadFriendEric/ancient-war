const KEY = 'ancient-war.calm-effects';

let chosen: boolean | null = null;
/** Asked for only once, because effects ask many times each frame. It follows later changes. */
let device: MediaQueryList | null = null;

/** Whether to show fewer, softer effects. Follows the device's setting until the player chooses. */
export function isCalm(): boolean {
  if (chosen !== null) return chosen;
  if (device === null) {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved !== null) return (chosen = saved === 'true');
    } catch {
      // Storage can be blocked. The choice then lasts until the page closes.
    }
    device = matchMedia('(prefers-reduced-motion: reduce)');
  }
  return device.matches;
}

export function setCalm(calm: boolean): void {
  chosen = calm;
  try {
    localStorage.setItem(KEY, String(calm));
  } catch {
    // See above.
  }
}
