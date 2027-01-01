import { championStats, reduceByToughness, removeDead, unitStats } from './combat';
import { LANE_LENGTH, TICK_RATE } from './constants';
import { ORDERS } from './data/ascensions';
import type { ElementType } from './data/elements';
import type { Rules } from './data/rules';
import { isGiant } from './data/units';
import type { DeepReadonly, Placing, PlayerState, SimState, Spot, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;
type Champion = DeepReadonly<PlayerState['champion']>;

/** Whether an order heals its owner's units, instead of hurting the enemy's. */
export function isHealing(element: ElementType): boolean {
  return ORDERS[element] === 'sacredSprings';
}

/** Damage of one spot to each enemy, before the target's toughness. */
export function spotDamage(
  element: ElementType,
  champion: DeepReadonly<Pick<Champion, 'growth' | 'powers'>>,
  rules: ReadonlyRules,
): number {
  const { attack } = championStats(champion, rules);
  const { eruptionPercent, stampedePercent, lightningPercent } = rules.orders;
  const percent = {
    eruption: eruptionPercent,
    sacredSprings: 0,
    stampede: stampedePercent,
    skysWrath: lightningPercent,
  }[ORDERS[element]];
  return Math.floor((attack * percent) / 100);
}

/** Whom a spot would reach: enemies, or own units for a healing one. `at` is as for `Spot`. */
export function spotTargets<U extends DeepReadonly<Unit>>(
  { element, at }: DeepReadonly<Pick<Spot, 'element' | 'at'>>,
  own: readonly U[],
  enemies: readonly U[],
  rules: ReadonlyRules,
): U[] {
  const { reach, lightningTargets } = rules.orders;
  if (isHealing(element)) {
    // Never the champion itself, nor a beast.
    return own.filter(({ type, progress }) => !isGiant(type) && Math.abs(progress - at) <= reach);
  }
  const away = ({ progress }: DeepReadonly<Unit>) => Math.abs(LANE_LENGTH - progress - at);
  const near = enemies.filter((unit) => away(unit) <= reach);
  if (ORDERS[element] !== 'skysWrath') return near;
  return near.sort((a, b) => away(a) - away(b)).slice(0, lightningTargets);
}

/** Whether a spring still flows. */
export function isFlowing(
  { landsAt }: DeepReadonly<Spot>,
  clock: number,
  rules: ReadonlyRules,
): boolean {
  return clock >= landsAt && clock < landsAt + rules.orders.springTicks;
}

/** Sends a spot on its way. It lands a moment later, and never too soon after the one before. */
export function addSpot(
  player: PlayerState,
  placing: Placing,
  at: number,
  clock: number,
  rules: ReadonlyRules,
): void {
  const { landTicks, spacingTicks } = rules.orders;
  const landsAt = Math.max(clock + landTicks, placing.nextLanding);
  player.spots.push({ element: placing.element, at, landsAt });
  placing.nextLanding = landsAt + spacingTicks;
  placing.spotsLeft -= 1;
  if (placing.spotsLeft === 0) player.placing = null;
}

/** Side by side, from the foremost unit towards the back of its army. */
function ownSpots(
  { units, placing }: DeepReadonly<PlayerState>,
  enemies: readonly DeepReadonly<Unit>[],
  rules: ReadonlyRules,
): number[] {
  if (placing === null) return [];
  const front = (of: readonly DeepReadonly<Unit>[]) =>
    of.reduce((best, { progress }) => Math.max(best, progress), 0);
  const healing = isHealing(placing.element);
  const start = healing ? front(units) : LANE_LENGTH - front(enemies);
  const step = 2 * rules.orders.reach * (healing ? -1 : 1);
  return Array.from({ length: placing.spotsLeft }, (_, i) =>
    Math.min(LANE_LENGTH, Math.max(0, start + i * step)),
  );
}

/**
 * Counts down the time to place spots, and then carries out all spots that land on this tick, of
 * both players together. All damage comes first. Only then are units pushed back, and die. So the
 * order of the players never matters.
 */
export function resolveOrders(
  { clock, players: [a, b] }: DeepReadonly<Pick<SimState, 'clock'>> & Pick<SimState, 'players'>,
  rules: ReadonlyRules,
): void {
  const sides = [
    [a, b],
    [b, a],
  ] as const;
  // Those left over land by themselves. Looks at both sides before anything changes.
  const landing = sides.map(([player, enemy]) => {
    const { placing } = player;
    if (placing === null) return [];
    placing.ticksLeft -= 1;
    return placing.ticksLeft > 0 ? [] : ownSpots(player, enemy.units, rules);
  });
  sides.forEach(([player], i) => {
    const { placing } = player;
    player.spots = player.spots.filter(
      (spot) => spot.landsAt >= clock || (isHealing(spot.element) && isFlowing(spot, clock, rules)),
    );
    if (placing === null) return;
    for (const at of landing[i] ?? []) addSpot(player, placing, at, clock, rules);
  });

  const blows = sides.flatMap(([player, enemy]) =>
    player.spots
      .filter(({ element, landsAt }) => landsAt === clock && !isHealing(element))
      .map((spot) => ({
        name: ORDERS[spot.element],
        damage: spotDamage(spot.element, player.champion, rules),
        enemy,
        targets: spotTargets(spot, player.units, enemy.units, rules),
      })),
  );
  for (const { damage, enemy, targets } of blows) {
    for (const unit of targets) unit.health -= reduceByToughness(damage, unit, enemy, rules);
  }
  for (const { name, targets } of blows) {
    if (name !== 'stampede') continue;
    for (const unit of targets) {
      unit.progress = Math.max(0, unit.progress - rules.orders.stampedePush);
    }
  }
  if (blows.length > 0) removeDead([a, b], rules);
}

/** Once a second. Several springs in one place heal no more than one. */
export function healAtSprings(player: PlayerState, clock: number, rules: ReadonlyRules): void {
  if (clock % TICK_RATE !== 0) return;
  const springs = player.spots.filter(
    (spot) => isHealing(spot.element) && isFlowing(spot, clock, rules),
  );
  const healed = new Set(springs.flatMap((spot) => spotTargets(spot, player.units, [], rules)));
  for (const unit of healed) {
    const { health: full } = unitStats(unit, player, rules);
    const amount = Math.max(1, Math.floor((full * rules.orders.springPercent) / 100));
    unit.health = Math.min(full, unit.health + amount);
  }
}

/** Whether an order would do anything at all, so that it is never wasted. */
export function hasTargets(
  element: ElementType,
  own: readonly DeepReadonly<Unit>[],
  enemies: readonly DeepReadonly<Unit>[],
): boolean {
  if (!isHealing(element)) return enemies.length > 0;
  return own.some(({ type }) => !isGiant(type));
}
