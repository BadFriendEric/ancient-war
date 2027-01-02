import {
  ELEMENTS,
  type ChampionForm,
  type ElementType,
  type SummonType,
  type UnitType,
} from '../../sim';
import type { Relic, Shape } from '../championShape';

/** The elements something is made of, largest first. The shares add up to 1. */
export type Mix = readonly { element: ElementType; share: number }[];

/** All four in equal parts, like the champion. */
export const EVERYTHING: Mix = ELEMENTS.map((element) => ({ element, share: 1 / ELEMENTS.length }));

/** Their looks still show the two elements that lodges cost before the experiment in docs/experiments/ELEMENTS.md. */
const MIXES: Readonly<
  Record<UnitType | SummonType | ChampionForm | Relic | 'beast' | 'smallGolem', Mix>
> = {
  melee: mix('fire', 40, 'earth', 20),
  ranged: mix('air', 80, 'fire', 40),
  armored: mix('earth', 90, 'water', 50),
  antiArmor: mix('water', 60, 'air', 40),
  ashHound: mix('fire', 100, 'earth', 40),
  spiritHealer: mix('water', 120, 'earth', 80),
  hawkRider: mix('air', 120, 'fire', 80),
  ramBearer: mix('earth', 120, 'fire', 80),
  stormcaller: mix('air', 240, 'fire', 180),
  beast: mix('fire', 75, 'earth', 25),
  frostSpirit: mix('water', 50, 'air', 50),
  sandWorm: mix('earth', 75, 'air', 25),
  groveGiant: mix('earth', 75, 'water', 25),
  tideStaff: mix('water', 75, 'air', 25),
  burningFists: mix('fire', 90, 'earth', 10),
  tideShaman: mix('water', 80, 'air', 20),
  magmaGolem: mix('fire', 70, 'earth', 30),
  smallGolem: mix('fire', 50, 'earth', 50),
  greatLance: mix('earth', 90, 'fire', 10),
  mammothRider: mix('earth', 90, 'fire', 10),
  lightningSpears: mix('air', 80, 'water', 20),
  thunderbird: mix('air', 80, 'water', 20),
};

function mix(main: ElementType, more: number, second: ElementType, less: number): Mix {
  const total = more + less;
  return [
    { element: main, share: more / total },
    { element: second, share: less / total },
  ];
}

export function mixOf(type: Shape): Mix {
  return type === 'champion' || type === 'awakened' ? EVERYTHING : MIXES[type];
}

/** Divides pieces of an effect between the elements, as close to their shares as possible. */
export function divide(mix: Mix, count: number): ElementType[] {
  const given = mix.map(() => 0);
  return Array.from({ length: count }, (_, i) => {
    let next = 0;
    let need = -Infinity;
    mix.forEach(({ share }, k) => {
      const missing = share * (i + 1) - (given[k] ?? 0);
      if (missing > need) [need, next] = [missing, k];
    });
    given[next] = (given[next] ?? 0) + 1;
    return mix[next]?.element ?? 'fire';
  });
}
