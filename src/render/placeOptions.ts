import {
  BUILDING_TYPES,
  buildingStats,
  type BuildingType,
  canApply,
  CHAMPION_PATHS,
  type ChampionPath,
  type Command,
  type DeepReadonly,
  ELEMENTS,
  type Elements,
  type ElementType,
  gathererPrice,
  type PlayerView,
  refund,
  type Rules,
  TICK_RATE,
  workersAt,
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
function pathEffects(path: ChampionPath, { champion }: DeepReadonly<Rules>): string[] {
  const { stats } = champion;
  return path === 'fighter'
    ? [
        `+${Math.floor((stats.health * champion.fighterHealthPercent) / 100)} health`,
        `+${Math.floor((stats.attack * champion.fighterAttackPercent) / 100)} attack`,
      ]
    : [
        `Units +${champion.commanderDamagePercent}% hit`,
        `+${champion.commanderToughnessPercent}% toughness`,
      ];
}

/** Everything the pop-up of a place shows. */
export function placeOptions(
  id: PlaceId,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  switch (id) {
    case 'champion':
      return CHAMPION_PATHS.map((path) => upgradeOption(path, view, rules));
    case 'fire':
    case 'water':
    case 'earth':
    case 'air':
      return gathererOptions(id, view, rules);
    default: {
      const building = view.own.buildings[id] ?? null;
      return building === null
        ? buildOptions(id, view, rules)
        : buildingOptions(id, building.type, view, rules);
    }
  }
}

function option(
  view: PlayerView,
  rules: DeepReadonly<Rules>,
  command: Command,
  details: Partial<PlaceOption> & { name: string },
): PlaceOption {
  const possible = canApply(view, command, rules);
  return { lines: [], building: null, amounts: [], closes: false, ...details, command, possible };
}

function upgradeOption(
  path: ChampionPath,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption {
  const { upgradeCosts } = rules.champion;
  const level = view.own.champion.levels[path];
  const cost = upgradeCosts[level];
  return option(
    view,
    rules,
    { type: 'upgradeChampion', path },
    {
      name: `${PATH_NAMES[path]} ${level}/${upgradeCosts.length}`,
      lines: cost === undefined ? ['Complete'] : pathEffects(path, rules),
      amounts: cost === undefined ? [] : [{ currency: 'favor', text: String(cost) }],
    },
  );
}

function gathererOptions(
  element: ElementType,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const perSecond = Number((TICK_RATE / rules.gatherInterval).toFixed(1));
  const price = gathererPrice(view.own.gatherersBought, rules);
  return [
    option(
      view,
      rules,
      { type: 'buyGatherer', element },
      {
        name: 'Add',
        lines: [`+${perSecond} ${ELEMENT_NAMES[element]}/s`],
        amounts: [{ currency: element, text: String(price) }],
      },
    ),
    ...ELEMENTS.filter((from) => from !== element).map((from) => {
      const workers = workersAt(view.own.gatherers, from);
      return option(
        view,
        rules,
        // Without anyone there, no gatherer has this ID, so it is not possible.
        { type: 'moveGatherer', gatherer: workers[0]?.id ?? -1, to: element },
        {
          name: 'Move 1',
          lines: [`from ${ELEMENT_NAMES[from]}`],
          amounts: [{ currency: from, text: `${workers.length} left` }],
        },
      );
    }),
  ];
}

function buildOptions(slot: number, view: PlayerView, rules: DeepReadonly<Rules>): PlaceOption[] {
  return BUILDING_TYPES.map((building) =>
    option(
      view,
      rules,
      { type: 'build', building, slot },
      {
        name: BUILDING_NAMES[building],
        building,
        amounts: amounts(buildingStats(building, rules).cost),
        closes: true,
      },
    ),
  );
}

function buildingOptions(
  slot: number,
  type: BuildingType,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const seconds = buildingStats(type, rules).interval / TICK_RATE;
  const lines =
    type === 'shrine'
      ? ['1 Favor', `every ${seconds} s`]
      : ['Beats', BUILDING_NAMES[rules.units[type].strongAgainst].toLowerCase()];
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
      rules,
      { type: 'sell', slot },
      {
        name: 'Sell',
        lines: [rules.refundPercent === 50 ? 'Get back half' : `Get back ${rules.refundPercent}%`],
        amounts: amounts(refund(type, rules), '+'),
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
