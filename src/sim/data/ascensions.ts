export const ABILITIES = ['heavyStrike', 'rally', 'stampede'] as const;

/** Used with a button, again and again. */
export type Ability = (typeof ABILITIES)[number];

/** Always works. */
export type Passive = 'warleader' | 'might' | 'unbroken';

/** Works once, at once. `useWildCard` says what each one does. */
export type WildCard = 'harvest' | 'greatHarvest' | 'mend';

/** Anything a player can choose at an Ascension. */
export type Power = Ability | Passive | WildCard;

export const POWER_KINDS = ['active', 'passive', 'wildCard'] as const;

export type PowerKind = (typeof POWER_KINDS)[number];

export interface Ascension {
  active: Ability;
  passive: Passive;
  wildCard: WildCard;
}

/** What is offered each time, in order. There is one time in `AscensionRules` for each of these. */
export const ASCENSIONS: readonly Readonly<Ascension>[] = [
  { active: 'heavyStrike', passive: 'warleader', wildCard: 'harvest' },
  { active: 'rally', passive: 'might', wildCard: 'greatHarvest' },
  { active: 'stampede', passive: 'unbroken', wildCard: 'mend' },
];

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
}

export const ASCENSION_RULES: AscensionRules = {
  times: [400, 3_600, 7_200],
  clashTicks: 60,
  choiceTicks: 140,
  revealTicks: 30,
};

export interface AbilityRules {
  cooldownTicks: number;
  /** How far every ability reaches from the champion, in both directions. */
  range: number;
  /** Damage to every enemy unit in range, as a percentage of the champion's attack. */
  heavyStrikePercent: number;
  /** Healing for every own unit in range, as a percentage of its full health. */
  rallyPercent: number;
  /** Damage like a heavy strike. Whoever survives is pushed back this far. */
  stampedePercent: number;
  stampedePush: number;
}

export const ABILITY_RULES: AbilityRules = {
  cooldownTicks: 600,
  range: 15_000,
  heavyStrikePercent: 200,
  rallyPercent: 60,
  stampedePercent: 100,
  stampedePush: 10_000,
};

export interface WildCardRules {
  /** An amount of each element. */
  harvest: number;
  greatHarvest: number;
  /** Health for the base, as a percentage of its full health. */
  mendPercent: number;
}

export const WILD_CARDS: WildCardRules = {
  harvest: 25,
  greatHarvest: 75,
  mendPercent: 25,
};
