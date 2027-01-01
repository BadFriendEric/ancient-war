import { unitStats } from './combat';
import type { Rules } from './data/rules';
import { isGiant, roleOf } from './data/units';
import type { ChampionStrength, DeepReadonly, PlayerState, Unit } from './state';
import type { Owner } from './tree';
import { lastingGifts } from './tricks';

type Strong = Owner & DeepReadonly<{ champion: ChampionStrength }>;

/** Whom a healer helps next: the friend within reach who has the smallest share of its health left. */
export function mostWounded<U extends DeepReadonly<Unit>>(
  healer: U,
  friends: readonly U[],
  owner: Strong,
  rules: DeepReadonly<Rules>,
): U | null {
  const { range } = unitStats(healer, owner, rules);
  let worst: { unit: U; full: number } | null = null;
  for (const unit of friends) {
    if (unit.id === healer.id || isGiant(unit.type)) continue;
    if (Math.abs(unit.progress - healer.progress) > range) continue;
    const { health: full } = unitStats(unit, owner, rules);
    if (unit.health >= full) continue;
    // Shares without dividing, so that they stay exact.
    if (worst === null || unit.health * worst.full < worst.unit.health * full) {
      worst = { unit, full };
    }
  }
  return worst?.unit ?? null;
}

/**
 * Healers help whenever they are ready and someone needs it, also while they walk. They don't fight,
 * so they pass their gifts on.
 */
export function mendFriends(player: PlayerState, rules: DeepReadonly<Rules>): void {
  for (const healer of player.units) {
    if (roleOf(healer.type) !== 'healer') continue;
    if (healer.ticksUntilAttack > 0) healer.ticksUntilAttack -= 1;
    if (healer.ticksUntilAttack > 0) continue;
    const target = mostWounded(healer, player.units, player, rules);
    if (target === null) continue;
    const { attack, attackInterval } = unitStats(healer, player, rules);
    const { health: full } = unitStats(target, player, rules);
    target.health = Math.min(full, target.health + attack);
    // Only those that last, or two healers could pass a borrowed one back and forth forever.
    for (const element of lastingGifts(healer, player.champion, rules)) {
      target.lent[element] = Math.max(target.lent[element], rules.tricks.passedTicks);
    }
    healer.ticksUntilAttack = attackInterval;
    healer.attacks += 1;
  }
}
