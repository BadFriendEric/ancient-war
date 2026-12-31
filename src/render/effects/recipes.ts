import {
  buildingStats,
  type CombatantType,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  type Rules,
} from '../../sim';

/** The elements something is made of, largest first. The shares add up to 1. */
export type Mix = readonly { element: ElementType; share: number }[];

/** All four in equal parts, like the champion. */
export const EVERYTHING: Mix = ELEMENTS.map((element) => ({ element, share: 1 / ELEMENTS.length }));

/**
 * Read from the building's cost, so effects follow when a recipe changes. Upgrades are left out:
 * they only make it cheaper, and the enemy's are hidden.
 */
export function mixOf(type: CombatantType, rules: DeepReadonly<Rules>): Mix {
  if (type === 'champion') return EVERYTHING;
  const { cost } = buildingStats(type, { upgrades: [] }, rules);
  const total = ELEMENTS.reduce((sum, element) => sum + cost[element], 0);
  if (total === 0) return EVERYTHING;
  return ELEMENTS.filter((element) => cost[element] > 0)
    .map((element) => ({ element, share: cost[element] / total }))
    .sort((a, b) => b.share - a.share);
}

/** Divides pieces of an effect between the elements, as close to their shares as possible. */
export function divide(mix: Mix, count: number): ElementType[] {
  const given = mix.map(() => 0);
  return Array.from({ length: count }, (_, i) => {
    let next = 0;
    let need = -Infinity;
    mix.forEach(({ share }, k) => {
      const missing = share * (i + 1) - (given[k] ?? 0);
      if (missing > need) [need, next] = [missing, k];
    });
    given[next] = (given[next] ?? 0) + 1;
    return mix[next]?.element ?? 'fire';
  });
}
