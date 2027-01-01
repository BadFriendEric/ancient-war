import {
  type ChampionStrength,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  giftsOf,
  type PlayerView,
  rootedSteps,
  type Rules,
  TICK_RATE,
} from '../../sim';

type Unit = PlayerView['own']['units'][number];

/** What the road shows about the gifts of a unit, and about those of its enemies. */
export interface Marks {
  /** How many embers burn on it. */
  embers: number;
  /** How far up the stone has grown, from 0 to 3. */
  stone: number;
  gust: boolean;
  slowed: boolean;
  /** Gifts that are not from its own lodge. `left` is how much longer it lasts, in seconds, or `null`. */
  more: { element: ElementType; left: number | null }[];
}

/** From this share of its full strength on, stone stands beside the body too. */
const HALF = 0.5;

/** The element of the gift that someone wears. Beasts have no lodge, so they wear that of their nest. */
export function wornElement({
  type,
  infusion,
  second,
}: Pick<DeepReadonly<Unit>, 'type' | 'infusion' | 'second'>): ElementType | null {
  return type === 'beast' ? second : infusion;
}

export function marksOf(
  unit: DeepReadonly<Unit>,
  /** Whether its picture wears its gift. Not every style has such pictures. */
  worn: boolean,
  /** Of its owner. */
  strength: DeepReadonly<ChampionStrength>,
  rules: DeepReadonly<Rules>,
): Marks {
  const { type, second, lent, embers, stood, gust, slowed } = unit;
  const isRooted = stood > 0 && giftsOf(unit, strength, rules).includes('rooted');
  // Without such a picture, a small sign above units shows it. Beasts have no sign.
  const isSeen = (element: ElementType) =>
    element === wornElement(unit) && (worn || type !== 'beast');
  return {
    embers: embers?.count ?? 0,
    stone: isRooted ? stoneOf(rootedSteps(unit, rules) / rules.tricks.rootedSteps) : 0,
    gust: gust > 0,
    slowed: slowed !== null,
    more: ELEMENTS.flatMap((element): Marks['more'] => {
      // The same gift twice doesn't add up.
      if (isSeen(element)) return [];
      if (element === second) return [{ element, left: null }];
      const left = lent[element];
      return left > 0 ? [{ element, left: left / TICK_RATE }] : [];
    }),
  };
}

/** From nothing over its first stones and half of it to all of it. */
function stoneOf(share: number): number {
  return share >= 1 ? 3 : share >= HALF ? 2 : share > 0 ? 1 : 0;
}
