import {
  type CombatantType,
  combatStats,
  type DeepReadonly,
  hasBud,
  isLodge,
  LANE_LENGTH,
  ORDERS,
  roleOf,
  spotTargets,
  reachable,
  targetsOf,
} from '../../sim';
import type {
  ChampionStrength,
  ElementType,
  OrderName,
  PlayerId,
  PlayerView,
  Rules,
} from '../../sim';

import { wornElement } from './giftMarks';

/** Something in the battle that deserves an effect. Units are named by their id. */
export type Moment =
  | {
      kind: 'attack';
      player: PlayerId;
      id: number;
      type: CombatantType;
      /** Closest first. Empty for an attack on the castle. */
      targets: number[];
    }
  | { kind: 'hit'; player: PlayerId; id: number; type: CombatantType }
  | {
      kind: 'death';
      player: PlayerId;
      id: number;
      type: CombatantType;
      level: number;
      /** Of the gift that it wears. */
      infusion: ElementType | null;
      /** From a Mirror Pool. */
      copy: boolean;
    }
  | Use;

/** A spot of a Command that landed. */
export interface Use {
  kind: 'use';
  player: PlayerId;
  ability: OrderName;
  /** Where on the road, as progress from the player's own castle. */
  progress: number;
  /** The enemies that were hit, or the own units that are healed. */
  touched: number[];
}

type Unit = PlayerView['own']['units'][number];

/** What one side looked like after a tick. A copy, because the state changes in place. */
export interface Snapshot {
  units: Unit[];
  strength: ChampionStrength;
  baseHealth: number;
  /** Match time, all spots, and those that landed right before it. */
  clock: number;
  spots: PlayerView['own']['spots'][number][];
  landed: PlayerView['own']['spots'][number][];
  /** Of the enemy's, only what you can see. */
  huts: PlayerView['enemy']['huts'][number][];
}

type Both<T> = readonly [T, T];

export function snapshot({ own, enemy, clock }: PlayerView): Both<Snapshot> {
  const longArms = hasBud(own, 'longArms');
  const yours = own.buildings.flatMap((building, slot) => {
    if (building === null || isLodge(building)) return [];
    const { type, infusion, stage, struck, rained } = building;
    return [{ type, slot, infusion, stage, struck, rained, longArms }];
  });
  const copy = (
    { units, champion, spots, baseHealth }: PlayerView['own'] | PlayerView['enemy'],
    huts: PlayerView['enemy']['huts'],
  ): Snapshot => ({
    units: units.map((unit) => ({
      ...unit,
      beast: unit.beast && { ...unit.beast },
      lent: { ...unit.lent },
      embers: unit.embers && { ...unit.embers },
      slowed: unit.slowed && { ...unit.slowed },
    })),
    strength: {
      growth: champion.growth,
      powers: [...champion.powers],
      form: champion.form && { ...champion.form },
    },
    baseHealth,
    clock,
    spots: spots.map((spot) => ({ ...spot })),
    landed: spots.filter(({ landsAt }) => landsAt === clock - 1).map((spot) => ({ ...spot })),
    huts: huts.map((hut) => ({ ...hut, struck: [...hut.struck], rained: [...hut.rained] })),
  });
  return [copy(own, yours), copy(enemy, enemy.huts)];
}

/** What happened in one tick, by comparing it with the one before. Commands come first, deaths last. */
export function battleMoments(
  before: Both<Snapshot>,
  after: Both<Snapshot>,
  rules: DeepReadonly<Rules>,
): Moment[] {
  const attacks: Moment[] = [];
  const hits: Moment[] = [];
  const deaths: Moment[] = [];
  for (const player of [0, 1] as const) {
    const known = new Map(before[player].units.map((unit) => [unit.id, unit]));
    const { strength } = before[player];
    const enemies = before[player === 0 ? 1 : 0].units;

    for (const { id, type, health, ticksUntilAttack } of after[player].units) {
      const old = known.get(id);
      known.delete(id);
      if (old === undefined) continue;
      if (health < old.health) hits.push({ kind: 'hit', player, id, type });
      // The countdown only jumps up when the unit attacks.
      if (ticksUntilAttack <= old.ticksUntilAttack || roleOf(type) === 'healer') continue;
      const targets = targetsOf(old, combatStats(old, strength, rules), reachable(type, enemies));
      attacks.push({ kind: 'attack', player, id, type, targets: targets.map((one) => one.id) });
    }
    for (const unit of known.values()) {
      const { id, type, level, copy } = unit;
      const infusion = wornElement(unit);
      deaths.push({ kind: 'death', player, id, type, level, infusion, copy });
    }
  }
  return [...spotsLanded(before, after, rules), ...attacks, ...hits, ...deaths];
}

/** The attack this unit would do now, or `null` if nothing is within its reach. */
export function attackBy(
  player: PlayerId,
  unit: DeepReadonly<Unit>,
  now: Both<Snapshot>,
  rules: DeepReadonly<Rules>,
): Moment | null {
  const stats = combatStats(unit, now[player].strength, rules);
  const targets = targetsOf(unit, stats, reachable(unit.type, now[player === 0 ? 1 : 0].units));
  if (targets.length === 0 && LANE_LENGTH - unit.progress > stats.range) return null;
  const { id, type } = unit;
  return { kind: 'attack', player, id, type, targets: targets.map((one) => one.id) };
}

function spotsLanded(
  before: Both<Snapshot>,
  after: Both<Snapshot>,
  rules: DeepReadonly<Rules>,
): Use[] {
  // The same moment again, while the match is stopped.
  if (before[0].clock === after[0].clock) return [];
  return ([0, 1] as const).flatMap((player) =>
    after[player].landed.map((spot) => ({
      kind: 'use' as const,
      player,
      ability: ORDERS[spot.element],
      progress: spot.at,
      touched: spotTargets(
        spot,
        before[player].units,
        before[player === 0 ? 1 : 0].units,
        rules,
      ).map(({ id }) => id),
    })),
  );
}
