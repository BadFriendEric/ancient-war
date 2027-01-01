import { expect, it } from 'vitest';
import { type Spots, updateSpots, wayBend } from '../../src/render/gathererSpots';
import { SITES, TREE } from '../../src/render/map';
import { createGatherer, ELEMENTS } from '../../src/sim';

it('keeps everyone in their spot, and gives free ones to those who arrive', () => {
  const spots: Spots = new Map();
  const spotOf = (id: number) => spots.get(id)?.spot;
  const [a, b, c] = [0, 1, 2].map((id) => createGatherer(id, 'fire')) as [
    ReturnType<typeof createGatherer>,
    ReturnType<typeof createGatherer>,
    ReturnType<typeof createGatherer>,
  ];
  updateSpots(spots, [a, b, c]);
  expect([0, 1, 2].map(spotOf)).toEqual([0, 1, 2]);
  updateSpots(spots, [c, b]);
  expect([0, 1, 2].map(spotOf)).toEqual([undefined, 1, 2]);
  updateSpots(spots, [c, b, a, createGatherer(3, 'air')]);
  expect([0, 1, 2, 3].map(spotOf)).toEqual([0, 1, 2, 0]);
  updateSpots(spots, [createGatherer(1, 'air')]);
  expect(spotOf(1)).toBe(0);
});

it('leads nobody through the tree or a site on the way to another', () => {
  for (const from of ELEMENTS) {
    for (const to of ELEMENTS) {
      if (from === to) continue;
      const [start, end] = [SITES[from], SITES[to]];
      const between = [
        TREE,
        ...ELEMENTS.filter((one) => one !== from && one !== to).map((one) => SITES[one]),
      ];
      for (const { x, y } of between) {
        const share = (x - start.x) / (end.x - start.x);
        if (share <= 0 || share >= 1) continue;
        const feet =
          start.y + (end.y - start.y) * share + Math.sin(share * Math.PI) * wayBend(start, end);
        // Behind its middle or in front of it, but never at the same depth.
        expect(Math.abs(feet - y), `${from} to ${to}`).toBeGreaterThan(20);
      }
    }
  }
});
