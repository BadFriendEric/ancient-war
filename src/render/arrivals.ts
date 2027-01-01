import type { PlayerId } from '../sim';

/** Nobody walks this far in one tick, so whoever first appears further away didn't walk there. */
const TOO_FAR = 5_000;
const MOVE_MS = 600;
const SPLASH_MS = 350;

/** Out of a Mirror Pool, or from the sky. */
export type ArrivalKind = 'climb' | 'fall';

export interface Arrival {
  kind: ArrivalKind;
  /** Milliseconds of play. */
  age: number;
}

/** How a unit that is seen for the first time got here, or `null` if it came from its castle. */
export function arrivalOf({
  copy,
  progress,
}: {
  readonly copy: boolean;
  readonly progress: number;
}): ArrivalKind | null {
  if (copy) return 'climb';
  return progress > TOO_FAR ? 'fall' : null;
}

export function isOver({ age }: Arrival): boolean {
  return age >= MOVE_MS + SPLASH_MS;
}

/** How far from its place a unit is drawn, in pixels, and how much its landing spreads, from 0 to 1. */
export function arrivalPose(
  { kind, age }: Arrival,
  player: PlayerId,
): { x: number; y: number; alpha: number; splash: number } {
  const t = Math.min(1, age / MOVE_MS);
  const splash = Math.min(1, Math.max(0, age - (kind === 'climb' ? 0 : MOVE_MS)) / SPLASH_MS);
  const left = 1 - t;
  if (kind === 'climb') return { x: 0, y: 40 * left * left, alpha: t, splash };
  const backwards = player === 0 ? -1 : 1;
  return { x: backwards * 340 * left, y: -430 * (1 - t * t), alpha: Math.min(1, 4 * t), splash };
}
