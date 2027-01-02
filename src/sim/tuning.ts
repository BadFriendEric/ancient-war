import { phaseTicks } from './ascension';
import { buildingStats, isFortified, isLodge } from './buildings';
import { unitStats } from './combat';
import type { ScheduledCommand } from './commands';
import { giantAwakeTicks } from './data/huts';
import { powerTicks } from './forms';
import type { Rules } from './data/rules';
import { type Tunable, TUNABLES } from './data/tunables';
import { isGiant } from './data/units';
import { keepShare } from './gatherers';
import type { DeepReadonly, SimState } from './state';
import { echoed } from './tree';

type ReadonlyRules = DeepReadonly<Rules>;

/** Changed values by path, such as `{ "units.melee.health": 120 }`. */
export type Tuning = Record<string, number>;

function findTunable(path: string): Tunable | undefined {
  return TUNABLES.find((tunable) => tunable.path === path);
}

/** Why a value is not allowed, or `null` if it is. */
export function checkStat(path: string, value: unknown): string | null {
  const tunable = findTunable(path);
  if (tunable === undefined) return 'There is no such value';
  const { min, max, step } = tunable;
  if (typeof value !== 'number' || !Number.isInteger(value)) return 'Must be a whole number';
  if (value < min || value > max) return `Must be from ${min} to ${max}`;
  if ((value - min) % step !== 0) return `Must be ${min} plus a multiple of ${step}`;
  return null;
}

/** The value at a path of `TUNABLES`. */
export function readStat(rules: ReadonlyRules, path: string): number {
  let node: unknown = rules;
  for (const key of path.split('.')) node = (node as Record<string, unknown> | undefined)?.[key];
  if (typeof node !== 'number') throw new Error(`There is no number at ${path}`);
  return node;
}

/** A copy of the rules with these values. Check them with `checkStat` first. */
export function withStats(rules: ReadonlyRules, tuning: Readonly<Tuning>): ReadonlyRules {
  return Object.entries(tuning).reduce(
    (result, [path, value]) => replaceAt(result, path.split('.'), value) as ReadonlyRules,
    rules,
  );
}

function replaceAt(node: unknown, [key, ...rest]: readonly string[], value: number): unknown {
  if (key === undefined) return value;
  if (Array.isArray(node)) {
    return node.map((item: unknown, i) =>
      String(i) === key ? replaceAt(item, rest, value) : item,
    );
  }
  const fields = node as Record<string, unknown>;
  return { ...fields, [key]: replaceAt(fields[key], rest, value) };
}

/** The rules that apply now: those the match started with, plus changes made since. */
export function currentRules({ tuning }: DeepReadonly<SimState>, base: ReadonlyRules) {
  return Object.keys(tuning).length === 0 ? base : withStats(base, tuning);
}

/** Applies this tick's `tune` commands. Those that are not allowed are ignored. */
export function applyTuning(
  state: SimState,
  commands: readonly ScheduledCommand[],
  base: ReadonlyRules,
): void {
  const before = currentRules(state, base);
  let changed = false;
  for (const { player, command } of commands) {
    if (player !== null) continue;
    const { stat, value } = command;
    if (checkStat(stat, value) !== null || findTunable(stat)?.needsRestart) continue;
    state.tuning[stat] = value;
    changed = true;
  }
  if (changed) adjustToRules(state, before, currentRules(state, base));
}

/**
 * Fits what already exists to new rules. Units keep the same share of their health, and timers
 * are never longer than they would be if they started now. Gatherers check their own timers on
 * every tick. Everything else reads the rules when it needs them.
 */
function adjustToRules(state: SimState, before: ReadonlyRules, after: ReadonlyRules): void {
  for (const player of state.players) {
    const { units, buildings, champion, orders, placing } = player;
    for (const unit of units) {
      const { health: oldFull } = unitStats(unit, player, before);
      const { health: full, attackInterval } = unitStats(unit, player, after);
      unit.health = keepShare(unit.health, oldFull, full);
      const { emberTicks, gustTicks } = after.tricks;
      if (unit.embers !== null) {
        unit.embers.ticksLeft = Math.min(unit.embers.ticksLeft, emberTicks);
      }
      unit.gust = Math.min(unit.gust, gustTicks);
      if (unit.landsIn !== null) {
        unit.landsIn = Math.min(unit.landsIn, after.huts.skySling.flightTicks);
      }
      if (unit.swoop !== null && !isGiant(unit.type)) {
        const ticks = after.units[unit.type].swoop?.ticks ?? 0;
        unit.swoop.ticksLeft = Math.min(unit.swoop.ticksLeft, ticks);
      }
      unit.frozen = Math.min(unit.frozen, after.ritual.frostTicks);
      unit.transforming = Math.min(unit.transforming, after.forms.transformTicks);
      unit.ticksUntilPower = Math.min(unit.ticksUntilPower, powerTicks(player.champion, after));
      if (unit.beast !== null) {
        const { breathInterval } = after.huts.beastNest;
        unit.beast.ticksUntilBreath = Math.min(unit.beast.ticksUntilBreath, breathInterval);
      }
      unit.ticksUntilAttack = Math.min(unit.ticksUntilAttack, attackInterval);
    }
    for (const patch of player.burning) {
      patch.ticksLeft = Math.min(patch.ticksLeft, after.forms.magmaGolem.groundTicks);
    }
    if (player.baseEmbers !== null) {
      const { ticksLeft } = player.baseEmbers;
      player.baseEmbers.ticksLeft = Math.min(ticksLeft, after.tricks.emberTicks);
    }
    for (const [slot, building] of buildings.entries()) {
      if (building === null) continue;
      const fortified = isFortified(player, slot);
      const { interval } = buildingStats(building.type, after, fortified);
      building.ticksUntilDone = Math.min(building.ticksUntilDone, interval);
      if (!isLodge(building)) {
        const { thunderhead, sleepingGiant } = after.huts;
        const longest =
          building.type === 'thunderhead' ? thunderhead.crossTicks : giantAwakeTicks(sleepingGiant);
        building.awakeTicks = Math.min(building.awakeTicks, longest);
      }
    }
    const { placeTicks } = after.orders;
    const { cooldownTicks } = echoed(player, after);
    for (const order of orders) {
      order.ticksUntilReady = Math.min(order.ticksUntilReady, placeTicks + cooldownTicks);
    }
    const { rite } = player.ritual;
    if (rite !== null && rite.comesIn !== null) {
      rite.comesIn = Math.min(rite.comesIn, after.ritual.glowTicks);
    }
    if (placing !== null) placing.ticksLeft = Math.min(placing.ticksLeft, placeTicks);
    // Its first arrival has a fixed time instead.
    const arrived = state.clock > (after.ascensions.times[0] ?? 0);
    if (champion.ticksUntilReturn !== null && arrived) {
      champion.ticksUntilReturn = Math.min(champion.ticksUntilReturn, after.champion.returnTicks);
    }
  }
  if (state.choice !== null) {
    const { phase, ticksLeft } = state.choice;
    state.choice.ticksLeft = Math.min(ticksLeft, phaseTicks(phase, after));
  }
}
