/** How gatherers move their feet, so that they neither slide nor hurry on the spot. */
export interface Gait {
  /** How far one repeat of the walk goes, in pixels. Two steps. */
  stride: number;
  /** How high it leaps with every step. 0 for a walk. */
  leap: number;
}

/** Repeats of the walk per second. Quicker than this, legs would only be a blur. */
const QUICKEST = 2.3;
const HIGHEST = 9;

/** Whoever has far to go in the same time runs, with longer strides through the air. */
export function gaitOf(distance: number, seconds: number, shortest: number): Gait {
  const speed = distance / Math.max(0.05, seconds);
  const stride = Math.max(shortest, speed / QUICKEST);
  return { stride, leap: Math.min(HIGHEST, (stride / shortest - 1) * 7) };
}

/** How high it is above the ground. Both feet touch it twice in every repeat. */
export const leapAt = ({ leap }: Gait, phase: number): number =>
  (leap * (1 - Math.cos(phase * Math.PI * 4))) / 2;

const SETTLE_MS = 200;

/** Dips and gets back up when it starts something else, which hides the change of pictures. */
export function settling(ms: number): number {
  if (ms < 0 || ms >= SETTLE_MS) return 1;
  return 1 - 0.13 * Math.sin(Math.PI * Math.sqrt(ms / SETTLE_MS));
}
