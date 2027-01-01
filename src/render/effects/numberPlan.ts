import type { Point } from '../map';
import { type Blow, BLOW_SIZES, type BlowSize, type BlowTone } from './blows';

/** More numbers than this hide the fight. */
export const MOST_NUMBERS = 12;
/** Everything one enemy takes within this time after the first hit becomes one number. */
const TOGETHER_MS = 500;
/** Height of the digits in game pixels, how long a number stays after its last hit, and its blow. */
const LOOKS: Record<
  BlowSize,
  { height: number; ms: number; impact: number; far: number; up: number; tilt: number }
> = {
  normal: { height: 28, ms: 700, impact: 1.5, far: 34, up: 30, tilt: 0 },
  double: { height: 40, ms: 800, impact: 1.6, far: 46, up: 40, tilt: 14 },
  huge: { height: 58, ms: 1_400, impact: 2, far: 52, up: 56, tilt: 8 },
};
/**
 * When one blow hits many, each has its own huge number. They are smaller, rise above everyone's
 * head so that the fight stays visible, and go sooner. The first that fits counts.
 */
const CROWDS = [
  { from: 7, height: 34 },
  { from: 3, height: 44 },
];
const CROWD = { ms: 800, above: 24 };
/** Until it has shrunk to its real size, stopped moving, and stopped shaking. */
const SNAP_MS = 100;
const THROW_MS = 260;
const SHAKE = { ms: 220, by: 5 };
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
  height: number;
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
export interface Landed extends Pick<Blow, 'damage' | 'size' | 'tone'> {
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
  for (const { key, at, damage, size, tone, side } of blows) {
    const young = all.find((one) => one.key === key && one.age < TOGETHER_MS);
    const look = LOOKS[size];
    const inCrowd = size === 'huge' ? crowd : undefined;
    const { height } = inCrowd ?? look;
    const ms = inCrowd ? CROWD.ms : look.ms;
    if (young) {
      young.amount += damage;
      young.sinceHit = 0;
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
      height,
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
  const { size, ms, from, to, side, age, sinceHit } = number;
  const { impact, tilt } = LOOKS[size];
  const share = sinceHit / ms;
  const late = Math.max(0, (share - SINKS_AFTER) / (1 - SINKS_AFTER));
  const alpha = 1 - late * late;
  if (calm) {
    // Only rises. Where it ends is the same, so numbers still don't cover each other.
    return { x: to.x, y: to.y + 14 * (1 - Math.min(1, age / ms)), scale: 1, angle: 0, alpha };
  }
  const left = Math.max(0, 1 - age / THROW_MS);
  const thrown = 1 - left * left * left;
  const snap = Math.max(0, 1 - sinceHit / SNAP_MS);
  const shaking = size === 'huge' ? Math.max(0, 1 - sinceHit / SHAKE.ms) * SHAKE.by : 0;
  return {
    x: from.x + (to.x - from.x) * thrown + Math.sin(sinceHit / 9) * shaking,
    y: from.y + (to.y - from.y) * thrown + Math.cos(sinceHit / 7) * shaking + SINKS * late * late,
    scale: 1 + (impact - 1) * snap * snap,
    angle: side * tilt * (0.35 + 0.65 * snap),
    alpha,
  };
}
