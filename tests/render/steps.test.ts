import { describe, expect, it } from 'vitest';
import { toLane } from '../../src/render/map';
import { driftTo, type Floating, glide, type Places } from '../../src/render/steps';

/** Where someone is on the road after each frame. */
function drift(ms: number, frames: number, to: { back: number; across: number }) {
  const places: Places = new Map([[1, { back: 0, across: 0, speed: { back: 0, across: 0 } }]]);
  return Array.from({ length: frames }, () => driftTo(places, 1, to, ms / frames));
}

describe('drifting to a better place', () => {
  const to = { back: toLane(60), across: 54 };

  it('lets newcomers start in the middle of the road', () => {
    expect(driftTo(new Map(), 1, { back: 500, across: 27 }, 0)).toMatchObject({
      back: 500,
      across: 0,
    });
  });

  it('is never in a hurry', () => {
    const ways = drift(8_000, 480, to).map(({ across }) => across);
    const steps = ways.map((at, i) => at - (ways[i - 1] ?? 0));
    // In pixels for each of 60 frames a second: at most 16 a second.
    expect(Math.max(...steps)).toBeLessThanOrEqual(16 / 60 + 0.001);
    // It sets off gently, never turns back, and arrives.
    expect(steps[0]).toBeLessThan(0.05);
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    expect(ways.at(-1)).toBeGreaterThan(51);
    expect(ways.at(-1)).toBeLessThanOrEqual(54);
  });

  it('takes about as long at any frame rate, and no time passes in a pause', () => {
    const slow = drift(3_000, 60, to).at(-1);
    const fast = drift(3_000, 360, to).at(-1);
    expect(Math.abs((slow?.across ?? 0) - (fast?.across ?? 0))).toBeLessThan(2);
    expect(drift(0, 5, to).at(-1)?.across).toBe(0);
  });
});

describe('the sign of a group', () => {
  const sign: Floating = { kind: 'melee', x: 100, y: 200 };

  it('glides, but not from another kind of group or from far away', () => {
    expect(glide([{ ...sign, x: 60, y: 180 }], sign, 50, 0.5)).toEqual({ ...sign, x: 80, y: 190 });
    expect(glide([{ ...sign, x: 60, kind: 'ranged' }], sign, 50, 0.5)).toEqual(sign);
    expect(glide([{ ...sign, x: 20 }], sign, 50, 0.5)).toEqual(sign);
  });
});
