import {
  BEATS,
  buildingStats,
  type BuildingType,
  canApply,
  type Command,
  type DeepReadonly,
  ELEMENTS,
  type ElementType,
  HUT_TYPES,
  type HutType,
  isUnlocked,
  losesTo,
  type PlayerView,
  type Rules,
  UNIT_TYPES,
  type UnitType,
} from '../sim';
import { HUT_INFO } from './hutInfo';
import { BUILDING_NAMES } from './names';
import type { Amount } from './placeOptions';

export const BUILD_TABS = ['units', 'defence', 'village'] as const;

export type BuildTab = (typeof BUILD_TABS)[number];

export const TAB_NAMES: Record<BuildTab, string> = {
  units: 'Units',
  defence: 'Defence',
  village: 'Village',
};

/** One building to choose in the menu of an empty plot. */
export interface BuildCard {
  type: BuildingType;
  name: string;
  element: ElementType;
  price: Amount[];
  about:
    | { kind: 'lodge'; unit: UnitType; beats: ElementType; weakTo: ElementType }
    | { kind: 'hut'; hut: HutType; lines: readonly string[] };
  command: Command;
  possible: boolean;
}

/** What a tab offers for this plot. */
export function buildCards(
  tab: BuildTab,
  slot: number,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): BuildCard[] {
  const card = (
    type: BuildingType,
    details: Pick<BuildCard, 'name' | 'element' | 'about'>,
  ): BuildCard => {
    const { cost } = buildingStats(type, view.own, rules);
    const command = { type: 'build', building: type, slot } as const;
    const used = ELEMENTS.filter((element) => cost[element] > 0);
    const price = used.map((element) => ({ element, text: String(cost[element]) }));
    return { ...details, type, price, command, possible: canApply(view, command, rules) };
  };
  if (tab === 'units') {
    return UNIT_TYPES.filter((type) => isUnlocked(type, view.own, rules)).map((unit) => {
      const { element } = rules.units[unit];
      const about = {
        kind: 'lodge',
        unit,
        beats: BEATS[element],
        weakTo: losesTo(element),
      } as const;
      return card(unit, { name: BUILDING_NAMES[unit], element, about });
    });
  }
  return HUT_TYPES.filter((type) => rules.huts[type].kind === tab).map((hut) => {
    const { name, lines: usual } = HUT_INFO[hut];
    const hasOne = view.own.buildings.some((building) => building?.type === hut);
    const lines = hut === 'skySling' && hasOne ? ['You have one. More', 'change nothing'] : usual;
    const about = { kind: 'hut', hut, lines } as const;
    return card(hut, { name, element: rules.huts[hut].element, about });
  });
}
