import type { BuildingType, ElementType, HutType, UnitType } from '../sim';
import { ELEMENT_NAMES } from './names';

/** What a unit gets from an element, whoever it is. */
export const GIFT_NAMES: Record<ElementType, string> = {
  fire: 'Embers',
  water: 'Wellspring',
  earth: 'Rooted',
  air: 'Gust',
};

/** Everything the texts below need from the rules. */
export interface InfusionNumbers {
  /** Damage each second of one ember, two embers and so on. */
  embers: readonly number[];
  emberSeconds: number;
  healPercent: number;
  /** How much faster attacks are, such as 2 for twice as fast. */
  gustTimes: number;
  gustSeconds: number;
  /** How long nobody must be near before a new fight begins. */
  restSeconds: number;
  /** Less damage with each step, how long one takes, and all of them together. */
  rootedPercent: number;
  rootedSeconds: number;
  rootedMost: number;
  /** How much of a healing in shares champions and beasts get, in percent. */
  giantPercent: number;
  /** How long a borrowed gift lasts. */
  lent: { healingPool: number; skySling: number; spiritHealer: number };
  watchfire: { heal: number; slow: number; gustEvery: number; push: number };
  sleepingGiant: { embers: number; heal: number; pushTimes: number };
  thunderhead: { embers: number; heal: number; slow: number; slowSeconds: number };
}

/** In the plural, because a lodge sends out many. */
const UNITS: Record<UnitType, string> = {
  melee: 'Ember Dancers',
  ranged: 'Wind Slingers',
  armored: 'Stone Bearers',
  antiArmor: 'Tide Spears',
  stormcaller: 'Stormcallers',
  ashHound: 'Ash Hounds',
  spiritHealer: 'Spirit Healers',
  hawkRider: 'Hawk Riders',
  ramBearer: 'Moss Rams',
};

/** Those who get a gift from a building that isn't a lodge. Everything else strikes. */
const RECEIVERS = {
  warDrums: { who: 'Extra units', one: false },
  healingPool: { who: 'Nearby units', one: false },
  skySling: { who: 'Thrown units', one: false },
  mirrorPool: { who: 'The copy', one: true },
  beastNest: { who: 'The beast', one: true },
} as const satisfies Partial<Record<HutType, { who: string; one: boolean }>>;
type Receiver = keyof typeof RECEIVERS;
type Striker = Exclude<HutType, Receiver>;

const isUnit = (type: BuildingType): type is UnitType => type in UNITS;
const isReceiver = (type: HutType): type is Receiver => type in RECEIVERS;
export const times = (count: number) => (count === 2 ? 'twice' : `${count} times`);
const every = (seconds: number) => (seconds === 1 ? 'for each second' : `for every ${seconds} s`);
/** For example "2, 5, 9, 14 or 20". */
const either = (numbers: readonly number[]) =>
  numbers.length < 2
    ? numbers.join('')
    : `${numbers.slice(0, -1).join(', ')} or ${numbers.at(-1) ?? ''}`;

/**
 * What an infusion does in this building: who gets it, and what it does for them, in at most eight
 * words. It never says whether that is a good idea.
 */
export function infusionLine(
  type: BuildingType,
  element: ElementType,
  numbers: InfusionNumbers,
): string {
  if (type === 'spiritHealer') return giftLine('Healed units', false, element, numbers);
  if (isUnit(type)) return giftLine(UNITS[type], false, element, numbers);
  if (!isReceiver(type)) return strikeLine(type, element, numbers);
  const { who, one } = RECEIVERS[type];
  return giftLine(who, one, element, numbers);
}

function giftLine(
  who: string,
  one: boolean,
  element: ElementType,
  { gustTimes }: InfusionNumbers,
): string {
  const verb = (word: string) => (one ? `${word}s` : word);
  switch (element) {
    case 'fire':
      return `${who} ${verb('burn')} enemies, hotter each hit`;
    case 'water':
      return `${who} ${verb('regain')} health all the time`;
    case 'earth':
      return `${who} ${verb('get')} tougher the longer ${one ? 'it stands' : 'they stand'}`;
    case 'air':
      return `${who} ${verb('attack')} ${times(gustTimes)} as fast at first`;
  }
}

function strikeLine(type: Striker, element: ElementType, numbers: InfusionNumbers): string {
  const { watchfire, sleepingGiant, thunderhead } = numbers;
  const line: Record<Striker, Partial<Record<ElementType, string>>> = {
    watchfire: {
      water: 'It also heals your units nearby',
      earth: 'Enemies it burns walk slower',
      air: `Every ${watchfire.gustEvery} s, a gust throws enemies back`,
    },
    sleepingGiant: {
      fire: `Each blow leaves ${sleepingGiant.embers} embers that burn`,
      water: 'Each blow heals your units nearby',
      air: `Blows throw enemies ${times(sleepingGiant.pushTimes)} as far`,
    },
    thunderhead: {
      fire: `Its lightning leaves ${thunderhead.embers} embers that burn`,
      water: 'It rains on your army and heals it',
      earth: 'Enemies it strikes walk slower',
    },
  };
  return line[type][element] ?? '';
}

/** The element, and the name of the gift if anyone gets one. */
export function infusionName(type: BuildingType, element: ElementType): string {
  const strikes = !isUnit(type) && !isReceiver(type) && element !== 'fire';
  return strikes ? ELEMENT_NAMES[element] : `${ELEMENT_NAMES[element]}: ${GIFT_NAMES[element]}`;
}

/** What an infusion does here in plain numbers, for whoever holds its card. */
export function infusionDetails(
  type: BuildingType,
  element: ElementType,
  numbers: InfusionNumbers,
): string {
  const { lent } = numbers;
  if (type === 'spiritHealer') {
    const gift = giftDetails(element, numbers);
    return `They pass it on to whoever they heal, for ${lent.spiritHealer} s. ${gift}`;
  }
  if (isUnit(type)) return giftDetails(element, numbers);
  if (!isReceiver(type)) return strikeDetails(type, element, numbers);
  const gift = giftDetails(element, numbers, type === 'beastNest');
  switch (type) {
    case 'warDrums':
      return `${gift} They keep the gift of their lodge.`;
    case 'mirrorPool':
      return `${gift} It keeps the gift it copies.`;
    case 'healingPool':
      return `For your units near it, and ${lent.healingPool} s after they leave. ${gift}`;
    case 'skySling':
      return `For ${lent.skySling} s after landing. ${gift}`;
    case 'beastNest':
      return gift;
  }
}

/** What a gift does in plain numbers. */
export function giftDetails(
  element: ElementType,
  numbers: InfusionNumbers,
  isGiant = false,
): string {
  const { emberSeconds, healPercent, giantPercent, gustTimes, gustSeconds, restSeconds } = numbers;
  switch (element) {
    case 'fire':
      return (
        `Each hit leaves an ember. ${embersHurt(numbers)} ` +
        `They go out ${emberSeconds} s after the last hit. Castles burn too.`
      );
    case 'water': {
      const percent = isGiant ? (healPercent * giantPercent) / 100 : healPercent;
      return `Heals ${Math.round(percent * 10) / 10}% of full health each second.`;
    }
    case 'earth':
      return (
        `Takes ${numbers.rootedPercent}% less damage ${every(numbers.rootedSeconds)} it fights in one place, ` +
        `up to ${numbers.rootedMost}%. Walking or being thrown back ends it.`
      );
    case 'air':
      return (
        `Attacks ${times(gustTimes)} as fast for the first ${gustSeconds} s of a fight. ` +
        `A new fight begins after ${restSeconds} s without enemies.`
      );
  }
}

const embersHurt = ({ embers }: InfusionNumbers) =>
  `1 to ${embers.length} on one enemy do ${either(embers)} damage a second.`;

function strikeDetails(type: Striker, element: ElementType, numbers: InfusionNumbers): string {
  const { watchfire, sleepingGiant, thunderhead, emberSeconds } = numbers;
  const embers = `${embersHurt(numbers)} They go out after ${emberSeconds} s without a new one.`;
  const less = 'Champions and beasts get less of it.';
  const spared = 'Champions and beasts are not slowed.';
  const details: Record<Striker, Partial<Record<ElementType, string>>> = {
    watchfire: {
      water: `Heals your units nearby by ${watchfire.heal}% of full health each second. ${less}`,
      earth: `Enemies it burns walk ${watchfire.slow}% slower. ${spared}`,
      air:
        `Every ${watchfire.gustEvery} s, it throws enemies nearby back by ${watchfire.push}% ` +
        'of the road. Champions and beasts stay where they are.',
    },
    sleepingGiant: {
      fire: `Each blow leaves ${sleepingGiant.embers} embers on everyone it hits. ${embers}`,
      water: `Each blow heals your units nearby by ${sleepingGiant.heal}% of full health. ${less}`,
      air: `Each blow throws enemies ${times(sleepingGiant.pushTimes)} as far back.`,
    },
    thunderhead: {
      fire: `Its lightning leaves ${thunderhead.embers} embers on everyone it strikes. ${embers}`,
      water: `Heals each of your units once, by ${thunderhead.heal}% of full health. ${less}`,
      earth:
        `Enemies it strikes walk ${thunderhead.slow}% slower for ${thunderhead.slowSeconds} s. ` +
        spared,
    },
  };
  return details[type][element] ?? '';
}
