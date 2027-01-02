import { describe, expect, it } from 'vitest';
import { arrivalOf, arrivalPose, isOver } from '../../src/render/arrivals';

describe('arrivals', () => {
  it('notices who did not walk from the castle', () => {
    expect(arrivalOf({ type: 'melee', copy: false, risen: false, landsIn: null })).toBeNull();
    expect(arrivalOf({ type: 'melee', copy: false, risen: false, landsIn: 16 })).toBe('fall');
    expect(arrivalOf({ type: 'melee', copy: true, risen: false, landsIn: null })).toBe('climb');
    expect(arrivalOf({ type: 'melee', copy: false, risen: true, landsIn: null })).toBe('climb');
    expect(arrivalOf({ type: 'sandWorm', copy: false, risen: false, landsIn: null })).toBe(
      'summon',
    );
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
