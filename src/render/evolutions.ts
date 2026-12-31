import { type ElementType, UPGRADE_IDS, type UpgradeId, UPGRADES } from '../sim';

/** The elements of an upgrade, main one first. */
export type Learned = (typeof UPGRADES)[UpgradeId]['elements'];

/** Names one combination of elements, for pictures. */
export const learnedKey = (learned: readonly ElementType[]) => learned.join('-');

/** Every combination of elements that has upgrades, once. */
export const COMBINATIONS: readonly Learned[] = [
  ...new Map(
    UPGRADE_IDS.map((id) => {
      const { elements } = UPGRADES[id];
      return [learnedKey(elements), elements] as const;
    }),
  ).values(),
];
