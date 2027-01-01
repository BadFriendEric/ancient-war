import {
  type DeepReadonly,
  type ElementType,
  hasBud,
  hutReach,
  type HutType,
  isHeld,
  isLodge,
  LANE_LENGTH,
  PLOT_PLACES,
  type PlayerId,
  type PlayerView,
  type Rules,
  TICK_RATE,
} from '../../sim';

/** What an infused building just did, where the units themselves don't show it. */
export type InfusionMoment =
  /** Wind blows along its stretch of road, away from its owner's castle. */
  | { kind: 'gust'; player: PlayerId; at: number; reach: number }
  /** A blow of a Sleeping Giant with another element in it. */
  | { kind: 'blow'; player: PlayerId; at: number; element: ElementType }
  /** Someone of this player was healed, by a fire or a blow, or by the rain of a cloud. */
  | { kind: 'heal' | 'rain'; player: PlayerId; at: number };

/** What has to be remembered of a tick to notice what happened in the next one. */
export interface InfusionMemory {
  clock: number;
  /** By player and ID. */
  units: ReadonlyMap<string, { progress: number; health: number }>;
  /** By player, slot and type. */
  huts: ReadonlyMap<string, { stage: number; rained: ReadonlySet<number> }>;
}

interface Seen {
  player: PlayerId;
  type: HutType;
  slot: number;
  infusion: ElementType | null;
  stage: number;
  rained: readonly number[];
  longArms: boolean;
}

function hutsOf({ own, enemy }: PlayerView): Seen[] {
  const longArms = hasBud(own, 'longArms');
  const yours = own.buildings.flatMap((building, slot): Seen[] =>
    building === null || isLodge(building) ? [] : [{ ...building, player: 0, slot, longArms }],
  );
  return [...yours, ...enemy.huts.map((hut) => ({ ...hut, player: 1 as const }))];
}

const keyOf = ({ player, slot, type }: Seen): string => `${player}-${slot}-${type}`;

export function rememberInfusions(view: PlayerView): InfusionMemory {
  const sides = [view.own, view.enemy] as const;
  return {
    clock: view.clock,
    units: new Map(
      sides.flatMap(({ units }, player) =>
        units.map(({ id, progress, health }) => [`${player}-${id}`, { progress, health }] as const),
      ),
    ),
    huts: new Map(
      hutsOf(view).map((hut) => [keyOf(hut), { stage: hut.stage, rained: new Set(hut.rained) }]),
    ),
  };
}

/** What infused buildings did since the tick before. */
export function infusionMoments(
  before: InfusionMemory,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): InfusionMoment[] {
  // Match time stands still during an Ascension.
  if (before.clock === view.clock) return [];
  return hutsOf(view).flatMap((hut): InfusionMoment[] => {
    const { type, player, slot, infusion, stage } = hut;
    const known = before.huts.get(keyOf(hut));
    if (infusion === null || known === undefined) return [];
    const at = PLOT_PLACES[slot] ?? 0;
    const [side, other] = player === 0 ? [view.own, view.enemy] : [view.enemy, view.own];
    const reach = hutReach(type, hut.longArms, rules) ?? 0;
    const healed = () =>
      side.units.flatMap(({ id, progress, health }): InfusionMoment[] =>
        isHeld(slot, side.units) &&
        Math.abs(progress - at) <= reach &&
        health > (before.units.get(`${player}-${id}`)?.health ?? Infinity)
          ? [{ kind: 'heal', player, at: progress }]
          : [],
      );

    if (type === 'watchfire') {
      if (infusion === 'water') return view.clock % TICK_RATE === 0 ? healed() : [];
      // Its push moves everyone the same way, so one of them is enough to notice it.
      const { gustPush } = rules.huts.watchfire;
      const isThrown = other.units.some(({ id, progress }) => {
        const was = before.units.get(`${player === 0 ? 1 : 0}-${id}`)?.progress ?? 0;
        return (
          Math.abs(LANE_LENGTH - was - at) <= reach && was - progress >= Math.min(was, gustPush / 2)
        );
      });
      const blew = infusion === 'air' && gustPush > 0 && isThrown;
      return blew ? [{ kind: 'gust', player, at, reach }] : [];
    }
    if (type === 'sleepingGiant') {
      if (stage <= Math.max(1, known.stage)) return [];
      const blow = { kind: 'blow', player, at, element: infusion } as const;
      if (infusion === 'air') return [blow, { kind: 'gust', player, at, reach }];
      return infusion === 'water' ? [blow, ...healed()] : [blow];
    }
    if (type !== 'thunderhead') return [];
    return side.units.flatMap(({ id, progress }): InfusionMoment[] =>
      hut.rained.includes(id) && !known.rained.has(id)
        ? [{ kind: 'rain', player, at: progress }]
        : [],
    );
  });
}
