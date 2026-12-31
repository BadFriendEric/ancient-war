import {
  BUILDING_TYPES,
  buildingStats,
  type BuildingType,
  canApply,
  CHAMPION_PATHS,
  type ChampionPath,
  type Command,
  DEFAULT_RULES,
  ELEMENTS,
  type Elements,
  type ElementType,
  gathererPrice,
  type PlayerView,
  refund,
  TICK_RATE,
} from '../sim';
import type { PlaceId } from './map';
import { BUILDING_NAMES, ELEMENT_NAMES } from './names';

export type Currency = ElementType | 'favor';

export interface Amount {
  currency: Currency;
  text: string;
}

/** One thing you can do, or read, at a place. */
export interface PlaceOption {
  name: string;
  /** Explains it in a few words. */
  lines: string[];
  /** Shows a building to choose. */
  building: BuildingType | null;
  amounts: Amount[];
  /** `null` if it only informs. */
  command: Command | null;
  possible: boolean;
  /** Whether you are done here after choosing it. */
  closes: boolean;
}

const PATH_NAMES: Record<ChampionPath, string> = { fighter: 'Fighter', commander: 'Commander' };

/** What one more level gives. */
const PATH_EFFECTS: Record<ChampionPath, string[]> = (() => {
  const { stats, ...champion } = DEFAULT_RULES.champion;
  return {
    fighter: [
      `+${(stats.health * champion.fighterHealthPercent) / 100} health`,
      `+${(stats.attack * champion.fighterAttackPercent) / 100} attack`,
    ],
    commander: [
      `Units +${champion.commanderDamagePercent}% hit`,
      `+${champion.commanderToughnessPercent}% toughness`,
    ],
  };
})();

/** Everything the pop-up of a place shows. */
export function placeOptions(id: PlaceId, view: PlayerView): PlaceOption[] {
  switch (id) {
    case 'champion':
      return CHAMPION_PATHS.map((path) => upgradeOption(path, view));
    case 'fire':
    case 'water':
    case 'earth':
    case 'air':
      return gathererOptions(id, view);
    default: {
      const building = view.own.buildings[id] ?? null;
      return building === null ? buildOptions(id, view) : buildingOptions(id, building.type, view);
    }
  }
}

function option(
  view: PlayerView,
  command: Command,
  details: Partial<PlaceOption> & { name: string },
): PlaceOption {
  const possible = canApply(view, command, DEFAULT_RULES);
  return { lines: [], building: null, amounts: [], closes: false, ...details, command, possible };
}

function upgradeOption(path: ChampionPath, view: PlayerView): PlaceOption {
  const { upgradeCosts } = DEFAULT_RULES.champion;
  const level = view.own.champion.levels[path];
  const cost = upgradeCosts[level];
  return option(
    view,
    { type: 'upgradeChampion', path },
    {
      name: `${PATH_NAMES[path]} ${level}/${upgradeCosts.length}`,
      lines: cost === undefined ? ['Complete'] : PATH_EFFECTS[path],
      amounts: cost === undefined ? [] : [{ currency: 'favor', text: String(cost) }],
    },
  );
}

function gathererOptions(element: ElementType, view: PlayerView): PlaceOption[] {
  const perSecond = TICK_RATE / DEFAULT_RULES.gatherInterval;
  const price = gathererPrice(view.own.gatherersBought, DEFAULT_RULES);
  return [
    option(
      view,
      { type: 'buyGatherer', element },
      {
        name: 'Add',
        lines: [`+${perSecond} ${ELEMENT_NAMES[element]}/s`],
        amounts: [{ currency: element, text: String(price) }],
      },
    ),
    ...ELEMENTS.filter((from) => from !== element).map((from) =>
      option(
        view,
        { type: 'moveGatherer', from, to: element },
        {
          name: 'Move 1',
          lines: [`from ${ELEMENT_NAMES[from]}`],
          amounts: [{ currency: from, text: `${view.own.gatherers[from]} left` }],
        },
      ),
    ),
  ];
}

function buildOptions(slot: number, view: PlayerView): PlaceOption[] {
  return BUILDING_TYPES.map((building) =>
    option(
      view,
      { type: 'build', building, slot },
      {
        name: BUILDING_NAMES[building],
        building,
        amounts: amounts(buildingStats(building, DEFAULT_RULES).cost),
        closes: true,
      },
    ),
  );
}

function buildingOptions(slot: number, type: BuildingType, view: PlayerView): PlaceOption[] {
  const seconds = buildingStats(type, DEFAULT_RULES).interval / TICK_RATE;
  const lines =
    type === 'shrine'
      ? ['1 Favor', `every ${seconds} s`]
      : ['Beats', BUILDING_NAMES[DEFAULT_RULES.units[type].strongAgainst].toLowerCase()];
  return [
    {
      name: BUILDING_NAMES[type],
      lines,
      building: null,
      amounts: [],
      command: null,
      possible: true,
      closes: false,
    },
    option(
      view,
      { type: 'sell', slot },
      {
        name: 'Sell',
        lines: ['Get back half'],
        amounts: amounts(refund(type, DEFAULT_RULES), '+'),
        closes: true,
      },
    ),
  ];
}

function amounts(elements: Readonly<Elements>, sign = ''): Amount[] {
  return ELEMENTS.filter((element) => elements[element] > 0).map((element) => ({
    currency: element,
    text: `${sign}${elements[element]}`,
  }));
}
