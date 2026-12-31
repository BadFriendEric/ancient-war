import { advanceChoice, startAscension } from './ascension';
import { burnUnits, fight, march, type UnitKind, unitStats } from './combat';
import type { ScheduledCommand } from './commands';
import { buildingStats, isFortified } from './buildings';
import { DEFAULT_RULES, type Rules } from './data/rules';
import { applyCommand } from './economy';
import { collectIncome, gainExperience, advanceGatherers, healUnits } from './gatherers';
import { healAtSprings, resolveOrders } from './orders';
import { isDevoted } from './powers';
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
  for (const player of state.players) {
    runBuildings(player, rules);
    returnChampion(player, rules);
  }
  for (const player of state.players) {
    healUnits(player, state.clock + 1, rules);
    healAtSprings(player, state.clock + 1, rules);
  }
  resolveOrders(state, rules);
  burnUnits(state, rules);
  fight(state, rules);
  march(state.players, rules);
  state.players.forEach(coolDownOrders);
  state.clock += 1;
  state.result = findResult(state, rules);
  if (state.result === null) startAscension(state, rules);
}

function runBuildings(player: PlayerState, rules: DeepReadonly<Rules>): void {
  for (const [slot, building] of player.buildings.entries()) {
    if (building === null) continue;
    // Checked before counting down, so the first unit takes one full interval.
    if (building.ticksUntilDone === 0) {
      spawnUnit(player, building, rules);
      if (isDevoted(player.champion, 'twinBirth', rules.units[building.type].element)) {
        building.sent += 1;
        if (building.sent % rules.devotions.twinEvery === 0) spawnUnit(player, building, rules);
      }
      const fortified = isFortified(player, slot);
      building.ticksUntilDone = buildingStats(building.type, player, rules, fortified).interval;
    }
    building.ticksUntilDone -= 1;
  }
}

function spawnUnit(
  player: PlayerState,
  { type, level, infusion }: UnitKind,
  rules: DeepReadonly<Rules>,
): void {
  const { health } = unitStats({ type, level, infusion }, player, rules);
  const id = player.nextUnitId;
  player.units.push({
    id,
    type,
    level,
    infusion,
    health,
    progress: 0,
    ticksUntilAttack: 0,
    attacks: 0,
    burning: null,
  });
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
