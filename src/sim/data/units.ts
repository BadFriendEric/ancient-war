export const UNIT_TYPES = ['melee', 'ranged', 'armored', 'antiArmor'] as const;

export type UnitType = (typeof UNIT_TYPES)[number];

/** Times are in ticks (20 per second) and distances in lane units (100,000 per lane). */
export interface UnitStats {
  health: number;
  /** Damage per hit, before counters and luck. */
  attack: number;
  attackInterval: number;
  range: number;
  /** Distance per tick. */
  speed: number;
  /** Time a production building needs per unit. */
  spawnInterval: number;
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
    strongAgainst: 'antiArmor',
  },
  ranged: {
    health: 60,
    attack: 10,
    attackInterval: 20,
    range: 10_000,
    speed: 180,
    spawnInterval: 160,
    strongAgainst: 'melee',
  },
  armored: {
    health: 200,
    attack: 12,
    attackInterval: 30,
    range: 3_000,
    speed: 120,
    spawnInterval: 160,
    strongAgainst: 'ranged',
  },
  antiArmor: {
    health: 80,
    attack: 16,
    attackInterval: 30,
    range: 5_000,
    speed: 160,
    spawnInterval: 160,
    strongAgainst: 'armored',
  },
};
