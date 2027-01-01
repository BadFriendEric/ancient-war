import { isLodge } from './buildings';
import { LANE_LENGTH } from './constants';
import type { Rules } from './data/rules';
import type { FruitId } from './data/tree';
import { isGiant } from './data/units';
import type { DeepReadonly, Economy, Fruit, PlayerState, SimState, Unit } from './state';
import { frontOf, staysInFront } from './swoop';
import { isFollower } from './tree';
import { pushBack } from './tricks';

type ReadonlyRules = DeepReadonly<Rules>;
type User = DeepReadonly<Pick<Economy, 'buildings'> & { units: Unit[] }>;

/** How long a fruit ripens. */
export function fruitTicks({ sandbox, tree }: ReadonlyRules): number {
  return sandbox === 1 ? tree.sandboxFruitTicks : tree.fruitTicks;
}

export function createFruit(bud: FruitId, rules: ReadonlyRules): Fruit {
  const { fruitWaitTicks } = rules.tree;
  return { bud, ripensIn: fruitTicks(rules), waitsFor: fruitWaitTicks, picked: false };
}

/** Where a Wall of Ancestors would rise now. */
function wallPlace(units: DeepReadonly<Unit[]>, rules: ReadonlyRules): number {
  return Math.min(LANE_LENGTH, frontOf(units) + rules.tree.wallAhead);
}

/** Whether a fruit would do anything now. Otherwise it waits, even if its time has run out. */
export function isUseful(
  bud: FruitId,
  { buildings, units }: User,
  enemies: readonly DeepReadonly<Unit>[],
  rules: ReadonlyRules,
): boolean {
  const near = (from: number) =>
    enemies.some(({ progress }) => {
      const ahead = LANE_LENGTH - progress - from;
      return ahead >= 0 && ahead <= rules.tree.fruitNear;
    });
  switch (bud) {
    case 'burningDrums':
      return buildings.some((building) => building !== null && isLodge(building));
    case 'highTide':
      return units.some((unit) => isFollower(unit) && near(unit.progress));
    case 'wallOfAncestors':
      return units.some(staysInFront) && near(frontOf(units));
  }
}

/** Whether a player can use a fruit now. */
export function canUse(
  bud: FruitId,
  user: User & DeepReadonly<Pick<Economy, 'tree'>>,
  enemies: readonly DeepReadonly<Unit>[],
  rules: ReadonlyRules,
): boolean {
  const fruit = user.tree.fruit.find((one) => one.bud === bud);
  return fruit?.ripensIn === 0 && !fruit.picked && isUseful(bud, user, enemies, rules);
}

/**
 * Lets fruit ripen, and uses what was picked or has waited long enough. Looks at both players before
 * anything happens, so that their order never matters.
 */
export function runFruit(
  { players: [a, b] }: Pick<SimState, 'players'>,
  rules: ReadonlyRules,
): void {
  const uses = [...ripen(a, b, rules), ...ripen(b, a, rules)];
  for (const { bud, owner, enemy, wallAt } of uses) {
    const { atWork } = owner.tree;
    const { drumsTicks, highTideTicks, wallTicks } = rules.tree;
    if (bud === 'burningDrums') atWork.burningDrums = drumsTicks;
    else if (bud === 'highTide') atWork.highTide = highTideTicks;
    else {
      atWork.wallOfAncestors = wallTicks;
      owner.tree.wallAt = wallAt;
      throwBack(enemy, wallAt, rules);
    }
  }
}

function ripen(owner: PlayerState, enemy: PlayerState, rules: ReadonlyRules) {
  const { tree } = owner;
  const { drumsTicks, highTideTicks, wallTicks, fruitWaitTicks } = rules.tree;
  const longest = {
    burningDrums: drumsTicks,
    highTide: highTideTicks,
    wallOfAncestors: wallTicks,
  };
  return tree.fruit.flatMap((fruit) => {
    const { bud } = fruit;
    tree.atWork[bud] = Math.max(0, Math.min(tree.atWork[bud], longest[bud]) - 1);
    if (fruit.ripensIn > 0) {
      fruit.ripensIn = Math.min(fruit.ripensIn, fruitTicks(rules)) - 1;
      return [];
    }
    const isDue = fruit.picked || fruit.waitsFor === 0;
    fruit.picked = false;
    if (!isDue || !isUseful(bud, owner, enemy.units, rules)) {
      fruit.waitsFor = Math.max(0, Math.min(fruit.waitsFor, fruitWaitTicks) - 1);
      return [];
    }
    Object.assign(fruit, createFruit(bud, rules));
    return [{ bud, owner, enemy, wallAt: wallPlace(owner.units, rules) }];
  });
}

/**
 * Whoever stands where the wall rises lands beyond it, and loses a share of the health it has left.
 * Never champions and beasts.
 */
function throwBack({ units }: PlayerState, wallAt: number, rules: ReadonlyRules): void {
  const { wallAhead, wallThrow, wallHitPercent } = rules.tree;
  const beyond = Math.max(0, LANE_LENGTH - wallAt - wallThrow);
  for (const unit of units) {
    if (isGiant(unit.type) || unit.landsIn !== null) continue;
    // Not those who already got past the army.
    if (LANE_LENGTH - unit.progress < wallAt - wallAhead) continue;
    pushBack(unit, Math.max(0, unit.progress - beyond));
    unit.health -= Math.floor((unit.health * wallHitPercent) / 100);
  }
}

/** The progress at which the enemy's wall stops a unit that stands here. */
export function wallLimit({ tree }: DeepReadonly<Pick<Economy, 'tree'>>, progress: number): number {
  const stops = LANE_LENGTH - tree.wallAt;
  return tree.atWork.wallOfAncestors > 0 && progress <= stops ? stops : Infinity;
}

/** While a High Tide lasts, none of its owner's units can fall. */
export function holdUp({ tree, units }: PlayerState): void {
  if (tree.atWork.highTide === 0) return;
  for (const unit of units) if (isFollower(unit)) unit.health = Math.max(1, unit.health);
}
