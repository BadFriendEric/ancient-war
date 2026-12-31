import { rallyHealing, strikeTargets } from './abilities';
import type { Command, PlayerId } from './commands';
import type { Ability } from './data/ascensions';
import type { Rules } from './data/rules';
import { buildingStats, fortifierOf, isUnlocked, levelCost } from './buildings';
import {
  add,
  canAfford,
  eachElement,
  type Elements,
  type ElementType,
  subtract,
} from './data/elements';
import { createGatherer, leaveBuilding, moveToEnd, walkTicks } from './gatherers';
import type { Building, DeepReadonly, Gatherer, PlayerState, SimState } from './state';
import { isTaken, lodgeGuest, offeredUpgrades } from './upgrades';
import { type PlayerView, viewFor } from './view';

type ReadonlyRules = DeepReadonly<Rules>;

/** What the next gatherer costs, after this many were bought. */
export function gathererCost(bought: number, rules: ReadonlyRules): Elements {
  return eachElement(() => rules.gathererPrice + bought * rules.gathererPriceIncrease);
}

/** What selling a building returns. */
export function refund({ paid }: DeepReadonly<Building>, rules: ReadonlyRules): Elements {
  return eachElement((element) => Math.floor((paid[element] * rules.refundPercent) / 100));
}

/** Whether a command would do anything right now. The simulation, screen and AI all use this. */
export function canApply(view: PlayerView, command: Command, rules: ReadonlyRules): boolean {
  const { choice, own } = view;
  if (command.type === 'choosePower') {
    return (
      choice?.phase === 'choosing' &&
      choice.own !== command.power &&
      Object.values(choice.offered).includes(command.power)
    );
  }
  // Nothing else is possible while the match is stopped.
  if (choice !== null) return false;
  if (view.countdown > 0 && command.type !== 'moveGatherer') return false;

  const { resources, gatherers, gatherersBought, buildings, champion } = own;
  switch (command.type) {
    case 'build': {
      const { cost } = buildingStats(command.building, own, rules);
      const free = buildings[command.slot] === null;
      return free && isUnlocked(command.building, own, rules) && canAfford(resources, cost);
    }
    case 'levelUp': {
      const building = buildings[command.slot] ?? null;
      const cost = building && levelCost(building, command.infusion, own, rules);
      return cost !== null && canAfford(resources, cost);
    }
    case 'sell':
      return (buildings[command.slot] ?? null) !== null;
    case 'buyGatherer':
      return (
        gatherers.length < rules.gatherers.most &&
        canAfford(resources, gathererCost(gatherersBought, rules))
      );
    case 'moveGatherer': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      return gatherer !== undefined && (gatherer.at !== command.to || gatherer.fortifying !== null);
    }
    case 'fortify': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      return (
        gatherer !== undefined &&
        gatherer.evolved !== null &&
        (buildings[command.slot] ?? null) !== null &&
        fortifierOf(own, command.slot) === undefined
      );
    }
    case 'evolve': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      return (
        gatherer !== undefined &&
        lodgeGuest(own) === undefined &&
        offeredUpgrades(gatherer, own).includes(command.upgrade) &&
        !isTaken(own, command.upgrade)
      );
    }
    case 'useAbility': {
      const owned = champion.abilities.find(({ type }) => type === command.ability);
      return owned?.ticksUntilReady === 0 && hasEffect(view, command.ability, rules);
    }
  }
}

/** Whether using an ability now would change anything, so that it is never wasted. */
function hasEffect({ own, enemy }: PlayerView, ability: Ability, rules: ReadonlyRules): boolean {
  switch (ability) {
    case 'heavyStrike':
    case 'stampede':
      return strikeTargets(own, enemy.units, rules).length > 0;
    case 'rally':
      return own.units.some((unit) => rallyHealing(own, unit, rules) > 0);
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
  gatherer.walking = from === null ? null : { from, ticksLeft: walkTicks(player, rules) };
  gatherer.at = to;
  moveToEnd(player.gatherers, gatherer);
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
  const { resources, gatherers, buildings, champion } = player;
  switch (command.type) {
    case 'build': {
      const { cost, interval } = buildingStats(command.building, player, rules);
      subtract(resources, cost);
      buildings[command.slot] = {
        type: command.building,
        level: 1,
        infusion: null,
        paid: { ...cost },
        ticksUntilDone: interval,
      };
      break;
    }
    case 'levelUp': {
      const building = buildings[command.slot];
      const cost = building && levelCost(building, command.infusion, player, rules);
      if (!cost) return;
      subtract(resources, cost);
      add(building.paid, cost);
      building.infusion ??= command.infusion;
      building.level += 1;
      break;
    }
    case 'sell': {
      const building = buildings[command.slot];
      if (!building) return;
      add(resources, refund(building, rules));
      buildings[command.slot] = null;
      const helper = fortifierOf(player, command.slot);
      if (helper?.at) sendWalking(player, helper, helper.at, rules);
      break;
    }
    case 'buyGatherer':
      subtract(resources, gathererCost(player.gatherersBought, rules));
      player.gatherersBought += 1;
      // Nobody ever leaves the village, so this ID is new.
      gatherers.push(createGatherer(gatherers.length, null));
      break;
    case 'moveGatherer': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      if (!gatherer) return;
      if (gatherer.evolving !== null) {
        gatherer.at = command.to;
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
        walkTicksLeft: walkTicks(player, rules),
        arrived: false,
      };
      moveToEnd(gatherers, gatherer);
      break;
    }
    case 'evolve': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      if (!gatherer) return;
      gatherer.walking = null;
      gatherer.evolving = {
        upgrade: command.upgrade,
        walkTicksLeft: walkTicks(player, rules),
        ticksLeft: rules.evolving.lodgeTicks,
      };
      moveToEnd(gatherers, gatherer);
      break;
    }
    case 'choosePower':
      if (state.choice) state.choice.picks[playerId] = command.power;
      break;
    case 'useAbility': {
      const ability = champion.abilities.find(({ type }) => type === command.ability);
      if (!ability) return;
      // Takes effect in `resolveAbilities`, for both players together.
      ability.ticksUntilReady = rules.abilities.cooldownTicks;
      ability.lastUsed = state.clock;
      break;
    }
  }
}
