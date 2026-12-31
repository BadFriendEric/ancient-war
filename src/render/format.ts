import { TICK_RATE } from '../sim';

/** For example "2:05". Rounds up, so a countdown only shows zero when it is over. */
export function formatClock(ticks: number): string {
  const total = Math.ceil(ticks / TICK_RATE);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function formatSeconds(ticks: number): string {
  return `${Math.ceil(ticks / TICK_RATE)} s`;
}
