import type { ElementType } from './elements';

/** The forms of a Devotion: a lasting gift to all units of one element. */
export const FORMS = ['twinBirth', 'unbowed', 'trueNature'] as const;

export type Form = (typeof FORMS)[number];

/**
 * Used with a button, again and again: spots on the road where something happens. On screen this is
 * a Command, but in the code a `Command` is any action of a player.
 */
export type OrderName = 'eruption' | 'sacredSprings' | 'stampede' | 'skysWrath';

/** The order of each element. */
export const ORDERS: Readonly<Record<ElementType, OrderName>> = {
  fire: 'eruption',
  water: 'sacredSprings',
  earth: 'stampede',
  air: 'skysWrath',
};

/** Each one bends a rule. */
export type WildCard = 'earlyWisdom' | 'sixthSoul' | 'reforge';

/** Which wild card is offered at each Ascension, in order. There is one time for each. */
export const WILD_CARDS: readonly WildCard[] = ['earlyWisdom', 'sixthSoul', 'reforge'];

/** Anything a player can choose at an Ascension. */
export type Power =
  | { kind: 'devotion'; form: Form; element: ElementType }
  | { kind: 'order'; element: ElementType }
  | { kind: 'wildCard'; card: WildCard };

export const POWER_KINDS = ['devotion', 'order', 'wildCard'] as const;

export type PowerKind = (typeof POWER_KINDS)[number];

/** What one player can choose from. */
export type Offer = Record<PowerKind, Power>;

/** The name of a power without its element, for tables that say something about each. */
export type PowerId = Form | OrderName | WildCard;

export function powerId(power: Readonly<Power>): PowerId {
  switch (power.kind) {
    case 'devotion':
      return power.form;
    case 'order':
      return ORDERS[power.element];
    case 'wildCard':
      return power.card;
  }
}

export interface AscensionRules {
  /** Match time of each Ascension. The champion arrives at the first one. */
  times: number[];
  /**
   * How long the match stops: for a scene in which nobody can do anything, then for choosing, and
   * then for showing both choices. Without a clash, choosing starts at once.
   */
  clashTicks: number;
  choiceTicks: number;
  revealTicks: number;
  /** In which order the forms of a Devotion are offered: 0 is random, and 1 to 6 are fixed. */
  formOrder: number;
}

export const ASCENSION_RULES: AscensionRules = {
  times: [400, 3_600, 7_200],
  clashTicks: 60,
  choiceTicks: 140,
  revealTicks: 30,
  formOrder: 0,
};

export interface DevotionRules {
  /** Twin Birth: a lodge sends out two units every so many times. */
  twinEvery: number;
  /** Unbowed: more health. */
  unbowedHealthPercent: number;
}

export const DEVOTIONS: DevotionRules = { twinEvery: 2, unbowedHealthPercent: 25 };

export interface OrderRules {
  /** Spots for each use. */
  spots: number;
  /** Time to place them. The rest land by themselves. */
  placeTicks: number;
  /** Starts only after the full time to place spots, so that being quick gains nothing. */
  cooldownTicks: number;
  /** From placing a spot until it lands, so that you can see it coming. */
  landTicks: number;
  /** The least time between two spots of one order, so that they don't flash all at once. */
  spacingTicks: number;
  /** How far a spot reaches along the road, in both directions. */
  reach: number;
  /** Damage to every enemy there, as a percentage of the champion's attack. */
  eruptionPercent: number;
  /** Healing each second for every own unit there, as a percentage of its full health. */
  springPercent: number;
  springTicks: number;
  /** Damage like an eruption. Whoever survives is pushed back this far. */
  stampedePercent: number;
  stampedePush: number;
  /** Damage to only so many enemies there, closest first. */
  lightningPercent: number;
  lightningTargets: number;
}

export const ORDER_RULES: OrderRules = {
  spots: 3,
  placeTicks: 200,
  cooldownTicks: 1_200,
  landTicks: 10,
  spacingTicks: 7,
  reach: 5_000,
  eruptionPercent: 100,
  springPercent: 8,
  springTicks: 200,
  stampedePercent: 60,
  stampedePush: 5_000,
  lightningPercent: 130,
  lightningTargets: 3,
};

export interface WildCardRules {
  /** Early Wisdom: gatherers learn faster. */
  earlyWisdomPercent: number;
  /** Sixth Soul: room for more gatherers, and as many are free. */
  sixthSoulGatherers: number;
  /** Reforge: how many lodges can change their type. */
  reforges: number;
}

export const WILD_CARD_RULES: WildCardRules = {
  earlyWisdomPercent: 100,
  sixthSoulGatherers: 1,
  reforges: 3,
};
