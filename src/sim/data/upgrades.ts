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
] as const;

export type UpgradeId = (typeof UPGRADE_IDS)[number];

interface Upgrade {
  /** The element a gatherer must have learned to be offered this. */
  element: ElementType;
  kind: 'economy' | 'army';
}

export const UPGRADES: Readonly<Record<UpgradeId, Upgrade>> = {
  gathering: { element: 'fire', kind: 'economy' },
  damage: { element: 'fire', kind: 'army' },
  learning: { element: 'water', kind: 'economy' },
  healing: { element: 'water', kind: 'army' },
  building: { element: 'earth', kind: 'economy' },
  health: { element: 'earth', kind: 'army' },
  walking: { element: 'air', kind: 'economy' },
  marching: { element: 'air', kind: 'army' },
};

export interface EvolvingRules {
  /** How long a gatherer stays in the great lodge, after walking there. */
  lodgeTicks: number;
  /** How strong each upgrade is. "Your units" never includes the champion. */
  percent: Record<UpgradeId, number>;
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
  },
};
