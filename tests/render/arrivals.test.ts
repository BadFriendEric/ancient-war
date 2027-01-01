import { describe, expect, it } from 'vitest';
import { arrivalOf, arrivalPose, isOver } from '../../src/render/arrivals';

describe('arrivals', () => {
  it('notices who did not walk from the castle', () => {
    expect(arrivalOf({ copy: false, progress: 300 })).toBeNull();
    expect(arrivalOf({ copy: false, progress: 40_000 })).toBe('fall');
    expect(arrivalOf({ copy: true, progress: 0 })).toBe('climb');
  });

  it.each(['climb', 'fall'] as const)('ends exactly in place after a %s', (kind) => {
    for (const player of [0, 1] as const) {
      const pose = arrivalPose({ kind, age: 5_000 }, player);
      expect(Math.abs(pose.x) + Math.abs(pose.y) + Math.abs(pose.tilt)).toBe(0);
      expect(pose).toMatchObject({ alpha: 1, splash: 1 });
    }
    expect(isOver({ kind, age: 0 })).toBe(false);
    expect(isOver({ kind, age: 5_000 })).toBe(true);
  });
});
