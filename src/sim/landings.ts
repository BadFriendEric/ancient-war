import { counterPercent, reduceByToughness, removeDead, unitStats } from './combat';
import { LANE_LENGTH } from './constants';
import type { Rules } from './data/rules';
import type { DeepReadonly, PlayerState, SimState } from './state';
import { lend } from './tricks';

/**
 * Those whom a Sky Sling threw come down after their flight, and each strikes every enemy nearby
 * once. Both players at the same time.
 */
export function landUnits(
  { players: [a, b] }: Pick<SimState, 'players'>,
  rules: DeepReadonly<Rules>,
): void {
  const blows = [...landings(a, b, rules), ...landings(b, a, rules)];
  for (const { unit, damage, enemy } of blows) {
    unit.health -= reduceByToughness(damage, unit, enemy, rules);
  }
  if (blows.length > 0) removeDead([a, b], rules);
}

function landings(owner: PlayerState, enemy: PlayerState, rules: DeepReadonly<Rules>) {
  const { landReach, landPercent, lentTicks } = rules.huts.skySling;
  return owner.units.flatMap((unit) => {
    if (unit.landsIn === null) return [];
    unit.landsIn = unit.landsIn > 1 ? unit.landsIn - 1 : null;
    if (unit.landsIn !== null) return [];
    for (const building of owner.buildings) {
      if (building?.type !== 'skySling' || building.infusion === null) continue;
      lend(unit, building.infusion, lentTicks);
    }
    const { attack } = unitStats(unit, owner, rules);
    return enemy.units
      .filter(({ progress }) => Math.abs(LANE_LENGTH - progress - unit.progress) <= landReach)
      .map((target) => {
        const counter = counterPercent(unit.type, target.type, enemy.champion, rules);
        const damage = Math.max(1, Math.floor((attack * landPercent * counter) / 10_000));
        return { unit: target, damage, enemy };
      });
  });
}
