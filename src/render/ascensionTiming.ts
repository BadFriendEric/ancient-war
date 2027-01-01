import { type DeepReadonly, phaseTicks, type PlayerView, type Rules, TICK_RATE } from '../sim';
import type { CinematicMoment } from './effects/AscensionCinematic';

/** At the end of the reveal, they sink again while the road comes back. */
const SINK_TICKS = 0.45 * TICK_RATE;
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
  if (phase === 'choosing') return 1;
  const isRising = phase === 'clash';
  const ticks = Math.min(isRising ? RISE_TICKS : SINK_TICKS, phaseTicks(phase, rules));
  if (ticks <= 0) return 1;
  const left = Math.min(1, Math.max(0, (ticksLeft - alpha) / ticks));
  return isRising ? 1 - left : left;
}

/** How long before an Ascension its pictures are loaded, in seconds. */
const NEAR_SECONDS = 15;

/** Whether the next Ascension comes soon, or has just begun. */
export function isAscensionNear(
  { clock, choice }: Pick<PlayerView, 'clock' | 'choice'>,
  { ascensions: { times } }: DeepReadonly<Rules>,
): boolean {
  const near = NEAR_SECONDS * TICK_RATE;
  return choice !== null || times.some((time) => time >= clock && time - clock <= near);
}

/** What the full-screen scene shows now, or `null` outside an Ascension. */
export function cinematicMoment(
  { choice, own: you, enemy: other }: PlayerView,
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
    own,
    enemy,
    champions: [championAt(you.units), championAt(other.units)],
    calm,
  };
}

/** How far a champion is along the road, or `null` while it is away. */
const championAt = (units: DeepReadonly<PlayerView['own']['units']>): number | null =>
  units.find(({ type }) => type === 'champion')?.progress ?? null;
