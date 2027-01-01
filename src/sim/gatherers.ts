import { setHelp } from './buildings';
import { unitStats } from './combat';
import { TICK_RATE } from './constants';
import { eachElement, ELEMENTS, type ElementType } from './data/elements';
import type { Rules } from './data/rules';
import { isGiant } from './data/units';
import { type UpgradeId, UPGRADES } from './data/upgrades';
import type { DeepReadonly, Economy, Gatherer, PlayerState } from './state';
import { hasWildCard } from './powers';
import { hasTrick } from './tricks';
import { bonus, type Owner } from './upgrades';

type ReadonlyRules = DeepReadonly<Rules>;

/** One without any experience, already at work, or waiting to be sent somewhere if `at` is `null`. */
export function createGatherer(id: number, at: ElementType | null): Gatherer {
  return {
    id,
    at,
    walking: null,
    experience: eachElement(() => 0),
    learned: [],
    evolving: null,
    fortifying: null,
    evolved: null,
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

/** Those who were never sent anywhere. */
export function waiting<G extends DeepReadonly<Gatherer>>(gatherers: readonly G[]): G[] {
  return gatherers.filter(({ at }) => at === null);
}

/** Only those at work gather and learn. */
function isWorking({ at, walking, evolving, fortifying }: DeepReadonly<Gatherer>): boolean {
  return at !== null && walking === null && evolving === null && fortifying === null;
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

/** How long a player's gatherers need from one place to another. */
export function walkTicks(owner: Owner, rules: ReadonlyRules): number {
  return Math.floor((rules.gathererWalkTicks * (100 - bonus(owner, 'walking', rules))) / 100);
}

/** Gatherers arrive once they have walked for the full time, and evolve in the great lodge. */
export function advanceGatherers(player: PlayerState, rules: ReadonlyRules): void {
  const { gatherers } = player;
  for (const gatherer of [...gatherers]) {
    const longest = walkTicks(player, rules);
    const { walking, evolving, fortifying } = gatherer;
    if (walking !== null) {
      walking.ticksLeft = Math.min(walking.ticksLeft, longest);
      if (walking.ticksLeft > 0) {
        walking.ticksLeft -= 1;
        continue;
      }
      gatherer.walking = null;
      moveToEnd(gatherers, gatherer);
    } else if (evolving !== null) {
      evolving.walkTicksLeft = Math.min(evolving.walkTicksLeft, longest);
      evolving.ticksLeft = Math.min(evolving.ticksLeft, rules.evolving.lodgeTicks);
      if (evolving.walkTicksLeft > 0) {
        evolving.walkTicksLeft -= 1;
      } else if (evolving.ticksLeft > 0) {
        evolving.ticksLeft -= 1;
      } else {
        gatherer.evolving = null;
        gatherer.evolved = evolving.upgrade;
        player.evolutions.push([...gatherer.learned]);
        gainUpgrade(player, evolving.upgrade, rules);
        gatherer.walking = { from: 'lodge', ticksLeft: walkTicks(player, rules) };
      }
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
function gainUpgrade(player: PlayerState, upgrade: UpgradeId, rules: ReadonlyRules): void {
  const fullHealth = () => player.units.map((unit) => unitStats(unit, player, rules).health);
  const before = fullHealth();
  player.upgrades.push(upgrade);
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

/** Whole experience in an element. */
export function experienceIn({ experience }: DeepReadonly<Gatherer>, element: ElementType): number {
  return Math.floor(experience[element] / 100);
}

/** What a gatherer brings in of an element each time, as a percentage of 1. */
export function gatherPercent(
  gatherer: DeepReadonly<Gatherer>,
  rules: ReadonlyRules,
  element: ElementType,
): number {
  const { at, learned, evolved } = gatherer;
  if (at === null) return 0;
  const { skilledAt, skilledPercent, learnedPercent } = rules.gatherers;
  const skill = learned.includes(element)
    ? learnedPercent
    : experienceIn(gatherer, element) >= skilledAt
      ? skilledPercent
      : 0;
  const { gathering, twofold } = rules.evolving.percent;
  // These two upgrades belong to one gatherer, not to the whole village.
  const has = (id: 'gathering' | 'twofold') =>
    evolved === id && [at, element].every((one) => UPGRADES[id].elements.includes(one));
  const base = element === at ? 100 : has('twofold') ? twofold : 0;
  const extra = has('gathering') ? gathering : 0;
  return Math.floor((base * (100 + skill) * (100 + extra)) / 10_000);
}

/** What everyone at work brings in of an element each time, as a percentage of 1. */
function broughtPercent(
  { gatherers }: DeepReadonly<Pick<Economy, 'gatherers'>>,
  element: ElementType,
  rules: ReadonlyRules,
): number {
  return gatherers
    .filter(isWorking)
    .reduce((sum, gatherer) => sum + gatherPercent(gatherer, rules, element), 0);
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
  const full = rules.gatherers.learnedAt * 100;
  const wiser = hasWildCard(player.champion, 'earlyWisdom')
    ? rules.wildCards.earlyWisdomPercent
    : 0;
  for (const gatherer of player.gatherers) {
    const { at, experience, learned, evolved } = gatherer;
    if (at === null || !isWorking(gatherer) || learned.includes(at)) continue;
    // The teacher only helps the others.
    const faster = evolved === 'learning' ? 0 : bonus(player, 'learning', rules);
    experience[at] = Math.min(full, experience[at] + 100 + faster + wiser);
    if (experience[at] === full) learned.push(at);
  }
}

/** Once a second. Whole numbers that add up exactly over time, whatever a unit's health. */
export function healUnits(player: PlayerState, clock: number, rules: ReadonlyRules): void {
  if (clock % TICK_RATE !== 0) return;
  const forAll = bonus(player, 'healing', rules);
  const seconds = clock / TICK_RATE;
  for (const unit of player.units) {
    const own = hasTrick(unit, player.champion, 'wellspring', rules)
      ? rules.tricks.wellspringPercent
      : 0;
    const percent = forAll + own;
    if (isGiant(unit.type) || percent === 0) continue;
    const { health: full } = unitStats(unit, player, rules);
    const healed = (until: number) => Math.floor((full * percent * until) / 100);
    unit.health = Math.min(full, unit.health + healed(seconds) - healed(seconds - 1));
  }
}

/** How far a gatherer is on its way to learning an element, from 0 to 1. */
export function learningShare(
  gatherer: DeepReadonly<Gatherer>,
  element: ElementType,
  rules: ReadonlyRules,
): number {
  if (gatherer.learned.includes(element)) return 1;
  return Math.min(1, experienceIn(gatherer, element) / rules.gatherers.learnedAt);
}
