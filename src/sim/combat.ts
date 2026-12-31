import { LANE_LENGTH } from './constants';
import type { Rules } from './data/rules';
import type { UnitType } from './data/units';
import { nextInt, type RngState } from './rng';
import type { DeepReadonly, PlayerState, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

interface Hits {
  /** The closest enemy unit. All attacks on units land on it. */
  target: Unit | undefined;
  unitDamage: number;
  baseDamage: number;
}

/** Both sides choose targets before any damage lands, so units can kill each other. */
export function fight(players: readonly [PlayerState, PlayerState], rules: ReadonlyRules): void {
  const [a, b] = players;
  const hitsOnB = attack(a, b, rules);
  const hitsOnA = attack(b, a, rules);
  applyHits(b, hitsOnB);
  applyHits(a, hitsOnA);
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

  for (const unit of attacker.units) {
    if (unit.ticksUntilAttack > 0) unit.ticksUntilAttack -= 1;
    if (unit.ticksUntilAttack > 0) continue;

    const { range, attackInterval } = rules.units[unit.type];
    if (target !== undefined && LANE_LENGTH - unit.progress - target.progress <= range) {
      hits.unitDamage += rollDamage(attacker.rng, unit.type, target.type, rules);
    } else if (LANE_LENGTH - unit.progress <= range) {
      hits.baseDamage += rollDamage(attacker.rng, unit.type, null, rules);
    } else {
      continue;
    }
    unit.ticksUntilAttack = attackInterval;
  }
  return hits;
}

/** Damage of one hit on a unit type, or on a base if `target` is null. */
export function rollDamage(
  rng: RngState,
  attacker: UnitType,
  target: UnitType | null,
  rules: ReadonlyRules,
): number {
  const stats = rules.units[attacker];
  const counter = stats.strongAgainst === target ? rules.counterPercent : 100;
  const variance = rules.damageVariancePercent;
  const luck = 100 - variance + nextInt(rng, 2 * variance + 1);
  return Math.max(1, Math.floor((stats.attack * counter * luck) / 10_000));
}

function applyHits(defender: PlayerState, hits: Hits): void {
  defender.baseHealth = Math.max(0, defender.baseHealth - hits.baseDamage);
  if (hits.target === undefined) return;
  hits.target.health -= hits.unitDamage;
  if (hits.target.health <= 0) {
    defender.units = defender.units.filter((unit) => unit !== hits.target);
  }
}

function marchUnits(
  player: PlayerState,
  enemyFront: number | undefined,
  rules: ReadonlyRules,
): void {
  // With no enemy units, the closest obstacle is the enemy base at progress 0.
  const obstacle = LANE_LENGTH - (enemyFront ?? 0);
  for (const unit of player.units) {
    const { range, speed } = rules.units[unit.type];
    if (obstacle - unit.progress > range) unit.progress += speed;
  }
}
