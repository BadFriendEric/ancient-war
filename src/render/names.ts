import type { BuildingType, ElementType } from '../sim';

export const BUILDING_NAMES: Record<BuildingType, string> = {
  melee: 'Melee',
  ranged: 'Ranged',
  armored: 'Armored',
  antiArmor: 'Anti-armor',
  shrine: 'Shrine',
};

export const ELEMENT_NAMES: Record<ElementType, string> = {
  fire: 'Fire',
  water: 'Water',
  earth: 'Earth',
  air: 'Air',
};
