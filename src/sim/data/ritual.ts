import type { ElementType } from './elements';
import type { CombatStats, SummonType } from './units';

/** How many stones stand around a circle. The screen has a place for each, so this never changes. */
export const STONES = 6;

/** The pair of elements that calls each creature. It costs both, and the creature has both gifts. */
export const SUMMON_ELEMENTS: Readonly<Record<SummonType, readonly [ElementType, ElementType]>> = {
  frostSpirit: ['water', 'air'],
  sandWorm: ['earth', 'air'],
  groveGiant: ['earth', 'water'],
};

export interface SummonStats extends CombatStats {
  /** Of each of its two elements. */
  price: number;
  /** How many stones fall asleep for it. */
  stones: number;
}

export interface RitualRules {
  /** As in `HutStats`: with which Ascension the circle opens. All stones are awake by then. */
  chapter: number;
  /** From then on, a sleeping stone wakes after this time, one after the other. */
  stoneTicks: number;
  /** How long a dance takes with one, two or three dancers. */
  danceTicks: readonly [number, number, number];
  /** From the end of a dance until the creature arrives. Nothing shortens this. */
  glowTicks: number;
  /** How much longer a creature waits that needs an enemy, if there is none. */
  waitTicks: number;
  /** How far behind their own front line creatures arrive that help it. */
  behind: number;
  /** How much freezing and healing does to champions, beasts and summons, in percent. */
  giantPercent: number;
  summons: Record<SummonType, SummonStats>;
  /** The Frost Spirit freezes everyone this close behind their foremost unit, and melts with the ice. */
  frostReach: number;
  frostTicks: number;
  /** The Sand Worm hurts and throws back everyone near when it bursts out, and digs down again later. */
  burstReach: number;
  burstDamage: number;
  burstPush: number;
  wormTicks: number;
  /** The Grove Giant heals its friends nearby by this share of their full health each second. */
  groveReach: number;
  grovePercent: number;
}

export const RITUAL: RitualRules = {
  chapter: 2,
  stoneTicks: 300,
  danceTicks: [400, 260, 200],
  glowTicks: 200,
  waitTicks: 300,
  behind: 3_000,
  giantPercent: 20,
  summons: {
    frostSpirit: {
      price: 80,
      stones: 2,
      health: 1_000,
      attack: 60,
      attackInterval: 30,
      range: 20_000,
      speed: 0,
      targets: 3,
    },
    sandWorm: {
      price: 120,
      stones: 3,
      health: 3_000,
      attack: 110,
      attackInterval: 30,
      range: 7_000,
      speed: 0,
      targets: 4,
    },
    groveGiant: {
      price: 200,
      stones: 6,
      health: 7_000,
      attack: 120,
      attackInterval: 40,
      range: 6_000,
      speed: 100,
      targets: 3,
    },
  },
  frostReach: 14_000,
  frostTicks: 100,
  burstReach: 8_000,
  burstDamage: 220,
  burstPush: 10_000,
  wormTicks: 200,
  groveReach: 14_000,
  grovePercent: 3,
};
