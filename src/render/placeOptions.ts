import {
  buildingStats,
  canApply,
  combatStats,
  type Command,
  type DeepReadonly,
  ELEMENTS,
  type Elements,
  type ElementType,
  gathererPrice,
  isReady,
  isTaken,
  learningShare,
  lodgeGuest,
  offeredUpgrades,
  type PlayerView,
  refund,
  type Rules,
  TICK_RATE,
  UNIT_TYPES,
  type UnitType,
  UPGRADE_IDS,
  UPGRADES,
} from '../sim';
import type { PlaceId } from './map';
import { BUILDING_NAMES, gathererName } from './names';
import { POWER_INFO, powerLines } from './powerInfo';
import { UPGRADE_NAMES, upgradeEffect } from './upgradeInfo';

type OwnGatherer = PlayerView['own']['gatherers'][number];

export interface Amount {
  element: ElementType;
  text: string;
}

/** One thing you can do, or read, at a place. */
export interface PlaceOption {
  name: string;
  /** Explains it in a few words. */
  lines: string[];
  /** Shows a building to choose. */
  building: UnitType | null;
  amounts: Amount[];
  /** `null` if it only informs. */
  command: Command | null;
  possible: boolean;
  /** Whether you are done here after choosing it. */
  closes: boolean;
  /** The ID of the gatherer this selects, instead of giving a command. */
  opens: number | null;
  /** Bars for what a gatherer has learned, from 0 to 1. */
  experience: { element: ElementType; share: number }[];
  /** Worth noticing. */
  ready: boolean;
  /** An upgrade that you have. */
  evolved: boolean;
  /** A low card without room for a picture, because many can be shown at once. */
  small: boolean;
}

export function popupTitle(id: PlaceId): string | null {
  return id === 'lodge' ? 'The great lodge' : null;
}

/** Says what you can do with a selected gatherer. */
export function gathererTitle(gatherer: OwnGatherer, own: PlayerView['own']): string {
  const name = gathererName(gatherer.id);
  if (gatherer.evolving !== null) return `Tap where ${name} goes afterwards`;
  if (!isReady(gatherer, own)) return `Tap where ${name} should go`;
  return lodgeGuest(own) ? `${name}: the lodge is busy` : `${name} can evolve, or go elsewhere`;
}

/** Everything the pop-up of a place shows. */
export function placeOptions(
  id: PlaceId,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  switch (id) {
    case 'lodge':
      return lodgeOptions(view, rules);
    case 'champion':
      return championOptions(view, rules);
    case 'fire':
    case 'water':
    case 'earth':
    case 'air':
      return [addOption(id, view, rules)];
    default: {
      const building = view.own.buildings[id] ?? null;
      return building === null
        ? buildOptions(id, view, rules)
        : buildingOptions(id, building, view, rules);
    }
  }
}

/**
 * What a selected gatherer knows, its upgrades if it is ready, and adding another one beside it.
 * Moving has no option here, because you tap the site itself.
 */
export function gathererOptions(
  gatherer: OwnGatherer,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const { at, evolved, walking, evolving } = gatherer;
  const experience = ELEMENTS.map((element) => ({
    element,
    // In steps, so that the panel is not drawn again every second.
    share: Math.floor(learningShare(gatherer, element, rules) * 20) / 20,
  })).filter(({ share }) => share > 0);
  const atWork = walking === null && evolving === null;
  const full = view.own.gatherers.length >= rules.gatherers.most;
  return [
    {
      ...EMPTY,
      name: evolved === null ? 'Learned' : UPGRADE_NAMES[evolved],
      lines: experience.length === 0 ? ['nothing', 'yet'] : [],
      experience,
      evolved: evolved !== null,
      small: true,
    },
    ...evolveOptions(gatherer, view, rules),
    ...(atWork && !full ? [addOption(at, view, rules)] : []),
  ];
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
  evolved: false,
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

/** How strong your champion is, and the powers it keeps. */
function championOptions({ own }: PlayerView, rules: DeepReadonly<Rules>): PlaceOption[] {
  const { champion } = own;
  const { health, attack } = combatStats('champion', champion, rules);
  const powers = [...champion.abilities.map(({ type }) => type), ...champion.passives];
  return [
    { ...EMPTY, name: 'Champion', lines: [`${health} health`, `${attack} damage`] },
    ...powers.map((power) => ({
      ...EMPTY,
      name: POWER_INFO[power].name,
      lines: powerLines(power, champion, rules),
    })),
  ];
}

/** Buys a gatherer who starts at this site. */
function addOption(
  element: ElementType,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption {
  const { gatherers, gatherersBought } = view.own;
  const perSecond = Number((TICK_RATE / rules.gatherInterval).toFixed(1));
  const full = gatherers.length >= rules.gatherers.most;
  return option(
    view,
    rules,
    { type: 'buyGatherer', element },
    {
      name: 'Add one',
      lines: [full ? `${rules.gatherers.most} at most` : `+${perSecond}/s`],
      amounts: full ? [] : [{ element, text: String(gathererPrice(gatherersBought, rules)) }],
      small: true,
    },
  );
}

function evolveOptions(
  gatherer: OwnGatherer,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  return offeredUpgrades(gatherer).map((upgrade) => {
    const taken = isTaken(view.own, upgrade);
    return {
      ...option(
        view,
        rules,
        { type: 'evolve', gatherer: gatherer.id, upgrade },
        {
          name: UPGRADE_NAMES[upgrade],
          lines: taken ? ['Taken'] : upgradeEffect(upgrade, rules),
          closes: true,
          small: true,
        },
      ),
      ready: !taken,
    };
  });
}

/** Every upgrade, one element per column: the economy above and the army below. */
function lodgeOptions({ own }: PlayerView, rules: DeepReadonly<Rules>): PlaceOption[] {
  const guest = lodgeGuest(own);
  return (['economy', 'army'] as const).flatMap((kind) =>
    ELEMENTS.flatMap((element) =>
      UPGRADE_IDS.filter(
        (id) => UPGRADES[id].element === element && UPGRADES[id].kind === kind,
      ).map((id) => {
        const evolving = guest?.evolving?.upgrade === id ? guest.evolving : null;
        const seconds =
          evolving && Math.ceil((evolving.walkTicksLeft + evolving.ticksLeft) / TICK_RATE);
        const status = seconds === null ? '' : `${seconds} s`;
        return {
          ...EMPTY,
          name: UPGRADE_NAMES[id],
          lines: [upgradeEffect(id, rules)[1]],
          amounts: [{ element, text: own.upgrades.includes(id) ? 'Yours' : status }],
          // Shows who is evolving, and where they go afterwards.
          opens: evolving === null ? null : (guest?.id ?? null),
          evolved: own.upgrades.includes(id),
          ready: evolving !== null,
          small: true,
        };
      }),
    ),
  );
}

function buildOptions(slot: number, view: PlayerView, rules: DeepReadonly<Rules>): PlaceOption[] {
  return UNIT_TYPES.map((building) =>
    option(
      view,
      rules,
      { type: 'build', building, slot },
      {
        name: BUILDING_NAMES[building],
        building,
        amounts: amounts(buildingStats(building, view.own, rules).cost),
        closes: true,
      },
    ),
  );
}

function buildingOptions(
  slot: number,
  building: NonNullable<PlayerView['own']['buildings'][number]>,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const { type } = building;
  const lines = ['Beats', BUILDING_NAMES[rules.units[type].strongAgainst].toLowerCase()];
  return [
    { ...EMPTY, name: BUILDING_NAMES[type], lines },
    option(
      view,
      rules,
      { type: 'sell', slot },
      {
        name: 'Sell',
        lines: [rules.refundPercent === 50 ? 'Get back half' : `Get back ${rules.refundPercent}%`],
        amounts: amounts(refund(building, rules), '+'),
        closes: true,
      },
    ),
  ];
}

function amounts(elements: Readonly<Elements>, sign = ''): Amount[] {
  return ELEMENTS.filter((element) => elements[element] > 0).map((element) => ({
    element,
    text: `${sign}${elements[element]}`,
  }));
}
