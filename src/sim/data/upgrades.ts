import type { ElementType } from './elements';

/** What a gatherer can bring to the whole village by evolving. */
export const UPGRADE_IDS = [
  'gathering',
  'damage',
  'learning',
  'healing',
  'building',
  'health',
  'walking',
  'marching',
  'twofold',
  'stormcaller',
] as const;

export type UpgradeId = (typeof UPGRADE_IDS)[number];

interface Upgrade {
  /** What a gatherer must have learned to be offered this. */
  elements: readonly [ElementType] | readonly [ElementType, ElementType];
  kind: 'economy' | 'army';
}

export const UPGRADES: Readonly<Record<UpgradeId, Upgrade>> = {
  gathering: { elements: ['fire'], kind: 'economy' },
  damage: { elements: ['fire'], kind: 'army' },
  learning: { elements: ['water'], kind: 'economy' },
  healing: { elements: ['water'], kind: 'army' },
  building: { elements: ['earth'], kind: 'economy' },
  health: { elements: ['earth'], kind: 'army' },
  walking: { elements: ['air'], kind: 'economy' },
  marching: { elements: ['air'], kind: 'army' },
  twofold: { elements: ['fire', 'air'], kind: 'economy' },
  stormcaller: { elements: ['fire', 'air'], kind: 'army' },
};

/** An upgrade that only unlocks something has no strength. */
export type Strength = Exclude<UpgradeId, 'stormcaller'>;

export interface EvolvingRules {
  /** How long a gatherer stays in the great lodge, after walking there. */
  lodgeTicks: number;
  /** How strong each upgrade is. "Your units" never includes the champion. */
  percent: Record<Strength, number>;
  /** How much faster a building works while an evolved gatherer helps there. */
  fortifyPercent: number;
}

export const EVOLVING: EvolvingRules = {
  lodgeTicks: 400,
  percent: {
    /** This gatherer collects this much more of the element of the upgrade. */
    gathering: 100,
    /** Your units do more damage. */
    damage: 10,
    /** Your other gatherers gain experience faster. */
    learning: 50,
    /** Your units heal this share of their health each second. */
    healing: 1,
    /** Buildings cost less. */
    building: 15,
    /** Your units have more health. */
    health: 10,
    /** Your gatherers need less time to walk. With 100 they arrive at once. */
    walking: 100,
    /** Your units march faster. */
    marching: 15,
    /** At a site of one of its elements, this gatherer also collects this share of the other. */
    twofold: 100,
  },
  fortifyPercent: 50,
};
