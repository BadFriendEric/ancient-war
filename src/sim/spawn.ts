import { type UnitKind, unitStats } from './combat';
import type { Rules } from './data/rules';
import type { DeepReadonly, PlayerState } from './state';

/** Puts a new unit on the road, at its castle unless `progress` says otherwise. */
export function spawnUnit(
  player: PlayerState,
  { type, level, infusion }: UnitKind,
  rules: DeepReadonly<Rules>,
  progress = 0,
): void {
  const { health } = unitStats({ type, level, infusion }, player, rules);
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
  });
  player.nextUnitId += 1;
}
