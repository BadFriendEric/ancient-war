import { type CombatantType, isSummon, type PlayerId } from '../sim';

const MOVE_MS = { climb: 600, fall: 850, land: 1, summon: 650 } as const;
const SPLASH_MS = 450;
/** Where a throw begins, in pixels from where it lands, and how high it goes above that line. */
const THROW = { back: 330, up: 90, arc: 90, tilt: 70 };

/**
 * Out of the water of a Mirror Pool or the Return of the Tide, from the sky, already there after a
 * flight over the enemy, or called by a dance.
 */
export type ArrivalKind = 'climb' | 'fall' | 'land' | 'summon';

export interface Arrival {
  kind: ArrivalKind;
  /** Milliseconds of play. */
  age: number;
}

/** How a unit that is seen for the first time got here, or `null` if it came from its castle. */
export function arrivalOf({
  type,
  copy,
  risen,
  landsIn,
}: {
  readonly type: CombatantType;
  readonly copy: boolean;
  readonly risen: boolean;
  readonly landsIn: number | null;
}): ArrivalKind | null {
  if (isSummon(type) || type === 'smallGolem') return 'summon';
  if (copy || risen) return 'climb';
  return landsIn === null ? null : 'fall';
}

export function isOver({ kind, age }: Arrival): boolean {
  return age >= MOVE_MS[kind] + SPLASH_MS;
}

/**
 * How far from its place a unit is drawn, in pixels, how far it is tilted, in degrees, and how much
 * its landing has spread, from 0 to 1.
 */
export function arrivalPose(
  { kind, age }: Arrival,
  player: PlayerId,
): { x: number; y: number; tilt: number; alpha: number; splash: number } {
  const t = Math.min(1, age / MOVE_MS[kind]);
  const splash = Math.min(1, Math.max(0, age - (kind === 'fall' ? MOVE_MS.fall : 0)) / SPLASH_MS);
  const left = 1 - t;
  if (kind === 'climb') return { x: 0, y: 40 * left * left, tilt: 0, alpha: t, splash };
  // Its own pictures show how it appears.
  if (kind === 'land' || kind === 'summon') return { x: 0, y: 0, tilt: 0, alpha: 1, splash };
  const backwards = player === 0 ? -1 : 1;
  return {
    x: backwards * THROW.back * left,
    y: -THROW.up * left - 4 * THROW.arc * t * left,
    tilt: backwards * THROW.tilt * left,
    alpha: Math.min(1, 6 * t),
    splash,
  };
}
