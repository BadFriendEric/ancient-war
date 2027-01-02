import { advanceChoice, startAscension } from './ascension';
import { breatheFire } from './beasts';
import { burnUnits, fight, march } from './combat';
import type { ScheduledCommand } from './commands';
import { buildingStats, isFortified, isLodge } from './buildings';
import { DEFAULT_RULES, type Rules } from './data/rules';
import { applyCommand } from './economy';
import { collectIncome, gainExperience, advanceGatherers, healUnits } from './gatherers';
import { runForms } from './forms';
import { runFruit } from './fruit';
import { healAtGroves, leaveRoad, runCircles } from './ritual';
import { runHuts } from './huts';
import { landUnits } from './landings';
import { mendFriends } from './mend';
import { healAtSprings, resolveOrders } from './orders';
import { isDevoted } from './powers';
import { entrance, spawnUnit } from './spawn';
import type { DeepReadonly, MatchResult, PlayerState, SimState } from './state';
import { applyTuning, currentRules } from './tuning';

/**
 * Advances the state by exactly one tick, in place. Commands apply in array order.
 * Commands that are not possible, such as unaffordable ones, are ignored.
 * Changes to the rules apply first, so that the order of commands never favours a player.
 * During an Ascension, only their choices apply and nothing else moves.
 * During the countdown, players only send their first gatherers.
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
  if (state.countdown > 0) {
    state.countdown -= 1;
    return;
  }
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
  runFruit(state, rules);
  for (const player of state.players) {
    runLodges(player, rules);
    returnChampion(player, rules);
  }
  for (const player of state.players) {
    healUnits(player, state.clock + 1, rules);
    healAtSprings(player, state.clock + 1, rules);
    healAtGroves(player, state.clock + 1, rules);
    leaveRoad(player);
  }
  runHuts(state, rules);
  landUnits(state, rules);
  resolveOrders(state, rules);
  runCircles(state, rules);
  runForms(state, rules);
  breatheFire(state, rules);
  burnUnits(state, rules);
  for (const player of state.players) mendFriends(player, rules);
  fight(state, rules);
  march(state.players, rules);
  state.players.forEach(coolDownOrders);
  state.clock += 1;
  state.result = findResult(state, rules);
  if (state.result === null) startAscension(state, rules);
}

function runLodges(player: PlayerState, rules: DeepReadonly<Rules>): void {
  const pace = player.tree.atWork.burningDrums > 0 ? rules.tree.drumsPace : 1;
  for (const [slot, building] of player.buildings.entries()) {
    if (building === null || !isLodge(building)) continue;
    // Checked before counting down, so the first unit takes one full interval.
    if (building.ticksUntilDone === 0) {
      const sendOut = () => {
        // Before anyone comes out, so that a pack stays together.
        const arrival = entrance(player);
        const { pack } = rules.units[building.type];
        for (let i = 0; i < pack; i++) spawnUnit(player, building, rules, arrival);
      };
      sendOut();
      if (isDevoted(player.champion, 'twinBirth', rules.units[building.type].element)) {
        building.sent += 1;
        if (building.sent % rules.devotions.twinEvery === 0) sendOut();
      }
      const fortified = isFortified(player, slot);
      building.ticksUntilDone = buildingStats(building.type, rules, fortified).interval;
    }
    building.ticksUntilDone = Math.max(0, building.ticksUntilDone - pace);
  }
}

function returnChampion(player: PlayerState, rules: DeepReadonly<Rules>): void {
  const { champion } = player;
  if (champion.ticksUntilReturn === null) return;
  if (champion.ticksUntilReturn > 0) {
    champion.ticksUntilReturn -= 1;
    return;
  }
  champion.ticksUntilReturn = null;
  spawnUnit(player, { type: 'champion', level: 1, infusion: null }, rules);
}

function coolDownOrders({ orders }: PlayerState): void {
  for (const order of orders) {
    if (order.ticksUntilReady > 0) order.ticksUntilReady -= 1;
  }
}

function findResult({ clock, players }: SimState, rules: DeepReadonly<Rules>): MatchResult | null {
  const [a, b] = players;
  const baseFell = a.baseHealth <= 0 || b.baseHealth <= 0;
  if (!baseFell && clock < rules.matchTicks) return null;

  const winner = a.baseHealth === b.baseHealth ? null : a.baseHealth > b.baseHealth ? 0 : 1;
  return { winner, reason: baseFell ? 'base' : 'time' };
}
