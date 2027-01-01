import type { PlayerId, PlayerView } from '../sim';

/** Something that built up goes off, and both players should stop and look. */
export type Payoff =
  /** An egg opens. The beast begins at the castle, and `slot` is where its nest stands. */
  | { kind: 'hatch'; player: PlayerId; slot: number | null; size: number }
  /** A beast at this distance from its castle breathes fire. */
  | { kind: 'breath'; player: PlayerId; at: number };

/** What has to be remembered of a tick to notice what happened in the next one. */
export interface PayoffMemory {
  /** How long each beast still waits for its fire, by player and ID. */
  beasts: ReadonlyMap<string, number>;
  /** How far each egg had grown, by player and slot. */
  eggs: ReadonlyMap<string, number>;
}

function eggsOf({ own, enemy }: PlayerView): { player: PlayerId; slot: number; stage: number }[] {
  const yours = own.buildings.flatMap((building, slot) =>
    building?.type === 'beastNest' ? [{ player: 0 as const, slot, stage: building.stage }] : [],
  );
  const theirs = enemy.huts
    .filter(({ type }) => type === 'beastNest')
    .map(({ slot, stage }) => ({ player: 1 as const, slot, stage }));
  return [...yours, ...theirs];
}

function beastsOf({ own, enemy }: PlayerView) {
  const sides: [PlayerId, PlayerView['own']['units']][] = [
    [0, own.units],
    [1, enemy.units],
  ];
  return sides.flatMap(([player, units]) =>
    units.flatMap(({ id, progress, beast }) =>
      beast === null ? [] : [{ player, key: `${player}-${id}`, progress, beast }],
    ),
  );
}

export function rememberPayoffs(view: PlayerView): PayoffMemory {
  return {
    beasts: new Map(beastsOf(view).map(({ key, beast }) => [key, beast.ticksUntilBreath])),
    eggs: new Map(eggsOf(view).map(({ player, slot, stage }) => [`${player}-${slot}`, stage])),
  };
}

/** What went off since the tick before. */
export function payoffs(before: PayoffMemory, view: PlayerView): Payoff[] {
  /** Nests whose egg is a new one. */
  const opened = eggsOf(view).filter(
    ({ player, slot, stage }) => stage < (before.eggs.get(`${player}-${slot}`) ?? 0),
  );
  return beastsOf(view).flatMap(({ player, key, progress, beast }): Payoff[] => {
    const waited = before.beasts.get(key);
    if (waited === undefined) {
      const nest = opened.findIndex((egg) => egg.player === player);
      const [egg] = nest === -1 ? [] : opened.splice(nest, 1);
      return [{ kind: 'hatch', player, slot: egg?.slot ?? null, size: beast.size }];
    }
    return beast.ticksUntilBreath > waited ? [{ kind: 'breath', player, at: progress }] : [];
  });
}
