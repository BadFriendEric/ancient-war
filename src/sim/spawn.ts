import { type UnitKind, unitStats } from './combat';
import { isLodge } from './buildings';
import type { Rules } from './data/rules';
import { shapeOf } from './forms';
import { frontOf, staysInFront } from './swoop';
import { createEffects, type DeepReadonly, type PlayerState } from './state';
import { hasBud, isFollower } from './tree';

/**
 * How a lodge's units enter the road. With a Sky Sling, they fly to the player's foremost unit that
 * didn't get past the enemy.
 */
export function entrance({ buildings, units }: DeepReadonly<PlayerState>): Arrival {
  const hasSling = buildings.some((building) => building?.type === 'skySling');
  if (!hasSling || !units.some(staysInFront)) return {};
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
  { type, level, infusion, beast = null, second = null }: UnitKind,
  rules: DeepReadonly<Rules>,
  { progress = 0, copy = false, thrown = false }: Arrival = {},
): void {
  const { tree } = player;
  let mountain = false;
  if (hasBud(player, 'walkingMountain') && isFollower({ type, copy })) {
    tree.sent += 1;
    mountain = tree.sent % rules.tree.mountainEvery === 0;
  }
  const { health } = unitStats({ type, level, infusion, beast, copy, mountain }, player, rules);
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
    copy,
    mountain,
    risen: false,
    landsIn: thrown ? rules.huts.skySling.flightTicks : null,
    swoop: null,
    beast: beast && { size: beast.size, ticksUntilBreath: 0 },
    ...createEffects(rules),
    high: type === 'champion' && shapeOf(player.champion) === 'thunderbird',
    second,
  });
  player.nextUnitId += 1;
  // A second sling changes nothing, so only the first one counts.
  const sling = player.buildings.find((building) => building?.type === 'skySling');
  if (thrown && sling && !isLodge(sling)) sling.done += 1;
}
