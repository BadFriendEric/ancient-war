import { describe, expect, it } from 'vitest';
import type { BlowSize } from '../../src/render/effects/blows';
import {
  addBlows,
  ageNumbers,
  DIGIT_WIDTH,
  type Landed,
  MOST_NUMBERS,
  poseOf,
} from '../../src/render/effects/numberPlan';

const blow = (key: string, damage = 10, size: BlowSize = 'normal', x = 600): Landed => ({
  key,
  damage,
  size,
  tone: 'plain',
  fatal: false,
  at: { x, y: 360 },
  side: 1,
});
const middle = () => 0.5;

describe('damage numbers', () => {
  it('add up what one enemy takes within half a second', () => {
    let numbers = addBlows([], [blow('1-0')], middle);
    numbers = addBlows(ageNumbers(numbers, 400), [blow('1-0', 5), blow('1-1')], middle);
    expect(numbers.map(({ amount }) => amount)).toEqual([15, 10]);
    numbers = addBlows(ageNumbers(numbers, 200), [blow('1-0', 7)], middle);
    expect(numbers.map(({ amount }) => amount)).toEqual([15, 10, 7]);
  });

  it('snap again and take the larger size with each further hit', () => {
    let numbers = ageNumbers(addBlows([], [blow('1-0')], middle), 300);
    const resting = numbers.map((one) => poseOf(one, false).scale);
    numbers = addBlows(numbers, [blow('1-0', 20, 'double')], middle);
    expect(resting).toEqual([1]);
    expect(numbers).toMatchObject([{ size: 'double', amount: 30 }]);
    expect(numbers.map((one) => poseOf(one, false).scale)[0]).toBeGreaterThan(1.4);
  });

  it('never show too many, and drop the small ones first', () => {
    const many = Array.from({ length: MOST_NUMBERS }, (_, i) => blow(`1-${i}`));
    const numbers = addBlows(
      addBlows([], many, middle),
      [blow('1-90', 99, 'huge'), blow('1-91', 99, 'double')],
      middle,
    );
    expect(numbers).toHaveLength(MOST_NUMBERS);
    expect(numbers.filter(({ size }) => size !== 'normal')).toHaveLength(2);
  });

  it('give each of a dozen enemies a huge number that can be read', () => {
    const numbers = addBlows(
      [],
      Array.from({ length: MOST_NUMBERS }, (_, i) => ({
        ...blow(`1-${i}`, 123, 'huge', 600 + 36 * Math.floor(i / 3)),
        at: { x: 600 + 36 * Math.floor(i / 3), y: 340 + 26 * (i % 3) },
      })),
      middle,
    );
    for (const a of numbers) {
      for (const b of numbers) {
        if (a === b) continue;
        const wide = 3 * DIGIT_WIDTH * a.height;
        const overlap =
          Math.max(0, wide - Math.abs(a.to.x - b.to.x)) *
          Math.max(0, a.height - Math.abs(a.to.y - b.to.y));
        expect(overlap / (wide * a.height)).toBeLessThan(0.35);
      }
    }
  });

  it('start at their largest and are gone in the end', () => {
    const [number] = addBlows([], [blow('1-0', 50, 'huge')], middle);
    if (number === undefined) throw new Error('No number');
    expect(poseOf(number, false)).toMatchObject({ scale: 3, alpha: 1 });
    expect(ageNumbers([number], 1_300)).toHaveLength(1);
    expect(ageNumbers([number], 1_400)).toHaveLength(0);
  });

  it('shake and change size harder for stronger blows, and then hold still', () => {
    const unrest = (size: BlowSize, from: number, to: number) => {
      const numbers = addBlows([], [blow('1-0', 50, size)], middle);
      const poses = Array.from({ length: 30 }, (_, i) =>
        ageNumbers(numbers, from + ((to - from) * i) / 30).map((one) => poseOf(one, false)),
      ).flat();
      const range = (values: number[]) => Math.max(...values) - Math.min(...values);
      return {
        tilt: range(poses.map(({ angle }) => angle)),
        scale: range(poses.map(({ scale }) => scale)),
      };
    };
    const [normal, double, huge] = (['normal', 'double', 'huge'] as const).map((size) =>
      unrest(size, 110, 300),
    );
    if (!normal || !double || !huge) throw new Error('No number');
    for (const of of ['tilt', 'scale'] as const) {
      expect(double[of]).toBeGreaterThan(normal[of]);
      expect(huge[of]).toBeGreaterThan(double[of]);
    }
    expect(unrest('huge', 600, 750)).toEqual({ tilt: 0, scale: 0 });
  });

  it('only rise and fade in the calm version', () => {
    const numbers = addBlows([], [blow('1-0', 50, 'huge')], middle);
    const poses = [0, 100, 600, 1_200].flatMap((ms) =>
      ageNumbers(numbers, ms).map((one) => poseOf(one, true)),
    );
    expect(poses.every(({ scale, angle }) => scale === 1 && angle === 0)).toBe(true);
    const heights = poses.map(({ y }) => y);
    expect(heights).toEqual([...heights].sort((a, b) => b - a));
    expect(new Set(poses.map(({ x }) => x)).size).toBe(1);
  });
});
