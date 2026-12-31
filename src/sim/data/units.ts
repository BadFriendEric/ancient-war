import { type Elements, recipe } from './elements';
import type { UpgradeId } from './upgrades';

export const UNIT_TYPES = ['melee', 'ranged', 'armored', 'antiArmor', 'stormcaller'] as const;

/** The units that buildings produce. */
export type UnitType = (typeof UNIT_TYPES)[number];

/** Everything that can stand on the lane. */
export type CombatantType = UnitType | 'champion';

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
  /** Price of the production building. Units are then free. */
  buildingCost: Elements;
  /** The unit type this one counters. */
  strongAgainst: UnitType;
  /** The unit type it counts as when others attack it. */
  countsAs: UnitType;
  /** The upgrade its building needs, or `null`. */
  needs: UpgradeId | null;
  /** Whether its lodge has levels. */
  grows: boolean;
}

export const UNITS: Record<UnitType, UnitStats> = {
  melee: {
    health: 100,
    attack: 10,
    attackInterval: 20,
    range: 3_000,
    speed: 200,
    targets: 1,
    spawnInterval: 480,
    buildingCost: recipe({ fire: 40, earth: 20 }),
    strongAgainst: 'antiArmor',
    countsAs: 'melee',
    needs: null,
    grows: true,
  },
  ranged: {
    health: 60,
    attack: 10,
    attackInterval: 20,
    range: 10_000,
    speed: 180,
    targets: 1,
    spawnInterval: 480,
    buildingCost: recipe({ air: 80, fire: 40 }),
    strongAgainst: 'melee',
    countsAs: 'ranged',
    needs: null,
    grows: true,
  },
  armored: {
    health: 200,
    attack: 12,
    attackInterval: 30,
    range: 3_000,
    speed: 120,
    targets: 1,
    spawnInterval: 480,
    buildingCost: recipe({ earth: 90, water: 50 }),
    strongAgainst: 'ranged',
    countsAs: 'armored',
    needs: null,
    grows: true,
  },
  antiArmor: {
    health: 80,
    attack: 16,
    attackInterval: 30,
    range: 5_000,
    speed: 160,
    targets: 1,
    spawnInterval: 480,
    buildingCost: recipe({ water: 60, air: 40 }),
    strongAgainst: 'armored',
    countsAs: 'antiArmor',
    needs: null,
    grows: true,
  },
  stormcaller: {
    health: 100,
    attack: 50,
    attackInterval: 40,
    range: 10_000,
    speed: 160,
    targets: 3,
    spawnInterval: 640,
    buildingCost: recipe({ air: 240, fire: 180 }),
    strongAgainst: 'melee',
    countsAs: 'ranged',
    needs: 'stormcaller',
    grows: false,
  },
};
