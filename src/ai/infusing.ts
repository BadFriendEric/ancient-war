import { type BuildingType, type ElementType } from '../sim';

/**
 * What goes well with a building, whoever plays. This is an opinion, not a rule: the others are
 * still chosen now and then, so that whoever plays against it meets many pairs.
 */
const GOOD: Readonly<Record<BuildingType, readonly ElementType[]>> = {
  // Those who meet the enemy first and stay there.
  melee: ['earth', 'air'],
  armored: ['water', 'fire'],
  // Those who stand behind them, so that nobody interrupts them.
  ranged: ['fire', 'earth'],
  antiArmor: ['air', 'fire'],
  // Those who attack many, or often.
  ashHound: ['air', 'earth'],
  hawkRider: ['earth', 'fire'],
  ramBearer: ['air', 'fire'],
  spiritHealer: ['earth', 'fire'],
  stormcaller: [],
  // Whatever helps everyone nearby, or hits everyone at once.
  healingPool: ['earth', 'fire'],
  mirrorPool: ['earth', 'fire'],
  warDrums: ['fire', 'water'],
  skySling: ['fire', 'earth'],
  beastNest: ['earth', 'air'],
  watchfire: ['water', 'air'],
  sleepingGiant: ['fire', 'air'],
  thunderhead: ['fire', 'earth'],
};

/** Everything has a chance, but these have more of one. */
const ANY = 1;
const IF_GOOD = 2;
const IF_OF_ITS_STYLE = 3;

/** A roll is a whole number from 0 up to this. */
export const INFUSION_ROLLS = 1_000;

/** What to infuse a building with. The same roll always gives the same answer. */
export function chooseInfusion(
  type: BuildingType,
  possible: readonly ElementType[],
  style: ElementType | null,
  roll: number,
): ElementType | null {
  const weigh = (element: ElementType) =>
    ANY + (GOOD[type].includes(element) ? IF_GOOD : 0) + (element === style ? IF_OF_ITS_STYLE : 0);
  const total = possible.reduce((sum, element) => sum + weigh(element), 0);
  let left = Math.floor((roll * total) / INFUSION_ROLLS);
  for (const element of possible) {
    left -= weigh(element);
    if (left < 0) return element;
  }
  return null;
}
