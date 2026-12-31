import { type Resource, type Resources, TICK_RATE } from '../sim';

export const RESOURCES: readonly Resource[] = ['food', 'iron'];

export const RESOURCE_NAMES: Record<Resource, string> = { food: 'Food', iron: 'Iron' };

/** For example "100 Food, 50 Iron". Leaves out resources that are not needed. */
export function formatResources(amounts: Readonly<Resources>, separator = ', '): string {
  return RESOURCES.filter((resource) => amounts[resource] > 0)
    .map((resource) => `${amounts[resource]} ${RESOURCE_NAMES[resource]}`)
    .join(separator);
}

/** For example "2:05". Rounds up, so a countdown only shows zero when it is over. */
export function formatClock(ticks: number): string {
  const total = Math.ceil(ticks / TICK_RATE);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

export function formatSeconds(ticks: number): string {
  return `${Math.ceil(ticks / TICK_RATE)} s`;
}
