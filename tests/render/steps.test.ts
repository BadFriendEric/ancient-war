import { describe, expect, it } from 'vitest';
import { formation } from '../../src/render/stacks';
import { assign, type Centre, glide, type Places, shareOf, stepTo } from '../../src/render/steps';

const group = (...ids: number[]) => ids.map((id) => ({ id }));

/** Puts everyone in their place at once. */
function arrange(ids: number[], places: Places = new Map()): Places {
  const units = group(...ids);
  for (const { unit, back, across } of assign(units, formation(units.length), places)) {
    places.set(unit.id, { back, across });
  }
  return places;
}

describe('places in a group', () => {
  it('fills rows from the front', () => {
    const places = arrange([1, 2, 3, 4]);
    expect([1, 2, 3, 4].map((id) => places.get(id)?.back)).toEqual([0, 0, 0, 1]);
    expect([1, 2, 3].map((id) => places.get(id)?.across)).toEqual([-1, 0, 1]);
  });

  it('gives every unit exactly one place, up to the most that are drawn', () => {
    for (let count = 1; count <= 12; count++) {
      const units = group(...Array.from({ length: count }, (_, i) => i));
      const placed = assign(units, formation(count), new Map());
      expect(placed).toHaveLength(formation(count).length);
      expect(new Set(placed.map(({ unit }) => unit.id)).size).toBe(placed.length);
    }
  });

  it('moves nobody when two units of a row overtake each other', () => {
    const places = arrange([1, 2, 3]);
    const before = structuredClone(places);
    expect(arrange([2, 1, 3], places)).toEqual(before);
  });

  it('lets someone from behind step up when a unit falls, while the others stay', () => {
    const places = arrange([1, 2, 3, 4, 5, 6]);
    // The left one falls, and the left one behind it steps up.
    arrange([2, 3, 4, 5, 6], places);
    expect(places.get(4)).toEqual({ back: 0, across: -1 });
    expect(places.get(2)).toEqual({ back: 0, across: 0 });
    expect(places.get(3)).toEqual({ back: 0, across: 1 });
  });
});

describe('stepping to a new place', () => {
  it('puts newcomers in their place at once', () => {
    const to = { back: 500, across: 1 };
    expect(stepTo(new Map(), 1, to, 0)).toEqual(to);
  });

  it('arrives after about a fifth of a second, at any frame rate', () => {
    const after = (ms: number, frames: number) => {
      const places: Places = new Map([[1, { back: 0, across: 0 }]]);
      for (let i = 0; i < frames; i++) {
        stepTo(places, 1, { back: 100, across: 1 }, shareOf(ms / frames));
      }
      return places.get(1)?.back ?? 0;
    };
    expect(after(210, 6)).toBeGreaterThan(94);
    expect(after(210, 30)).toBeCloseTo(after(210, 6));
    // Nobody moves while the game is paused.
    expect(after(0, 5)).toBe(0);
  });

  it('lets the symbol of a group glide, but not from another kind of group', () => {
    const centre: Centre = { type: 'melee', level: 1, infusion: null, at: 100 };
    const near = { ...centre, at: 60 };
    expect(glide([near], centre, 50, 0.5)).toBe(80);
    expect(glide([{ ...near, level: 2 }], centre, 50, 0.5)).toBe(100);
    expect(glide([{ ...near, at: 20 }], centre, 50, 0.5)).toBe(100);
  });
});
