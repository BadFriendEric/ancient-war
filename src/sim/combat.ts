import { LANE_LENGTH } from './constants';
import type { ChampionLevels } from './data/champion';
import type { Rules } from './data/rules';
import type { CombatantType, CombatStats } from './data/units';
import { nextInt, type RngState } from './rng';
import type { DeepReadonly, PlayerState, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

interface Hits {
  /** The closest enemy unit. All attacks on units land on it. */
  target: Unit | undefined;
  unitDamage: number;
  baseDamage: number;
}

/** Stats including champion upgrades. Levels only matter for a champion. */
export function combatStats(
  type: CombatantType,
  levels: DeepReadonly<ChampionLevels>,
  rules: ReadonlyRules,
): CombatStats {
  if (type !== 'champion') return rules.units[type];
  const { stats, fighterHealthPercent, fighterAttackPercent } = rules.champion;
  const raise = (value: number, percent: number) =>
    Math.floor((value * (100 + percent * levels.fighter)) / 100);
  return {
    ...stats,
    health: raise(stats.health, fighterHealthPercent),
    attack: raise(stats.attack, fighterAttackPercent),
  };
}

/** Both sides choose targets before any damage lands, so units can kill each other. */
export function fight(players: readonly [PlayerState, PlayerState], rules: ReadonlyRules): void {
  const [a, b] = players;
  const hitsOnB = attack(a, b, rules);
  const hitsOnA = attack(b, a, rules);
  applyHits(b, hitsOnB, rules);
  applyHits(a, hitsOnA, rules);
}

/** Moves every unit that has nothing to attack. */
export function march(players: readonly [PlayerState, PlayerState], rules: ReadonlyRules): void {
  const [a, b] = players;
  const frontA = frontUnit(a)?.progress;
  const frontB = frontUnit(b)?.progress;
  marchUnits(a, frontB, rules);
  marchUnits(b, frontA, rules);
}

/** The unit furthest along the lane, and so the closest one to every enemy. */
function frontUnit(player: PlayerState): Unit | undefined {
  let front: Unit | undefined;
  for (const unit of player.units) {
    if (front === undefined || unit.progress > front.progress) front = unit;
  }
  return front;
}

function attack(attacker: PlayerState, defender: PlayerState, rules: ReadonlyRules): Hits {
  const target = frontUnit(defender);
  const hits: Hits = { target, unitDamage: 0, baseDamage: 0 };
  const { levels } = attacker.champion;
  const champion = findChampion(attacker.units);

  for (const unit of attacker.units) {
    if (unit.ticksUntilAttack > 0) unit.ticksUntilAttack -= 1;
    if (unit.ticksUntilAttack > 0) continue;

    const stats = combatStats(unit.type, levels, rules);
    const bonus =
      rules.champion.commanderDamagePercent * commanderLevel(unit, champion, levels, rules);
    const hit = (type: CombatantType | null) =>
      rollDamage(attacker.rng, stats.attack, counterPercent(unit.type, type, rules), bonus, rules);

    if (target !== undefined && LANE_LENGTH - unit.progress - target.progress <= stats.range) {
      hits.unitDamage += hit(target.type);
    } else if (LANE_LENGTH - unit.progress <= stats.range) {
      hits.baseDamage += hit(null);
    } else {
      continue;
    }
    unit.ticksUntilAttack = stats.attackInterval;
  }
  return hits;
}

export function findChampion<U extends DeepReadonly<Unit>>(units: readonly U[]): U | undefined {
  return units.find((unit) => unit.type === 'champion');
}

/** The commander level a unit benefits from: its own champion's if close enough, otherwise 0. */
export function commanderLevel(
  unit: DeepReadonly<Unit>,
  champion: DeepReadonly<Unit> | undefined,
  levels: DeepReadonly<ChampionLevels>,
  rules: ReadonlyRules,
): number {
  if (champion === undefined || unit.type === 'champion') return 0;
  const distance = Math.abs(unit.progress - champion.progress);
  return distance <= rules.champion.commanderRange ? levels.commander : 0;
}

/** Damage against a target, as a percentage of normal. `null` is a base. */
export function counterPercent(
  attacker: CombatantType,
  target: CombatantType | null,
  rules: ReadonlyRules,
): number {
  if (attacker === 'champion') return 100;
  return rules.units[attacker].strongAgainst === target ? rules.counterPercent : 100;
}

/** Damage of one hit, including luck. */
export function rollDamage(
  rng: RngState,
  attack: number,
  counter: number,
  bonus: number,
  rules: ReadonlyRules,
): number {
  const variance = rules.damageVariancePercent;
  const luck = 100 - variance + nextInt(rng, 2 * variance + 1);
  return Math.max(1, Math.floor((attack * counter * (100 + bonus) * luck) / 1_000_000));
}

function applyHits(defender: PlayerState, hits: Hits, rules: ReadonlyRules): void {
  defender.baseHealth = Math.max(0, defender.baseHealth - hits.baseDamage);
  const { target } = hits;
  if (target === undefined) return;
  target.health -= reduceByToughness(hits.unitDamage, target, defender, rules);
  removeDead(defender, rules);
}

/** What is left of the damage to a unit near its commander. */
export function reduceByToughness(
  damage: number,
  unit: Unit,
  { units, champion }: PlayerState,
  rules: ReadonlyRules,
): number {
  const level = commanderLevel(unit, findChampion(units), champion.levels, rules);
  const toughness = 100 + rules.champion.commanderToughnessPercent * level;
  return Math.ceil((damage * 100) / toughness);
}

/** Only call this after a tick's spawn phase, which counts down the champion's return. */
export function removeDead(player: PlayerState, rules: ReadonlyRules): void {
  if (player.units.every((unit) => unit.health > 0)) return;
  const champion = findChampion(player.units);
  if (champion !== undefined && champion.health <= 0) {
    // One less, because the next tick already counts.
    player.champion.ticksUntilReturn = rules.champion.returnTicks - 1;
  }
  player.units = player.units.filter((unit) => unit.health > 0);
}

function marchUnits(
  player: PlayerState,
  enemyFront: number | undefined,
  rules: ReadonlyRules,
): void {
  // With no enemy units, the closest obstacle is the enemy base at progress 0.
  const obstacle = LANE_LENGTH - (enemyFront ?? 0);
  for (const unit of player.units) {
    const { range, speed } = combatStats(unit.type, player.champion.levels, rules);
    if (obstacle - unit.progress > range) unit.progress += speed;
  }
}
