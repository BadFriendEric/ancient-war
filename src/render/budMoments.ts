import {
  type BudId,
  BUD_IDS,
  type DeepReadonly,
  ELEMENTS,
  type Elements,
  type ElementType,
  frenzyOf,
  hasBud,
  isCalmBlooded,
  isFollower,
  type PlayerId,
  type PlayerView,
  type Rules,
  type Tree,
  unitStats,
} from '../sim';

type Unit = PlayerView['own']['units'][number];

/** What the screen knows of a player. Of the enemy's buds, only those that show on the road. */
export interface Side {
  tree: DeepReadonly<Tree>;
  champion: PlayerView['enemy']['champion'];
  units: readonly Unit[];
}

export function ownersOf({ own, enemy }: PlayerView): [Side, Side] {
  const { units, champion, budsAtWork } = enemy;
  return [own, { units, champion, tree: { grown: budsAtWork, ticksUntilReady: 0 } }];
}

/** How much of the most that Frenzy can do it does for a unit now, from 0 to 1. */
export function heatOf(unit: Unit, side: Side, rules: DeepReadonly<Rules>): number {
  return frenzyOf(unit, side, rules) / Math.max(1, rules.tree.frenzyMostPercent);
}

/** Something a bud did on one tick. */
export type BudMoment =
  | { kind: 'opens'; bud: BudId }
  /** A bough of the enemy's tree grew. */
  | { kind: 'enemyGrows'; element: ElementType }
  /** A unit of the other player fell here, as progress from its own castle, and pays this one. */
  | { kind: 'spoils'; player: PlayerId; at: number }
  | { kind: 'heals'; player: PlayerId; id: number; at: number; amount: number }
  /** A unit with Thick Hides was hit. */
  | { kind: 'hit'; player: PlayerId; id: number };

/** What has to be remembered of a tick to notice what the next one changes. */
export interface BudMemory {
  open: readonly BudId[];
  boughs: DeepReadonly<Elements>;
  units: readonly ReadonlyMap<number, { at: number; health: number }>[];
}

export function rememberBuds(view: PlayerView): BudMemory {
  return {
    open: BUD_IDS.filter((id) => hasBud(view.own, id)),
    boughs: { ...view.enemy.boughs },
    units: [view.own, view.enemy].map(
      ({ units }) =>
        new Map(units.map(({ id, progress, health }) => [id, { at: progress, health }])),
    ),
  };
}

export function budMoments(
  before: BudMemory,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): BudMoment[] {
  const opened = BUD_IDS.filter((id) => hasBud(view.own, id) && !before.open.includes(id));
  const grew = ELEMENTS.filter((element) => view.enemy.boughs[element] > before.boughs[element]);
  const sides = ownersOf(view);
  const onRoad = ([0, 1] as const).flatMap((player): BudMoment[] => {
    const side = sides[player];
    const other = player === 0 ? 1 : 0;
    const alive = new Set(sides[other].units.map(({ id }) => id));
    const fallen = [...(before.units[other] ?? [])].filter(([id]) => !alive.has(id));
    const spoils = hasBud(side, 'spoils')
      ? fallen.map(([, { at }]): BudMoment => ({ kind: 'spoils', player, at }))
      : [];
    const changed = side.units.flatMap((unit): BudMoment[] => {
      const { id, health, progress: at } = unit;
      const gained = health - (before.units[player]?.get(id)?.health ?? health);
      if (gained < 0 && hasBud(side, 'thickHides') && isFollower(unit)) {
        return [{ kind: 'hit', player, id }];
      }
      if (gained <= 0 || !isCalmBlooded(unit, side)) return [];
      // A Healing Pool or Wellspring can add to it, and has its own signs.
      const { health: full } = unitStats(unit, side, rules);
      const amount = Math.min(gained, Math.ceil((full * rules.tree.calmBloodPercent) / 100));
      return [{ kind: 'heals', player, id, at, amount }];
    });
    return [...spoils, ...changed];
  });
  return [
    ...opened.map((bud): BudMoment => ({ kind: 'opens', bud })),
    ...grew.map((element): BudMoment => ({ kind: 'enemyGrows', element })),
    ...onRoad,
  ];
}
