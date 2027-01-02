// How creatures move from pose to pose.
import { clamp, lerp, type Point } from '../../draw';
import { luck, mix, type Color } from '../brush';

export { clamp, lerp, luck };
/** When a blow lands, as in the rules. */
export { STRIKE } from '../../poses';

/** Starts and ends slowly. */
export const smooth = (t: number): number => { const k = clamp(t); return k * k * (3 - 2 * k); };
/** How far `t` is between two moments, from 0 to 1. */
export const span = (t: number, from: number, to: number): number => clamp((t - from) / (to - from));
/** Goes up to 1 and back between two moments. */
export const bump = (t: number, from: number, to: number): number => Math.sin(span(t, from, to) * Math.PI);
export const mixPoint = (a: Point, b: Point, k: number): Point => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
/** Legs and wings on the other side are darker. */
export const shaded = (far: boolean, color: Color, dark = '#14182e', k = 0.34): Color => (far ? mix(color, dark, k) : color);

/** A pose: numbers and points by their names. */
export type Pose<P> = Readonly<Record<keyof P, number | Point>>;
/** A pose at a moment from 0 to 1. `fast` rushes into it, as a blow does. */
export type Key<P> = readonly [when: number, pose: P, how?: 'fast'];

/** Fills in what a list of poses doesn't mention. */
export const keys = <P extends object>(rest: P, list: readonly (readonly [when: number, pose: Partial<P>, how?: 'fast'])[]): Key<P>[] =>
  list.map(([when, pose, how]) => (how === undefined ? [when, { ...rest, ...pose }] : [when, { ...rest, ...pose }, how]));

/** How to get from pose to pose. Another style can have its own way. */
export type Play = <P extends Pose<P>>(list: readonly Key<P>[], t: number) => P;
/** The pose at a moment. */
export function keyed<P extends Pose<P>>(list: readonly Key<P>[], t: number): P {
  const i = Math.max(0, list.findLastIndex(([when]) => when <= t));
  const from = list[i] as Key<P>;
  const to = list[i + 1];
  if (to === undefined) return from[1];
  const raw = (t - from[0]) / (to[0] - from[0]);
  const k = to[2] === 'fast' ? raw * raw : smooth(raw);
  const names = Object.keys(from[1]) as (keyof P)[];
  return Object.fromEntries(names.map((name) => {
    const [a, b] = [from[1][name], to[1][name]] as [number | Point, number | Point];
    return [name, typeof a === 'number' || typeof b === 'number' ? lerp(Number(a), Number(b), k) : mixPoint(a, b, k)];
  })) as P;
}
