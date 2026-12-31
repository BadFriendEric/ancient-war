import {
  type DeepReadonly,
  phaseTicks,
  type PlayerView,
  powerId,
  type Rules,
  TICK_RATE,
} from '../sim';
import type { CinematicMoment } from './effects/AscensionCinematic';

/** At the end of the clash, the choices take this long to rise. Shorter if the clash is. */
const RISE_TICKS = 0.8 * TICK_RATE;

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

/** How much of the choices has risen from below, from 0 (hidden) to 1. */
export function choicesRisen(
  { phase, ticksLeft }: NonNullable<PlayerView['choice']>,
  rules: DeepReadonly<Rules>,
  alpha: number,
): number {
  if (phase !== 'clash') return 1;
  const ticks = Math.min(RISE_TICKS, phaseTicks(phase, rules));
  if (ticks <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - (ticksLeft - alpha) / ticks));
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
  return {
    phase,
    progress: phaseProgress(choice, rules, alpha),
    ascension,
    own: own && powerId(own),
    enemy: enemy && powerId(enemy),
    calm,
  };
}
