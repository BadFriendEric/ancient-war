import type { CombatantType } from './units';

/**
 * Where a unit stands in its army. The front takes the hits, the middle strikes past it, and the
 * back does steady damage from far behind. Whoever gets past the enemy belongs to no line: nobody
 * follows them, and they wait for nobody.
 */
export type Line = 'front' | 'middle' | 'back' | 'none';

export const LINES: Readonly<Record<CombatantType, Line>> = {
  melee: 'front',
  armored: 'front',
  antiArmor: 'middle',
  stormcaller: 'middle',
  ranged: 'back',
  hawkRider: 'none',
  ashHound: 'front',
  spiritHealer: 'back',
  ramBearer: 'none',
  // Unless it takes another form. `lineOf` knows.
  champion: 'front',
  smallGolem: 'front',
  beast: 'front',
  frostSpirit: 'middle',
  // It bursts out among the enemy, so nobody follows it.
  sandWorm: 'none',
  groveGiant: 'front',
};

/** How far the lines stay apart while an army marches. In a fight, their reach does that. */
export interface LineRules {
  /** Only behind someone of the front line who is at most this far ahead. */
  follow: number;
  /** How far behind them the other lines stay. */
  middle: number;
  back: number;
}

export const LINE_RULES: LineRules = { follow: 30_000, middle: 14_000, back: 28_000 };
