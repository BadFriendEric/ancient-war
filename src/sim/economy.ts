import { combatStats } from './combat';
import type { Command } from './commands';
import type { Rules } from './data/rules';
import type { Resource, Resources, UnitType } from './data/units';
import type { DeepReadonly, Economy, PlayerState } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

export function harvesterPrice(bought: number, rules: ReadonlyRules): number {
  return rules.harvesterPrice + bought * rules.harvesterPriceIncrease;
}

/** What selling a building of this type returns. */
export function refund(unit: UnitType, rules: ReadonlyRules): Resources {
  const { food, iron } = rules.units[unit].buildingCost;
  const share = (cost: number) => Math.floor((cost * rules.refundPercent) / 100);
  return { food: share(food), iron: share(iron) };
}

/** Whether a command would do anything right now. The simulation, screen and AI all use this. */
export function canApply(
  economy: DeepReadonly<Economy>,
  command: Command,
  rules: ReadonlyRules,
): boolean {
  const { resources, harvesters, harvestersBought, buildings } = economy;
  switch (command.type) {
    case 'build': {
      const cost = rules.units[command.unit].buildingCost;
      return buildings.includes(null) && resources.food >= cost.food && resources.iron >= cost.iron;
    }
    case 'sell':
      return (buildings[command.slot] ?? null) !== null;
    case 'buyHarvester':
      return resources.food >= harvesterPrice(harvestersBought, rules);
    case 'moveHarvester':
      return harvesters[otherResource(command.to)] > 0;
    case 'upgradeChampion': {
      // No cost means the path is already at its last level.
      const cost = rules.champion.upgradeCosts[economy.champion.levels[command.path]];
      return cost !== undefined && resources.food >= cost.food && resources.iron >= cost.iron;
    }
  }
}

/** Carries out a command, or does nothing if it is not possible. */
export function applyCommand(player: PlayerState, command: Command, rules: ReadonlyRules): void {
  if (!canApply(player, command, rules)) return;

  const { resources, harvesters, buildings, champion } = player;
  switch (command.type) {
    case 'build': {
      const { buildingCost, spawnInterval } = rules.units[command.unit];
      resources.food -= buildingCost.food;
      resources.iron -= buildingCost.iron;
      buildings[buildings.indexOf(null)] = { unit: command.unit, ticksUntilSpawn: spawnInterval };
      break;
    }
    case 'sell': {
      const building = buildings[command.slot];
      if (!building) return;
      const returned = refund(building.unit, rules);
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
      if (!cost) return;
      resources.food -= cost.food;
      resources.iron -= cost.iron;
      const healthBefore = combatStats('champion', champion.levels, rules).health;
      champion.levels[command.path] += 1;
      const healthAfter = combatStats('champion', champion.levels, rules).health;
      const onLane = player.units.find((unit) => unit.type === 'champion');
      if (onLane) onLane.health += healthAfter - healthBefore;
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
