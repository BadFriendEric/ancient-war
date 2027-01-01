import { describe, expect, it } from 'vitest';
import { type Standing, tappedGatherer } from '../../src/render/gathererTaps';
import { SITES } from '../../src/render/map';

const { x, y } = SITES.fire;
const at = (id: number, dx: number, site: Standing['site'] = 'fire'): Standing => ({
  id,
  x: x + dx,
  y: y + 10,
  site,
});

describe('a tap', () => {
  const crowd = [at(3, 54), at(1, -54), at(2, -27)];

  it('means the nearest gatherer, anywhere on a site where someone works', () => {
    expect(tappedGatherer({ x: x - 60, y }, 'fire', crowd, null, null)).toBe(1);
    expect(tappedGatherer({ x: x + 60, y }, 'fire', crowd, null, null)).toBe(3);
    expect(tappedGatherer({ x, y: y - 60 }, 'fire', [at(1, -54)], null, null)).toBe(1);
  });

  it('on whoever is selected means the next one', () => {
    const tap = { x: x - 60, y };
    expect(tappedGatherer(tap, 'fire', crowd, 1, null)).toBe(2);
    expect(tappedGatherer({ x: x - 27, y }, 'fire', crowd, 2, null)).toBe(3);
    expect(tappedGatherer({ x: x + 54, y }, 'fire', crowd, 3, null)).toBe(1);
    expect(tappedGatherer(tap, 'fire', [at(1, -54)], 1, null)).toBeNull();
  });

  it('on the same spot again reaches everyone in turn', () => {
    const tap = { x: x - 60, y };
    const seen: (number | null)[] = [];
    let selected: number | null = null;
    for (let i = 0; i < 4; i++) {
      selected = tappedGatherer(tap, 'fire', crowd, selected, i === 0 ? null : tap);
      seen.push(selected);
    }
    expect(seen).toEqual([1, 2, 3, 1]);
  });

  it('elsewhere means the nearest one there, not the next', () => {
    const last = { x: x - 60, y };
    expect(tappedGatherer({ x: x + 60, y }, 'fire', crowd, 1, last)).toBe(3);
  });

  it('means nobody at an empty site, or far from everyone', () => {
    expect(tappedGatherer(SITES.water, 'water', crowd, null, null)).toBeNull();
    expect(tappedGatherer({ x: 900, y: 100 }, null, crowd, null, null)).toBeNull();
  });

  it('also finds those who walk, on open land and past a site', () => {
    const walker = at(4, 145, null);
    expect(tappedGatherer({ x: walker.x + 20, y: walker.y }, null, [walker], null, null)).toBe(4);
    const { water } = SITES;
    const passing = { ...walker, x: water.x + 20, y: water.y + 30 };
    expect(tappedGatherer(water, 'water', [passing], null, null)).toBe(4);
  });
});
