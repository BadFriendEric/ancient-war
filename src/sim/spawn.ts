import { type UnitKind, unitStats } from './combat';
import { isLodge } from './buildings';
import type { Rules } from './data/rules';
import { frontOf, onTheGround } from './swoop';
import type { DeepReadonly, PlayerState } from './state';

/**
 * How a lodge's units enter the road. With a Sky Sling, they fly to the player's foremost unit that
 * hasn't flown over the enemy's front line.
 */
export function entrance({ buildings, units }: DeepReadonly<PlayerState>): Arrival {
  const hasSling = buildings.some((building) => building?.type === 'skySling');
  if (!hasSling || !units.some(onTheGround)) return {};
  return { progress: frontOf(units), thrown: true };
}

export interface Arrival {
  /** Where it enters the road. At its castle by default. */
  progress?: number;
  copy?: boolean;
  /** Whether a Sky Sling throws it there. */
  thrown?: boolean;
}

/** Puts a new unit on the road. */
export function spawnUnit(
  player: PlayerState,
  { type, level, infusion, beast = null }: UnitKind,
  rules: DeepReadonly<Rules>,
  { progress = 0, copy = false, thrown = false }: Arrival = {},
): void {
  const { health } = unitStats({ type, level, infusion, beast, copy }, player, rules);
  const id = player.nextUnitId;
  player.units.push({
    id,
    type,
    level,
    infusion,
    health,
    progress,
    ticksUntilAttack: 0,
    attacks: 0,
    burning: null,
    copy,
    landsIn: thrown ? rules.huts.skySling.flightTicks : null,
    swoop: null,
    beast: beast && { size: beast.size, ticksUntilBreath: 0 },
  });
  player.nextUnitId += 1;
  // A second sling changes nothing, so only the first one counts.
  const sling = player.buildings.find((building) => building?.type === 'skySling');
  if (thrown && sling && !isLodge(sling)) sling.done += 1;
}
