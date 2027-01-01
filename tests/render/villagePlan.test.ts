import { describe, expect, it } from 'vitest';
import {
  areaOf,
  nearestOnRoad,
  type PlaceId,
  placePosition,
  PLOTS,
  type Point,
  ROAD_WIDTH,
} from '../../src/render/map';
import { FURNITURE, GOATS, hopper, HOPPERS } from '../../src/render/villagePlan';
import { ELEMENTS } from '../../src/sim';

const places: PlaceId[] = ['champion', 'tree', ...ELEMENTS, ...PLOTS.keys()];

describe('what only makes the village look lived in', () => {
  it('stands on the screen, off the road, and where nobody taps', () => {
    const all: Point[] = [...FURNITURE, ...GOATS, ...HOPPERS.flat()];
    for (const { x, y } of all) {
      const where = `${x}, ${y}`;
      expect(x > 0 && x < 1280 && y > 0 && y < 720, where).toBe(true);
      expect(nearestOnRoad({ x, y }).distance, where).toBeGreaterThan(ROAD_WIDTH);
      for (const id of places) {
        const at = placePosition(id);
        const { width, height } = areaOf(id);
        const isInside = Math.abs(at.x - x) < width / 2 && Math.abs(at.y - y) < height / 2;
        expect(isInside, `${where} at ${id}`).toBe(false);
      }
    }
  });
});

describe('a leaf-ear', () => {
  const [a, b] = [
    { x: 100, y: 500 },
    { x: 60, y: 510 },
  ];

  it('sits for a while, and then hops to the next place and back', () => {
    expect(hopper([a, b], 0)).toEqual({ at: a, hop: null, isLeft: true });
    expect(hopper([a, b], 5)).toEqual({ at: b, hop: null, isLeft: false });
    expect(hopper([a, b], 10).at).toEqual(a);
  });

  it('never jumps further than a small hop between two pictures', () => {
    let last = a;
    for (let i = 0; i <= 600; i++) {
      const { at, hop } = hopper([a, b], i / 60);
      expect(Math.hypot(at.x - last.x, at.y - last.y)).toBeLessThan(3);
      if (hop !== null) expect(hop).toBeLessThanOrEqual(1);
      last = at;
    }
  });
});
