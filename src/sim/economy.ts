import type { Command, PlayerId } from './commands';
import type { Rules } from './data/rules';
import {
  buildingStats,
  type BuildingType,
  canBeFortified,
  fortifierOf,
  isFortified,
  isHutType,
  isLodge,
  isSandbox,
  isUnlocked,
  infusionCost,
  levelCost,
  opensAt,
  swapCost,
  reforge,
  canBeReforged,
} from './buildings';
import {
  add,
  canAfford,
  eachElement,
  type Elements,
  type ElementType,
  subtract,
} from './data/elements';
import { createGatherer, leaveBuilding, mostGatherers, moveToEnd } from './gatherers';
import type { HutStats } from './data/huts';
import { canUnleash } from './huts';
import { addSpot, hasTargets } from './orders';
import { hasWildCard } from './powers';
import { LANE_LENGTH } from './constants';
import type { Building, DeepReadonly, Economy, Gatherer, PlayerState, SimState } from './state';
import { canTakeForm, formCost, takeForm } from './forms';
import { canUse } from './fruit';
import { beginRite, canDance, circleOpensAt, summonCost, takesDancers } from './ritual';
import { canPlant, echoed, offeredBy, seedOf } from './tree';
import { type PlayerView, viewFor } from './view';

type ReadonlyRules = DeepReadonly<Rules>;

/** What the next gatherer costs. Each one that was bought makes the next more expensive. */
export function gathererCost(
  {
    gatherersBought,
    freeGatherers,
  }: DeepReadonly<Pick<Economy, 'gatherersBought' | 'freeGatherers'>>,
  rules: ReadonlyRules,
): Elements {
  const { gathererPrice, gathererPriceIncrease } = rules;
  const free = freeGatherers > 0 || isSandbox(rules);
  const price = free ? 0 : gathererPrice + gatherersBought * gathererPriceIncrease;
  return eachElement(() => price);
}

/** What selling a building returns. */
export function refund({ paid }: DeepReadonly<Building>, rules: ReadonlyRules): Elements {
  return eachElement((element) => Math.floor((paid[element] * rules.refundPercent) / 100));
}

/** Whether a command would do anything right now. The simulation, screen and AI all use this. */
export function canApply(view: PlayerView, command: Command, rules: ReadonlyRules): boolean {
  const { choice, own } = view;
  if (command.type === 'choosePower') {
    return choice?.phase === 'choosing' && choice.own?.kind !== command.kind;
  }
  // Nothing else is possible while the match is stopped.
  if (choice !== null) return false;
  if (view.countdown > 0 && command.type !== 'moveGatherer') return false;

  const { resources, gatherers, buildings, orders, placing } = own;
  const isOpen = (type: BuildingType) =>
    isUnlocked(type, own, rules) && view.clock >= opensAt(type, rules);
  switch (command.type) {
    case 'build': {
      const { cost } = buildingStats(command.building, rules);
      const free = buildings[command.slot] === null;
      return free && isOpen(command.building) && canAfford(resources, cost);
    }
    case 'swap': {
      const building = buildings[command.slot] ?? null;
      return (
        building !== null &&
        building.type !== command.building &&
        isOpen(command.building) &&
        canAfford(resources, swapCost(building, command.building, rules))
      );
    }
    case 'levelUp': {
      const building = buildings[command.slot] ?? null;
      const cost =
        building && isLodge(building) ? levelCost(building, command.infusion, rules) : null;
      return cost !== null && canAfford(resources, cost);
    }
    case 'infuse': {
      const building = buildings[command.slot] ?? null;
      const cost =
        building && !isLodge(building) ? infusionCost(building, command.element, rules) : null;
      return cost !== null && canAfford(resources, cost);
    }
    case 'unleash': {
      const building = buildings[command.slot] ?? null;
      return (
        building !== null &&
        !isLodge(building) &&
        canUnleash(building, command.slot, own, view.enemy.units, rules)
      );
    }
    case 'sell':
      return (buildings[command.slot] ?? null) !== null;
    case 'buyGatherer':
      return (
        gatherers.length < mostGatherers(own, rules) &&
        canAfford(resources, gathererCost(own, rules))
      );
    case 'moveGatherer': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      return (
        gatherer !== undefined &&
        (gatherer.at !== command.to ||
          gatherer.fortifying !== null ||
          (gatherer.dancing?.helped ?? null) !== null)
      );
    }
    case 'fortify': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      const building = buildings[command.slot] ?? null;
      return (
        gatherer !== undefined &&
        gatherer.planting === null &&
        gatherer.dancing === null &&
        building !== null &&
        canBeFortified(building, rules) &&
        fortifierOf(own, command.slot) === undefined
      );
    }
    case 'plant': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      if (gatherer === undefined || !canPlant(gatherer, own, rules)) return false;
      const seed = seedOf(gatherer, own, rules);
      return seed !== null && offeredBy(own, seed).includes(command.bud);
    }
    case 'useFruit':
      return canUse(command.bud, own, view.enemy.units, rules);
    case 'summon': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      const { stones } = rules.ritual.summons[command.summon];
      return (
        gatherer !== undefined &&
        canDance(gatherer) &&
        own.ritual.rite === null &&
        view.clock >= circleOpensAt(rules) &&
        (own.ritual.stones >= stones || isSandbox(rules)) &&
        canAfford(resources, summonCost(command.summon, rules))
      );
    }
    case 'dance': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      return gatherer !== undefined && canDance(gatherer) && takesDancers(own);
    }
    case 'takeForm':
      return (
        canTakeForm(own, command.form, view.clock, rules) &&
        canAfford(resources, formCost(command.form, own.champion, rules))
      );
    case 'giveOrder': {
      const order = orders.find(({ element }) => element === command.element);
      return (
        order?.ticksUntilReady === 0 &&
        placing === null &&
        hasTargets(command.element, own.units, view.enemy.units)
      );
    }
    case 'placeSpot': {
      const { at } = command;
      return placing !== null && Number.isInteger(at) && at >= 0 && at <= LANE_LENGTH;
    }
    case 'reforge': {
      const building = buildings[command.slot] ?? null;
      return (
        building !== null &&
        isLodge(building) &&
        hasWildCard(own.champion, 'reforge') &&
        own.reforged < rules.wildCards.reforges &&
        // Never a rare one, in either direction.
        [building.type, command.to].every((type) => canBeReforged(type, rules)) &&
        building.type !== command.to
      );
    }
  }
}

/**
 * To a site. Whoever is still walking turns around, and needs the full time again. Only the very
 * first way of someone who was waiting takes no time.
 */
function sendWalking(
  player: PlayerState,
  gatherer: Gatherer,
  to: ElementType,
  rules: ReadonlyRules,
): void {
  const from = gatherer.fortifying !== null ? 'building' : (gatherer.walking?.from ?? gatherer.at);
  leaveBuilding(player, gatherer, rules);
  gatherer.walking = from === null ? null : { from, ticksLeft: rules.gathererWalkTicks };
  gatherer.at = to;
  moveToEnd(player.gatherers, gatherer);
}

/** To the ritual circle. Whoever helped in a building goes back there after the dance. */
function sendDancing(player: PlayerState, id: number, rules: ReadonlyRules): void {
  const gatherer = player.gatherers.find((one) => one.id === id);
  if (!gatherer) return;
  const helped = gatherer.fortifying?.slot ?? null;
  leaveBuilding(player, gatherer, rules);
  gatherer.walking = null;
  gatherer.dancing = { walkTicksLeft: rules.gathererWalkTicks, helped };
  moveToEnd(player.gatherers, gatherer);
}

/** Without a level, an infusion or any progress. */
function createBuilding(type: BuildingType, paid: Elements, ticksUntilDone: number): Building {
  return isHutType(type)
    ? {
        type,
        infusion: null,
        paid,
        ticksUntilDone,
        stage: 0,
        unleashed: false,
        awakeTicks: 0,
        struck: [],
        rained: [],
        done: 0,
        healed: 0,
      }
    : { type, level: 1, infusion: null, paid, ticksUntilDone, sent: 0 };
}

/** Whoever helps on this slot, or is on the way there, goes back to work. */
function sendHelperBack(player: PlayerState, slot: number, rules: ReadonlyRules): void {
  const helper = fortifierOf(player, slot);
  if (helper?.at) sendWalking(player, helper, helper.at, rules);
  // Whoever never worked anywhere waits at the tree again.
  else if (helper) leaveBuilding(player, helper, rules);
}

/** Carries out a command, or does nothing if it is not possible. */
export function applyCommand(
  state: SimState,
  playerId: PlayerId,
  command: Command,
  rules: ReadonlyRules,
): void {
  if (!canApply(viewFor(state, playerId), command, rules)) return;

  const player = state.players[playerId];
  const { resources, gatherers, buildings } = player;
  switch (command.type) {
    case 'build': {
      const { cost, interval } = buildingStats(command.building, rules);
      subtract(resources, cost);
      const { building: type } = command;
      const hut: DeepReadonly<HutStats> | null = isHutType(type) ? rules.huts[type] : null;
      const isReady =
        hut?.startsReady === true || (isSandbox(rules) && hut?.sandboxTicks === undefined);
      const share = isHutType(type) ? 100 : rules.firstUnitPercent;
      const ticksUntilDone = isReady ? 0 : Math.ceil((interval * share) / 100);
      buildings[command.slot] = createBuilding(type, { ...cost }, ticksUntilDone);
      break;
    }
    case 'swap': {
      const { slot, building: type } = command;
      const old = buildings[slot];
      if (!old) return;
      subtract(resources, swapCost(old, type, rules));
      // Always its whole time, even for what usually starts sooner. Otherwise swapping back and
      // forth would be faster than waiting.
      const { cost, interval } = buildingStats(type, rules, isFortified(player, slot));
      const next = createBuilding(type, { ...cost }, interval);
      if (!canBeFortified(next, rules)) {
        buildings[slot] = null;
        sendHelperBack(player, slot, rules);
      }
      buildings[slot] = next;
      break;
    }
    case 'levelUp': {
      const building = buildings[command.slot];
      if (!building || !isLodge(building)) return;
      const cost = levelCost(building, command.infusion, rules);
      if (!cost) return;
      subtract(resources, cost);
      add(building.paid, cost);
      building.infusion ??= command.infusion;
      building.level += 1;
      break;
    }
    case 'infuse': {
      const building = buildings[command.slot];
      if (!building || isLodge(building)) return;
      const cost = infusionCost(building, command.element, rules);
      if (!cost) return;
      subtract(resources, cost);
      add(building.paid, cost);
      building.infusion = command.element;
      break;
    }
    case 'unleash': {
      const building = buildings[command.slot];
      // Takes effect in `runHuts`, for both players together.
      if (building && !isLodge(building)) building.unleashed = true;
      break;
    }
    case 'sell': {
      const building = buildings[command.slot];
      if (!building) return;
      add(resources, refund(building, rules));
      buildings[command.slot] = null;
      sendHelperBack(player, command.slot, rules);
      break;
    }
    case 'buyGatherer':
      subtract(resources, gathererCost(player, rules));
      player.gatherersBought += 1;
      if (player.freeGatherers > 0) player.freeGatherers -= 1;
      // Nobody ever leaves the village, so this ID is new.
      gatherers.push(createGatherer(gatherers.length, command.to));
      break;
    case 'moveGatherer': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      if (!gatherer) return;
      if (gatherer.planting !== null) {
        gatherer.at = command.to;
        return;
      }
      if (gatherer.dancing !== null) {
        gatherer.at = command.to;
        gatherer.dancing.helped = null;
        return;
      }
      if (state.countdown > 0) gatherer.at = command.to;
      else sendWalking(player, gatherer, command.to, rules);
      break;
    }
    case 'fortify': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      if (!gatherer) return;
      leaveBuilding(player, gatherer, rules);
      gatherer.walking = null;
      gatherer.fortifying = {
        slot: command.slot,
        walkTicksLeft: rules.gathererWalkTicks,
        arrived: false,
      };
      moveToEnd(gatherers, gatherer);
      break;
    }
    case 'plant': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      if (!gatherer) return;
      leaveBuilding(player, gatherer, rules);
      gatherer.walking = null;
      gatherer.planting = { bud: command.bud, ticksLeft: rules.gathererWalkTicks };
      moveToEnd(gatherers, gatherer);
      break;
    }
    case 'useFruit': {
      const fruit = player.tree.fruit.find(({ bud }) => bud === command.bud);
      // Takes effect in `runFruit`, for both players together.
      if (fruit) fruit.picked = true;
      break;
    }
    case 'summon':
      subtract(resources, summonCost(command.summon, rules));
      beginRite(player, command.summon, rules);
      sendDancing(player, command.gatherer, rules);
      break;
    case 'dance':
      sendDancing(player, command.gatherer, rules);
      break;
    case 'takeForm':
      subtract(resources, formCost(command.form, player.champion, rules));
      takeForm(player, command.form, rules);
      break;
    case 'choosePower':
      if (state.choice) state.choice.picks[playerId] = command.kind;
      break;
    case 'giveOrder': {
      const order = player.orders.find(({ element }) => element === command.element);
      if (!order) return;
      const { placeTicks } = rules.orders;
      const { spots, cooldownTicks } = echoed(player, rules);
      order.ticksUntilReady = placeTicks + cooldownTicks;
      player.placing = {
        element: command.element,
        spotsLeft: spots,
        ticksLeft: placeTicks,
        nextLanding: 0,
      };
      break;
    }
    case 'placeSpot':
      if (player.placing === null) return;
      // Takes effect in `resolveOrders`, for both players together.
      addSpot(player, player.placing, command.at, state.clock, rules);
      break;
    case 'reforge': {
      const building = buildings[command.slot];
      if (!building || !isLodge(building)) return;
      reforge(building, command.to, isFortified(player, command.slot), rules);
      player.reforged += 1;
      break;
    }
  }
}
