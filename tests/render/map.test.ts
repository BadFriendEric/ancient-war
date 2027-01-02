import { describe, expect, it } from 'vitest';
import {
  areaOf,
  INFO_CORNER,
  POWER_ROW,
  CASTLES,
  nearestOnRoad,
  type PlaceId,
  placePosition,
  PLOTS,
  type Point,
  RIVER,
  ROAD,
  ROAD_WIDTH,
  roadPosition,
} from '../../src/render/map';
import { popupPosition } from '../../src/render/popupPosition';
import { DEFAULT_RULES, ELEMENTS, LANE_LENGTH, PLOT_PLACES, PLOT_ROWS } from '../../src/sim';

const places: PlaceId[] = ['champion', 'tree', 'circle', ...ELEMENTS, ...PLOTS.keys()];
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

describe('the road', () => {
  it('runs from one castle to the other', () => {
    for (const player of [0, 1] as const) {
      expect(distance(roadPosition(player, 0), CASTLES[player])).toBeLessThan(60);
      const enemy = CASTLES[player === 0 ? 1 : 0];
      expect(distance(roadPosition(player, LANE_LENGTH), enemy)).toBeLessThan(60);
    }
  });

  it('is the same road for both players', () => {
    const mine = roadPosition(0, 0.3 * LANE_LENGTH);
    expect(distance(mine, roadPosition(1, 0.7 * LANE_LENGTH))).toBeLessThan(0.001);
  });

  it('covers equal distances for equal progress', () => {
    const steps = Array.from({ length: 21 }, (_, i) => roadPosition(0, (i * LANE_LENGTH) / 20));
    const lengths = steps.slice(1).map((step, i) => distance(step, steps[i] ?? step));
    expect(Math.max(...lengths) / Math.min(...lengths)).toBeLessThan(1.02);
  });

  it('crosses the river exactly halfway', () => {
    const bridge = roadPosition(0, LANE_LENGTH / 2);
    expect(Math.min(...RIVER.map((point) => distance(point, bridge)))).toBeLessThan(0.001);
  });
});

describe('places', () => {
  it('puts plots beside the part of the road where the rules say they are', () => {
    expect(PLOT_PLACES).toHaveLength(PLOTS.length);
    PLOTS.forEach((plot, slot) => {
      const away = Math.abs(nearestOnRoad(plot).at - (PLOT_PLACES[slot] ?? 0));
      expect(away).toBeLessThan(3_000);
    });
    expect(PLOT_ROWS.flat().sort((a, b) => a - b)).toEqual([...PLOTS.keys()]);
    // Neighbours really are next to each other on screen.
    for (const row of PLOT_ROWS) {
      const across = row.map((slot) => placePosition(slot).x);
      expect(across).toEqual([...across].sort((a, b) => a - b));
    }
  });

  it('has one plot for every building slot', () => {
    expect(PLOTS).toHaveLength(DEFAULT_RULES.buildingSlots);
  });

  it('are large enough to tap, on the screen, and do not overlap', () => {
    places.forEach((id, i) => {
      const { x, y } = placePosition(id);
      const { width, height } = areaOf(id);
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(88);
      expect(x).toBeGreaterThanOrEqual(width / 2);
      expect(y + height / 2).toBeLessThanOrEqual(720);
      for (const other of places.slice(i + 1)) {
        const { x: otherX, y: otherY } = placePosition(other);
        const area = areaOf(other);
        const apart =
          2 * Math.abs(x - otherX) >= width + area.width ||
          2 * Math.abs(y - otherY) >= height + area.height;
        expect(apart, `${id} and ${other}`).toBe(true);
      }
    });
  });

  it('keep buildings off the road', () => {
    for (const id of places) {
      const { x, y } = placePosition(id);
      for (const road of ROAD) {
        // The part that stands on the ground. A lodge's skull and horns may rise above it.
        const dx = Math.max(0, Math.abs(road.x - x) - 44);
        const dy = Math.max(0, y - 48 - road.y, road.y - y - 39);
        expect(Math.hypot(dx, dy), String(id)).toBeGreaterThan(ROAD_WIDTH / 2);
      }
    }
  });
});

describe('pop-ups', () => {
  const size = { width: 692, height: 196 };

  it('stay on the screen and never cover the place they belong to', () => {
    for (const id of places) {
      const place = placePosition(id);
      const { x, y } = popupPosition(place, size, []);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + size.width).toBeLessThanOrEqual(1280);
      expect(y + size.height).toBeLessThanOrEqual(720);
      const covered =
        place.x > x && place.x < x + size.width && place.y > y && place.y < y + size.height;
      expect(covered, String(id)).toBe(false);
    }
  });

  it('leave the row with your powers free', () => {
    const { right, width, gap, most, y: top } = POWER_ROW;
    const left = right - most * (width + gap) + gap;
    for (const id of places) {
      const { x, y } = popupPosition(placePosition(id), size, []);
      expect(x + size.width <= left || y + size.height <= top, String(id)).toBe(true);
    }
  });
});

describe('the corner for explanations', () => {
  it('hides no place, no road and no power', () => {
    const { x, y, width, height } = INFO_CORNER;
    // The circle may be covered: what the corner says about a gatherer hides while someone can join.
    for (const id of places.filter((place) => place !== 'circle')) {
      const at = placePosition(id);
      const area = areaOf(id);
      const isFree = at.x + area.width / 2 <= x || at.y + area.height / 2 <= y || at.y > y + height;
      expect(isFree, String(id)).toBe(true);
    }
    expect(ROAD.some((point) => point.x > x && point.y + ROAD_WIDTH / 2 > y)).toBe(false);
    expect(x + width).toBeLessThanOrEqual(1280);
    expect(y + height).toBeLessThan(POWER_ROW.y);
  });
});
