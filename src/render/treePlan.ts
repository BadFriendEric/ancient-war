import type { ElementType } from '../sim';

// Where everything on the Spirit Tree is, in units of its drawing around its foot. Up is negative.
// Your tree has 0.34 game pixels for each unit: see `TREE_SCALE`.

/** One of the 16 buds. Each element has a small and a great one for the army and for the village. */
export interface Bud {
  element: ElementType;
  twig: 'army' | 'village';
  great: boolean;
}

/** How many buds are open on each bough, from 0 to 3. */
export type Grown = Readonly<Record<ElementType, number>>;
/**
 * How high a bough with this many open buds is, from 0 to 4. One with both small buds and a great one is
 * finished, and shows all of its leaves.
 */
export const heightOf = (buds: number): number => (buds >= 3 ? 4 : Math.max(0, Math.floor(buds)));
export const SLEEPING: Grown = { fire: 0, water: 0, earth: 0, air: 0 };

type Place = readonly [x: number, y: number];
type Twigs = Record<Bud['twig'], readonly [small: Place, great: Place]>;

/** On the left. Those for the army are outside, and those for the village inside. */
const LOW: Twigs = {
  army: [
    [-392, -336],
    [-372, -256],
  ],
  village: [
    [-186, -424],
    [-138, -348],
  ],
};
const HIGH: Twigs = {
  army: [
    [-264, -532],
    [-260, -452],
  ],
  village: [
    [-44, -604],
    [-41, -522],
  ],
};

/** Earth and Water are on the left. Air and Fire are their mirror images. */
const isLeft = (element: ElementType): boolean => element === 'earth' || element === 'water';
const isLow = (element: ElementType): boolean => element === 'earth' || element === 'air';
const sideOf = (element: ElementType, [x, y]: Place): Place => [isLeft(element) ? x : -x, y];

export function budPlace({ element, twig, great }: Bud): Place {
  return sideOf(element, (isLow(element) ? LOW : HIGH)[twig][great ? 1 : 0]);
}

/** Where the middle of a hanging fruit is. Far enough apart to tap. */
export function fruitPlace(element: ElementType): Place {
  return sideOf(element, isLow(element) ? [-330, -222] : [-150, -444]);
}

/** Where the blossom of the storm seed is, between the boughs of its two elements. */
export const STORM_PLACE: Place = [330, -408];
/** The two buds whose ways its light takes, one on each bough. */
export const STORM_WAYS = [
  { element: 'fire', twig: 'army', great: true },
  { element: 'air', twig: 'army', great: true },
] as const satisfies readonly Bud[];

/** Where a gatherer plants its seed, among the roots. */
export function seedPlace(element: ElementType): Place {
  return sideOf(element, [-150, 78]);
}

/** The way of the light from the seed up to its bud: along a root, the trunk and an antler. */
export function climb(bud: Bud): readonly Place[] {
  const { element } = bud;
  const way: readonly Place[] = [
    [-104, -20],
    [-92, -180],
    isLow(element) ? [-142, -262] : [-92, -344],
  ];
  return [seedPlace(element), ...way.map((place) => sideOf(element, place)), budPlace(bud)];
}

/** The names that art sets use, such as `fire-army-bud` and `fire-army-great-bud`. */
export const budFolder = ({ element, twig, great }: Bud) =>
  great ? (`${element}-${twig}-great-bud` as const) : (`${element}-${twig}-bud` as const);

const ELEMENTS: readonly ElementType[] = ['earth', 'water', 'fire', 'air'];
export const BUDS: readonly Bud[] = ELEMENTS.flatMap((element) =>
  (['army', 'village'] as const).flatMap((twig) =>
    [false, true].map((great) => ({ element, twig, great })),
  ),
);

/** When each part of planting happens, in seconds after the gatherer has arrived. */
export const PLANTING = {
  /** The seed sinks into the ground. */
  sinks: 0.5,
  /** The light has reached the bud, which starts to open. */
  climbs: 1.4,
  /** It is open. */
  opens: 2.4,
  /** It has shrunk into a blossom in the crown, and everything is over. */
  ends: 3.8,
} as const;
