import { resolveAbilities } from './abilities';
import { advanceChoice, startChoice } from './choice';
import { fight, march, unitStats } from './combat';
import type { ScheduledCommand } from './commands';
import { buildingStats } from './buildings';
import { DEFAULT_RULES, type Rules } from './data/rules';
import type { CombatantType } from './data/units';
import { applyCommand } from './economy';
import { collectIncome, gainExperience, advanceGatherers, healUnits } from './gatherers';
import type { DeepReadonly, MatchResult, PlayerState, SimState } from './state';
import { applyTuning, currentRules } from './tuning';

/**
 * Advances the state by exactly one tick, in place. Commands apply in array order.
 * Commands that are not possible, such as unaffordable ones, are ignored.
 * Changes to the rules apply first, so that the order of commands never favours a player.
 * While players choose an ability, only their choices apply and nothing else moves.
 * Does nothing once the match has a result.
 */
export function step(
  state: SimState,
  commands: readonly ScheduledCommand[],
  startRules: DeepReadonly<Rules> = DEFAULT_RULES,
): void {
  if (state.result !== null) return;

  for (const { tick } of commands) {
    if (tick !== state.tick) {
      throw new Error(`Command for tick ${tick} applied at tick ${state.tick}`);
    }
  }
  applyTuning(state, commands, startRules);
  const rules = currentRules(state, startRules);
  for (const { player, command } of commands) {
    if (player !== null) applyCommand(state, player, command, rules);
  }
  state.tick += 1;
  if (state.choice !== null) {
    advanceChoice(state, rules);
    return;
  }

  for (const player of state.players) advanceGatherers(player, rules);
  if ((state.clock + 1) % rules.gatherInterval === 0) {
    for (const player of state.players) collectIncome(player, rules);
  }
  if ((state.clock + 1) % rules.gatherers.experienceInterval === 0) {
    for (const player of state.players) gainExperience(player, rules);
  }
  if ((state.clock + 1) % rules.favor.trickleInterval === 0) {
    for (const player of state.players) player.favor += 1;
  }
  for (const player of state.players) {
    runBuildings(player, rules);
    returnChampion(player, rules);
  }
  for (const player of state.players) healUnits(player, state.clock + 1, rules);
  resolveAbilities(state, rules);
  fight(state.players, rules);
  march(state.players, rules);
  state.players.forEach(coolDownAbilities);
  state.clock += 1;
  state.result = findResult(state, rules);
  if (state.result === null) startChoice(state, rules);
}

function runBuildings(player: PlayerState, rules: DeepReadonly<Rules>): void {
  for (const building of player.buildings) {
    if (building === null) continue;
    // Checked before counting down, so the first result takes one full interval.
    if (building.ticksUntilDone === 0) {
      if (building.type === 'shrine') player.favor += 1;
      else spawnUnit(player, building.type, rules);
      building.ticksUntilDone = buildingStats(building.type, player, rules).interval;
    }
    building.ticksUntilDone -= 1;
  }
}

function spawnUnit(player: PlayerState, type: CombatantType, rules: DeepReadonly<Rules>): void {
  const { health } = unitStats(type, player, rules);
  player.units.push({ id: player.nextUnitId, type, health, progress: 0, ticksUntilAttack: 0 });
  player.nextUnitId += 1;
}

function returnChampion(player: PlayerState, rules: DeepReadonly<Rules>): void {
  const { champion } = player;
  if (champion.ticksUntilReturn === null) return;
  if (champion.ticksUntilReturn > 0) {
    champion.ticksUntilReturn -= 1;
    return;
  }
  champion.ticksUntilReturn = null;
  spawnUnit(player, 'champion', rules);
}

function coolDownAbilities({ champion }: PlayerState): void {
  for (const ability of champion.abilities) {
    if (ability.ticksUntilReady > 0) ability.ticksUntilReady -= 1;
  }
}

function findResult({ clock, players }: SimState, rules: DeepReadonly<Rules>): MatchResult | null {
  const [a, b] = players;
  const baseFell = a.baseHealth <= 0 || b.baseHealth <= 0;
  if (!baseFell && clock < rules.matchTicks) return null;

  const winner = a.baseHealth === b.baseHealth ? null : a.baseHealth > b.baseHealth ? 0 : 1;
  return { winner, reason: baseFell ? 'base' : 'time' };
}
