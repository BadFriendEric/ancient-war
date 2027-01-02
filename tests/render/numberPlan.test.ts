import { describe, expect, it } from 'vitest';
import type { BlowSize } from '../../src/render/effects/blows';
import {
  addBlows,
  ageNumbers,
  burstOf,
  colorPart,
  type DamageNumber,
  DIGIT_WIDTH,
  type Landed,
  MOST_NUMBERS,
  poseOf,
} from '../../src/render/effects/numberPlan';

const blow = (key: string, damage = 10, size: BlowSize = 'normal', x = 600): Landed => ({
  key,
  isCastle: false,
  damage,
  size,
  element: null,
  fatal: false,
  at: { x, y: 360 },
  side: 1,
});
const middle = () => 0.5;

describe('damage numbers', () => {
  /** Lets hits of 10 follow each other, so many milliseconds apart. */
  const combo = (count: number, apart: number, size: BlowSize = 'normal'): DamageNumber[] => {
    let numbers: DamageNumber[] = [];
    for (let i = 0; i < count; i++) {
      numbers = addBlows(ageNumbers(numbers, i === 0 ? 0 : apart), [blow('1-0', 10, size)], middle);
    }
    return numbers;
  };

  it('climb as long as each hit follows within half a second', () => {
    const amounts: number[] = [];
    let numbers: DamageNumber[] = [];
    for (const damage of [68, 63, 74]) {
      numbers = addBlows(ageNumbers(numbers, 400), [blow('1-0', damage)], middle);
      amounts.push(numbers[0]?.amount ?? 0);
    }
    expect(amounts).toEqual([68, 131, 205]);
    numbers = addBlows(ageNumbers(numbers, 500), [blow('1-0', 7)], middle);
    expect(numbers.map(({ amount }) => amount)).toEqual([205, 7]);
  });

  it('begin again after a while, however fast the hits follow', () => {
    const last = combo(30, 100);
    expect(last.length).toBeGreaterThan(1);
    expect(last.reduce((sum, { amount }) => sum + amount, 0)).toBe(300);
  });

  it('are shared by enemies who stand close together, but never with the castle', () => {
    const hits = [blow('1-0'), blow('1-1', 5, 'normal', 660), blow('1-2', 7, 'normal', 800)];
    const numbers = addBlows([], [...hits, { ...blow('1-castle'), isCastle: true }], middle);
    expect(numbers.map(({ amount }) => amount)).toEqual([15, 7, 10]);
  });

  it('snap again with each hit, each time larger and harder', () => {
    const resting = ageNumbers(combo(1, 0), 300).map((one) => poseOf(one, false).scale);
    expect(resting).toEqual([1]);
    const peaks = [2, 3, 4].map(
      (count) => combo(count, 300).map((one) => poseOf(one, false).scale)[0],
    );
    expect(peaks[0]).toBeGreaterThan(1.4);
    expect(peaks[1]).toBeGreaterThan(peaks[0] ?? 0);
    expect(peaks[2]).toBeGreaterThan(peaks[1] ?? 0);
    const tilts = [2, 4].map((count) => {
      const angles = Array.from({ length: 30 }, (_, i) =>
        ageNumbers(combo(count, 300), 110 + i * 5).map((one) => poseOf(one, false).angle),
      ).flat();
      return Math.max(...angles) - Math.min(...angles);
    });
    expect(tilts[1]).toBeGreaterThan(tilts[0] ?? 0);
  });

  it('take the larger size', () => {
    const numbers = addBlows(combo(1, 0), [blow('1-0', 20, 'double')], middle);
    expect(numbers).toMatchObject([{ size: 'double', amount: 30 }]);
  });

  it('have the colour of the element that did the most', () => {
    const of = (element: Landed['element'], damage: number) => ({
      ...blow('1-0', damage),
      element,
    });
    const [number] = addBlows([], [of('fire', 30), of('water', 20), of('water', 15)], middle);
    if (number === undefined) throw new Error('No number');
    expect(colorPart(number)).toBe('water');
    expect(addBlows([], [blow('1-0')], middle).map(colorPart)).toEqual(['gold']);
  });

  it('pop a last time once they are complete, and burst if they climbed far or hit hard', () => {
    const scale = (numbers: DamageNumber[], ms: number) =>
      ageNumbers(numbers, ms).map((one) => poseOf(one, false).scale)[0] ?? 0;
    expect(scale(combo(3, 300), 620)).toBeGreaterThan(scale(combo(3, 300), 490) * 1.2);
    expect(scale(combo(1, 0), 620)).toBe(1);
    const bursts = (numbers: DamageNumber[], ms: number, calm = false) =>
      ageNumbers(numbers, ms).some((one) => burstOf(one, calm) !== null);
    expect(bursts(combo(3, 300), 620)).toBe(true);
    expect(bursts(combo(3, 300), 300)).toBe(false);
    expect(bursts(combo(1, 0), 50)).toBe(false);
    expect(bursts(combo(1, 0, 'huge'), 50)).toBe(true);
    expect(bursts(combo(1, 0, 'huge'), 50, true)).toBe(false);
  });

  it('stay on the screen and clear of the clock, however long they get', () => {
    const hit = { ...blow('1-castle', 900, 'double', 1_200), isCastle: true };
    let numbers = addBlows([], [{ ...hit, at: { x: 1_200, y: 120 } }], middle);
    for (let i = 0; i < 5; i++) {
      numbers = addBlows(ageNumbers(numbers, 300), [{ ...hit, at: { x: 1_200, y: 120 } }], middle);
    }
    const [number] = ageNumbers(numbers, 450);
    if (number === undefined) throw new Error('No number');
    const { x, y, scale } = poseOf(number, false);
    const size = number.height * scale;
    expect(number.amount).toBe(5_400);
    expect(x + (4 * size * DIGIT_WIDTH) / 2).toBeLessThanOrEqual(1_255);
    expect(y - size / 2).toBeGreaterThan(95);
  });

  it('never show too many, and drop the small ones first', () => {
    const many = Array.from({ length: MOST_NUMBERS }, (_, i) =>
      blow(`1-${i}`, 10, 'normal', i * 95),
    );
    const numbers = addBlows(
      addBlows([], many, middle),
      [blow('1-90', 99, 'huge', 1_140), blow('1-91', 99, 'double', 1_235)],
      middle,
    );
    expect(numbers).toHaveLength(MOST_NUMBERS);
    expect(numbers.filter(({ size }) => size !== 'normal')).toHaveLength(2);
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
