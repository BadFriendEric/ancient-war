import type { GameObjects, Scene } from 'phaser';
import {
  type Ability,
  type ChampionStrength,
  type DeepReadonly,
  type Passive,
  type Power,
  type PowerKind,
  type Rules,
  strikeDamage,
} from '../sim';

interface PowerInfo {
  name: string;
  color: number;
  /** What it does, without numbers. */
  summary: string;
  pro: string;
  con: string;
}

export const POWER_INFO: Record<Power, PowerInfo> = {
  heavyStrike: {
    name: 'Heavy Strike',
    color: 0xf08a3c,
    summary: 'Hits every enemy nearby',
    pro: 'Grows with your champion',
    con: 'Needs enemies close by',
  },
  warleader: {
    name: 'Warleader',
    color: 0xf0c04a,
    summary: 'Units near your champion',
    pro: 'Better with a large army',
    con: 'Stops if your champion falls',
  },
  harvest: {
    name: 'Harvest',
    color: 0x8fbf4a,
    summary: 'Helps with your next building',
    pro: 'Helps right away',
    con: 'No help later on',
  },
  rally: {
    name: 'Rally',
    color: 0x5fc46b,
    summary: 'Heals units nearby',
    pro: 'Saves a whole army',
    con: 'Does not heal your champion',
  },
  might: {
    name: 'Might',
    color: 0xe0564a,
    summary: 'Only for your champion',
    pro: 'Strikes hit harder too',
    con: 'Does nothing for your units',
  },
  greatHarvest: {
    name: 'Great Harvest',
    color: 0x8fbf4a,
    summary: 'Helps with your next buildings',
    pro: 'Helps right away',
    con: 'Little use if your plots are full',
  },
  stampede: {
    name: 'Stampede',
    color: 0xc98a5a,
    summary: 'Drives back every enemy nearby',
    pro: 'Saves your castle from a siege',
    con: 'Less damage than Heavy Strike',
  },
  unbroken: {
    name: 'Unbroken',
    color: 0x9fd6e8,
    summary: 'Your champion gets back up',
    pro: 'Lasts longer in every fight',
    con: 'Only once until it falls for good',
  },
  mend: {
    name: 'Mend',
    color: 0xb8bfcc,
    summary: 'Heals your castle',
    pro: 'Decides a close match',
    con: 'Never above full health',
  },
};

export const KIND_NAMES: Record<PowerKind, string> = {
  active: 'Ability',
  passive: 'Always on',
  wildCard: 'Wild card, once',
};

/** What a power does for a champion of this strength, in a few words. */
export function powerEffect(
  power: Power,
  champion: DeepReadonly<ChampionStrength>,
  rules: DeepReadonly<Rules>,
): string {
  const { champion: values, wildCards } = rules;
  switch (power) {
    case 'harvest':
      return `+${wildCards.harvest} of each element`;
    case 'greatHarvest':
      return `+${wildCards.greatHarvest} of each element`;
    case 'mend':
      return `Up to +${share(rules.baseHealth, wildCards.mendPercent)} health`;
    case 'warleader':
      return `+${values.warleaderDamagePercent}% hit, +${values.warleaderToughnessPercent}% toughness`;
    case 'unbroken':
      return `Once each life, at ${values.unbrokenHealthPercent}% health`;
    default:
      return powerLines(power, champion, rules).join(', ');
  }
}

/** The same for a power you keep, in short lines for a small card. */
export function powerLines(
  power: Ability | Passive,
  champion: DeepReadonly<ChampionStrength>,
  rules: DeepReadonly<Rules>,
): string[] {
  const { champion: values, abilities } = rules;
  switch (power) {
    case 'heavyStrike':
      return [`${strikeDamage(power, champion, rules)} damage`];
    case 'stampede':
      return [`${strikeDamage(power, champion, rules)} damage`, 'pushes back'];
    case 'rally':
      return [`Heals ${abilities.rallyPercent}%`];
    case 'warleader':
      return [
        'Units near',
        `+${values.warleaderDamagePercent}% hit`,
        `+${values.warleaderToughnessPercent}% tough`,
      ];
    case 'might':
      return [
        `+${share(values.stats.health, values.mightHealthPercent)} health`,
        `+${share(values.stats.attack, values.mightAttackPercent)} damage`,
      ];
    case 'unbroken':
      return ['Gets back up', 'once each life', `at ${values.unbrokenHealthPercent}% health`];
  }
}

function share(value: number, percent: number): number {
  return Math.floor((value * percent) / 100);
}

/** Simple shapes for now, about 64 wide, as points. */
const ICONS: Record<Power, readonly number[]> = {
  heavyStrike: [
    32, 0, 41, 21, 64, 16, 48, 34, 60, 56, 38, 48, 28, 64, 24, 44, 0, 48, 17, 32, 6, 10, 26, 19,
  ],
  // A banner.
  warleader: [8, 0, 60, 6, 46, 20, 60, 34, 16, 34, 16, 64, 8, 64],
  // A sack.
  harvest: [22, 4, 42, 4, 38, 16, 56, 40, 50, 60, 14, 60, 8, 40, 26, 16],
  // A cross.
  rally: [
    20, 0, 40, 0, 40, 20, 60, 20, 60, 40, 40, 40, 40, 60, 20, 60, 20, 40, 0, 40, 0, 20, 20, 20,
  ],
  // A blade.
  might: [
    32, 0, 42, 14, 40, 40, 54, 40, 54, 48, 37, 48, 37, 64, 27, 64, 27, 48, 10, 48, 10, 40, 24, 40,
    22, 14,
  ],
  greatHarvest: [18, 0, 46, 0, 40, 14, 64, 40, 58, 64, 6, 64, 0, 40, 24, 14],
  // Two arrows.
  stampede: [
    0, 6, 16, 6, 32, 32, 48, 32, 32, 6, 48, 6, 64, 32, 48, 58, 32, 58, 48, 32, 32, 32, 16, 58, 0,
    58, 16, 32,
  ],
  // An arrow pointing up.
  unbroken: [32, 0, 60, 30, 42, 30, 42, 64, 22, 64, 22, 30, 4, 30],
  // A castle.
  mend: [4, 4, 16, 4, 16, 16, 26, 16, 26, 4, 38, 4, 38, 16, 48, 16, 48, 4, 60, 4, 60, 60, 4, 60],
};

export function addPowerIcon(scene: Scene, power: Power): GameObjects.Shape {
  return scene.add.polygon(0, 0, [...ICONS[power]], POWER_INFO[power].color);
}
