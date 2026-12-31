export const ELEMENTS = ['fire', 'water', 'earth', 'air'] as const;

export type ElementType = (typeof ELEMENTS)[number];

/** An amount of each element, such as a recipe or what a player owns. */
export type Elements = Record<ElementType, number>;

type ReadonlyElements = Readonly<Elements>;

/** An amount for each element. The compiler complains here if an element is missing. */
export function eachElement(amount: (element: ElementType) => number): Elements {
  return {
    fire: amount('fire'),
    water: amount('water'),
    earth: amount('earth'),
    air: amount('air'),
  };
}

/** A recipe that names only the elements it uses. */
export function recipe(used: Partial<Elements>): Elements {
  return eachElement((element) => used[element] ?? 0);
}

export function canAfford(owned: ReadonlyElements, cost: ReadonlyElements): boolean {
  return ELEMENTS.every((element) => owned[element] >= cost[element]);
}

/** Adds in place. */
export function add(owned: Elements, amount: ReadonlyElements): void {
  for (const element of ELEMENTS) owned[element] += amount[element];
}

/** Subtracts in place. Check with `canAfford` first. */
export function subtract(owned: Elements, cost: ReadonlyElements): void {
  for (const element of ELEMENTS) owned[element] -= cost[element];
}
