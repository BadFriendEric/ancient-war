import { type Elements, type ElementType, recipe } from './elements';
import type { GreatTrick } from './tricks';
import type { Growth } from './tree';

export const UNIT_TYPES = ['melee', 'ranged', 'armored', 'antiArmor', 'stormcaller'] as const;

/** The units that buildings produce. */
export type UnitType = (typeof UNIT_TYPES)[number];

/** They belong to no element, and much that works on units doesn't work on them. */
export type Giant = 'champion' | 'beast';

/** Everything that can stand on the lane. */
export type CombatantType = UnitType | Giant;

export function isGiant(type: CombatantType): type is Giant {
  return type === 'champion' || type === 'beast';
}

/** Times are in ticks (20 per second) and distances in lane units (100,000 per lane). */
export interface CombatStats {
  health: number;
  /** Damage per hit, before counters and luck. */
  attack: number;
  attackInterval: number;
  range: number;
  /** Distance per tick. */
  speed: number;
  /** The most enemies one attack hits, closest first. */
  targets: number;
}

export interface UnitStats extends CombatStats {
  /** Time a production building needs per unit. */
  spawnInterval: number;
  /** Its type. `BEATS` says which units it does more damage to. */
  element: ElementType;
  /** Price of its lodge, or `null` for the usual one in its element. Units are then free. */
  specialCost: Elements | null;
  /** What must grow on the Spirit Tree before its lodge can be built, or `null`. */
  needs: Growth | null;
  /** What it learns at level 3. Without one, its lodge has no levels. */
  greatTrick: GreatTrick | null;
}

export const UNITS: Record<UnitType, UnitStats> = {
  melee: {
    health: 150,
    attack: 26,
    attackInterval: 20,
    range: 3_000,
    speed: 380,
    targets: 1,
    spawnInterval: 440,
    element: 'fire',
    specialCost: null,
    needs: null,
    greatTrick: 'lastBlaze',
  },
  ranged: {
    health: 120,
    attack: 26,
    attackInterval: 22,
    range: 22_000,
    speed: 160,
    targets: 1,
    spawnInterval: 1_200,
    element: 'air',
    specialCost: null,
    needs: null,
    greatTrick: 'whirlwind',
  },
  armored: {
    health: 900,
    attack: 20,
    attackInterval: 30,
    range: 3_000,
    speed: 80,
    targets: 1,
    spawnInterval: 960,
    element: 'earth',
    specialCost: null,
    needs: null,
    greatTrick: 'livingWall',
  },
  antiArmor: {
    health: 260,
    attack: 84,
    attackInterval: 60,
    range: 11_000,
    speed: 140,
    targets: 1,
    spawnInterval: 960,
    element: 'water',
    specialCost: null,
    needs: null,
    greatTrick: 'riptide',
  },
  stormcaller: {
    health: 450,
    attack: 150,
    attackInterval: 40,
    range: 16_000,
    speed: 160,
    targets: 3,
    spawnInterval: 1_200,
    element: 'air',
    specialCost: recipe({ air: 240, fire: 180 }),
    needs: 'stormcaller',
    greatTrick: null,
  },
};
