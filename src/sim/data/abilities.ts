import { eachElement, type Elements } from './elements';

export const ABILITIES = ['heavyStrike', 'rally', 'warChest'] as const;

export type Ability = (typeof ABILITIES)[number];

export interface AbilityRules {
  /** Match time at which both players choose an ability. */
  milestones: number[];
  /** How long the match stops for choosing, and then for showing both choices. */
  choiceTicks: number;
  revealTicks: number;
  cooldownTicks: number;
  /** How far heavy strike and rally reach from the champion, in both directions. */
  range: number;
  /** Damage to every enemy unit in range, as a percentage of the champion's attack. */
  heavyStrikePercent: number;
  /** Healing for every own unit in range, as a percentage of its full health. */
  rallyPercent: number;
  rallyPercentPerCommanderLevel: number;
  warChest: Elements;
}

export const ABILITY_RULES: AbilityRules = {
  milestones: [400, 2_400],
  choiceTicks: 100,
  revealTicks: 30,
  cooldownTicks: 600,
  range: 15_000,
  heavyStrikePercent: 200,
  rallyPercent: 60,
  rallyPercentPerCommanderLevel: 20,
  warChest: eachElement(() => 4),
};
