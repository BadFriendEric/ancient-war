import { combatStats, findChampion, reduceByToughness, removeDead, unitStats } from './combat';
import { LANE_LENGTH } from './constants';
import type { Ability } from './data/abilities';
import type { Rules } from './data/rules';
import type { DeepReadonly, PlayerState, SimState, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/** The part of a player that abilities depend on. Both states and views have it. */
type Fighters = DeepReadonly<Pick<PlayerState, 'units' | 'champion' | 'upgrades'>>;

/** Damage before the target's toughness. */
export function heavyStrikeDamage({ champion }: Fighters, rules: ReadonlyRules): number {
  const { attack } = combatStats('champion', champion.levels, rules);
  return Math.floor((attack * rules.abilities.heavyStrikePercent) / 100);
}

/** The enemy units a heavy strike would hit right now. */
export function heavyStrikeTargets<U extends DeepReadonly<Unit>>(
  own: Fighters,
  enemyUnits: readonly U[],
  rules: ReadonlyRules,
): U[] {
  const champion = findChampion(own.units);
  if (champion === undefined) return [];
  return enemyUnits.filter(
    ({ progress }) => Math.abs(LANE_LENGTH - progress - champion.progress) <= rules.abilities.range,
  );
}

/** Percentage of full health that a rally restores. */
export function rallyPercent({ champion }: Fighters, rules: ReadonlyRules): number {
  const { rallyPercent: base, rallyPercentPerCommanderLevel: perLevel } = rules.abilities;
  return base + perLevel * champion.levels.commander;
}

/** Health a rally would restore to one unit right now. Never to the champion itself. */
export function rallyHealing(
  own: Fighters,
  unit: DeepReadonly<Unit>,
  rules: ReadonlyRules,
): number {
  const champion = findChampion(own.units);
  if (champion === undefined || unit.type === 'champion') return 0;
  if (Math.abs(unit.progress - champion.progress) > rules.abilities.range) return 0;
  const { health: full } = unitStats(unit.type, own, rules);
  return Math.min(full - unit.health, Math.floor((full * rallyPercent(own, rules)) / 100));
}

/**
 * Carries out the battle abilities both players used on this tick. Heals land first, then all
 * strikes together, and only then do units die, so the order of the players never matters.
 */
export function resolveAbilities(
  { clock, players: [a, b] }: DeepReadonly<Pick<SimState, 'clock'>> & Pick<SimState, 'players'>,
  rules: ReadonlyRules,
): void {
  const used = (player: PlayerState, ability: Ability): boolean =>
    player.champion.abilities.some(({ type, lastUsed }) => type === ability && lastUsed === clock);

  for (const player of [a, b]) {
    if (!used(player, 'rally')) continue;
    for (const unit of player.units) unit.health += rallyHealing(player, unit, rules);
  }

  const strikes = [
    [a, b],
    [b, a],
  ] as const;
  for (const [attacker, defender] of strikes) {
    if (!used(attacker, 'heavyStrike')) continue;
    const damage = heavyStrikeDamage(attacker, rules);
    for (const unit of heavyStrikeTargets(attacker, defender.units, rules)) {
      unit.health -= reduceByToughness(damage, unit, defender, rules);
    }
  }
  removeDead(a, rules);
  removeDead(b, rules);
}
