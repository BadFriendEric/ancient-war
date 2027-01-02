import { describe, expect, it } from 'vitest';
import { shotsOf } from '../../src/render/bake';
import type { Place } from '../../src/render/packing';
import { loadPaintedStyle, numbersOf, placeAt } from '../../src/render/pictures';

describe('painted pictures', () => {
  it('finds every place again', () => {
    const places: Place[] = [
      { x: 0, y: 1, left: -1, top: 3, width: 40, height: 50 },
      { x: 41, y: 1, left: 2, top: 0, width: 30, height: 20 },
    ];
    const numbers = numbersOf(places);
    expect(places.map((_, i) => placeAt(numbers, i))).toEqual(places);
    expect(placeAt(numbers, 2)).toBeNull();
    expect(placeAt(undefined, 0)).toBeNull();
  });

  it('are only there in a build, so everything is drawn in the tests', async () => {
    expect(await loadPaintedStyle('beast-cloaks-2')).toBeNull();
  });
});

describe('shotsOf', () => {
  it('names each picture of a movement, and tells it when it is', () => {
    const phases: number[] = [];
    const shots = shotsOf({
      key: 'test',
      frame: { width: 10, height: 10, x: 5, y: 5 },
      scale: 1,
      movements: () => [
        { name: 'idle', count: 1, paint: (_, phase) => phases.push(phase) },
        { name: 'walk', count: 4, paint: (_, phase) => phases.push(phase) },
      ],
    });
    expect(shots.map(({ name }) => name)).toEqual(['idle0', 'walk0', 'walk1', 'walk2', 'walk3']);
    for (const { paint } of shots) paint({} as CanvasRenderingContext2D);
    expect(phases).toEqual([0, 0, 0.25, 0.5, 0.75]);
  });
});
