import type { ElementType } from '../../sim';
import type { Point } from '../map';
import { type Blow, BLOW_SIZES, type BlowSize } from './blows';

/** More numbers than this hide the fight. */
export const MOST_NUMBERS = 12;
/**
 * Each hit within this time after the last one adds to the same number, which so climbs on and on:
 * 68, 131, 205. After the longest time a new one begins, or it would never end in a large fight.
 */
export const TOGETHER_MS = 500;
const LONGEST_MS = 2_000;
/** Enemies who stand this close to each other share a number, in pixels. */
const SHARED = 90;
/** Hits that follow faster than this add up, but the number only snaps once for them. */
const STEP_MS = 130;
/** How hard a number lands. */
interface Force {
  /** Its size at the moment of the hit, compared with its real size. */
  impact: number;
  /** How far it shakes, in game pixels, and how much its size swings. */
  shake: number;
  swing: number;
  /** Until it has settled. */
  settles: number;
}
/** Height of the digits in game pixels, and how long a number stays after its last hit. */
const LOOKS: Record<
  BlowSize,
  Force & { height: number; ms: number; far: number; up: number; tilt: number }
> = {
  normal: {
    ...{ height: 34, ms: 700, far: 40, up: 32, tilt: 6 },
    ...{ impact: 1.8, shake: 3, swing: 0.2, settles: 170 },
  },
  double: {
    ...{ height: 54, ms: 900, far: 56, up: 44, tilt: 14 },
    ...{ impact: 2.4, shake: 8, swing: 0.32, settles: 320 },
  },
  huge: {
    ...{ height: 86, ms: 1_400, far: 60, up: 60, tilt: 8 },
    ...{ impact: 3, shake: 13, swing: 0.4, settles: 480 },
  },
};
/**
 * Each further hit makes a number this much larger and shakes it this much harder, up to a limit.
 * A last blow makes it larger too.
 */
const GROWS = { size: 0.1, most: 1.6, shake: 0.25, hardest: 2.25, fatal: 1.2 };
/** How hard a further hit lands. The number is already there, so it snaps less than at first. */
const FURTHER = { impact: 1.45, shake: 5, settles: 260 };
/** Once a number that climbed is complete, it pops a last time, and stays a little longer. */
const POP = { ms: 240, size: 0.3, stays: 400 };
/** The burst behind a strong hit and behind the last pop, compared with the height of the number. */
const BURST = { ms: 230, from: 0.9, to: 1.8, hits: 3 };
/** While it settles, its size swings this often: too small, too large, and so on. */
const SWINGS = 1.5;
/** Each shaken pixel also tilts it by this many degrees. */
const SHAKE_TILT = 0.9;
/** How high it flies above a straight line. */
const ARC = 20;
/** Until it has shrunk to its real size, and until it has stopped moving. */
const SNAP_MS = 110;
const THROW_MS = 260;
/** After this share of its time it sinks and fades. */
const SINKS_AFTER = 0.55;
const SINKS = 16;
/** Width of a digit, compared with its height. */
export const DIGIT_WIDTH = 0.6;
/** Numbers stay on the screen, */
const AREA = { left: 30, right: 1_250, top: 40, bottom: 640 };
/** and below the clock in their upper right corner. */
const CLOCK = { left: 1_175, bottom: 100 };

/** One number on screen. Times are milliseconds of play. */
export interface DamageNumber {
  /** The unit or castle that was hit first. */
  key: string;
  isCastle: boolean;
  amount: number;
  /** How much of it each element did. `gold` is everything without one. */
  parts: Partial<Record<ElementType | 'gold', number>>;
  size: BlowSize;
  /** It was, or includes, a last blow. */
  fatal: boolean;
  height: number;
  /** How many times it has snapped. */
  hits: number;
  /** How long it stays after its last hit. */
  ms: number;
  from: Point;
  /** Where it comes to rest before it sinks. */
  to: Point;
  /** -1 or 1, for the tilt. */
  side: number;
  age: number;
  /** Since it last snapped, and since anything was last added. */
  sinceHit: number;
  sinceLast: number;
}

/** A blow with the place on screen where it landed. */
export interface Landed extends Pick<Blow, 'damage' | 'size' | 'element' | 'fatal'> {
  key: string;
  isCastle: boolean;
  at: Point;
  /** -1 or 1: where it was thrown on screen. */
  side: number;
}

const rank = (size: BlowSize) => BLOW_SIZES.indexOf(size);

/**
 * Adds the blows of one moment. A number that still climbs takes them in and snaps again. `random` gives
 * values from 0 to 1, so that no two fly the same way.
 */
export function addBlows(
  numbers: readonly DamageNumber[],
  blows: readonly Landed[],
  random: () => number,
): DamageNumber[] {
  const all = numbers.map((number) => ({ ...number }));
  for (const { key, isCastle, at, damage, size, element, fatal, side } of blows) {
    const { height, ms, far, up } = LOOKS[size];
    const part = element ?? 'gold';
    const climbing = all.filter(
      (one) => one.isCastle === isCastle && one.sinceLast < TOGETHER_MS && one.age < LONGEST_MS,
    );
    const away = ({ from }: DamageNumber) => Math.hypot(from.x - at.x, from.y - at.y);
    const [near] = climbing.filter((one) => away(one) <= SHARED).sort((a, b) => away(a) - away(b));
    const same = climbing.find((one) => one.key === key) ?? near;
    if (same) {
      same.amount += damage;
      same.parts = { ...same.parts, [part]: (same.parts[part] ?? 0) + damage };
      same.fatal ||= fatal;
      same.sinceLast = 0;
      if (same.sinceHit >= STEP_MS) {
        same.hits += 1;
        same.sinceHit = 0;
      }
      if (rank(size) > rank(same.size)) Object.assign(same, { size, height, ms });
      continue;
    }
    const wanted = {
      x: at.x + side * far * (0.6 + 0.8 * random()),
      y: at.y - up * (0.6 + 0.8 * random()),
    };
    const number = {
      ...{ key, isCastle, amount: damage, parts: { [part]: damage }, size, fatal, height, ms },
      ...{ hits: 1, from: at, side, age: 0, sinceHit: 0, sinceLast: 0 },
    };
    all.push({ ...number, to: findRoom(wanted, number, all) });
  }
  return mostImportant(all);
}

/** Small ones go first, and among those the oldest. */
function mostImportant(numbers: DamageNumber[]): DamageNumber[] {
  if (numbers.length <= MOST_NUMBERS) return numbers;
  const kept = new Set(
    [...numbers]
      .sort((a, b) => rank(b.size) - rank(a.size) || a.sinceLast - b.sinceLast)
      .slice(0, MOST_NUMBERS),
  );
  return numbers.filter((number) => kept.has(number));
}

const widthOf = ({ amount, height }: Pick<DamageNumber, 'amount' | 'height'>): number =>
  String(amount).length * height * DIGIT_WIDTH;

/** Moves the middle of something this large to where all of it can be seen. */
function inside({ x, y }: Point, half: number, height: number): Point {
  const at = Math.min(AREA.right - half, Math.max(AREA.left + half, x));
  const top = at + half > CLOCK.left ? CLOCK.bottom + height / 2 : AREA.top;
  return { x: at, y: Math.min(AREA.bottom, Math.max(top, y)) };
}

/** The closest place beside or above the wanted one where it covers no other number. */
function findRoom(
  wanted: Point,
  number: Pick<DamageNumber, 'amount' | 'height'>,
  others: readonly DamageNumber[],
): Point {
  const half = widthOf(number) / 2;
  /** How much of it other numbers would cover. */
  const covered = ({ x, y }: Point) =>
    others.reduce((sum, other) => {
      const wide = half + widthOf(other) / 2 - Math.abs(other.to.x - x);
      const high = (number.height + other.height) / 2 - Math.abs(other.to.y - y);
      return wide > 0 && high > 0 ? sum + wide * high : sum;
    }, 0);
  let best = inside(wanted, half, number.height);
  let least = covered(best);
  for (let ring = 1; ring <= 5 && least > 0; ring++) {
    for (let i = 0; i <= 6; i++) {
      const angle = (-i * Math.PI) / 6;
      const moved = {
        x: wanted.x + Math.cos(angle) * ring * half * 1.1,
        y: wanted.y + Math.sin(angle) * ring * number.height * 0.8,
      };
      const place = inside(moved, half, number.height);
      const cover = covered(place);
      if (cover < least) [best, least] = [place, cover];
    }
  }
  return best;
}

/** The element that did most of it, or `gold`. */
export function colorPart({ parts }: Pick<DamageNumber, 'parts'>): ElementType | 'gold' {
  const [most] = (Object.entries(parts) as [ElementType | 'gold', number][]).sort(
    ([, a], [, b]) => b - a,
  );
  return most?.[0] ?? 'gold';
}

/** How long it stays after the last hit. */
const staysFor = ({ ms, hits }: DamageNumber): number => ms + (hits > 1 ? POP.stays : 0);

/** Lets time pass, and drops those that are over. */
export function ageNumbers(numbers: readonly DamageNumber[], elapsed: number): DamageNumber[] {
  return numbers
    .map((one) => ({
      ...one,
      age: one.age + elapsed,
      sinceHit: one.sinceHit + elapsed,
      sinceLast: one.sinceLast + elapsed,
    }))
    .filter((one) => one.sinceLast < staysFor(one));
}

/** How much larger it is because of further hits and a last blow. */
const grownBy = ({ hits, fatal }: DamageNumber): number =>
  Math.min(GROWS.most, 1 + GROWS.size * (hits - 1)) * (fatal ? GROWS.fatal : 1);

/** How far the last pop is, from 0 to 1, or null before and after it. */
function popOf({ hits, sinceLast }: DamageNumber): number | null {
  const t = (sinceLast - TOGETHER_MS) / POP.ms;
  return hits > 1 && t >= 0 && t < 1 ? t : null;
}

export interface NumberPose extends Point {
  /** Compared with its real size. */
  scale: number;
  /** In degrees. */
  angle: number;
  alpha: number;
}

/** How a number is drawn now. It is largest at the moment of the hit, and never fades in. */
export function poseOf(number: DamageNumber, calm: boolean): NumberPose {
  const { size, ms, from, side, age, sinceHit, sinceLast, hits } = number;
  const look = LOOKS[size];
  const grown = grownBy(number);
  // It may have grown longer and larger since it found its place.
  const to = inside(number.to, (widthOf(number) * grown) / 2, number.height * grown);
  const isFirst = hits === 1;
  const { impact, settles } = isFirst ? look : FURTHER;
  const harder = Math.min(GROWS.hardest, 1 + GROWS.shake * (hits - 1));
  const shake = isFirst ? look.shake : Math.max(FURTHER.shake, look.shake * 0.6) * harder;
  const share = sinceLast / staysFor(number);
  const late = Math.max(0, (share - SINKS_AFTER) / (1 - SINKS_AFTER));
  const alpha = 1 - late * late;
  if (calm) {
    // Only rises. Where it ends is the same, so numbers still don't cover each other.
    return {
      x: to.x,
      y: to.y + 14 * (1 - Math.min(1, age / ms)),
      scale: grown,
      angle: 0,
      alpha,
    };
  }
  const left = Math.max(0, 1 - age / THROW_MS);
  const thrown = 1 - left * left * left;
  const snap = Math.max(0, 1 - sinceHit / SNAP_MS);
  // Both start strong and die down, like something heavy that lands.
  const settled = Math.min(1, Math.max(0, (sinceHit - SNAP_MS) / settles));
  const unrest = (1 - settled) * (1 - settled);
  const swung = -Math.sin(settled * Math.PI * 2 * SWINGS) * look.swing * unrest;
  const shaken = shake * unrest;
  const arc = Math.sin(thrown * Math.PI) * ARC;
  const popped = POP.size * Math.sin(Math.PI * (popOf(number) ?? 0));
  return {
    x: from.x + (to.x - from.x) * thrown + Math.sin(sinceHit / 9) * shaken,
    y:
      from.y +
      (to.y - from.y) * thrown +
      Math.sin(sinceHit / 7) * shaken * 0.7 -
      arc +
      SINKS * late * late,
    scale: grown * (1 + (impact - 1) * snap * snap + swung + popped),
    angle: side * look.tilt * (0.35 + 0.65 * snap) + Math.sin(sinceHit / 11) * shaken * SHAKE_TILT,
    alpha,
  };
}

export interface Burst {
  /** From its middle to the tips, in pixels. */
  reach: number;
  alpha: number;
}

/**
 * The burst behind a number, or null. Only a strong first hit and the last pop after several hits
 * have one, so that it never flickers.
 */
export function burstOf(number: DamageNumber, calm: boolean): Burst | null {
  if (calm) return null;
  const pop = number.hits >= BURST.hits ? popOf(number) : null;
  const first = number.size === 'normal' ? 1 : number.age / BURST.ms;
  const t = pop ?? first;
  if (t >= 1) return null;
  const reach = number.height * grownBy(number) * (BURST.from + (BURST.to - BURST.from) * t);
  return { reach, alpha: 1 - t * t };
}
