import { describe, expect, it } from 'vitest';
import { type Floating, glide, type Places, shareOf, stepTo } from '../../src/render/steps';

describe('stepping to a new place', () => {
  it('puts newcomers in their place at once', () => {
    const to = { back: 500, across: 27 };
    expect(stepTo(new Map(), 1, to, 0)).toEqual(to);
  });

  it('arrives after about a fifth of a second, at any frame rate', () => {
    const after = (ms: number, frames: number) => {
      const places: Places = new Map([[1, { back: 0, across: 0 }]]);
      for (let i = 0; i < frames; i++) {
        stepTo(places, 1, { back: 100, across: 54 }, shareOf(ms / frames));
      }
      return places.get(1)?.back ?? 0;
    };
    expect(after(210, 6)).toBeGreaterThan(94);
    expect(after(210, 30)).toBeCloseTo(after(210, 6));
    // Nobody moves while the game is paused.
    expect(after(0, 5)).toBe(0);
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
