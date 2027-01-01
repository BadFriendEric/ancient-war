import { describe, expect, it } from 'vitest';
import { followHealth, startTrail } from '../../src/render/healthTrail';

describe('health bars', () => {
  it('drop at once, and keep what was lost pale for a moment', () => {
    let trail = followHealth(startTrail(1), 0.7, 16);
    expect(trail).toMatchObject({ shown: 0.7, pale: 1 });
    trail = followHealth(trail, 0.7, 280);
    expect(trail.pale).toBe(1);
    trail = followHealth(trail, 0.5, 16);
    trail = followHealth(trail, 0.5, 280);
    expect(trail).toMatchObject({ shown: 0.5, pale: 1 });
    for (let i = 0; i < 20; i++) trail = followHealth(trail, 0.5, 16);
    expect(trail.pale).toBe(0.5);
  });

  it('grow smoothly while healing, without a pale part', () => {
    const trail = followHealth(startTrail(0.5), 0.8, 100);
    expect(trail.shown).toBeCloseTo(0.55);
    expect(trail.pale).toBe(trail.shown);
  });
});
