import { heavyStrikeTargets, rallyHealing } from './abilities';
import { combatStats } from './combat';
import type { Command, PlayerId } from './commands';
import type { Ability } from './data/abilities';
import type { Rules } from './data/rules';
import { buildingStats } from './buildings';
import { add, canAfford, eachElement, type Elements, subtract } from './data/elements';
import { createGatherer, moveToEnd, walkTicks } from './gatherers';
import type { Building, DeepReadonly, SimState } from './state';
import { isTaken, lodgeGuest, offeredUpgrades } from './upgrades';
import { type PlayerView, viewFor } from './view';

type ReadonlyRules = DeepReadonly<Rules>;

export function gathererPrice(bought: number, rules: ReadonlyRules): number {
  return rules.gathererPrice + bought * rules.gathererPriceIncrease;
}

/** What selling a building returns. */
export function refund({ paid }: DeepReadonly<Building>, rules: ReadonlyRules): Elements {
  return eachElement((element) => Math.floor((paid[element] * rules.refundPercent) / 100));
}

/** Whether a command would do anything right now. The simulation, screen and AI all use this. */
export function canApply(view: PlayerView, command: Command, rules: ReadonlyRules): boolean {
  const { choice, own } = view;
  if (command.type === 'chooseAbility') {
    return (
      choice?.phase === 'choosing' &&
      choice.own === null &&
      choice.offered.includes(command.ability)
    );
  }
  // Nothing else is possible while the match is stopped.
  if (choice !== null) return false;

  const { resources, favor, gatherers, gatherersBought, buildings, champion } = own;
  switch (command.type) {
    case 'build': {
      const { cost } = buildingStats(command.building, own, rules);
      const free = buildings[command.slot] === null;
      return free && canAfford(resources, cost);
    }
    case 'sell':
      return (buildings[command.slot] ?? null) !== null;
    case 'buyGatherer':
      return (
        gatherers.length < rules.gatherers.most &&
        resources[command.element] >= gathererPrice(gatherersBought, rules)
      );
    case 'moveGatherer': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      return gatherer !== undefined && gatherer.at !== command.to;
    }
    case 'evolve': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      return (
        gatherer !== undefined &&
        lodgeGuest(own) === undefined &&
        offeredUpgrades(gatherer).includes(command.upgrade) &&
        !isTaken(own, command.upgrade)
      );
    }
    case 'upgradeChampion': {
      // No cost means the path is already at its last level.
      const cost = rules.champion.upgradeCosts[champion.levels[command.path]];
      return cost !== undefined && favor >= cost;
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
      return heavyStrikeTargets(own, enemy.units, rules).length > 0;
    case 'rally':
      return own.units.some((unit) => rallyHealing(own, unit, rules) > 0);
    case 'warChest':
      return true;
  }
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
        paid: { ...cost },
        ticksUntilDone: interval,
      };
      break;
    }
    case 'sell': {
      const building = buildings[command.slot];
      if (!building) return;
      add(resources, refund(building, rules));
      buildings[command.slot] = null;
      break;
    }
    case 'buyGatherer':
      resources[command.element] -= gathererPrice(player.gatherersBought, rules);
      player.gatherersBought += 1;
      // Nobody ever leaves the village, so this ID is new.
      gatherers.push(createGatherer(gatherers.length, command.element));
      break;
    case 'moveGatherer': {
      const gatherer = gatherers.find(({ id }) => id === command.gatherer);
      if (!gatherer) return;
      if (gatherer.evolving !== null) {
        gatherer.at = command.to;
        return;
      }
      // Whoever is still walking turns around, and needs the full time again.
      const from = gatherer.walking?.from ?? gatherer.at;
      gatherer.walking = { from, ticksLeft: walkTicks(player, rules) };
      gatherer.at = command.to;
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
    case 'upgradeChampion': {
      const cost = rules.champion.upgradeCosts[champion.levels[command.path]];
      if (cost === undefined) return;
      player.favor -= cost;
      const healthBefore = combatStats('champion', champion.levels, rules).health;
      champion.levels[command.path] += 1;
      const healthAfter = combatStats('champion', champion.levels, rules).health;
      const onLane = player.units.find((unit) => unit.type === 'champion');
      if (onLane) onLane.health += healthAfter - healthBefore;
      break;
    }
    case 'chooseAbility':
      if (state.choice) state.choice.picks[playerId] = command.ability;
      break;
    case 'useAbility': {
      const ability = champion.abilities.find(({ type }) => type === command.ability);
      if (!ability) return;
      // Heavy strike and rally take effect in `resolveAbilities`, for both players together.
      ability.ticksUntilReady = rules.abilities.cooldownTicks;
      ability.lastUsed = state.clock;
      if (command.ability === 'warChest') add(resources, rules.abilities.warChest);
      break;
    }
  }
}
