import { type Elements, type ElementType, recipe } from './elements';
import type { GreatTrick } from './tricks';
import type { Growth } from './tree';

/** One for each element. */
export const BASIC_TYPES = ['melee', 'ranged', 'armored', 'antiArmor'] as const;
/** Each does something that no other unit does. Their lodges have one level. */
export const SPECIAL_TYPES = ['ashHound', 'spiritHealer', 'hawkRider', 'ramBearer'] as const;
export const UNIT_TYPES = [...BASIC_TYPES, 'stormcaller', ...SPECIAL_TYPES] as const;

export type SpecialType = (typeof SPECIAL_TYPES)[number];

/** The units that buildings produce. */
export type UnitType = (typeof UNIT_TYPES)[number];

export function isSpecial(type: CombatantType): type is SpecialType {
  return SPECIAL_TYPES.some((special) => special === type);
}

/** Creatures that answer a dance at the ritual circle. */
export const SUMMON_TYPES = ['frostSpirit', 'sandWorm', 'groveGiant'] as const;

export type SummonType = (typeof SUMMON_TYPES)[number];

export function isSummon(type: CombatantType): type is SummonType {
  return SUMMON_TYPES.some((summon) => summon === type);
}

/** They beat no element and none beats them, and much that works on units doesn't work on them. */
export type Giant = 'champion' | 'smallGolem' | 'beast' | SummonType;

/** Everything that can stand on the lane. */
export type CombatantType = UnitType | Giant;

export function isGiant(type: CombatantType): type is Giant {
  return type === 'champion' || type === 'smallGolem' || type === 'beast' || isSummon(type);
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

/**
 * What a unit does on the road. A healer never attacks: its attack is how much it heals. A breaker
 * walks past everyone and only attacks the castle.
 */
export type Role = 'fighter' | 'healer' | 'breaker';

/** How a unit flies over the enemy's front line, once in its life. */
export interface Swoop {
  /** It takes off when someone of the middle or back line is at most this far ahead. */
  reach: number;
  /** How long it is in the air. */
  ticks: number;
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
  /** As in `HutStats`. */
  chapter: number;
  /** What it learns at level 3. Without one, its lodge has no levels. */
  greatTrick: GreatTrick | null;
  role: Role;
  /** How many come out of the lodge together. */
  pack: number;
  /** `null` for everyone who stays on the ground. */
  swoop: Swoop | null;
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
    chapter: 0,
    greatTrick: 'lastBlaze',
    role: 'fighter',
    pack: 1,
    swoop: null,
  },
  ranged: {
    health: 120,
    attack: 23,
    attackInterval: 22,
    range: 35_000,
    speed: 160,
    targets: 1,
    spawnInterval: 1_200,
    element: 'air',
    specialCost: null,
    needs: null,
    chapter: 0,
    greatTrick: 'whirlwind',
    role: 'fighter',
    pack: 1,
    swoop: null,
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
    chapter: 0,
    greatTrick: 'livingWall',
    role: 'fighter',
    pack: 1,
    swoop: null,
  },
  antiArmor: {
    health: 260,
    attack: 84,
    attackInterval: 60,
    range: 17_000,
    speed: 140,
    targets: 1,
    spawnInterval: 960,
    element: 'water',
    specialCost: null,
    needs: null,
    chapter: 0,
    greatTrick: 'riptide',
    role: 'fighter',
    pack: 1,
    swoop: null,
  },
  stormcaller: {
    health: 450,
    attack: 150,
    attackInterval: 40,
    range: 24_000,
    speed: 160,
    targets: 3,
    spawnInterval: 1_200,
    element: 'air',
    specialCost: recipe({ air: 240, fire: 180 }),
    needs: 'stormcaller',
    chapter: 0,
    greatTrick: null,
    role: 'fighter',
    pack: 1,
    swoop: null,
  },
  hawkRider: {
    health: 240,
    attack: 135,
    attackInterval: 44,
    range: 3_000,
    speed: 240,
    targets: 1,
    spawnInterval: 960,
    element: 'air',
    specialCost: recipe({ air: 120, fire: 80 }),
    needs: null,
    chapter: 2,
    greatTrick: null,
    role: 'fighter',
    pack: 1,
    swoop: { reach: 40_000, ticks: 24 },
  },
  ashHound: {
    health: 90,
    attack: 16,
    attackInterval: 20,
    range: 3_000,
    speed: 460,
    targets: 1,
    spawnInterval: 600,
    element: 'fire',
    specialCost: null,
    needs: null,
    chapter: 0,
    greatTrick: null,
    role: 'fighter',
    pack: 3,
    swoop: null,
  },
  spiritHealer: {
    health: 160,
    attack: 50,
    attackInterval: 40,
    range: 30_000,
    speed: 160,
    targets: 1,
    spawnInterval: 1_200,
    element: 'water',
    specialCost: recipe({ water: 120, earth: 80 }),
    needs: null,
    chapter: 2,
    greatTrick: null,
    role: 'healer',
    pack: 1,
    swoop: null,
  },
  ramBearer: {
    health: 1_800,
    attack: 300,
    attackInterval: 60,
    range: 3_000,
    speed: 130,
    targets: 1,
    spawnInterval: 1_200,
    element: 'earth',
    specialCost: recipe({ earth: 120, fire: 80 }),
    needs: null,
    chapter: 2,
    greatTrick: null,
    role: 'breaker',
    pack: 1,
    swoop: null,
  },
};

/** All giants fight. */
export function roleOf(type: CombatantType): Role {
  return isGiant(type) ? 'fighter' : UNITS[type].role;
}
