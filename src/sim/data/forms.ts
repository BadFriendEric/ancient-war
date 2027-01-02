import type { ElementType } from './elements';
import type { Line } from './lines';

/**
 * What a champion can become, one for the whole match. In the code, `Form` without more is the form of
 * a Devotion.
 */
export const CHAMPION_FORMS = ['magmaGolem', 'tideShaman', 'mammothRider', 'thunderbird'] as const;

export type ChampionForm = (typeof CHAMPION_FORMS)[number];

/** What each of them is paid with. Champions themselves never have an element. */
export const FORM_ELEMENTS: Readonly<Record<ChampionForm, ElementType>> = {
  magmaGolem: 'fire',
  tideShaman: 'water',
  mammothRider: 'earth',
  thunderbird: 'air',
};

/** Where each stands once it has transformed. */
export const FORM_LINES: Readonly<Record<ChampionForm, Line>> = {
  magmaGolem: 'front',
  tideShaman: 'back',
  mammothRider: 'front',
  thunderbird: 'middle',
};

/** How a transformed champion differs from the usual one. */
export interface FormStats {
  /** Of what it would have without a form. */
  healthPercent: number;
  attackPercent: number;
  range: number;
  speed: number;
}

export interface FormRules {
  /** Match time from which relics can be bought. */
  opensAt: number;
  /** Both in the element of the form. */
  relicPrice: number;
  formPrice: number;
  /** How long a transformation takes. Nothing can hurt the champion meanwhile. */
  transformTicks: number;
  /** How long it waits with its power then, so that everyone sees the new form first. */
  firstPowerTicks: number;
  tideShaman: FormStats & {
    /** The Tide Staff heals the most wounded friend this near by this share of each hit. */
    staffReach: number;
    staffPercent: number;
    /** The great wave: how often, how far ahead of the shaman, and how far it carries everyone. */
    waveTicks: number;
    waveReach: number;
    wavePush: number;
  };
  magmaGolem: FormStats & {
    /** How long the ground burns where it stood, and how far to both sides. */
    groundTicks: number;
    groundReach: number;
    /** How many small golems it breaks into, and how much of its health and damage each has. */
    pieces: number;
    piecePercent: number;
  };
  mammothRider: FormStats & {
    /** How many enemies the Great Lance strikes at once. */
    lanceTargets: number;
    /** The charge: how often, how far it runs at most, and its damage as a share of a usual hit. */
    chargeTicks: number;
    chargeReach: number;
    chargePercent: number;
    /** How many friends ride along, and how near they have to be. */
    riders: number;
    riderReach: number;
  };
  thunderbird: FormStats & {
    /** How far the Lightning Spears fly, which the champion throws from the middle line. */
    spearRange: number;
    /** The dive: how often, how far, how wide it strikes, and its damage as a share of a hit. */
    diveTicks: number;
    diveReach: number;
    diveWidth: number;
    divePercent: number;
  };
}

export const FORM_RULES: FormRules = {
  // When champions first march out.
  opensAt: 400,
  relicPrice: 100,
  formPrice: 175,
  transformTicks: 40,
  firstPowerTicks: 24,
  tideShaman: {
    healthPercent: 115,
    attackPercent: 110,
    range: 30_000,
    speed: 140,
    staffReach: 20_000,
    staffPercent: 100,
    waveTicks: 400,
    waveReach: 45_000,
    wavePush: 5_000,
  },
  magmaGolem: {
    healthPercent: 110,
    attackPercent: 60,
    range: 6_000,
    speed: 90,
    groundTicks: 120,
    groundReach: 7_000,
    pieces: 3,
    piecePercent: 20,
  },
  mammothRider: {
    healthPercent: 130,
    attackPercent: 100,
    range: 6_000,
    speed: 100,
    lanceTargets: 3,
    chargeTicks: 160,
    chargeReach: 7_000,
    chargePercent: 150,
    riders: 3,
    riderReach: 8_000,
  },
  thunderbird: {
    healthPercent: 75,
    attackPercent: 110,
    range: 17_000,
    speed: 140,
    spearRange: 17_000,
    diveTicks: 120,
    diveReach: 45_000,
    diveWidth: 4_000,
    divePercent: 100,
  },
};
