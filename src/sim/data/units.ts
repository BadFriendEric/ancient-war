export const UNIT_TYPES = ['melee', 'ranged', 'armored', 'antiArmor'] as const;

/** The units that buildings produce. */
export type UnitType = (typeof UNIT_TYPES)[number];

/** Everything that can stand on the lane. */
export type CombatantType = UnitType | 'champion';

export type Resource = 'food' | 'iron';

export type Resources = Record<Resource, number>;

/** Times are in ticks (20 per second) and distances in lane units (100,000 per lane). */
export interface CombatStats {
  health: number;
  /** Damage per hit, before counters and luck. */
  attack: number;
  attackInterval: number;
  range: number;
  /** Distance per tick. */
  speed: number;
}

export interface UnitStats extends CombatStats {
  /** Time a production building needs per unit. */
  spawnInterval: number;
  /** Price of the production building. Units are then free. */
  buildingCost: Resources;
  /** The unit type this one counters. */
  strongAgainst: UnitType;
}

export const UNITS: Record<UnitType, UnitStats> = {
  melee: {
    health: 100,
    attack: 10,
    attackInterval: 20,
    range: 3_000,
    speed: 200,
    spawnInterval: 160,
    buildingCost: { food: 100, iron: 0 },
    strongAgainst: 'antiArmor',
  },
  ranged: {
    health: 60,
    attack: 10,
    attackInterval: 20,
    range: 10_000,
    speed: 180,
    spawnInterval: 160,
    buildingCost: { food: 125, iron: 0 },
    strongAgainst: 'melee',
  },
  armored: {
    health: 200,
    attack: 12,
    attackInterval: 30,
    range: 3_000,
    speed: 120,
    spawnInterval: 160,
    buildingCost: { food: 100, iron: 100 },
    strongAgainst: 'ranged',
  },
  antiArmor: {
    health: 80,
    attack: 16,
    attackInterval: 30,
    range: 5_000,
    speed: 160,
    spawnInterval: 160,
    buildingCost: { food: 50, iron: 50 },
    strongAgainst: 'armored',
  },
};
