import {
  type ChampionStrength,
  type DeepReadonly,
  echoed,
  type ElementType,
  type Gift,
  GIFTS,
  isGiant,
  isHealing,
  isLodge,
  losesTo,
  mostGatherers,
  type PlayerView,
  type Power,
  type PowerId,
  powerId,
  type PowerKind,
  type Rules,
  spotDamage,
  TICK_RATE,
  type Tree,
} from '../sim';
import type { RelicCard } from './drawings/relics';
import type { Info } from './InfoCorner';
import { ELEMENT_NAMES } from './names';
import { TRICK_NAMES, trickEffect } from './trickInfo';
import { wrapText } from './wrapText';

export const POWER_NAMES: Record<PowerId, string> = {
  twinBirth: 'Twin Birth',
  unbowed: 'Unbowed',
  trueNature: 'True Nature',
  eruption: 'Eruption',
  sacredSprings: 'Sacred Springs',
  stampede: 'Stampede',
  skysWrath: 'Sky\u2019s Wrath',
  earlyWisdom: 'Early Wisdom',
  sixthSoul: 'Sixth Soul',
  reforge: 'Reforge',
};

export const KIND_NAMES: Record<PowerKind, string> = {
  devotion: 'Devotion',
  order: 'Command',
  wildCard: 'Wild card',
};

/** The element a power belongs to. Wild cards have none. */
export function powerElement(power: DeepReadonly<Power>): ElementType | null {
  return power.kind === 'wildCard' ? null : power.element;
}

/** What the card of a power says. `now` is what it means for its owner at this moment. */
export function relicCard(
  power: DeepReadonly<Power>,
  rules: DeepReadonly<Rules>,
  now: string,
): RelicCard {
  const id = powerId(power);
  return {
    power: id,
    kind: power.kind,
    element: powerElement(power),
    label: KIND_NAMES[power.kind],
    name: POWER_NAMES[id],
    lines: [powerShort(power, rules), now],
  };
}

const GIFT_SHORT: Record<Gift, string> = {
  embers: 'hits burn, hotter each time',
  wellspring: 'units heal over time',
  rooted: 'units get tougher standing',
  gust: 'units attack faster at first',
};

/** At most eight words, in one line of about 30 letters. */
export function powerShort(power: DeepReadonly<Power>, rules: DeepReadonly<Rules>): string {
  const { devotions, orders, wildCards } = rules;
  const element = powerElement(power) ?? 'fire';
  switch (powerId(power)) {
    case 'twinBirth':
      return devotions.twinEvery === 2
        ? 'Two units every second time'
        : `Two units every ${devotions.twinEvery} times`;
    case 'unbowed':
      return `No longer weak to ${ELEMENT_NAMES[losesTo(element)]}`;
    case 'trueNature':
      return `${ELEMENT_NAMES[element]} ${GIFT_SHORT[GIFTS[element]]}`;
    case 'eruption':
      return `Fire erupts at ${orders.spots} spots`;
    case 'sacredSprings':
      return `Healing springs at ${orders.spots} spots`;
    case 'stampede':
      return `Hits and pushes at ${orders.spots} spots`;
    case 'skysWrath':
      return `Lightning strikes ${orders.spots} spots`;
    case 'earlyWisdom':
      return wildCards.earlyWisdomPercent === 100
        ? 'Gatherers learn twice as fast'
        : `Gatherers learn ${wildCards.earlyWisdomPercent}% faster`;
    case 'sixthSoul':
      return 'Room for one more gatherer, free';
    case 'reforge':
      return `Change the type of ${wildCards.reforges} lodges`;
  }
}

/** The rules for someone's Commands, which Echo changes. */
export function withEcho(
  { tree }: { tree: DeepReadonly<Pick<Tree, 'grown'>> },
  rules: DeepReadonly<Rules>,
): DeepReadonly<Rules> {
  return { ...rules, orders: { ...rules.orders, ...echoed({ tree }, rules) } };
}

/** What a power means for you at this moment, to see at once whether it suits you. */
export function powerNow(
  power: DeepReadonly<Power>,
  { own }: PlayerView,
  rules: DeepReadonly<Rules>,
): string {
  const have = (count: number, one: string, more = `${one}s`) =>
    `You have ${count === 0 ? 'no' : count} ${count === 1 ? one : more}`;
  const lodges = own.buildings.flatMap((building) =>
    building !== null && isLodge(building) ? [building] : [],
  );
  if (power.kind === 'devotion') {
    const suited = lodges.filter(({ type }) => rules.units[type].element === power.element);
    const name = ELEMENT_NAMES[power.element];
    return have(suited.length, `${name} lodge`) + (suited.length === 0 ? ' yet' : '');
  }
  if (power.kind === 'order') {
    // Damage never depends on what you have built.
    if (!isHealing(power.element)) return 'Suits any army';
    const units = own.units.filter(({ type }) => !isGiant(type)).length;
    return `${have(units, 'unit')} on the road`;
  }
  switch (power.card) {
    case 'earlyWisdom':
      return have(own.gatherers.length, 'gatherer');
    case 'sixthSoul':
      return `You have ${own.gatherers.length} of ${mostGatherers(own, rules)}`;
    case 'reforge':
      return have(lodges.length, 'lodge');
  }
}

/** Everything about a power, in at most three lines of 46 letters. */
export function powerDetails(
  power: DeepReadonly<Power>,
  champion: DeepReadonly<ChampionStrength>,
  rules: DeepReadonly<Rules>,
): string {
  const { devotions, orders, wildCards, gatherers } = rules;
  const element = powerElement(power) ?? 'fire';
  const name = ELEMENT_NAMES[element];
  const damage = spotDamage(element, champion, rules);
  const tap = `Tap ${orders.spots} spots on the road.`;
  const again = `Ready again after ${orders.cooldownTicks / TICK_RATE} seconds.`;
  switch (powerId(power)) {
    case 'twinBirth': {
      const often = devotions.twinEvery === 2 ? 'second time' : `${devotions.twinEvery} times`;
      return `Every ${often}, your ${name} lodges send out two units. Also those you build later.`;
    }
    case 'unbowed':
      return `${ELEMENT_NAMES[losesTo(element)]} does only normal damage to your ${name} units, and they have ${devotions.unbowedHealthPercent}% more health.`;
    case 'trueNature': {
      const gift = GIFTS[element];
      const effect = trickEffect(gift, rules).toLowerCase();
      return `All your ${name} units get ${TRICK_NAMES[gift]} (${effect}), on top of the gift of their lodge.`;
    }
    case 'eruption':
      return `${tap} Each does ${damage} damage to all enemies there. ${again}`;
    case 'sacredSprings':
      return `${tap} For ${orders.springTicks / TICK_RATE} seconds, each heals your units there by ${orders.springPercent}% a second. ${again}`;
    case 'stampede':
      return `${tap} Each does ${damage} damage to all enemies there and pushes them back. ${again}`;
    case 'skysWrath':
      return `${tap} Each does ${damage} damage to the ${orders.lightningTargets} closest enemies. ${again}`;
    case 'earlyWisdom':
      return `Your gatherers learn ${wildCards.earlyWisdomPercent === 100 ? 'twice as fast' : `${wildCards.earlyWisdomPercent}% faster`} for the rest of the match.`;
    case 'sixthSoul':
      return `You can have ${gatherers.most + wildCards.sixthSoulGatherers} gatherers instead of ${gatherers.most}, and the next one is free.`;
    case 'reforge':
      return `Turn up to ${wildCards.reforges} of your lodges into another type for free. Tap a lodge to do it.`;
  }
}

/** A power you have, for the corner. */
export function powerCorner(
  power: DeepReadonly<Power>,
  own: PlayerView['own'],
  rules: DeepReadonly<Rules>,
): Info {
  const { champion, reforged } = own;
  const element = powerElement(power);
  const left = `${Math.max(0, rules.wildCards.reforges - reforged)} left`;
  const isReforge = power.kind === 'wildCard' && power.card === 'reforge';
  return {
    title: POWER_NAMES[powerId(power)],
    gains: element === null ? [] : [{ element, text: '' }],
    note: isReforge ? left : '',
    ring: null,
    lines: wrapText(powerDetails(power, champion, withEcho(own, rules)), 46),
  };
}

/** A power you have, in short lines for a small card. */
export function powerLines(
  power: DeepReadonly<Power>,
  champion: DeepReadonly<ChampionStrength>,
  /** How many lodges were turned into another type. */
  reforged: number,
  rules: DeepReadonly<Rules>,
): string[] {
  const { devotions, orders, wildCards } = rules;
  const element = powerElement(power) ?? 'fire';
  const damage = `${spotDamage(element, champion, rules)} damage`;
  switch (powerId(power)) {
    case 'twinBirth':
      return [devotions.twinEvery === 2 ? '2 every 2nd time' : `2 every ${devotions.twinEvery}`];
    case 'unbowed':
      return ['No double damage', `+${devotions.unbowedHealthPercent}% health`];
    case 'trueNature':
      return ['All of them have', TRICK_NAMES[GIFTS[element]]];
    case 'eruption':
      return [damage];
    case 'sacredSprings':
      return [`Heals ${orders.springPercent}%`, 'each second'];
    case 'stampede':
      return [damage, 'pushes back'];
    case 'skysWrath':
      return [damage, `to ${orders.lightningTargets} enemies`];
    case 'earlyWisdom':
      return ['Gatherers learn', `${wildCards.earlyWisdomPercent}% faster`];
    case 'sixthSoul':
      return ['Room for', `${rules.gatherers.most + wildCards.sixthSoulGatherers} gatherers`];
    case 'reforge':
      return [`${Math.max(0, wildCards.reforges - reforged)} left`, 'Tap a lodge'];
  }
}
