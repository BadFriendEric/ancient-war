import {
  type DeepReadonly,
  type ElementType,
  type Rules,
  SUMMON_ELEMENTS,
  type SummonType,
  TICK_RATE,
} from '../sim';

export const SUMMON_NAMES: Record<SummonType, string> = {
  frostSpirit: 'Frost Spirit',
  sandWorm: 'Sand Worm',
  groveGiant: 'Grove Giant',
};

/** What each does, short enough for its card. */
export const SUMMON_LINES: Record<SummonType, readonly [string, string, string]> = {
  frostSpirit: ['Freezes their', 'front line.', 'Then it melts'],
  sandWorm: ['Bursts out', 'under most', 'enemies'],
  groveGiant: ['Fights to the', 'end and heals', 'its friends'],
};

/** The colours in which its circle glows. */
export const summonElements = (summon: SummonType): readonly [ElementType, ElementType] =>
  SUMMON_ELEMENTS[summon];

const seconds = (ticks: number): number => Math.round((10 * ticks) / TICK_RATE) / 10;
const ofRoad = (distance: number): string => `${Math.round(distance / 1_000)}% of the road`;

/** Everything about it in plain numbers, for whoever holds its card. */
export function summonDetails(summon: SummonType, rules: DeepReadonly<Rules>): string {
  const { ritual } = rules;
  const { health, attack, stones } = ritual.summons[summon];
  const strength = `${health} health, ${attack} damage. Uses up ${stones} lit stones. They light up again one by one, every ${seconds(ritual.stoneTicks)} seconds.`;
  if (summon === 'frostSpirit') {
    return `Freezes their foremost units and everyone within ${ofRoad(ritual.frostReach)} behind them for ${seconds(ritual.frostTicks)} seconds. Nobody frozen moves or strikes. It attacks until the ice melts. ${strength}`;
  }
  if (summon === 'sandWorm') {
    return `Comes out of the ground where most enemies stand together, hits all of them for ${ritual.burstDamage} and throws them back. It fights there for ${seconds(ritual.wormTicks)} seconds. ${strength}`;
  }
  return `Arrives behind your front line and stays until it falls. Each second, it heals friends within ${ofRoad(ritual.groveReach)} by ${ritual.grovePercent}% of their health. ${strength}`;
}
