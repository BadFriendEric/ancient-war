import { heavyStrikeTargets, rallyHealing } from './abilities';
import { combatStats } from './combat';
import type { Command, PlayerId } from './commands';
import type { Ability } from './data/abilities';
import type { Rules } from './data/rules';
import { type BuildingType, buildingStats } from './buildings';
import type { Resource, Resources } from './data/units';
import type { DeepReadonly, Economy, SimState } from './state';
import { type PlayerView, viewFor } from './view';

type ReadonlyRules = DeepReadonly<Rules>;

export function harvesterPrice(bought: number, rules: ReadonlyRules): number {
  return rules.harvesterPrice + bought * rules.harvesterPriceIncrease;
}

/** What selling a building of this type returns. */
export function refund(type: BuildingType, rules: ReadonlyRules): Resources {
  const { food, iron } = buildingStats(type, rules).cost;
  const share = (cost: number) => Math.floor((cost * rules.refundPercent) / 100);
  return { food: share(food), iron: share(iron) };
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

  const { resources, favor, harvesters, harvestersBought, buildings, champion } = own;
  switch (command.type) {
    case 'build': {
      const { cost } = buildingStats(command.building, rules);
      const free = buildings[command.slot] === null;
      return free && resources.food >= cost.food && resources.iron >= cost.iron;
    }
    case 'sell':
      return (buildings[command.slot] ?? null) !== null;
    case 'buyHarvester':
      return resources.food >= harvesterPrice(harvestersBought, rules);
    case 'moveHarvester':
      return harvesters[otherResource(command.to)] > 0;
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
  const { resources, harvesters, buildings, champion } = player;
  switch (command.type) {
    case 'build': {
      const { cost, interval } = buildingStats(command.building, rules);
      resources.food -= cost.food;
      resources.iron -= cost.iron;
      buildings[command.slot] = { type: command.building, ticksUntilDone: interval };
      break;
    }
    case 'sell': {
      const building = buildings[command.slot];
      if (!building) return;
      const returned = refund(building.type, rules);
      resources.food += returned.food;
      resources.iron += returned.iron;
      buildings[command.slot] = null;
      break;
    }
    case 'buyHarvester':
      resources.food -= harvesterPrice(player.harvestersBought, rules);
      player.harvestersBought += 1;
      harvesters[command.resource] += 1;
      break;
    case 'moveHarvester':
      harvesters[otherResource(command.to)] -= 1;
      harvesters[command.to] += 1;
      break;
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
      if (command.ability === 'warChest') {
        resources.food += rules.abilities.warChest.food;
        resources.iron += rules.abilities.warChest.iron;
      }
      break;
    }
  }
}

export function collectIncome({ resources, harvesters }: Economy): void {
  resources.food += harvesters.food;
  resources.iron += harvesters.iron;
}

function otherResource(resource: Resource): Resource {
  return resource === 'food' ? 'iron' : 'food';
}
