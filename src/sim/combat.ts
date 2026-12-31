import { LANE_LENGTH } from './constants';
import type { Passive } from './data/ascensions';
import type { Rules } from './data/rules';
import type { CombatantType, CombatStats } from './data/units';
import type { Strength } from './data/upgrades';
import { burn, hasTrick, ignite, isWalled } from './tricks';
import { nextInt, type RngState } from './rng';
import type { ChampionStrength, DeepReadonly, Economy, PlayerState, SimState, Unit } from './state';
import { bonus, type Owner } from './upgrades';

type ReadonlyRules = DeepReadonly<Rules>;

/** What decides the stats of a unit, besides its owner. */
export type UnitKind = DeepReadonly<Pick<Unit, 'type' | 'level'>>;

interface Hits {
  /** What each enemy unit that was hit takes from all attacks together. */
  damage: Map<Unit, number>;
  /** The strongest hit on each unit that sets it on fire. */
  fires: Map<Unit, number>;
  /** How far each unit is pushed back. */
  pushes: Map<Unit, number>;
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
  if (type !== 'champion') return atLevel(rules.units[type], { type, level }, rules);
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

/** Every level multiplies health and damage again, and some tricks hit more enemies. */
function atLevel(
  stats: DeepReadonly<CombatStats>,
  unit: UnitKind,
  rules: ReadonlyRules,
): DeepReadonly<CombatStats> {
  if (unit.level === 1) return stats;
  const { twinBladesTargets, riptideTargets } = rules.tricks;
  let targets = stats.targets;
  if (hasTrick(unit, 'twinBlades', rules)) targets = Math.max(targets, twinBladesTargets);
  if (hasTrick(unit, 'riptide', rules)) targets = Math.max(targets, riptideTargets);
  let { health, attack } = stats;
  for (let reached = 1; reached < unit.level; reached++) {
    health = Math.floor((health * rules.levels.strengthPercent) / 100);
    attack = Math.floor((attack * rules.levels.strengthPercent) / 100);
  }
  return { ...stats, health, attack, targets };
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
  applyHits(b, hitsOnB, rules);
  applyHits(a, hitsOnA, rules);
  removeDead([a, b], clock, rules);
}

/** Once a second, everyone on fire takes damage. */
export function burnUnits(
  { clock, players }: Pick<SimState, 'clock' | 'players'>,
  rules: ReadonlyRules,
): void {
  for (const player of players) {
    for (const unit of player.units) {
      const damage = burn(unit);
      if (damage > 0) unit.health -= reduceByToughness(damage, unit, player, rules);
    }
  }
  removeDead(players, clock, rules);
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
  const hits: Hits = { damage: new Map(), fires: new Map(), pushes: new Map(), baseDamage: 0 };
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
    const hit = (percent: number) =>
      rollDamage(attacker.rng, stats.attack, [percent, led, upgraded], rules);

    const targets = targetsOf(unit, stats, enemies);
    if (targets.length > 0) {
      const pushes =
        hasTrick(unit, 'whirlwind', rules) &&
        (unit.attacks + 1) % rules.tricks.whirlwindEvery === 0;
      for (const target of targets) {
        let damage = hit(targetPercent(unit.type, target, rules));
        if (hasTrick(unit, 'undertow', rules)) {
          const { health } = unitStats(target, defender, rules);
          damage += Math.floor((health * rules.tricks.undertowPercent) / 100);
        }
        hits.damage.set(target, (hits.damage.get(target) ?? 0) + damage);
        if (hasTrick(unit, 'kindle', rules)) {
          hits.fires.set(target, Math.max(hits.fires.get(target) ?? 0, damage));
        }
        if (pushes && target.type !== 'champion') {
          const push = (hits.pushes.get(target) ?? 0) + rules.tricks.whirlwindPush;
          hits.pushes.set(target, push);
        }
      }
    } else if (LANE_LENGTH - unit.progress <= stats.range) {
      hits.baseDamage += hit(100);
    } else {
      continue;
    }
    unit.ticksUntilAttack = stats.attackInterval;
    unit.attacks += 1;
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

/** Damage against a unit, including its own tricks. */
function targetPercent(
  attacker: CombatantType,
  target: DeepReadonly<Unit>,
  rules: ReadonlyRules,
): number {
  const percent = counterPercent(attacker, target.type, rules);
  const isRanged = attacker !== 'champion' && rules.units[attacker].countsAs === 'ranged';
  if (!isRanged || !hasTrick(target, 'stoneSkin', rules)) return percent;
  return Math.floor((percent * (100 - rules.tricks.stoneSkinPercent)) / 100);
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

/** Burning and pushes start after the hits. Whoever died is still there. */
function applyHits(defender: PlayerState, hits: Hits, rules: ReadonlyRules): void {
  defender.baseHealth = Math.max(0, defender.baseHealth - hits.baseDamage);
  for (const [target, damage] of hits.damage) {
    target.health -= reduceByToughness(damage, target, defender, rules);
  }
  for (const [target, damage] of hits.fires) ignite(target, damage, rules);
  // Last, because a unit's position decides who protects it.
  for (const [target, distance] of hits.pushes) {
    target.progress = Math.max(0, target.progress - distance);
  }
}

/** What is left of the damage to a unit near a Living Wall or a Warleader. */
export function reduceByToughness(
  damage: number,
  unit: Unit,
  { units, champion }: PlayerState,
  rules: ReadonlyRules,
): number {
  const walled = isWalled(unit, units, rules)
    ? Math.ceil((damage * (100 - rules.tricks.livingWallPercent)) / 100)
    : damage;
  if (!isLed(unit, findChampion(units), champion.passives, rules)) return walled;
  return Math.ceil((walled * 100) / (100 + rules.champion.warleaderToughnessPercent));
}

/**
 * Removes everyone who has fallen. Some explode, which can make others fall, on both sides. So this
 * goes on until nobody does. Each round looks at both sides first, so their order never matters.
 */
export function removeDead(
  players: readonly [PlayerState, PlayerState],
  clock: number,
  rules: ReadonlyRules,
): void {
  const [a, b] = players;
  for (;;) {
    const blastsOnB = removeFallen(a, clock, rules);
    const blastsOnA = removeFallen(b, clock, rules);
    if (blastsOnA.length === 0 && blastsOnB.length === 0) return;
    explode(a, blastsOnA, rules);
    explode(b, blastsOnB, rules);
  }
}

interface Blast {
  /** As progress of the unit that exploded. */
  at: number;
  damage: number;
}

/** Hurts everyone near these explosions of the enemy. */
function explode(player: PlayerState, blasts: readonly Blast[], rules: ReadonlyRules): void {
  for (const unit of player.units) {
    const damage = blasts
      .filter(({ at }) => Math.abs(LANE_LENGTH - at - unit.progress) <= rules.tricks.nearby)
      .reduce((sum, blast) => sum + blast.damage, 0);
    if (damage > 0) unit.health -= reduceByToughness(damage, unit, player, rules);
  }
}

/**
 * Returns the explosions this causes. An unbroken champion gets back up instead, once each life.
 * Only call this after a tick's spawn phase, which counts down the champion's return.
 */
function removeFallen(player: PlayerState, clock: number, rules: ReadonlyRules): Blast[] {
  if (player.units.every((unit) => unit.health > 0)) return [];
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
  const blasts = player.units
    .filter((unit) => unit.health <= 0 && hasTrick(unit, 'lastBlaze', rules))
    .map((unit) => {
      const { attack } = unitStats(unit, player, rules);
      const percent = rules.tricks.lastBlazePercent * (100 + bonus(player, 'damage', rules));
      return { at: unit.progress, damage: Math.floor((attack * percent) / 10_000) };
    });
  player.units = player.units.filter((unit) => unit.health > 0);
  return blasts;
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
