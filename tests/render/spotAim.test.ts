import { describe, expect, it } from 'vitest';
import { nearestOnRoad, PLOTS, roadPosition } from '../../src/render/map';
import { AIM_REACH, aimAt, KEEP_REACH } from '../../src/render/spotAim';
import { LANE_LENGTH } from '../../src/sim';

describe('aiming at the road', () => {
  it('finds the same place on the road again, also from beside it', () => {
    for (const across of [-60, 0, 60]) {
      for (let at = 5_000; at <= 95_000; at += 5_000) {
        const found = aimAt(roadPosition(0, at, across));
        expect(Math.abs((found ?? NaN) - at)).toBeLessThan(400);
        expect(Number.isInteger(found)).toBe(true);
      }
    }
  });

  it('never leaves the road, whatever is tapped', () => {
    for (const x of [-50, 0, 640, 1280, 1400]) {
      const { at } = nearestOnRoad({ x, y: 270 });
      expect(at).toBeGreaterThanOrEqual(0);
      expect(at).toBeLessThanOrEqual(LANE_LENGTH);
    }
  });

  it('leaves the lodges free to tap, and lets you slide a little further', () => {
    for (const plot of PLOTS) {
      expect(aimAt(plot)).toBeNull();
    }
    const beside = roadPosition(0, 50_000, (AIM_REACH + KEEP_REACH) / 2);
    expect(aimAt(beside)).toBeNull();
    expect(aimAt(beside, KEEP_REACH)).not.toBeNull();
  });
});
