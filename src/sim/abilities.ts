import { combatStats, findChampion, reduceByToughness, removeDead, unitStats } from './combat';
import { LANE_LENGTH } from './constants';
import type { Ability } from './data/ascensions';
import type { Rules } from './data/rules';
import type { ChampionStrength, DeepReadonly, PlayerState, SimState, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/** The part of a player that abilities depend on. Both states and views have it. */
type Fighters = DeepReadonly<Pick<PlayerState, 'units' | 'champion' | 'upgrades'>>;

/** Abilities that damage every enemy unit in range. */
const STRIKES = ['heavyStrike', 'stampede'] as const;

type Strike = (typeof STRIKES)[number];

/** Damage before the target's toughness. */
export function strikeDamage(
  strike: Strike,
  champion: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): number {
  const { attack } = combatStats('champion', champion, rules);
  const { heavyStrikePercent, stampedePercent } = rules.abilities;
  return Math.floor(
    (attack * (strike === 'stampede' ? stampedePercent : heavyStrikePercent)) / 100,
  );
}

/** The enemy units a heavy strike or a stampede would hit right now. */
export function strikeTargets<U extends DeepReadonly<Unit>>(
  own: Pick<Fighters, 'units'>,
  enemyUnits: readonly U[],
  rules: ReadonlyRules,
): U[] {
  const champion = findChampion(own.units);
  if (champion === undefined) return [];
  return enemyUnits.filter(
    ({ progress }) => Math.abs(LANE_LENGTH - progress - champion.progress) <= rules.abilities.range,
  );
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
  return Math.min(full - unit.health, Math.floor((full * rules.abilities.rallyPercent) / 100));
}

/**
 * Carries out the abilities both players used on this tick. Heals land first, then all strikes
 * together. Only then are units pushed back, and die. So the order of the players never matters.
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

  const sides = [
    [a, b],
    [b, a],
  ] as const;
  const strikes = sides.flatMap(([attacker, defender]) =>
    STRIKES.filter((strike) => used(attacker, strike)).map((strike) => ({
      strike,
      damage: strikeDamage(strike, attacker.champion, rules),
      defender,
      targets: strikeTargets(attacker, defender.units, rules),
    })),
  );
  for (const { damage, defender, targets } of strikes) {
    for (const unit of targets) unit.health -= reduceByToughness(damage, unit, defender, rules);
  }
  for (const { strike, targets } of strikes) {
    if (strike !== 'stampede') continue;
    for (const unit of targets) {
      unit.progress = Math.max(0, unit.progress - rules.abilities.stampedePush);
    }
  }
  removeDead(a, clock, rules);
  removeDead(b, clock, rules);
}
