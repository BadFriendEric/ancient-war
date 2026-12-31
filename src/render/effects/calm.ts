const KEY = 'ancient-war.calm-effects';

let chosen: boolean | null = null;

/** Whether to show fewer, softer effects. Follows the device's setting until the player chooses. */
export function isCalm(): boolean {
  if (chosen !== null) return chosen;
  try {
    const saved = localStorage.getItem(KEY);
    if (saved !== null) return (chosen = saved === 'true');
  } catch {
    // Storage can be blocked. The choice then lasts until the page closes.
  }
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function setCalm(calm: boolean): void {
  chosen = calm;
  try {
    localStorage.setItem(KEY, String(calm));
  } catch {
    // See above.
  }
}
