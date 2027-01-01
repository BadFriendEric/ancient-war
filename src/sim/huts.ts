import { buildingStats, isFortified, isLodge } from './buildings';
import { reduceByToughness, removeDead } from './combat';
import { LANE_LENGTH, TICK_RATE } from './constants';
import { PLOT_PLACES } from './data/plots';
import type { Rules } from './data/rules';
import { isGiant } from './data/units';
import { giantBlows, HUT_BEHAVIOUR, type HutTurn } from './hutRules';
import { CLOUD, cloudStage, eggStage, type HutType } from './data/huts';
import { spawnUnit } from './spawn';
import { frontOf } from './swoop';
import { hasBud, type Owner } from './tree';
import { addEmbers, pushBack, slowDown } from './tricks';
import type { DeepReadonly, Hut, PlayerState, SimState, Unit } from './state';

type ReadonlyRules = DeepReadonly<Rules>;

/**
 * Whether a defence works now. On your own half, it always does. Across the river, one of your
 * units has to be further forward.
 */
export function isHeld(slot: number, own: readonly DeepReadonly<Unit>[]): boolean {
  const at = PLOT_PLACES[slot] ?? 0;
  return 2 * at <= LANE_LENGTH || frontOf(own) > at;
}

/** What everyone can see of a hut now. */
function stageOf(hut: DeepReadonly<Hut>, interval: number, rules: ReadonlyRules): number {
  if (hut.type === 'beastNest') {
    return eggStage(hut.ticksUntilDone, interval, rules.huts.beastNest.grownPercents);
  }
  if (hut.type === 'thunderhead') {
    if (hut.awakeTicks > 0) return CLOUD.crossing;
    return cloudStage(hut.ticksUntilDone, interval, rules.huts.thunderhead.readyPercent);
  }
  return hut.awakeTicks > 0 ? 1 + giantBlows(hut.awakeTicks, rules) : 0;
}

/** Whether its owner can let a hut act now, instead of waiting until it does by itself. */
export function canUnleash(
  hut: DeepReadonly<Hut>,
  slot: number,
  owner: Owner & { readonly units: readonly DeepReadonly<Unit>[] },
  enemies: readonly DeepReadonly<Unit>[],
  rules: ReadonlyRules,
): boolean {
  const { isReady } = HUT_BEHAVIOUR[hut.type];
  const reach = hutReach(hut.type, hasBud(owner, 'longArms'), rules);
  if (hut.unleashed || isReady === undefined) return false;
  return isReady(hut, foesNear(reach, slot, owner.units, enemies), enemies);
}

/** One tick of every hut of both players. */
export function runHuts(
  { players, clock }: DeepReadonly<Pick<SimState, 'clock'>> & Pick<SimState, 'players'>,
  rules: ReadonlyRules,
): void {
  const [a, b] = players;
  const isSecond = (clock + 1) % TICK_RATE === 0;
  const turns = [...turnsOf(a, b, isSecond, rules), ...turnsOf(b, a, isSecond, rules)];
  if (turns.length === 0) return;

  const arrivals: (() => void)[] = [];
  const pushes = new Map<Unit, number>();
  const embers: { unit: Unit; count: number }[] = [];
  const slows: Parameters<typeof slowDown>[] = [];
  const blows: { hut: Hut; unit: Unit; damage: number; enemy: PlayerState }[] = [];
  for (const { turn, enemy } of turns) {
    const { hut } = turn;
    turn.hurt = (unit, damage) => blows.push({ hut, unit, damage, enemy });
    turn.send = (unit, arrival) =>
      arrivals.push(() => {
        spawnUnit(turn.owner, unit, rules, arrival);
      });
    turn.push = (unit, distance) => {
      if (!isGiant(unit.type)) pushes.set(unit, (pushes.get(unit) ?? 0) + distance);
    };
    turn.enkindle = (unit, count) => embers.push({ unit, count });
    turn.slow = (...slow) => slows.push(slow);
    const { act, everySecond, whileAwake } = HUT_BEHAVIOUR[hut.type];
    const fortified = isFortified(turn.owner, turn.slot);
    const { interval } = buildingStats(hut.type, rules, fortified);
    if (isSecond) everySecond?.(turn);
    if (hut.awakeTicks > 0) {
      hut.awakeTicks -= 1;
      whileAwake?.(turn);
    }
    const acted = (hut.unleashed || hut.ticksUntilDone === 0) && (act?.(turn) ?? false);
    if (acted !== false) {
      // One less, because this tick already counts.
      hut.ticksUntilDone = Math.max(0, (acted === true ? interval : acted) - 1);
    } else if (hut.ticksUntilDone > 0) hut.ticksUntilDone -= 1;
    hut.unleashed = false;
    hut.stage = stageOf(hut, interval, rules);
  }

  for (const arrive of arrivals) arrive();
  const damages = blows.map(({ unit, damage, enemy }) =>
    reduceByToughness(damage, unit, enemy, rules),
  );
  blows.forEach(({ hut, unit }, i) => {
    const damage = damages[i] ?? 0;
    // No more than was left to take.
    hut.done += Math.max(0, Math.min(damage, unit.health));
    unit.health -= damage;
  });
  for (const { unit, count } of embers) {
    unit.embers = addEmbers(unit.embers, { count, heat: 100 }, rules);
  }
  for (const slow of slows) slowDown(...slow);
  // Only now, because a unit's position decides who protects it.
  for (const [unit, distance] of pushes) pushBack(unit, distance);
  if (blows.length > 0) removeDead([a, b], rules);
}

function turnsOf(
  owner: PlayerState,
  enemy: PlayerState,
  isSecond: boolean,
  rules: ReadonlyRules,
): { turn: HutTurn; enemy: PlayerState }[] {
  return owner.buildings.flatMap((hut, slot) => {
    if (hut === null || isLodge(hut)) return [];
    const { fortify } = rules.huts[hut.type];
    // Looking around takes time, and most huts have nothing to do on most ticks.
    const { act, everySecond } = HUT_BEHAVIOUR[hut.type];
    const acts = isSecond ? (everySecond ?? act) : act;
    const looks =
      hut.awakeTicks > 0 ||
      (acts !== undefined && (isSecond || hut.unleashed || hut.ticksUntilDone === 0));
    const helped = fortify === 'power' && isFortified(owner, slot);
    const reach = hutReach(hut.type, hasBud(owner, 'longArms'), rules);
    const turn: HutTurn = {
      hut,
      slot,
      at: PLOT_PLACES[slot] ?? 0,
      owner,
      enemy,
      near: looks ? foesNear(reach, slot, owner.units, enemy.units) : [],
      friends: looks ? friendsNear(reach, slot, owner.units) : [],
      allies: looks ? alliesNear(reach, slot, owner.units) : [],
      power: 100 + (helped ? rules.fortifyPercent : 0),
      rules,
      hurt: () => undefined,
      send: () => undefined,
      push: () => undefined,
      enkindle: () => undefined,
      slow: () => undefined,
    };
    return [{ turn, enemy }];
  });
}

/** How far a defence reaches both ways, or `null` for huts that don't work on the road. */
export function hutReach(type: HutType, longArms: boolean, rules: ReadonlyRules): number | null {
  const { reach } = rules.huts[type];
  const more = longArms ? rules.tree.longArmsPercent : 0;
  return reach === null ? null : Math.floor((reach * (100 + more)) / 100);
}

/** Enemies that a defence reaches now, closest to it first. The screen uses this too. */
export function foesNear<U extends DeepReadonly<Unit>>(
  /** From `hutReach`. */
  reach: number | null,
  slot: number,
  own: readonly DeepReadonly<Unit>[],
  enemies: readonly U[],
): U[] {
  if (reach === null || !isHeld(slot, own)) return [];
  const at = PLOT_PLACES[slot] ?? 0;
  const away = ({ progress }: U) => Math.abs(LANE_LENGTH - progress - at);
  return enemies.filter((unit) => away(unit) <= reach).sort((x, y) => away(x) - away(y));
}

/** Everyone of its owner that a defence reaches now. */
function alliesNear<U extends DeepReadonly<Unit>>(
  reach: number | null,
  slot: number,
  own: readonly U[],
): U[] {
  if (reach === null || !isHeld(slot, own)) return [];
  const at = PLOT_PLACES[slot] ?? 0;
  return own.filter(({ progress }) => Math.abs(progress - at) <= reach);
}

/** The same, but no champion or beast. */
export function friendsNear<U extends DeepReadonly<Unit>>(
  reach: number | null,
  slot: number,
  own: readonly U[],
): U[] {
  return alliesNear(reach, slot, own).filter(({ type }) => !isGiant(type));
}
