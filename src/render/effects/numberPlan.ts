import type { Point } from '../map';
import { type Blow, BLOW_SIZES, type BlowSize, type BlowTone } from './blows';

/** More numbers than this hide the fight. */
export const MOST_NUMBERS = 12;
/** Everything one enemy takes within this time after the first hit becomes one number. */
const TOGETHER_MS = 500;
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
 * When one blow hits many, each has its own huge number. They are smaller, rise above everyone's
 * head so that the fight stays visible, land softer and go sooner. The first that fits counts.
 */
const CROWDS = [
  { from: 7, height: 42 },
  { from: 3, height: 58 },
];
const CROWD = { ms: 800, above: 24, impact: 1.7, shake: 4, swing: 0.18, settles: 260 };
/** Each further hit makes a number this much larger, up to a limit, and so does a last blow. */
const GROWS = { hit: 0.08, most: 1.4, fatal: 1.25 };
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
/** Numbers stay on the screen, and below the bar at its top. */
const AREA = { left: 30, right: 1_250, top: 100, bottom: 640 };

/** One number on screen. Times are milliseconds of play. */
export interface DamageNumber {
  /** The unit or castle it belongs to. */
  key: string;
  amount: number;
  size: BlowSize;
  tone: BlowTone;
  /** It was, or includes, a last blow. */
  fatal: boolean;
  height: number;
  /** How much larger it is because of further hits and a last blow. */
  grown: number;
  /** How long it stays after its last hit. */
  ms: number;
  from: Point;
  /** Where it comes to rest before it sinks. */
  to: Point;
  /** -1 or 1, for the tilt. */
  side: number;
  age: number;
  sinceHit: number;
}

/** A blow with the place on screen where it landed. */
export interface Landed extends Pick<Blow, 'damage' | 'size' | 'tone' | 'fatal'> {
  key: string;
  at: Point;
  /** -1 or 1: where it was thrown on screen. */
  side: number;
}

const rank = (size: BlowSize) => BLOW_SIZES.indexOf(size);

/**
 * Adds the blows of one moment. A number that is still young grows and snaps again. `random` gives
 * values from 0 to 1, so that no two fly the same way.
 */
export function addBlows(
  numbers: readonly DamageNumber[],
  blows: readonly Landed[],
  random: () => number,
): DamageNumber[] {
  const all = numbers.map((number) => ({ ...number }));
  const struck = blows.filter(({ size }) => size === 'huge');
  const crowd = CROWDS.find(({ from }) => struck.length >= from);
  const roof = Math.min(...struck.map(({ at }) => at.y)) - CROWD.above;
  for (const { key, at, damage, size, tone, fatal, side } of blows) {
    const young = all.find((one) => one.key === key && one.age < TOGETHER_MS);
    const look = LOOKS[size];
    const inCrowd = size === 'huge' ? crowd : undefined;
    const { height } = inCrowd ?? look;
    const ms = inCrowd ? CROWD.ms : look.ms;
    if (young) {
      young.amount += damage;
      young.sinceHit = 0;
      young.fatal ||= fatal;
      young.grown = Math.min(GROWS.most, young.grown + GROWS.hit) * (fatal ? GROWS.fatal : 1);
      if (rank(size) > rank(young.size)) Object.assign(young, { size, tone, height, ms });
      continue;
    }
    const wanted = {
      x: at.x + side * look.far * (0.6 + 0.8 * random()),
      y: inCrowd ? roof : at.y - look.up * (0.6 + 0.8 * random()),
    };
    const number = {
      key,
      amount: damage,
      size,
      tone,
      fatal,
      height,
      grown: fatal ? GROWS.fatal : 1,
      ms,
      from: at,
      side,
      age: 0,
      sinceHit: 0,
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
      .sort((a, b) => rank(b.size) - rank(a.size) || a.sinceHit - b.sinceHit)
      .slice(0, MOST_NUMBERS),
  );
  return numbers.filter((number) => kept.has(number));
}

const widthOf = ({ amount, height }: Pick<DamageNumber, 'amount' | 'height'>): number =>
  String(amount).length * height * DIGIT_WIDTH;

/** The closest place beside or above the wanted one where it covers no other number. */
function findRoom(
  wanted: Point,
  number: Pick<DamageNumber, 'amount' | 'height'>,
  others: readonly DamageNumber[],
): Point {
  const half = widthOf(number) / 2;
  const inside = ({ x, y }: Point): Point => ({
    x: Math.min(AREA.right - half, Math.max(AREA.left + half, x)),
    y: Math.min(AREA.bottom, Math.max(AREA.top, y)),
  });
  /** How much of it other numbers would cover. */
  const covered = ({ x, y }: Point) =>
    others.reduce((sum, other) => {
      const wide = half + widthOf(other) / 2 - Math.abs(other.to.x - x);
      const high = (number.height + other.height) / 2 - Math.abs(other.to.y - y);
      return wide > 0 && high > 0 ? sum + wide * high : sum;
    }, 0);
  let best = inside(wanted);
  let least = covered(best);
  for (let ring = 1; ring <= 5 && least > 0; ring++) {
    for (let i = 0; i <= 6; i++) {
      const angle = (-i * Math.PI) / 6;
      const place = inside({
        x: wanted.x + Math.cos(angle) * ring * half * 1.1,
        y: wanted.y + Math.sin(angle) * ring * number.height * 0.8,
      });
      const cover = covered(place);
      if (cover < least) [best, least] = [place, cover];
    }
  }
  return best;
}

/** Lets time pass, and drops those that are over. */
export function ageNumbers(numbers: readonly DamageNumber[], elapsed: number): DamageNumber[] {
  return numbers
    .map((one) => ({ ...one, age: one.age + elapsed, sinceHit: one.sinceHit + elapsed }))
    .filter(({ sinceHit, ms }) => sinceHit < ms);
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
  const { size, ms, from, to, side, age, sinceHit, grown } = number;
  const { tilt, height } = LOOKS[size];
  const inCrowd = size === 'huge' && number.height < height;
  const { impact, shake, swing, settles }: Force = inCrowd ? CROWD : LOOKS[size];
  const share = sinceHit / ms;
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
  const swung = -Math.sin(settled * Math.PI * 2 * SWINGS) * swing * unrest;
  const shaken = shake * unrest;
  const arc = Math.sin(thrown * Math.PI) * ARC;
  return {
    x: from.x + (to.x - from.x) * thrown + Math.sin(sinceHit / 9) * shaken,
    y:
      from.y +
      (to.y - from.y) * thrown +
      Math.sin(sinceHit / 7) * shaken * 0.7 -
      arc +
      SINKS * late * late,
    scale: grown * (1 + (impact - 1) * snap * snap + swung),
    angle: side * tilt * (0.35 + 0.65 * snap) + Math.sin(sinceHit / 11) * shaken * SHAKE_TILT,
    alpha,
  };
}
