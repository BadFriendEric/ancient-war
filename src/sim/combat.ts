import { LANE_LENGTH } from './constants';
import type { Passive } from './data/ascensions';
import type { Rules } from './data/rules';
import type { CombatantType, CombatStats } from './data/units';
import type { Strength } from './data/upgrades';
import { nextInt, type RngState } from './rng';
import type { ChampionStrength, DeepReadonly, Economy, PlayerState, SimState, Unit } from './state';
import { bonus, type Owner } from './upgrades';

type ReadonlyRules = DeepReadonly<Rules>;

/** What decides the stats of a unit, besides its owner. */
export type UnitKind = DeepReadonly<Pick<Unit, 'type' | 'level'>>;

interface Hits {
  /** What each enemy unit that was hit takes from all attacks together. */
  damage: Map<Unit, number>;
  baseDamage: number;
}

/**
 * What everyone can know about a unit: its stats, including how strong the champion is by now.
 * That only matters for the champion itself. The rules use `unitStats`, which adds the owner's hidden upgrades.
 */
export function combatStats(
  { type, level }: UnitKind,
  { growth, passives }: DeepReadonly<ChampionStrength>,
  rules: ReadonlyRules,
): CombatStats {
  if (type !== 'champion') return atLevel(rules.units[type], level, rules);
  const { stats, ...added } = rules.champion;
  const might = passives.includes('might') ? 1 : 0;
  const raise = (value: number, growthPercent: number, mightPercent: number) =>
    Math.floor((value * (100 + growthPercent * growth + mightPercent * might)) / 100);
  return {
    ...stats,
    health: raise(stats.health, added.growthHealthPercent, added.mightHealthPercent),
    attack: raise(stats.attack, added.growthAttackPercent, added.mightAttackPercent),
  };
}

/** Every level multiplies health and damage again. */
function atLevel(stats: DeepReadonly<CombatStats>, level: number, rules: ReadonlyRules) {
  if (level === 1) return stats;
  let { health, attack } = stats;
  for (let reached = 1; reached < level; reached++) {
    health = Math.floor((health * rules.levels.strengthPercent) / 100);
    attack = Math.floor((attack * rules.levels.strengthPercent) / 100);
  }
  return { ...stats, health, attack };
}

export function championStats(strength: DeepReadonly<ChampionStrength>, rules: ReadonlyRules) {
  return combatStats({ type: 'champion', level: 1 }, strength, rules);
}

/** Health and speed as they really are, including what the owner's gatherers brought. */
export function unitStats(
  unit: UnitKind,
  owner: Owner & DeepReadonly<Pick<Economy, 'champion'>>,
  rules: ReadonlyRules,
): CombatStats {
  const stats = combatStats(unit, owner.champion, rules);
  if (unit.type === 'champion' || owner.upgrades.length === 0) return stats;
  const raise = (value: number, id: Strength) =>
    Math.floor((value * (100 + bonus(owner, id, rules))) / 100);
  return {
    ...stats,
    health: raise(stats.health, 'health'),
    speed: raise(stats.speed, 'marching'),
  };
}

/** Both sides choose targets before any damage lands, so units can kill each other. */
export function fight(
  { clock, players: [a, b] }: Pick<SimState, 'clock' | 'players'>,
  rules: ReadonlyRules,
): void {
  const hitsOnB = attack(a, b, rules);
  const hitsOnA = attack(b, a, rules);
  applyHits(b, hitsOnB, clock, rules);
  applyHits(a, hitsOnA, clock, rules);
}

/** Moves every unit that has nothing to attack. */
export function march(players: readonly [PlayerState, PlayerState], rules: ReadonlyRules): void {
  const [a, b] = players;
  const frontA = frontUnit(a)?.progress;
  const frontB = frontUnit(b)?.progress;
  marchUnits(a, frontB, rules);
  marchUnits(b, frontA, rules);
}

/** Whom an attack hits, closest first. Empty if no enemy is in range. */
export function targetsOf<U extends DeepReadonly<Unit>>(
  { progress }: DeepReadonly<Pick<Unit, 'progress'>>,
  { range, targets }: Pick<CombatStats, 'range' | 'targets'>,
  /** From `closestFirst`. */
  enemies: readonly U[],
): U[] {
  const chosen: U[] = [];
  for (const enemy of enemies) {
    if (chosen.length >= targets || LANE_LENGTH - progress - enemy.progress > range) break;
    chosen.push(enemy);
  }
  return chosen;
}

/** Units in the order in which every enemy would reach them. */
export function closestFirst<U extends DeepReadonly<Unit>>(units: readonly U[]): U[] {
  return [...units].sort((a, b) => b.progress - a.progress);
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
  const enemies = closestFirst(defender.units);
  const hits: Hits = { damage: new Map(), baseDamage: 0 };
  const { passives } = attacker.champion;
  const champion = findChampion(attacker.units);

  for (const unit of attacker.units) {
    if (unit.ticksUntilAttack > 0) unit.ticksUntilAttack -= 1;
    if (unit.ticksUntilAttack > 0) continue;

    const stats = unitStats(unit, attacker, rules);
    const led = isLed(unit, champion, passives, rules)
      ? 100 + rules.champion.warleaderDamagePercent
      : 100;
    const upgraded = unit.type === 'champion' ? 100 : 100 + bonus(attacker, 'damage', rules);
    const hit = (type: CombatantType | null) =>
      rollDamage(
        attacker.rng,
        stats.attack,
        [counterPercent(unit.type, type, rules), led, upgraded],
        rules,
      );

    const targets = targetsOf(unit, stats, enemies);
    if (targets.length > 0) {
      for (const target of targets) {
        hits.damage.set(target, (hits.damage.get(target) ?? 0) + hit(target.type));
      }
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

/** Whether a unit is close enough to its own champion to benefit from Warleader. */
function isLed(
  unit: DeepReadonly<Unit>,
  champion: DeepReadonly<Unit> | undefined,
  passives: readonly Passive[],
  rules: ReadonlyRules,
): boolean {
  if (champion === undefined || unit.type === 'champion') return false;
  if (!passives.includes('warleader')) return false;
  return Math.abs(unit.progress - champion.progress) <= rules.champion.warleaderRange;
}

/** Damage against a target, as a percentage of normal. `null` is a base. */
export function counterPercent(
  attacker: CombatantType,
  target: CombatantType | null,
  rules: ReadonlyRules,
): number {
  if (attacker === 'champion' || target === 'champion' || target === null) return 100;
  const { countsAs } = rules.units[target];
  return rules.units[attacker].strongAgainst === countsAs ? rules.counterPercent : 100;
}

/** Damage of one hit, including luck. Every percentage multiplies it, and 100 changes nothing. */
export function rollDamage(
  rng: RngState,
  attack: number,
  percents: readonly [number, number, number],
  rules: ReadonlyRules,
): number {
  const variance = rules.damageVariancePercent;
  const luck = 100 - variance + nextInt(rng, 2 * variance + 1);
  const [a, b, c] = percents;
  return Math.max(1, Math.floor((attack * a * b * c * luck) / 100_000_000));
}

function applyHits(defender: PlayerState, hits: Hits, clock: number, rules: ReadonlyRules): void {
  defender.baseHealth = Math.max(0, defender.baseHealth - hits.baseDamage);
  for (const [target, damage] of hits.damage) {
    target.health -= reduceByToughness(damage, target, defender, rules);
  }
  removeDead(defender, clock, rules);
}

/** What is left of the damage to a unit near a Warleader. */
export function reduceByToughness(
  damage: number,
  unit: Unit,
  { units, champion }: PlayerState,
  rules: ReadonlyRules,
): number {
  if (!isLed(unit, findChampion(units), champion.passives, rules)) return damage;
  return Math.ceil((damage * 100) / (100 + rules.champion.warleaderToughnessPercent));
}

/**
 * An unbroken champion gets back up instead, once each life. Only call this after a tick's spawn
 * phase, which counts down the champion's return.
 */
export function removeDead(player: PlayerState, clock: number, rules: ReadonlyRules): void {
  if (player.units.every((unit) => unit.health > 0)) return;
  const { champion } = player;
  const fallen = findChampion(player.units);
  if (fallen !== undefined && fallen.health <= 0) {
    if (champion.passives.includes('unbroken') && champion.risenAt === null) {
      const { health: full } = championStats(champion, rules);
      fallen.health = Math.max(1, Math.floor((full * rules.champion.unbrokenHealthPercent) / 100));
      champion.risenAt = clock;
    } else {
      // One less, because the next tick already counts.
      champion.ticksUntilReturn = rules.champion.returnTicks - 1;
    }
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
    const { range, speed } = unitStats(unit, player, rules);
    if (obstacle - unit.progress > range) unit.progress += speed;
  }
}
