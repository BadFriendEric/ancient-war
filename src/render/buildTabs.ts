import {
  BEATS,
  buildingStats,
  type BuildingType,
  canApply,
  type Command,
  type DeepReadonly,
  type ElementType,
  HUT_TYPES,
  type HutType,
  isSpecial,
  isUnlocked,
  losesTo,
  refund,
  swapCost,
  type PlayerView,
  type Rules,
  type SpecialType,
  UNIT_TYPES,
  type UnitType,
} from '../sim';
import { isNews, nameOf, opensIn } from './chapters';
import { HUT_INFO } from './hutInfo';
import { BUILDING_NAMES } from './names';
import { type Amount, amounts } from './placeOptions';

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
  /** How long until it opens, such as "2:05", or `null` if it is open. */
  opensIn: string | null;
  /** It opened during this match. */
  isNews: boolean;
}

/** What each special unit does, which matters more than its element. */
const SPECIAL_LINES: Record<SpecialType, readonly string[]> = {
  ashHound: ['Three at once,', 'fast and fierce'],
  spiritHealer: ['Heals the most', 'wounded friend'],
  hawkRider: ['Fly over the front', 'to those behind'],
  ramBearer: ['Walk past all, to', 'break the castle'],
};

/** What stands on a plot that you choose something else for. */
export interface SwapInfo {
  name: string;
  /** All of it counts towards the price of whatever replaces it. */
  paid: Amount[];
  sell: { command: Command; line: string; back: Amount[] };
}

/** `null` for an empty plot. */
export function swapInfo(
  slot: number,
  { own }: PlayerView,
  rules: DeepReadonly<Rules>,
): SwapInfo | null {
  const building = own.buildings[slot] ?? null;
  if (building === null) return null;
  const percent = rules.refundPercent;
  return {
    name: nameOf(building.type),
    paid: amounts(building.paid),
    sell: {
      command: { type: 'sell', slot },
      line: percent === 50 ? 'Get back half' : `Get back ${percent}%`,
      back: amounts(refund(building, rules), '+'),
    },
  };
}

/** What a tab offers for this plot. For one that is taken, all but what stands there. */
export function buildCards(
  tab: BuildTab,
  slot: number,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): BuildCard[] {
  const old = view.own.buildings[slot] ?? null;
  const others = (type: BuildingType) => type !== old?.type;
  const card = (
    type: BuildingType,
    details: Pick<BuildCard, 'name' | 'element' | 'about'>,
  ): BuildCard => {
    const cost = old ? swapCost(old, type, rules) : buildingStats(type, rules).cost;
    const command = { type: old ? 'swap' : 'build', building: type, slot } as const;
    const price = amounts(cost);
    return {
      ...details,
      type,
      price,
      command,
      possible: canApply(view, command, rules),
      opensIn: opensIn(type, view, rules),
      isNews: isNews(type, view, rules),
    };
  };
  if (tab === 'units' || tab === 'special') {
    const types = UNIT_TYPES.filter((type) => isSpecial(type) === (tab === 'special'));
    return types
      .filter((type) => others(type) && isUnlocked(type, view.own, rules))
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
  return HUT_TYPES.filter((type) => others(type) && rules.huts[type].kind === tab).map((hut) => {
    const { name, lines: usual } = HUT_INFO[hut];
    const hasOne = view.own.buildings.some((building) => building?.type === hut);
    const lines = hut === 'skySling' && hasOne ? ['You have one. More', 'change nothing'] : usual;
    const about = { kind: 'hut', hut, lines } as const;
    return card(hut, { name, element: rules.huts[hut].element, about });
  });
}
