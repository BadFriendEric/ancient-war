import { type UnitKind, unitStats } from './combat';
import { neighboursOf } from './data/plots';
import type { Rules } from './data/rules';
import type { DeepReadonly, PlayerState } from './state';

/**
 * Where a lodge's units enter the road. With a Sky Sling beside it, that is next to their foremost
 * unit, which is never behind an enemy.
 */
export function entrance({ buildings, units }: DeepReadonly<PlayerState>, slot: number): number {
  const isThrown = neighboursOf(slot).some((other) => buildings[other]?.type === 'skySling');
  return isThrown ? Math.max(0, ...units.map(({ progress }) => progress)) : 0;
}

export interface Arrival {
  /** Where it enters the road. At its castle by default. */
  progress?: number;
  copy?: boolean;
}

/** Puts a new unit on the road. */
export function spawnUnit(
  player: PlayerState,
  { type, level, infusion, beast = null }: UnitKind,
  rules: DeepReadonly<Rules>,
  { progress = 0, copy = false }: Arrival = {},
): void {
  const { health } = unitStats({ type, level, infusion, beast }, player, rules);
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
    beast: beast && { size: beast.size, ticksUntilBreath: 0 },
  });
  player.nextUnitId += 1;
}
