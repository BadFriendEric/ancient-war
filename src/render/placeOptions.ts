import {
  beastSize,
  BEATS,
  buildingStats,
  type BuildingType,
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
  canBeReforged,
  infusionCost,
  infusionsFor,
  isClosed,
  isFinished,
  isFortified,
  isLodge,
  BUD_IDS,
  type BudId,
  BUDS,
  hasBud,
  levelCost,
  leadingElements,
  losesTo,
  isHeld,
  LANE_LENGTH,
  PLOT_PLACES,
  type PlayerView,
  powerId,
  rivalOf,
  type Rules,
  TICK_RATE,
  topLevel,
  ringOf,
  seedOf,
  STORM_ELEMENTS,
  UNIT_TYPES,
  type UnitType,
  waiting,
  workersAt,
} from '../sim';
import { BUD_NAMES, budLines, plantable, seedName, seedStatus } from './budInfo';
import { infusionDetails, infusionLine, infusionName } from './infusionInfo';
import { infusionNumbers } from './infusionNumbers';
import { BEAST_NAMES, HUT_INFO, UNLEASH_CARDS } from './hutInfo';
import { workLine } from './hutWork';
import { isSite, type PlaceId } from './map';
import { BUILDING_NAMES, ELEMENT_NAMES, gathererName } from './names';
import { offering } from './offering';
import { POWER_NAMES, powerElement, powerLines, withEcho } from './powerInfo';
import { TRICK_NAMES, trickEffect } from './trickInfo';
import { wrapText } from './wrapText';

type OwnBuilding = NonNullable<PlayerView['own']['buildings'][number]>;
type OwnLodge = Extract<OwnBuilding, { readonly type: UnitType }>;
type OwnHut = Exclude<OwnBuilding, { readonly type: UnitType }>;
type OwnGatherer = PlayerView['own']['gatherers'][number];

export type PlaceMenu = 'infuse' | 'reforge' | 'swap';

/** What is selected: a place, a gatherer by its ID, one of your powers, or nothing. */
export type Selection =
  | {
      kind: 'place';
      place: PlaceId;
      /** What you are choosing for this building: its second element, or what replaces it. */
      menu?: PlaceMenu;
    }
  | { kind: 'gatherer'; id: number }
  /** You choose a bud for the seed of this gatherer. */
  | { kind: 'seed'; id: number }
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
  /** Bars that compare the elements, from 0 to 1. */
  experience: { element: ElementType; share: number }[];
  /** Worth noticing. */
  ready: boolean;
  /** A bud that is open, or someone who already helps. */
  open: boolean;
  /** Everything about it in plain numbers, for whoever holds this card. */
  details: string | null;
  /** Shown as a symbol beside its name. */
  element: ElementType | null;
  /** A low card without room for a picture, because many can be shown at once. */
  small: boolean;
  /** One low card above all others, as wide as they are together. */
  banner: boolean;
  /** A low card at the right end of the same row. */
  aside: boolean;
}

/** What fits into one line of a usual card, and of one with an infusion to choose. */
const CARD_LETTERS = 17;
const INFUSION_LETTERS = 27;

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
  menu: PlaceMenu | null = null,
): string | null {
  if (typeof id === 'string' && isSite(id)) return `Nobody gathers ${ELEMENT_NAMES[id]}`;
  if (id === 'tree') return treeTitle(own);
  const building = typeof id === 'number' ? own.buildings[id] : null;
  if (!building || menu === 'swap') return null;
  const isHut = !isLodge(building);
  const { infusion } = building;
  if (menu === 'infuse' && infusion === null) {
    const name = isHut ? HUT_INFO[building.type].name : `${BUILDING_NAMES[building.type]} lodge`;
    return `Infuse this ${name} for good. Hold a card to read more`;
  }
  if (isHut) {
    const work = workLine(building.type, building.done, building.healed);
    const { name } = HUT_INFO[building.type];
    return work === null ? name : `${name}: ${work}`;
  }
  const { type, level } = building;
  const top = topLevel(type, rules);
  return top === 1 ? BUILDING_NAMES[type] : `${BUILDING_NAMES[type]}, level ${level} of ${top}`;
}

function treeTitle(own: PlayerView['own']): string {
  if (ELEMENTS.every((element) => isFinished(own, element)))
    return 'The Spirit Tree: all boughs are finished';
  const { ticksUntilReady } = own.tree;
  return ticksUntilReady > 0
    ? `The Spirit Tree grows, and takes a seed in ${Math.ceil(ticksUntilReady / TICK_RATE)} s`
    : 'The Spirit Tree: a great bud needs the one above it, and closes the other great one';
}

/** Says what you can do with a selected gatherer. */
export function gathererTitle(
  gatherer: OwnGatherer,
  { own, countdown }: PlayerView,
  rules: DeepReadonly<Rules>,
): string {
  const name = gathererName(gatherer.id);
  if (countdown > 0 && gatherer.at !== null) {
    return `${name} starts at ${ELEMENT_NAMES[gatherer.at]}, unless you tap another`;
  }
  if (gatherer.at === null) return `Tap where ${name} starts`;
  if (gatherer.planting !== null) return `Tap where ${name} goes afterwards`;
  const seed = seedOf(gatherer, own, rules);
  if (seed === null) return `Tap a site or a building for ${name}`;
  return `${name} has ${seedName(seed)}. ${seedStatus(own)}`;
}

/** Everything the pop-up of a place shows. */
export function placeOptions(
  id: PlaceId,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
  menu: PlaceMenu | null = null,
): PlaceOption[] {
  switch (id) {
    case 'tree':
      return treeOptions(view, rules);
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
      if (building === null || menu === 'swap') return [];
      if (menu === 'infuse' && building.infusion === null) {
        return infusionOptions(id, building, view, rules);
      }
      if (!isLodge(building)) return hutOptions(id, building, view, rules);
      if (menu === 'reforge' && canReforge(building.type, view, rules)) {
        return reforgeOptions(id, building.type, view, rules);
      }
      return buildingOptions(id, building, view, rules);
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
  open: false,
  details: null,
  element: null,
  small: false,
  banner: false,
  aside: false,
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
        lines: powerLines(power, champion, reforged, withEcho(own, rules)),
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

/**
 * Calling a gatherer, and then every bud: one column for each bough, with the army above the village,
 * and each great bud below the small one it needs. Those that a seed could open now lead to the choice.
 */
function treeOptions(view: PlayerView, rules: DeepReadonly<Rules>): PlaceOption[] {
  const { own } = view;
  const carriers = own.gatherers.flatMap((gatherer) =>
    (plantable(gatherer, view, rules) ?? []).map((id) => ({ id, carrier: gatherer.id })),
  );
  const sizes = ['small', 'great'] as const;
  const rows = (['army', 'village'] as const).flatMap((twig) =>
    sizes.map((size) => (id: BudId) => BUDS[id].twig === twig && BUDS[id].size === size),
  );
  const buds = rows.flatMap((inRow) =>
    ELEMENTS.flatMap((element) =>
      BUD_IDS.filter((id) => BUDS[id].element === element && inRow(id)),
    ).map((id): PlaceOption => {
      const carrier = carriers.find((one) => one.id === id)?.carrier;
      const open = hasBud(own, id);
      const closed = isClosed(own, id);
      const rival = rivalOf(id);
      return {
        ...EMPTY,
        name: open ? `${BUD_NAMES[id]} ✓` : BUD_NAMES[id],
        possible: !closed,
        lines: closed && rival !== null ? ['Closed by', BUD_NAMES[rival]] : budLines(id, rules),
        element: BUDS[id].element,
        opens: carrier === undefined ? null : { kind: 'seed', id: carrier },
        ready: carrier !== undefined,
        open,
        small: true,
      };
    }),
  );
  const carrier = carriers.find(({ id }) => id === 'stormcaller')?.carrier;
  const open = own.tree.grown.includes('stormcaller');
  const storm: PlaceOption = {
    ...EMPTY,
    name: `${BUD_NAMES.stormcaller}${open ? ' ✓' : ''}`,
    lines: open ? budLines('stormcaller', rules) : stormLines(rules),
    opens: carrier === undefined ? null : { kind: 'seed', id: carrier },
    ready: carrier !== undefined,
    open,
    small: true,
    aside: true,
  };
  return [...callOptions(view, rules), storm, ...buds];
}

/** What a storm seed takes, in two lines of at most 24 letters. */
export function stormLines({ gatherers, tree }: DeepReadonly<Rules>): [string, string] {
  const each = Math.ceil((gatherers.learnedAt * tree.stormPercent) / 100);
  const [first, second] = STORM_ELEMENTS.map((element) => ELEMENT_NAMES[element]);
  return ['One gatherer that learns', `${each} ${first ?? ''} and ${each} ${second ?? ''}`];
}

function buildingOptions(
  slot: number,
  building: OwnLodge,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const { type } = building;
  const { element } = rules.units[type];
  const { infusion, level } = building;
  const trick = level >= 3 ? rules.units[type].greatTrick : null;
  return [
    {
      ...EMPTY,
      name: `Beats ${ELEMENT_NAMES[BEATS[element]]}`,
      lines: [
        `weak to ${ELEMENT_NAMES[losesTo(element)]}`,
        ...(trick === null ? [] : [TRICK_NAMES[trick]]),
      ],
    },
    ...(infusion === null ? [] : [infusionCard(type, infusion, rules)]),
    ...levelOptions(slot, building, view, rules),
    ...helpOptions(slot, view, rules),
    ...(canReforge(type, view, rules) ? [reforgeCard(slot, view, rules)] : []),
    swapCard(slot),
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
  const unleash = { type: 'unleash', slot } as const;
  const card = UNLEASH_CARDS[hut.type];
  const healing = hut.infusion === 'water' ? card?.healing : undefined;
  const now =
    card !== undefined && canApply(view, unleash, rules)
      ? { name: card.name, lines: healing ?? card.lines }
      : undefined;
  const showsArmy = rules.huts[hut.type].kind === 'defence' && isAcross;
  return [
    now === undefined
      ? { ...EMPTY, name: 'What it does', lines: [...lines] }
      : option(view, rules, unleash, { ...now, closes: true, ready: true }),
    ...infuseOptions(slot, hut, rules),
    // Never both, so that all cards fit into one row. Without your army, the timer doesn't matter.
    ...(showsArmy && (!held || interval === null) ? [army] : interval === null ? [] : timer()),
    ...(canBeFortified(hut, rules) ? helpOptions(slot, view, rules) : []),
    swapCard(slot),
  ];
}

/** When a cloud can be released, and then when it breaks loose by itself. */
function cloudCard(
  slot: number,
  cloud: OwnHut,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption {
  const { interval } = buildingStats(cloud.type, rules, isFortified(view.own, slot));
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
  const { interval } = buildingStats(nest.type, rules, isFortified(view.own, slot));
  const grown = [...grownPercents, 100][size] ?? 100;
  const left = nest.ticksUntilDone - (interval * (100 - grown)) / 100;
  const seconds = Math.max(1, Math.ceil(left / TICK_RATE));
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
    ...infuseOptions(slot, nest, rules),
    ...helpOptions(slot, view, rules),
    swapCard(slot),
  ];
}

/** `BuildMenu` shows what can replace it, and what selling returns. */
function swapCard(slot: number): PlaceOption {
  const opens: Selection = { kind: 'place', place: slot, menu: 'swap' };
  return { ...EMPTY, name: 'Swap or sell', lines: ['What you paid', 'counts in full'], opens };
}

/** Whether a lodge can turn into another type now, with the wild card Reforge. */
function canReforge(type: UnitType, view: PlayerView, rules: DeepReadonly<Rules>): boolean {
  const { champion, reforged } = view.own;
  return (
    hasWildCard(champion, 'reforge') &&
    reforged < rules.wildCards.reforges &&
    canBeReforged(type, rules)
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
  return UNIT_TYPES.filter((to) => to !== type && canBeReforged(to, rules)).map((to) => {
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

/** What the infusion of a building does here. */
function infusionCard(
  type: BuildingType,
  infusion: ElementType,
  rules: DeepReadonly<Rules>,
): PlaceOption {
  const numbers = infusionNumbers(rules);
  return {
    ...EMPTY,
    name: infusionName(type, infusion).replace(/^.*: /, ''),
    lines: wrapText(infusionLine(type, infusion, numbers), CARD_LETTERS),
    details: infusionDetails(type, infusion, numbers),
    element: infusion,
  };
}

/** The infusion of a building, or the card that leads to the choice. */
function infuseOptions(
  slot: number,
  { type, infusion }: DeepReadonly<OwnBuilding>,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  if (infusion !== null) return [infusionCard(type, infusion, rules)];
  if (infusionsFor(type, rules).length === 0) return [];
  const opens: Selection = { kind: 'place', place: slot, menu: 'infuse' };
  return [{ ...EMPTY, name: 'Infuse', lines: ['with a second', 'element'], opens }];
}

/** The elements to infuse a building with, and what each does here. */
function infusionOptions(
  slot: number,
  building: OwnBuilding,
  view: PlayerView,
  rules: DeepReadonly<Rules>,
): PlaceOption[] {
  const { type } = building;
  const numbers = infusionNumbers(rules);
  return infusionsFor(type, rules).map((element) => {
    const cost = isLodge(building)
      ? levelCost(building, element, rules)
      : infusionCost(building, element, rules);
    const command: Command = isLodge(building)
      ? { type: 'levelUp', slot, infusion: element }
      : { type: 'infuse', slot, element };
    return option(view, rules, command, {
      name: infusionName(type, element),
      lines: wrapText(infusionLine(type, element, numbers), INFUSION_LETTERS),
      amounts: cost === null ? [] : amounts(cost),
      details: infusionDetails(type, element, numbers),
      element,
      closes: true,
    });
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
  if (building.infusion === null) {
    return infuseOptions(slot, building, rules).map((card) => ({
      ...card,
      lines: [stronger, 'and a gift'],
    }));
  }
  const cost = levelCost(building, null, rules);
  const trick = rules.units[building.type].greatTrick;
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
  const faster = `+${rules.fortifyPercent}% ${isStronger ? 'effect' : 'speed'}`;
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
        open: true,
      },
    ];
  }
  const free = nextHelper(own);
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

/** Whoever waits anyway, or someone from the site where most work. */
function nextHelper({ gatherers }: PlayerView['own']): OwnGatherer | undefined {
  const idle = waiting(gatherers)[0];
  if (idle !== undefined) return idle;
  const sites = ELEMENTS.map((element) => workersAt(gatherers, element));
  const fullest = sites.reduce((best, site) => (site.length > best.length ? site : best));
  // Whoever has learned the least has the least to lose there.
  return fullest.reduce<OwnGatherer | undefined>(
    (best, one) => (best === undefined || ringOf(one) < ringOf(best) ? one : best),
    undefined,
  );
}

/** One for each element that is part of it. */
export function amounts(elements: Readonly<Elements>, sign = ''): Amount[] {
  return ELEMENTS.filter((element) => elements[element] > 0).map((element) => ({
    element,
    text: `${sign}${elements[element]}`,
  }));
}
