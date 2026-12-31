import {
  nextInt,
  type PlayerId,
  type RngState,
  type ScheduledCommand,
  TICK_RATE,
  UNIT_TYPES,
  type UnitType,
} from '../sim';

/** Production buildings and when to build them, earliest first. */
export type BuildOrder = readonly { tick: number; unit: UnitType }[];

/** One building at the start, and the rest at random times in the first 90 seconds. */
export function randomBuildOrder(rng: RngState, buildings = 4): BuildOrder {
  return Array.from({ length: buildings }, (_, index) => ({
    tick: index === 0 ? 0 : nextInt(rng, 90 * TICK_RATE),
    unit: UNIT_TYPES[nextInt(rng, UNIT_TYPES.length)] ?? 'melee',
  })).sort((a, b) => a.tick - b.tick);
}

/** The build commands both players give on one tick. */
export function commandsAt(
  tick: number,
  orders: readonly [BuildOrder, BuildOrder],
): ScheduledCommand[] {
  return ([0, 1] as const).flatMap((player: PlayerId) =>
    orders[player]
      .filter((build) => build.tick === tick)
      .map(({ unit }) => ({ tick, player, command: { type: 'build' as const, unit } })),
  );
}
