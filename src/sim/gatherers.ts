import { isSandbox, setHelp } from './buildings';
import { unitStats } from './combat';
import { TICK_RATE } from './constants';
import { eachElement, ELEMENTS, type ElementType } from './data/elements';
import type { Rules } from './data/rules';
import { isGiant } from './data/units';
import type { Growth } from './data/tree';
import type { DeepReadonly, Economy, Gatherer, PlayerState } from './state';
import { hasWildCard } from './powers';
import { createFruit } from './fruit';
import { echoed, isCalmBlooded, isFruit, learn, ringOf } from './tree';
import { hasTrick } from './tricks';

type ReadonlyRules = DeepReadonly<Rules>;

/** One without any experience, already at work, or waiting to be sent somewhere if `at` is `null`. */
export function createGatherer(id: number, at: ElementType | null): Gatherer {
  return {
    id,
    at,
    walking: null,
    experience: eachElement(() => 0),
    lastLearned: null,
    planting: null,
    fortifying: null,
    dancing: null,
  };
}

/** How many gatherers a player has room for. */
export function mostGatherers(
  { champion }: DeepReadonly<Pick<Economy, 'champion'>>,
  rules: ReadonlyRules,
): number {
  const more = hasWildCard(champion, 'sixthSoul') ? rules.wildCards.sixthSoulGatherers : 0;
  return rules.gatherers.most + more;
}

/** Those who wait at the tree, because they were never sent anywhere. */
export function waiting<G extends DeepReadonly<Gatherer>>(gatherers: readonly G[]): G[] {
  return gatherers.filter(
    ({ at, fortifying, dancing }) => at === null && fortifying === null && dancing === null,
  );
}

/** Only those at work gather and learn. */
function isWorking(gatherer: DeepReadonly<Gatherer>): boolean {
  const { at, walking, planting, fortifying, dancing } = gatherer;
  const isBusy = [walking, planting, fortifying, dancing].some((other) => other !== null);
  return at !== null && !isBusy;
}

/** Those at work on an element, whoever has been there longest first. */
export function workersAt<G extends DeepReadonly<Gatherer>>(
  gatherers: readonly G[],
  element: ElementType,
): G[] {
  return gatherers.filter((gatherer) => gatherer.at === element && isWorking(gatherer));
}

/** Those on their way to an element. */
export function walkersTo<G extends DeepReadonly<Gatherer>>(
  gatherers: readonly G[],
  element: ElementType,
): G[] {
  return gatherers.filter(({ at, walking }) => at === element && walking !== null);
}

/** Gatherers arrive once they have walked for the full time, and the tree grows. */
export function advanceGatherers(player: PlayerState, rules: ReadonlyRules): void {
  const { gatherers, tree } = player;
  const longest = rules.gathererWalkTicks;
  const growTicks = isSandbox(rules) ? 0 : rules.tree.growTicks;
  tree.ticksUntilReady = Math.max(0, Math.min(tree.ticksUntilReady, growTicks) - 1);
  for (const gatherer of [...gatherers]) {
    const { walking, planting, fortifying } = gatherer;
    if (walking !== null) {
      walking.ticksLeft = Math.min(walking.ticksLeft, longest);
      if (walking.ticksLeft > 0) {
        walking.ticksLeft -= 1;
        continue;
      }
      gatherer.walking = null;
      moveToEnd(gatherers, gatherer);
    } else if (planting !== null) {
      planting.ticksLeft = Math.min(planting.ticksLeft, longest);
      if (planting.ticksLeft > 0) {
        planting.ticksLeft -= 1;
        continue;
      }
      gatherer.planting = null;
      gatherer.experience = eachElement(() => 0);
      openBud(player, planting.bud, rules);
      tree.ticksUntilReady = growTicks;
      gatherer.walking = { from: 'tree', ticksLeft: longest };
    } else if (fortifying !== null) {
      fortifying.walkTicksLeft = Math.min(fortifying.walkTicksLeft, longest);
      if (fortifying.walkTicksLeft > 0) fortifying.walkTicksLeft -= 1;
      else setHelp(player, gatherer, true, rules);
    }
  }
}

/** Calls a gatherer away from a building, or from the way there. */
export function leaveBuilding(player: PlayerState, gatherer: Gatherer, rules: ReadonlyRules): void {
  setHelp(player, gatherer, false, rules);
  gatherer.fortifying = null;
}

/** Units on the lane benefit at once, and keep the same share of their health. */
function openBud(player: PlayerState, bud: Growth, rules: ReadonlyRules): void {
  const fullHealth = () => player.units.map((unit) => unitStats(unit, player, rules).health);
  const before = fullHealth();
  player.tree.grown.push(bud);
  if (isFruit(bud)) player.tree.fruit.push(createFruit(bud, rules));
  const { cooldownTicks } = echoed(player, rules);
  for (const order of player.orders) {
    const longest = rules.orders.placeTicks + cooldownTicks;
    order.ticksUntilReady = Math.min(order.ticksUntilReady, longest);
  }
  const after = fullHealth();
  player.units.forEach((unit, i) => {
    unit.health = keepShare(unit.health, before[i] ?? 1, after[i] ?? 1);
  });
}

/** Health after the full health of a unit changed. */
export function keepShare(health: number, before: number, after: number): number {
  return before === after ? health : Math.max(1, Math.floor((health * after) / before));
}

/** Keeps the list in the order in which gatherers left or arrived. */
export function moveToEnd(gatherers: Gatherer[], gatherer: Gatherer): void {
  gatherers.splice(gatherers.indexOf(gatherer), 1);
  gatherers.push(gatherer);
}

/** Whole experience from an element. */
export function experienceIn({ experience }: DeepReadonly<Gatherer>, element: ElementType): number {
  return Math.floor(experience[element] / 100);
}

/** How much faster a gatherer is because of its whole ring, in percent. */
export function skillPercent(gatherer: DeepReadonly<Gatherer>, rules: ReadonlyRules): number {
  const { skilledAt, skilledPercent, learnedAt, learnedPercent } = rules.gatherers;
  const ring = ringOf(gatherer);
  if (ring >= learnedAt * 100) return learnedPercent;
  return ring >= skilledAt * 100 ? skilledPercent : 0;
}

/** What a gatherer brings in each time, as a percentage of 1. */
export function gatherPercent(gatherer: DeepReadonly<Gatherer>, rules: ReadonlyRules): number {
  return 100 + skillPercent(gatherer, rules);
}

/** What everyone at work brings in of an element each time, as a percentage of 1. */
function broughtPercent(
  { gatherers }: DeepReadonly<Pick<Economy, 'gatherers'>>,
  element: ElementType,
  rules: ReadonlyRules,
): number {
  return workersAt(gatherers, element).reduce(
    (sum, gatherer) => sum + gatherPercent(gatherer, rules),
    0,
  );
}

/** What a player gains of an element each second right now. */
export function incomePerSecond(
  owner: DeepReadonly<Pick<Economy, 'gatherers'>>,
  element: ElementType,
  rules: ReadonlyRules,
): number {
  const percent = rules.freeIncomePercent + broughtPercent(owner, element, rules);
  return (percent * TICK_RATE) / (100 * rules.gatherInterval);
}

export function collectIncome(player: PlayerState, rules: ReadonlyRules): void {
  const { resources, fractions, gathered } = player;
  for (const element of ELEMENTS) {
    const brought = broughtPercent(player, element, rules);
    gathered[element] += brought;
    fractions[element] += rules.freeIncomePercent + brought;
    resources[element] += Math.floor(fractions[element] / 100);
    fractions[element] %= 100;
  }
}

/** Everyone at work gets better at it. */
export function gainExperience(player: Economy, rules: ReadonlyRules): void {
  for (const gatherer of player.gatherers) {
    const { at } = gatherer;
    if (at !== null && isWorking(gatherer)) learn(gatherer, at, player, rules);
  }
}

/** Once a second. Whole numbers that add up exactly over time, whatever a unit's health. */
export function healUnits(player: PlayerState, clock: number, rules: ReadonlyRules): void {
  if (clock % TICK_RATE !== 0) return;
  const seconds = clock / TICK_RATE;
  for (const unit of player.units) {
    const { wellspringPercent, wellspringGiantPercent } = rules.tricks;
    const isWell = hasTrick(unit, player.champion, 'wellspring', rules);
    const own = isWell
      ? wellspringPercent * (isGiant(unit.type) ? wellspringGiantPercent : 100)
      : 0;
    const calm = isCalmBlooded(unit, player) ? rules.tree.calmBloodPercent * 100 : 0;
    // In hundredths of a percent.
    const share = calm + own;
    if (share === 0) continue;
    const { health: full } = unitStats(unit, player, rules);
    const healed = (until: number) => Math.floor((full * share * until) / 10_000);
    unit.health = Math.min(full, unit.health + healed(seconds) - healed(seconds - 1));
  }
}
