import {
  type DeepReadonly,
  FRUIT_IDS,
  type FruitId,
  hasBud,
  type PlayerId,
  type PlayerView,
} from '../sim';
import { ownersOf } from './budMoments';

/** Something a great bud or a fruit did on one tick. */
export type GreatMoment =
  /** Units of the other player fell here, as progress from its castle, and hurry this one's lodges. */
  | { kind: 'hurries'; player: PlayerId; fallen: number[] }
  /** Lightning struck units of the other player here. */
  | { kind: 'strikes'; player: PlayerId; struck: number[] }
  /** The tide brought back a unit. */
  | { kind: 'rises'; player: PlayerId; at: number }
  /** A giant left its lodge. */
  | { kind: 'towers'; player: PlayerId; at: number }
  /** A spot of a Command came down, with an echo. */
  | { kind: 'echoes'; player: PlayerId; at: number }
  | { kind: 'uses'; player: PlayerId; bud: FruitId }
  /** A fruit of yours can be used now. */
  | { kind: 'ripens'; bud: FruitId };

/** What has to be remembered of a tick to notice what the next one changes. */
export interface GreatMemory {
  /** Where everyone was, by ID. Yours first. */
  units: readonly ReadonlyMap<number, number>[];
  atWork: readonly DeepReadonly<Record<FruitId, number>>[];
  lightning: readonly (number | null)[];
  ripe: readonly FruitId[];
  spots: readonly ReadonlySet<string>[];
}

const spotKey = ({ at, landsAt }: { at: number; landsAt: number }) => `${at} ${landsAt}`;
const ripeOf = ({ own }: PlayerView) =>
  own.tree.fruit.filter(({ ripensIn }) => ripensIn === 0).map(({ bud }) => bud);

/** The part of a view that both players have in common, yours first. */
function sidesOf({ own, enemy }: PlayerView) {
  const { atWork, lightning } = own.tree;
  return [{ units: own.units, spots: own.spots, atWork, lightning }, enemy] as const;
}

export function rememberGreat(view: PlayerView): GreatMemory {
  const sides = sidesOf(view);
  return {
    units: sides.map(({ units }) => new Map(units.map(({ id, progress }) => [id, progress]))),
    atWork: sides.map(({ atWork }) => ({ ...atWork })),
    lightning: sides.map(({ lightning }) => lightning?.clock ?? null),
    ripe: ripeOf(view),
    spots: sides.map(
      ({ spots }) =>
        new Set(spots.filter(({ landsAt }) => landsAt > view.clock).map((spot) => spotKey(spot))),
    ),
  };
}

export function greatMoments(before: GreatMemory, view: PlayerView): GreatMoment[] {
  const sides = sidesOf(view);
  const owners = ownersOf(view);
  const moments = ([0, 1] as const).flatMap((player): GreatMoment[] => {
    const { units, atWork, lightning, spots } = sides[player];
    const other = player === 0 ? 1 : 0;
    const foes = before.units[other] ?? new Map<number, number>();
    const alive = new Map(sides[other].units.map(({ id, progress }) => [id, progress]));
    const found: GreatMoment[] = [];

    const fallen = [...foes].filter(([id]) => !alive.has(id)).map(([, at]) => at);
    if (fallen.length > 0 && hasBud(owners[player], 'bloodlust'))
      found.push({ kind: 'hurries', player, fallen });

    if (lightning !== null && lightning.clock !== before.lightning[player]) {
      // Whoever fell from it is only known from before.
      const struck = lightning.struck.flatMap((id) => alive.get(id) ?? foes.get(id) ?? []);
      if (struck.length > 0) found.push({ kind: 'strikes', player, struck });
    }

    for (const { id, risen, mountain, progress: at } of units) {
      if (before.units[player]?.has(id)) continue;
      if (risen) found.push({ kind: 'rises', player, at });
      else if (mountain) found.push({ kind: 'towers', player, at });
    }

    if (hasBud(owners[player], 'echo')) {
      const waiting = new Set(
        spots.filter(({ landsAt }) => landsAt > view.clock).map((spot) => spotKey(spot)),
      );
      for (const key of before.spots[player] ?? []) {
        if (!waiting.has(key))
          found.push({ kind: 'echoes', player, at: Number(key.split(' ')[0]) });
      }
    }

    // The time left only ever grows when a fruit is used.
    const used = FRUIT_IDS.filter((bud) => atWork[bud] > (before.atWork[player]?.[bud] ?? 0));
    return [...found, ...used.map((bud): GreatMoment => ({ kind: 'uses', player, bud }))];
  });
  const ripe = ripeOf(view).filter((bud) => !before.ripe.includes(bud));
  return [...moments, ...ripe.map((bud): GreatMoment => ({ kind: 'ripens', bud }))];
}
