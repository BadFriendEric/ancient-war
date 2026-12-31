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
  isReady,
  learningShare,
  type PlayerView,
  refund,
  type Rules,
  TICK_RATE,
} from '../sim';
import type { PlaceId } from './map';
import { BUILDING_NAMES, ELEMENT_NAMES, gathererName } from './names';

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
  /** The ID of the gatherer whose options this opens, instead of giving a command. */
  opens: number | null;
  /** Bars for what a gatherer has learned, from 0 to 1. */
  experience: { element: ElementType; share: number }[];
  /** Worth noticing. */
  ready: boolean;
  /** A low card without room for a picture, because many can be shown at once. */
  small: boolean;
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

/** Everyone who works at a site or is on the way there, always in the same order. */
function gatherersOf({ gatherers }: PlayerView['own'], element: PlaceId) {
  return gatherers.filter(({ at }) => at === element).sort((a, b) => a.id - b.id);
}

/** Whose options a pop-up shows: the chosen gatherer, for as long as it belongs to the place. */
export function openGatherer(id: PlaceId, view: PlayerView, chosen: number | null) {
  return gatherersOf(view.own, id).find((gatherer) => gatherer.id === chosen);
}

/** Everything the pop-up of a place shows, or that of one gatherer there. */
export function placeOptions(
  id: PlaceId,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
  chosen: number | null = null,
): PlaceOption[] {
  const gatherer = openGatherer(id, view, chosen);
  if (gatherer !== undefined) return moveOptions(gatherer, view, rules);
  switch (id) {
    case 'champion':
      return CHAMPION_PATHS.map((path) => upgradeOption(path, view, rules));
    case 'fire':
    case 'water':
    case 'earth':
    case 'air':
      return siteOptions(id, view, rules);
    default: {
      const building = view.own.buildings[id] ?? null;
      return building === null
        ? buildOptions(id, view, rules)
        : buildingOptions(id, building.type, view, rules);
    }
  }
}

const EMPTY: Omit<PlaceOption, 'name'> = {
  lines: [],
  building: null,
  amounts: [],
  command: null,
  possible: true,
  closes: false,
  opens: null,
  experience: [],
  ready: false,
  small: false,
};

function option(
  view: PlayerView,
  rules: DeepReadonly<Rules>,
  command: Command,
  details: Partial<PlaceOption> & { name: string },
): PlaceOption {
  return { ...EMPTY, ...details, command, possible: canApply(view, command, rules) };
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

function siteOptions(
  element: ElementType,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const { gatherers, gatherersBought } = view.own;
  const perSecond = Number((TICK_RATE / rules.gatherInterval).toFixed(1));
  const full = gatherers.length >= rules.gatherers.most;
  return [
    ...gatherersOf(view.own, element).map((gatherer) => ({
      ...EMPTY,
      name: gathererName(gatherer.id),
      opens: gatherer.id,
      experience: ELEMENTS.map((learned) => ({
        element: learned,
        // In steps, so that the pop-up is not drawn again every second.
        share: Math.floor(learningShare(gatherer, learned, rules) * 20) / 20,
      })).filter(({ share }) => share > 0),
      ready: isReady(gatherer),
      small: true,
    })),
    option(
      view,
      rules,
      { type: 'buyGatherer', element },
      {
        name: 'Add',
        lines: [full ? `${rules.gatherers.most} at most` : `+${perSecond}/s`],
        amounts: full
          ? []
          : [{ currency: element, text: String(gathererPrice(gatherersBought, rules)) }],
        small: true,
      },
    ),
  ];
}

function moveOptions(
  gatherer: PlayerView['own']['gatherers'][number],
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  return ELEMENTS.filter((to) => to !== gatherer.at).map((to) =>
    option(
      view,
      rules,
      { type: 'moveGatherer', gatherer: gatherer.id, to },
      {
        name: 'Move to',
        lines: [ELEMENT_NAMES[to]],
        amounts: [{ currency: to, text: String(gatherersOf(view.own, to).length) }],
      },
    ),
  );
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
    { ...EMPTY, name: BUILDING_NAMES[type], lines },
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
