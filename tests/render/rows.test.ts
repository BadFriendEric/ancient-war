import { describe, expect, it } from 'vitest';
import { PLATEAU, roadPosition, toLane } from '../../src/render/map';
import {
  keepClear,
  type RowPlace,
  ROWS,
  signsAbove,
  type Standing,
  standInRows,
} from '../../src/render/rows';

const unit = (id: number, progress: number, type: Standing['type'] = 'melee'): Standing => ({
  id,
  type,
  progress,
});
const crowd = (count: number, apart = 0): Standing[] =>
  Array.from({ length: count }, (_, id) => unit(id, 60_000 - id * apart));
const alone = (units: readonly Standing[]) => standInRows(units, new Map());

describe('the rows of the deep road', () => {
  it('are on the plateau', () => {
    for (const row of ROWS) {
      const { y } = roadPosition(0, 50_000, row);
      expect(y).toBeGreaterThan(PLATEAU.back);
      expect(y).toBeLessThan(PLATEAU.edge);
    }
  });

  it('leave someone alone where they really are, in the row of their kind', () => {
    const rowOf = (type: Standing['type']) => {
      const place = alone([unit(1, 40_000, type)]).get(1);
      expect(place?.progress).toBe(40_000);
      return place?.row ?? NaN;
    };
    // Large ones stand behind small ones.
    expect(rowOf('armored')).toBeLessThan(rowOf('antiArmor'));
    expect(rowOf('antiArmor')).toBeLessThan(rowOf('ranged'));
    expect(rowOf('ranged')).toBeLessThan(rowOf('melee'));
  });

  it('keep large ones behind small ones in a crowd', () => {
    const units = Array.from({ length: 12 }, (_, id) =>
      unit(id, 60_000 - id * 200, id % 2 === 0 ? 'melee' : 'armored'),
    );
    const places = alone(units);
    const middleOf = (type: Standing['type']) => {
      const rows = units
        .filter((one) => one.type === type)
        .map(({ id }) => places.get(id)?.row ?? 0);
      return rows.reduce((sum, row) => sum + row, 0) / rows.length;
    };
    expect(middleOf('armored')).toBeLessThan(middleOf('melee') - 40);
  });

  it('give everyone a place of their own, never in front of their real one', () => {
    const units = crowd(40, 300);
    const places = alone(units);
    expect(places.size).toBe(40);
    for (const { id, progress } of units) {
      expect(places.get(id)?.progress).toBeLessThanOrEqual(progress);
    }
    for (const row of ROWS) {
      const inRow = [...places.values()]
        .filter((place) => place.row === row)
        .map(({ progress }) => progress)
        .sort((a, b) => b - a);
      inRow.slice(1).forEach((progress, i) => {
        expect((inRow[i] ?? 0) - progress).toBeGreaterThanOrEqual(toLane(56) - 0.001);
      });
    }
  });

  it('use all rows in a crowd', () => {
    const used = new Set([...alone(crowd(10)).values()].map(({ row }) => row));
    expect(used.size).toBe(ROWS.length);
  });

  it('do not depend on the order of the units', () => {
    const units = crowd(12);
    expect(alone([...units].reverse())).toEqual(alone(units));
  });

  it('keep giants out of the one at the back', () => {
    const giants = Array.from({ length: 6 }, (_, id) => unit(id, 50_000, 'champion'));
    const rows = [...alone(giants).values()].map(({ row }) => row);
    expect(rows).not.toContain(Math.min(...ROWS));
  });

  it('are kept while everyone walks on', () => {
    const units = crowd(15, 250);
    let places: Map<number, RowPlace> = alone(units);
    const first = new Map([...places].map(([id, { row }]) => [id, row]));
    for (let i = 1; i <= 50; i++) {
      places = standInRows(
        units.map((one) => ({ ...one, progress: one.progress + i * 100 })),
        places,
      );
    }
    for (const [id, { row }] of places) expect(row).toBe(first.get(id));
  });

  it('are kept by most when the first one falls', () => {
    const units = crowd(15, 250);
    const before = alone(units);
    const after = standInRows(units.slice(1), before);
    const moved = [...after].filter(([id, { row }]) => row !== before.get(id)?.row);
    expect(moved.length).toBeLessThanOrEqual(5);
  });
});

describe('signs above groups', () => {
  it('count those of one kind who stand together', () => {
    const at = (kind: string, x: number) => ({ kind, x, y: 250 });
    const signs = signsAbove([at('a', 100), at('a', 130), at('b', 120), at('a', 600)]);
    expect(signs.map(({ kind, units }) => [kind, units.length])).toEqual([
      ['a', 2],
      ['b', 1],
      ['a', 1],
    ]);
    expect(signs[0]?.x).toBe(115);
  });

  it('never cover each other', () => {
    const taken: { x: number; y: number }[] = [];
    for (let i = 0; i < 6; i++) taken.push(keepClear({ x: 600, y: 120 }, taken, -1));
    taken.forEach((one, i) => {
      for (const other of taken.slice(i + 1)) {
        expect(Math.abs(one.x - other.x)).toBeGreaterThanOrEqual(54);
      }
    });
  });
});
