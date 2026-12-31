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

const GATHERER_NAMES = [
  ...['Wren', 'Moss', 'Flint', 'Burr', 'Reed', 'Finch'],
  ...['Thorn', 'Pip', 'Sorrel', 'Drift', 'Tansy', 'Cob'],
];

/** Only for show, so that you can tell them apart. */
export function gathererName(id: number): string {
  return GATHERER_NAMES[id % GATHERER_NAMES.length] ?? '';
}
