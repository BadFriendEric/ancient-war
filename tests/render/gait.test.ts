import { describe, expect, it } from 'vitest';
import { GATHERING, poseOf } from '../../src/render/drawings/poses';
import { gaitOf, leapAt, settling } from '../../src/render/gait';

describe('how gatherers move', () => {
  it('walks short ways and runs long ones, without hurrying its legs', () => {
    const walk = gaitOf(145, 5, 24);
    expect(walk).toEqual({ stride: 24, leap: 0 });
    for (const distance of [145, 290, 435, 800]) {
      const { stride, leap } = gaitOf(distance, 5, 24);
      expect(distance / 5 / stride).toBeLessThan(2.4);
      expect(leap).toBeLessThan(10);
    }
    expect(gaitOf(435, 5, 24).leap).toBeGreaterThan(0);
    // Testing mode allows walks that take no time.
    expect(Number.isFinite(gaitOf(100, 0, 24).stride)).toBe(true);
  });

  it('touches the ground with every step', () => {
    const gait = { stride: 40, leap: 6 };
    expect([0, 0.25, 0.5, 0.75, 1].map((phase) => Math.round(leapAt(gait, phase)))).toEqual([
      0, 6, 0, 6, 0,
    ]);
  });

  it('settles quickly after it starts something else', () => {
    expect(settling(0)).toBeCloseTo(1);
    expect(settling(50)).toBeLessThan(0.95);
    expect(settling(200)).toBe(1);
    expect(settling(-5)).toBe(1);
  });

  it('digs in one smooth movement that repeats without a jump', () => {
    const pose = (phase: number) => poseOf('gatherer', 'attack', phase, 0);
    const steps = Array.from({ length: 200 }, (_, i) => pose(i / 200));
    steps.forEach((now, i) => {
      const next = steps[(i + 1) % steps.length] ?? now;
      expect(Math.abs(next.lean - now.lean)).toBeLessThan(0.06);
      expect(Math.abs(next.near[1] - now.near[1])).toBeLessThan(0.08);
    });
    // Lowest when the scoop hits the ground.
    expect(pose(GATHERING.dig).crouch).toBeCloseTo(0.72);
    expect(pose(GATHERING.dig).lean).toBeCloseTo(0.72);
  });
});
