import type { GameObjects, Scene } from 'phaser';
import {
  type ChampionStrength,
  type DeepReadonly,
  type ElementType,
  GIFTS,
  type Power,
  type PowerId,
  powerId,
  type PowerKind,
  type Rules,
  spotDamage,
  TICK_RATE,
} from '../sim';
import { ELEMENT_NAMES } from './names';
import { COLORS } from './style';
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
  devotion: 'Devotion, always on',
  order: 'Command, every minute',
  wildCard: 'Wild card',
};

/** The element a power belongs to. Wild cards have none. */
export function powerElement(power: DeepReadonly<Power>): ElementType | null {
  return power.kind === 'wildCard' ? null : power.element;
}

export function powerColor(power: DeepReadonly<Power>): number {
  const element = powerElement(power);
  return element === null ? COLORS.highlight : COLORS[element];
}

/** What a power does for a champion of this strength, in one short sentence. */
export function powerEffect(
  power: DeepReadonly<Power>,
  champion: DeepReadonly<ChampionStrength>,
  rules: DeepReadonly<Rules>,
): string {
  const { devotions, orders, wildCards } = rules;
  const element = powerElement(power) ?? 'fire';
  const name = ELEMENT_NAMES[element];
  const damage = spotDamage(element, champion, rules);
  switch (powerId(power)) {
    case 'twinBirth':
      return devotions.twinEvery === 2
        ? `Every second time, your ${name} lodges send out two units`
        : `Every ${devotions.twinEvery} times, your ${name} lodges send out two units`;
    case 'unbowed':
      return `${name} units never take double damage, and get +${devotions.unbowedHealthPercent}% health`;
    case 'trueNature': {
      const gift = GIFTS[element];
      return `Your ${name} units also get ${TRICK_NAMES[gift]}: ${trickEffect(gift, rules).toLowerCase()}`;
    }
    case 'eruption':
      return `Tap ${orders.spots} spots: ${damage} damage to every enemy there`;
    case 'sacredSprings':
      return `Tap ${orders.spots} spots: they heal your units there for ${orders.springTicks / TICK_RATE} seconds`;
    case 'stampede':
      return `Tap ${orders.spots} spots: ${damage} damage, and enemies are pushed back`;
    case 'skysWrath':
      return `Tap ${orders.spots} spots: ${damage} damage to the ${orders.lightningTargets} closest enemies`;
    case 'earlyWisdom':
      return wildCards.earlyWisdomPercent === 100
        ? 'Your gatherers learn twice as fast'
        : `Your gatherers learn ${wildCards.earlyWisdomPercent}% faster`;
    case 'sixthSoul':
      return `Room for ${rules.gatherers.most + wildCards.sixthSoulGatherers} gatherers, and the next one is free`;
    case 'reforge':
      return `Turn up to ${wildCards.reforges} lodges into another type, whenever you like`;
  }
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

/** Simple shapes for now, about 64 wide, as points. */
const ICONS: Record<PowerId, readonly number[]> = {
  // Two spears side by side.
  twinBirth: [
    14, 0, 26, 18, 18, 18, 18, 64, 46, 64, 46, 18, 38, 18, 50, 0, 62, 18, 54, 18, 54, 64, 10, 64,
    10, 18, 2, 18,
  ],
  // A shield.
  unbowed: [32, 0, 60, 10, 56, 40, 32, 64, 8, 40, 4, 10],
  // A star.
  trueNature: [32, 0, 40, 22, 64, 24, 45, 39, 52, 62, 32, 48, 12, 62, 19, 39, 0, 24, 24, 22],
  // A mountain that bursts.
  eruption: [32, 0, 38, 20, 54, 8, 46, 30, 64, 64, 0, 64, 18, 30, 10, 8, 26, 20],
  // A drop.
  sacredSprings: [32, 0, 48, 24, 54, 42, 46, 58, 32, 64, 18, 58, 10, 42, 16, 24],
  // Two arrows.
  stampede: [
    0, 6, 16, 6, 32, 32, 48, 32, 32, 6, 48, 6, 64, 32, 48, 58, 32, 58, 48, 32, 32, 32, 16, 58, 0,
    58, 16, 32,
  ],
  // Lightning.
  skysWrath: [36, 0, 12, 36, 28, 36, 20, 64, 52, 24, 34, 24, 48, 0],
  // An open book.
  earlyWisdom: [0, 10, 28, 16, 32, 22, 36, 16, 64, 10, 64, 52, 36, 56, 32, 62, 28, 56, 0, 52],
  // Someone who arrives.
  sixthSoul: [32, 0, 44, 6, 46, 18, 40, 28, 56, 38, 60, 64, 4, 64, 8, 38, 24, 28, 18, 18, 20, 6],
  // A hammer.
  reforge: [6, 4, 50, 4, 60, 16, 50, 28, 38, 28, 38, 64, 26, 64, 26, 28, 6, 28],
};

export function addPowerIcon(scene: Scene, power: DeepReadonly<Power>): GameObjects.Shape {
  return scene.add.polygon(0, 0, [...ICONS[powerId(power)]], powerColor(power));
}
