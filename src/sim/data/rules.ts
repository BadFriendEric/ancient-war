import { UNITS, type UnitStats, type UnitType } from './units';

export interface Rules {
  units: Record<UnitType, UnitStats>;
  /** Damage against a countered unit type, as a percentage of normal damage. */
  counterPercent: number;
  /** Luck: each hit does its damage plus or minus up to this percentage. */
  damageVariancePercent: number;
  baseHealth: number;
  /** Match length in ticks. */
  matchTicks: number;
}

export const DEFAULT_RULES: Rules = {
  units: UNITS,
  counterPercent: 200,
  damageVariancePercent: 10,
  baseHealth: 2_000,
  matchTicks: 6_000,
};
