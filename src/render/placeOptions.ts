import {
  BEATS,
  buildingStats,
  canApply,
  championStats,
  type Command,
  type DeepReadonly,
  ELEMENTS,
  type Elements,
  type ElementType,
  fortifierOf,
  gathererPrice,
  GIFTS,
  infusionOf,
  isFortified,
  isReady,
  isTaken,
  isUnlocked,
  levelCost,
  learningShare,
  lodgeGuest,
  losesTo,
  offeredUpgrades,
  type PlayerView,
  refund,
  type Rules,
  TICK_RATE,
  topLevel,
  type Trick,
  UNIT_TYPES,
  type UnitType,
  UPGRADE_IDS,
  UPGRADES,
} from '../sim';
import { COMBINATIONS, learnedKey } from './evolutions';
import type { PlaceId } from './map';
import { BUILDING_NAMES, ELEMENT_NAMES, gathererName } from './names';
import { POWER_INFO, powerLines } from './powerInfo';
import { TRICK_NAMES, trickEffect } from './trickInfo';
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
  /** Shows a building to choose, with its element, which one it beats, and which one beats it. */
  building: {
    type: UnitType;
    element: ElementType;
    beats: ElementType;
    weakTo: ElementType;
  } | null;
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

/** Every element, each before the one it beats. */
export function wheel(): ElementType[] {
  return ELEMENTS.reduce<ElementType[]>(
    (circle) => [...circle, BEATS[circle.at(-1) ?? ELEMENTS[0]]],
    [ELEMENTS[0]],
  );
}

export function popupTitle(
  id: PlaceId,
  { own }: PlayerView,
  rules: DeepReadonly<Rules>,
): string | null {
  if (id === 'lodge') return 'The great lodge';
  const building = typeof id === 'number' ? own.buildings[id] : null;
  if (!building) return null;
  const { type, level } = building;
  const top = topLevel(type, rules);
  return top === 1 ? BUILDING_NAMES[type] : `${BUILDING_NAMES[type]}, level ${level} of ${top}`;
}

/** Says what you can do with a selected gatherer. */
export function gathererTitle(gatherer: OwnGatherer, own: PlayerView['own']): string {
  const name = gathererName(gatherer.id);
  if (gatherer.at === null) return `Tap where ${name} starts`;
  if (gatherer.evolved !== null) {
    return `${name} (${UPGRADE_NAMES[gatherer.evolved]}): tap a site or a building`;
  }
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
 * Nothing for someone who waits to be sent to a first site. Nothing for someone who has evolved, because the panel would hide the buildings to send them to.
 * Otherwise: what a selected gatherer knows, its upgrades if it is ready, and adding another one beside it.
 * Moving has no option here, because you tap the site itself.
 */
export function gathererOptions(
  gatherer: OwnGatherer,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const { at, evolved, walking, evolving } = gatherer;
  if (evolved !== null || at === null) return [];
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
      name: 'Learned',
      lines: experience.length === 0 ? ['nothing', 'yet'] : [],
      experience,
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
  const { health, attack } = championStats(champion, rules);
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
  return offeredUpgrades(gatherer, view.own).map((upgrade) => {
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

/** Every upgrade, one column for each element and for each mixture: the economy above and the army below. */
function lodgeOptions({ own }: PlayerView, rules: DeepReadonly<Rules>): PlaceOption[] {
  const guest = lodgeGuest(own);
  return (['economy', 'army'] as const).flatMap((kind) =>
    COMBINATIONS.flatMap((elements) =>
      UPGRADE_IDS.filter(
        (id) =>
          learnedKey(UPGRADES[id].elements) === learnedKey(elements) && UPGRADES[id].kind === kind,
      ).map((id) => {
        const evolving = guest?.evolving?.upgrade === id ? guest.evolving : null;
        const seconds =
          evolving && Math.ceil((evolving.walkTicksLeft + evolving.ticksLeft) / TICK_RATE);
        const status = seconds === null ? '' : `${seconds} s`;
        return {
          ...EMPTY,
          name: UPGRADE_NAMES[id],
          lines: [upgradeEffect(id, rules)[1]],
          // The status goes after the last symbol.
          amounts: elements.map((element, i) => ({
            element,
            text: i < elements.length - 1 ? '' : own.upgrades.includes(id) ? 'Yours' : status,
          })),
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
  return UNIT_TYPES.filter((type) => isUnlocked(type, view.own, rules)).map((building) => {
    const { element } = rules.units[building];
    return option(
      view,
      rules,
      { type: 'build', building, slot },
      {
        name: BUILDING_NAMES[building],
        building: { type: building, element, beats: BEATS[element], weakTo: losesTo(element) },
        amounts: amounts(buildingStats(building, view.own, rules).cost),
        closes: true,
      },
    );
  });
}

function buildingOptions(
  slot: number,
  building: NonNullable<PlayerView['own']['buildings'][number]>,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const { type } = building;
  const { element } = rules.units[type];
  const learned = Array.from({ length: building.level }, (_, i) => trickAt(i + 1, building, rules))
    .filter((trick) => trick !== null)
    .map((trick) => TRICK_NAMES[trick]);
  return [
    {
      ...EMPTY,
      name: `Beats ${ELEMENT_NAMES[BEATS[element]]}`,
      lines: [`weak to ${ELEMENT_NAMES[losesTo(element)]}`, ...learned],
    },
    ...levelOptions(slot, building, view, rules),
    ...helpOptions(slot, view, rules),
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

/** What the units of a lodge learn at a level: first the gift of its infusion, then a great trick. */
function trickAt(
  level: number,
  building: NonNullable<PlayerView['own']['buildings'][number]>,
  rules: DeepReadonly<Rules>,
): Trick | null {
  const infusion = infusionOf(building, rules);
  if (level === 2) return infusion && GIFTS[infusion];
  return level === 3 ? rules.units[building.type].greatTrick : null;
}

/** The next level of a lodge, if there is one. */
function levelOptions(
  slot: number,
  building: NonNullable<PlayerView['own']['buildings'][number]>,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const cost = levelCost(building, view.own, rules);
  const trick = trickAt(building.level + 1, building, rules);
  if (cost === null || trick === null) return [];
  return [
    option(
      view,
      rules,
      { type: 'levelUp', slot },
      {
        name: `Level ${building.level + 1}: +${rules.levels.strengthPercent - 100}%`,
        lines: [TRICK_NAMES[trick], trickEffect(trick, rules)],
        amounts: amounts(cost),
        closes: true,
      },
    ),
  ];
}

/** Who helps in a building, or who could. */
function helpOptions(slot: number, view: PlayerView, rules: DeepReadonly<Rules>): PlaceOption[] {
  const { own } = view;
  const faster = `+${rules.evolving.fortifyPercent}% speed`;
  const helper = fortifierOf(own, slot);
  if (helper !== undefined) {
    const status = isFortified(own, slot) ? 'helps here' : 'on the way';
    const name = gathererName(helper.id);
    // Selects them, to send them elsewhere.
    return [{ ...EMPTY, name, lines: [status, faster], opens: helper.id, evolved: true }];
  }
  const free = own.gatherers.find(
    ({ evolved, fortifying }) => evolved !== null && fortifying === null,
  );
  if (free === undefined) return [];
  return [
    option(
      view,
      rules,
      { type: 'fortify', gatherer: free.id, slot },
      { name: 'Fortify', lines: [faster, `Send ${gathererName(free.id)}`], closes: true },
    ),
  ];
}

function amounts(elements: Readonly<Elements>, sign = ''): Amount[] {
  return ELEMENTS.filter((element) => elements[element] > 0).map((element) => ({
    element,
    text: `${sign}${elements[element]}`,
  }));
}
