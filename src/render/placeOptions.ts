import {
  beastSize,
  BEATS,
  buildingStats,
  canApply,
  canBeFortified,
  CLOUD,
  championStats,
  type Command,
  type DeepReadonly,
  ELEMENTS,
  type Elements,
  type ElementType,
  fortifierOf,
  hasWildCard,
  GIFTS,
  infusionsFor,
  isFortified,
  isLodge,
  isReady,
  isTaken,
  levelCost,
  lodgeGuest,
  leadingElements,
  losesTo,
  isHeld,
  LANE_LENGTH,
  PLOT_PLACES,
  offeredUpgrades,
  type PlayerView,
  powerId,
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
import { BEAST_NAMES, HUT_INFO, UNLEASH_CARDS } from './hutInfo';
import { workCard } from './hutWork';
import { isSite, type PlaceId } from './map';
import { BUILDING_NAMES, ELEMENT_NAMES, gathererName } from './names';
import { offering } from './offering';
import { POWER_NAMES, powerElement, powerLines } from './powerInfo';
import { TRICK_NAMES, trickEffect } from './trickInfo';
import { UPGRADE_NAMES, upgradeEffect } from './upgradeInfo';

type OwnBuilding = NonNullable<PlayerView['own']['buildings'][number]>;
type OwnLodge = Extract<OwnBuilding, { readonly type: UnitType }>;
type OwnHut = Exclude<OwnBuilding, { readonly type: UnitType }>;
type OwnGatherer = PlayerView['own']['gatherers'][number];

export type LodgeMenu = 'infuse' | 'reforge';

/** What is selected: a place, a gatherer by its ID, one of your powers, or nothing. */
export type Selection =
  | {
      kind: 'place';
      place: PlaceId;
      /** What you are choosing for this lodge: its second element, or another type. */
      menu?: LodgeMenu;
    }
  | { kind: 'gatherer'; id: number }
  /** In the order you chose them. */
  | { kind: 'power'; index: number }
  | null;

export interface Amount {
  element: ElementType;
  text: string;
  /** Whether you have too little of it. */
  missing?: boolean;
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
  /** What this selects, instead of giving a command. */
  opens: Selection;
  /** Bars for what a gatherer has learned, from 0 to 1. */
  experience: { element: ElementType; share: number }[];
  /** Worth noticing. */
  ready: boolean;
  /** An upgrade that you have. */
  evolved: boolean;
  /** A low card without room for a picture, because many can be shown at once. */
  small: boolean;
  /** One low card above all others, as wide as they are together. */
  banner: boolean;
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
  menu: LodgeMenu | null = null,
): string | null {
  if (typeof id === 'string' && isSite(id)) return `Nobody gathers ${ELEMENT_NAMES[id]}`;
  if (id === 'tree') return 'The Spirit Tree';
  const building = typeof id === 'number' ? own.buildings[id] : null;
  if (!building) return null;
  if (!isLodge(building)) return HUT_INFO[building.type].name;
  const { type, level } = building;
  if (menu === 'infuse' && level === 1) return `Infuse this ${BUILDING_NAMES[type]} lodge for good`;
  const top = topLevel(type, rules);
  return top === 1 ? BUILDING_NAMES[type] : `${BUILDING_NAMES[type]}, level ${level} of ${top}`;
}

/** Says what you can do with a selected gatherer. */
export function gathererTitle(gatherer: OwnGatherer, { own, countdown }: PlayerView): string {
  const name = gathererName(gatherer.id);
  if (countdown > 0 && gatherer.at !== null) {
    return `${name} starts at ${ELEMENT_NAMES[gatherer.at]}, unless you tap another`;
  }
  if (gatherer.at === null) return `Tap where ${name} starts`;
  if (gatherer.evolved !== null) {
    return `${name} (${UPGRADE_NAMES[gatherer.evolved]}): tap a site or a building`;
  }
  if (gatherer.evolving !== null) return `Tap where ${name} goes afterwards`;
  if (!isReady(gatherer, own)) return `Tap where ${name} should go`;
  return lodgeGuest(own) ? `${name}: the tree is busy` : `${name} can evolve, or go elsewhere`;
}

/** Everything the pop-up of a place shows. */
export function placeOptions(
  id: PlaceId,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
  menu: LodgeMenu | null = null,
): PlaceOption[] {
  switch (id) {
    case 'tree':
      return lodgeOptions(view, rules);
    case 'champion':
      return championOptions(view, rules);
    case 'fire':
    case 'water':
    case 'earth':
    case 'air':
      return [];
    default: {
      const building = view.own.buildings[id] ?? null;
      // `BuildMenu` shows what can be built here.
      if (building === null) return [];
      if (!isLodge(building)) return hutOptions(id, building, view, rules);
      if (menu === 'infuse' && building.level === 1) {
        return infusionOptions(id, building, view, rules);
      }
      if (menu === 'reforge' && canReforge(building.type, view, rules)) {
        return reforgeOptions(id, building.type, view, rules);
      }
      return buildingOptions(id, building, view, rules);
    }
  }
}

/**
 * The upgrades of a selected gatherer who is ready. `gathererInfo` says everything else about them,
 * in a corner where it hides nothing.
 * Moving has no option here, because you tap the site itself.
 */
export function gathererOptions(
  gatherer: OwnGatherer,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  if (gatherer.evolved !== null || gatherer.at === null || view.countdown > 0) return [];
  return evolveOptions(gatherer, view, rules);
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
  banner: false,
};

function option(
  view: PlayerView,
  rules: DeepReadonly<Rules>,
  command: Command,
  details: Partial<PlaceOption> & { name: string },
): PlaceOption {
  return { ...EMPTY, ...details, command, possible: canApply(view, command, rules) };
}

/** What your gatherers brought in, how strong your champion is, and everything you chose. */
function championOptions({ own }: PlayerView, rules: DeepReadonly<Rules>): PlaceOption[] {
  const { champion, gathered, reforged } = own;
  const { health, attack } = championStats(champion, rules);
  const leaders = leadingElements(gathered);
  const most = Math.max(1, ...ELEMENTS.map((element) => gathered[element]));
  const [leader] = leaders;
  const names = leaders.map((element) => ELEMENT_NAMES[element]).join(' or ');
  return [
    {
      ...EMPTY,
      name:
        leaders.length > 2 || leader === undefined ? 'No element yet' : `Your element: ${names}`,
      lines: ['Gathered so far'],
      amounts: ELEMENTS.map((element) => ({
        element,
        text: String(Math.floor(gathered[element] / 100)),
      })),
      experience: ELEMENTS.map((element) => ({ element, share: gathered[element] / most })),
      banner: true,
    },
    { ...EMPTY, name: 'Champion', lines: [`${health} health`, `${attack} damage`] },
    ...champion.powers.map((power) => {
      const element = powerElement(power);
      return {
        ...EMPTY,
        name: POWER_NAMES[powerId(power)],
        lines: powerLines(power, champion, reforged, rules),
        amounts: element === null ? [] : [{ element, text: ELEMENT_NAMES[element] }],
      };
    }),
  ];
}

/** Calls a new gatherer with an offering, as long as the village has room. */
function callOptions(view: PlayerView, rules: DeepReadonly<Rules>): PlaceOption[] {
  const state = offering(view, rules);
  if (state === null) return [];
  const { baskets, missing } = state;
  const free = baskets.every(({ need }) => need === 0);
  const status = missing && `needs ${ELEMENT_NAMES[missing.element]} most`;
  return [
    option(
      view,
      rules,
      { type: 'buyGatherer' },
      {
        name: `Call ${gathererName(view.own.gatherers.length)}`,
        lines: [free ? 'for free' : (status ?? 'a new gatherer')],
        amounts: free
          ? []
          : baskets.map(({ element, have, need }) => ({
              element,
              text: `${have}/${need}`,
              missing: have < need,
            })),
        closes: true,
        small: true,
        banner: true,
      },
    ),
  ];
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

/**
 * Calling a gatherer, and then every upgrade: one column for each element and for each mixture, the
 * economy above and the army below.
 */
function lodgeOptions(view: PlayerView, rules: DeepReadonly<Rules>): PlaceOption[] {
  const { own } = view;
  const guest = lodgeGuest(own);
  const upgrades: PlaceOption[] = (['economy', 'army'] as const).flatMap((kind) =>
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
          opens: evolving === null || !guest ? null : { kind: 'gatherer', id: guest.id },
          evolved: own.upgrades.includes(id),
          ready: evolving !== null,
          small: true,
        };
      }),
    ),
  );
  return [...callOptions(view, rules), ...upgrades];
}

function buildingOptions(
  slot: number,
  building: OwnLodge,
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
    ...(canReforge(type, view, rules) ? [reforgeCard(slot, view, rules)] : []),
    sellOption(slot, building, view, rules),
  ];
}

function hutOptions(
  slot: number,
  hut: OwnHut,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  if (hut.type === 'beastNest') return nestOptions(slot, hut, view, rules);
  const { lines, waits } = HUT_INFO[hut.type];
  const { interval } = rules.huts[hut.type];
  const seconds = Math.ceil(hut.ticksUntilDone / TICK_RATE);
  const timer = (): PlaceOption[] => {
    if (hut.type === 'thunderhead') return [cloudCard(slot, hut, view, rules)];
    if (seconds > 0) {
      return [{ ...EMPTY, name: 'Timer', lines: ['Next time', `in ${seconds} s`] }];
    }
    return waits === undefined ? [] : [{ ...EMPTY, name: 'Waits', lines: [waits] }];
  };
  const isAcross = 2 * (PLOT_PLACES[slot] ?? 0) > LANE_LENGTH;
  const held = isHeld(slot, view.own.units);
  const army: PlaceOption = {
    ...EMPTY,
    name: held ? 'Works now' : 'Waits',
    lines: held ? ['while your', 'army is ahead'] : ['until your', 'army is ahead'],
  };
  const work = workCard(hut.type, hut.done);
  const unleash = { type: 'unleash', slot } as const;
  const now = canApply(view, unleash, rules) ? UNLEASH_CARDS[hut.type] : undefined;
  const showsArmy = rules.huts[hut.type].kind === 'defence' && isAcross;
  return [
    now === undefined
      ? { ...EMPTY, name: 'What it does', lines: [...lines] }
      : option(view, rules, unleash, { ...now, closes: true, ready: true }),
    ...(work === null ? [] : [{ ...EMPTY, ...work }]),
    // Never both, so that all cards fit into one row. Without your army, the timer doesn't matter.
    ...(showsArmy && (!held || interval === null) ? [army] : interval === null ? [] : timer()),
    ...(canBeFortified(hut, rules) ? helpOptions(slot, view, rules) : []),
    sellOption(slot, hut, view, rules),
  ];
}

/** When a cloud can be released, and then when it breaks loose by itself. */
function cloudCard(
  slot: number,
  cloud: OwnHut,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption {
  const { interval } = buildingStats(cloud.type, view.own, rules, isFortified(view.own, slot));
  const early = (interval * (100 - rules.huts.thunderhead.readyPercent)) / 100;
  const inSeconds = (ticks: number) => [`in ${Math.ceil(Math.max(0, ticks) / TICK_RATE)} s`];
  if (cloud.stage !== CLOUD.ready) {
    return { ...EMPTY, name: 'Ready', lines: inSeconds(cloud.ticksUntilDone - early) };
  }
  if (view.enemy.units.length === 0) {
    return { ...EMPTY, name: 'Waits', lines: [HUT_INFO.thunderhead.waits ?? ''] };
  }
  return { ...EMPTY, name: 'By itself', lines: inSeconds(cloud.ticksUntilDone) };
}

/** What hatches now, and what it would become if you wait. */
function nestOptions(
  slot: number,
  nest: OwnHut,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const { grownPercents, healthPercents } = rules.huts.beastNest;
  const strength = (size: number) => {
    const percent = healthPercents[size - 1] ?? 0;
    return `${Math.round(percent / 10) / 10}× champion`;
  };
  const size = beastSize(nest.stage);
  const { interval } = buildingStats(nest.type, view.own, rules, isFortified(view.own, slot));
  const grown = [...grownPercents, 100][size] ?? 100;
  const left = nest.ticksUntilDone - (interval * (100 - grown)) / 100;
  const seconds = Math.max(1, Math.ceil(left / TICK_RATE));
  const work = workCard(nest.type, nest.done);
  return [
    ...(size === 0
      ? [{ ...EMPTY, name: 'What it does', lines: [...HUT_INFO.beastNest.lines] }]
      : [
          option(
            view,
            rules,
            { type: 'unleash', slot },
            {
              name: 'Hatch now!',
              lines: [`${BEAST_NAMES[size - 1] ?? ''}:`, strength(size)],
              closes: true,
              ready: true,
            },
          ),
        ]),
    {
      ...EMPTY,
      name: BEAST_NAMES[size] ?? 'Ancient One',
      lines: [`in ${seconds} s`, strength(size + 1)],
    },
    ...(work === null || nest.done === 0 ? [] : [{ ...EMPTY, ...work }]),
    ...helpOptions(slot, view, rules),
    sellOption(slot, nest, view, rules),
  ];
}

function sellOption(
  slot: number,
  building: OwnBuilding,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption {
  return option(
    view,
    rules,
    { type: 'sell', slot },
    {
      name: 'Sell',
      lines: [rules.refundPercent === 50 ? 'Get back half' : `Get back ${rules.refundPercent}%`],
      amounts: amounts(refund(building, rules), '+'),
      closes: true,
    },
  );
}

/** Whether a lodge can turn into another type now, with the wild card Reforge. */
function canReforge(type: UnitType, view: PlayerView, rules: DeepReadonly<Rules>): boolean {
  const { champion, reforged } = view.own;
  return (
    hasWildCard(champion, 'reforge') &&
    reforged < rules.wildCards.reforges &&
    rules.units[type].needs === null
  );
}

function reforgeCard(slot: number, { own }: PlayerView, rules: DeepReadonly<Rules>): PlaceOption {
  const left = rules.wildCards.reforges - own.reforged;
  const opens: Selection = { kind: 'place', place: slot, menu: 'reforge' };
  return { ...EMPTY, name: 'Reforge', lines: ['Another type', `${left} left, free`], opens };
}

/** The types that a lodge can turn into. */
function reforgeOptions(
  slot: number,
  type: UnitType,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  return UNIT_TYPES.filter((to) => to !== type && rules.units[to].needs === null).map((to) => {
    const { element } = rules.units[to];
    return option(
      view,
      rules,
      { type: 'reforge', slot, to },
      {
        name: BUILDING_NAMES[to],
        building: { type: to, element, beats: BEATS[element], weakTo: losesTo(element) },
        closes: true,
      },
    );
  });
}

/** What the units of a lodge learn at a level: first the gift of its infusion, then a great trick. */
function trickAt(level: number, building: OwnLodge, rules: DeepReadonly<Rules>): Trick | null {
  if (level === 2) return building.infusion && GIFTS[building.infusion];
  return level === 3 ? rules.units[building.type].greatTrick : null;
}

/** The elements to infuse a lodge with, and the gift of each. */
function infusionOptions(
  slot: number,
  building: OwnLodge,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  return infusionsFor(building.type, rules).map((infusion) => {
    const gift = GIFTS[infusion];
    const cost = levelCost(building, infusion, view.own, rules);
    return option(
      view,
      rules,
      { type: 'levelUp', slot, infusion },
      {
        name: ELEMENT_NAMES[infusion],
        lines: [TRICK_NAMES[gift], trickEffect(gift, rules)],
        amounts: cost === null ? [] : amounts(cost),
        closes: true,
      },
    );
  });
}

/** The next level of a lodge, if there is one. For level 2, you choose an infusion first. */
function levelOptions(
  slot: number,
  building: OwnLodge,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const stronger = `Level ${building.level + 1}: +${rules.levels.strengthPercent - 100}%`;
  if (building.level === 1) {
    if (infusionsFor(building.type, rules).length === 0) return [];
    const opens: Selection = { kind: 'place', place: slot, menu: 'infuse' };
    return [{ ...EMPTY, name: 'Infuse', lines: [stronger, 'and a gift'], opens }];
  }
  const cost = levelCost(building, null, view.own, rules);
  const trick = trickAt(building.level + 1, building, rules);
  if (cost === null || trick === null) return [];
  return [
    option(
      view,
      rules,
      { type: 'levelUp', slot, infusion: null },
      {
        name: stronger,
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
  const building = own.buildings[slot] ?? null;
  const isStronger =
    building !== null && !isLodge(building) && rules.huts[building.type].fortify === 'power';
  const faster = `+${rules.evolving.fortifyPercent}% ${isStronger ? 'effect' : 'speed'}`;
  const helper = fortifierOf(own, slot);
  if (helper !== undefined) {
    const status = isFortified(own, slot) ? 'helps here' : 'on the way';
    const name = gathererName(helper.id);
    // Selects them, to send them elsewhere.
    return [
      {
        ...EMPTY,
        name,
        lines: [status, faster],
        opens: { kind: 'gatherer', id: helper.id },
        evolved: true,
      },
    ];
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
