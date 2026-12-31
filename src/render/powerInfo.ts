import {
  type ChampionStrength,
  type DeepReadonly,
  type ElementType,
  GIFTS,
  losesTo,
  type Power,
  type PowerId,
  powerId,
  type PowerKind,
  type Rules,
  spotDamage,
  TICK_RATE,
  UNIT_TYPES,
} from '../sim';
import type { RelicCard } from './drawings/relics';
import { BUILDING_NAMES, ELEMENT_NAMES } from './names';
import { TRICK_NAMES, trickEffect } from './trickInfo';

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

/** What the card of a power says, for a champion of this strength. */
export function relicCard(
  power: DeepReadonly<Power>,
  champion: DeepReadonly<ChampionStrength>,
  rules: DeepReadonly<Rules>,
): RelicCard {
  const id = powerId(power);
  return {
    power: id,
    kind: power.kind,
    element: powerElement(power),
    label: KIND_NAMES[power.kind],
    name: POWER_NAMES[id],
    lines: powerEffect(power, champion, rules),
  };
}

/** One short sentence, in two lines of at most about 28 letters. */
function powerEffect(
  power: DeepReadonly<Power>,
  champion: DeepReadonly<ChampionStrength>,
  rules: DeepReadonly<Rules>,
): readonly [string, string] {
  const { devotions, orders, wildCards } = rules;
  const element = powerElement(power) ?? 'fire';
  const units = unitsOf(element, rules);
  const damage = spotDamage(element, champion, rules);
  const tap = `Tap ${orders.spots} spots on the road:`;
  switch (powerId(power)) {
    case 'twinBirth':
      return [
        devotions.twinEvery === 2
          ? 'Every second time, two'
          : `Every ${devotions.twinEvery} times, two`,
        `${units} arrive at once`,
      ];
    case 'unbowed':
      return [
        `${ELEMENT_NAMES[losesTo(element)]} no longer beats your`,
        `${units}. +${devotions.unbowedHealthPercent}% health`,
      ];
    case 'trueNature': {
      const gift = GIFTS[element];
      return [`${units} get ${TRICK_NAMES[gift]}:`, trickEffect(gift, rules).toLowerCase()];
    }
    case 'eruption':
      return [tap, `${damage} damage to enemies there`];
    case 'sacredSprings':
      return [tap, `springs heal for ${orders.springTicks / TICK_RATE} seconds`];
    case 'stampede':
      return [tap, `${damage} damage, and pushed back`];
    case 'skysWrath':
      return [tap, `${damage} damage to the ${orders.lightningTargets} closest`];
    case 'earlyWisdom':
      return [
        'Your gatherers learn',
        wildCards.earlyWisdomPercent === 100
          ? 'twice as fast'
          : `${wildCards.earlyWisdomPercent}% faster`,
      ];
    case 'sixthSoul':
      return [
        `Room for ${rules.gatherers.most + wildCards.sixthSoulGatherers} gatherers,`,
        'and the next one is free',
      ];
    case 'reforge':
      return [`Turn ${wildCards.reforges} of your lodges`, 'into another type'];
  }
}

/** The ordinary units that are made of an element, such as "Ember Dancers". */
function unitsOf(element: ElementType, rules: DeepReadonly<Rules>): string {
  const type = UNIT_TYPES.find(
    (one) => one !== 'stormcaller' && rules.units[one].element === element,
  );
  return type === undefined ? `${ELEMENT_NAMES[element]} units` : `${BUILDING_NAMES[type]}s`;
}

/** The same for a power you have, in short lines for a small card. */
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
