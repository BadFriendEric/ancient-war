import {
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  gathererCost,
  mostGatherers,
  type PlayerView,
  type Rules,
} from '../sim';

/** How much of an element you have for the next gatherer. */
export interface Basket {
  element: ElementType;
  have: number;
  /** 0 if the next one is free. */
  need: number;
  /** From 0 to 1. */
  share: number;
}

/** What you have saved for the next gatherer, or `null` if the village has no room for another. */
export function offering(
  { own }: PlayerView,
  rules: DeepReadonly<Rules>,
): { baskets: Basket[]; full: boolean; /** What you lack most. */ missing: Basket | null } | null {
  if (own.gatherers.length >= mostGatherers(own, rules)) return null;
  const cost = gathererCost(own, rules);
  const baskets = ELEMENTS.map((element) => {
    const need = cost[element];
    const have = Math.min(need, own.resources[element]);
    return { element, have, need, share: need === 0 ? 1 : have / need };
  });
  const least = baskets.reduce((a, b) => (b.need - b.have > a.need - a.have ? b : a));
  const full = least.have >= least.need;
  return { baskets, full, missing: full ? null : least };
}
