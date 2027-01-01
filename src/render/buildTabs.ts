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
  isSpecial,
  isUnlocked,
  losesTo,
  type PlayerView,
  type Rules,
  type SpecialType,
  UNIT_TYPES,
  type UnitType,
} from '../sim';
import { HUT_INFO } from './hutInfo';
import { BUILDING_NAMES } from './names';
import type { Amount } from './placeOptions';

export const BUILD_TABS = ['units', 'special', 'defence', 'village'] as const;

export type BuildTab = (typeof BUILD_TABS)[number];

export const TAB_NAMES: Record<BuildTab, string> = {
  units: 'Units',
  special: 'Special',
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
    | { kind: 'special'; unit: SpecialType; lines: readonly string[] }
    | { kind: 'hut'; hut: HutType; lines: readonly string[] };
  command: Command;
  possible: boolean;
}

/** What each special unit does, which matters more than its element. */
const SPECIAL_LINES: Record<SpecialType, readonly string[]> = {
  ashHound: ['Three at once,', 'fast and fierce'],
  spiritHealer: ['Heals the most', 'wounded friend'],
  hawkRider: ['Fly over the front', 'to those behind'],
  ramBearer: ['Walk past all, to', 'break the castle'],
};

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
    const { cost } = buildingStats(type, rules);
    const command = { type: 'build', building: type, slot } as const;
    const used = ELEMENTS.filter((element) => cost[element] > 0);
    const price = used.map((element) => ({ element, text: String(cost[element]) }));
    return { ...details, type, price, command, possible: canApply(view, command, rules) };
  };
  if (tab === 'units' || tab === 'special') {
    const types = UNIT_TYPES.filter((type) => isSpecial(type) === (tab === 'special'));
    return types
      .filter((type) => isUnlocked(type, view.own, rules))
      .map((unit) => {
        const { element } = rules.units[unit];
        const name = BUILDING_NAMES[unit];
        if (isSpecial(unit)) {
          const about = { kind: 'special', unit, lines: SPECIAL_LINES[unit] } as const;
          return card(unit, { name, element, about });
        }
        const about = {
          kind: 'lodge',
          unit,
          beats: BEATS[element],
          weakTo: losesTo(element),
        } as const;
        return card(unit, { name, element, about });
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
