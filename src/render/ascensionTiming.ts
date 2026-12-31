import { type DeepReadonly, phaseTicks, type PlayerView, type Rules } from '../sim';
import type { CinematicMoment } from './effects/AscensionCinematic';

/**
 * How far through its phase an Ascension is, from 0 to 1. `alpha` is how far real time is
 * between the last tick and the next, so it moves smoothly and reaches 1 when the phase ends.
 */
export function phaseProgress(
  { phase, ticksLeft }: NonNullable<PlayerView['choice']>,
  rules: DeepReadonly<Rules>,
  alpha: number,
): number {
  const length = phaseTicks(phase, rules);
  if (length <= 0) return 1;
  return Math.min(1, Math.max(0, (length - ticksLeft + alpha) / length));
}

/** What the full-screen scene shows now, or `null` outside an Ascension. */
export function cinematicMoment(
  { choice }: PlayerView,
  rules: DeepReadonly<Rules>,
  alpha: number,
  calm: boolean,
): CinematicMoment | null {
  if (choice === null) return null;
  const { phase, ascension, own, enemy } = choice;
  return { phase, progress: phaseProgress(choice, rules, alpha), ascension, own, enemy, calm };
}
