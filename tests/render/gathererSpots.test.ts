import { expect, it } from 'vitest';
import { type Spots, updateSpots } from '../../src/render/gathererSpots';
import { createGatherer } from '../../src/sim';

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
