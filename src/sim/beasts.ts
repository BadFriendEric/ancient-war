import { reduceByToughness, removeDead, unitStats } from './combat';
import { LANE_LENGTH } from './constants';
import { LARGEST_BEAST } from './data/huts';
import type { Rules } from './data/rules';
import { isGiant } from './data/units';
import type { DeepReadonly, PlayerState, SimState, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/** Enemies in front of a beast that its fire would reach. */
export function inBreath<U extends DeepReadonly<Unit>>(
  beast: DeepReadonly<Unit>,
  enemies: readonly U[],
  rules: ReadonlyRules,
): U[] {
  const { breathReach } = rules.huts.beastNest;
  return enemies.filter(({ progress }) => {
    const ahead = LANE_LENGTH - progress - beast.progress;
    return ahead >= 0 && ahead <= breathReach;
  });
}

/** The largest beasts breathe fire as soon as they can reach someone. Both players at once. */
export function breatheFire(
  { players: [a, b] }: Pick<SimState, 'players'>,
  rules: ReadonlyRules,
): void {
  const blows = [...breaths(a, b, rules), ...breaths(b, a, rules)];
  for (const { unit, damage, enemy } of blows) {
    unit.health -= reduceByToughness(damage, unit, enemy, rules);
  }
  if (blows.length > 0) removeDead([a, b], rules);
}

function breaths(owner: PlayerState, enemy: PlayerState, rules: ReadonlyRules) {
  const { breathInterval, breathPercent, giantPercent } = rules.huts.beastNest;
  return owner.units.flatMap((unit) => {
    const { beast } = unit;
    if (beast === null || beast.size < LARGEST_BEAST || unit.frozen > 0) return [];
    if (beast.ticksUntilBreath > 0) beast.ticksUntilBreath -= 1;
    if (beast.ticksUntilBreath > 0) return [];
    const burned = inBreath(unit, enemy.units, rules);
    if (burned.length > 0) beast.ticksUntilBreath = breathInterval;
    return burned.map((target) => {
      const { health: full } = unitStats(target, enemy, rules);
      const percent = breathPercent * (isGiant(target.type) ? giantPercent : 100);
      return { unit: target, damage: Math.max(1, Math.floor((full * percent) / 10_000)), enemy };
    });
  });
}
