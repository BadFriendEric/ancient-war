import type { ElementType, UnitType } from '../sim';

/** A building is named after the unit it sends out. */
export const BUILDING_NAMES: Record<UnitType, string> = {
  melee: 'Ember Dancer',
  ranged: 'Wind Slinger',
  armored: 'Stone Bearer',
  antiArmor: 'Tide Spear',
  stormcaller: 'Stormcaller',
  ashHound: 'Ash Hounds',
  spiritHealer: 'Spirit Healer',
  hawkRider: 'Hawk Riders',
  ramBearer: 'Ram Bearers',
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
