import {
  type CombatantType,
  combatStats,
  type DeepReadonly,
  ORDERS,
  roleOf,
  spotTargets,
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
      infusion: ElementType | null;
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
  /** Match time, and the spots that landed right before it. */
  clock: number;
  landed: PlayerView['own']['spots'][number][];
}

type Both<T> = readonly [T, T];

export function snapshot({ own, enemy, clock }: PlayerView): Both<Snapshot> {
  const copy = ({ units, champion, spots }: PlayerView['own'] | PlayerView['enemy']) => ({
    units: units.map((unit) => ({ ...unit })),
    strength: { growth: champion.growth, powers: [...champion.powers] },
    clock,
    landed: spots.filter(({ landsAt }) => landsAt === clock - 1).map((spot) => ({ ...spot })),
  });
  return [copy(own), copy(enemy)];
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
      const targets = targetsOf(old, combatStats(old, strength, rules), enemies);
      attacks.push({ kind: 'attack', player, id, type, targets: targets.map((one) => one.id) });
    }
    for (const { id, type, level, infusion } of known.values()) {
      deaths.push({ kind: 'death', player, id, type, level, infusion });
    }
  }
  return [...spotsLanded(before, after, rules), ...attacks, ...hits, ...deaths];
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
