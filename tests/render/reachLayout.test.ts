import { describe, expect, it } from 'vitest';
import { layReaches, type Reach } from '../../src/render/reachLayout';
import { LANE_LENGTH } from '../../src/sim';

const fire: Reach = { player: 0, at: 41_000, reach: 12_000, element: 'fire', strength: 1 };

describe('the marks of how far defences reach', () => {
  it('stay inside the reach, and close it at both ends', () => {
    const marks = layReaches([fire]);
    const edges = marks.filter(({ kind }) => kind === 'edge').map(({ at }) => at);
    expect(edges.length).toBeGreaterThan(5);
    expect(Math.min(...edges)).toBeGreaterThanOrEqual(29_000);
    expect(Math.max(...edges)).toBeLessThanOrEqual(53_000);
    expect(marks.filter(({ kind }) => kind === 'end').map(({ at }) => at)).toEqual([
      29_000, 53_000,
    ]);
  });

  it('have no end at a castle', () => {
    const marks = layReaches([{ ...fire, at: 12_000 }]);
    expect(marks.filter(({ kind }) => kind === 'end')).toHaveLength(1);
    expect(marks.every(({ at }) => at >= 0 && at <= LANE_LENGTH)).toBe(true);
  });

  it('take turns where defences of two elements reach', () => {
    const marks = layReaches([fire, { ...fire, element: 'water', strength: 0.5 }]);
    const edges = marks.filter(({ kind }) => kind === 'edge');
    expect(new Set(edges.map(({ at }) => at)).size).toBe(edges.length);
    expect(new Set(edges.map(({ element }) => element))).toEqual(new Set(['fire', 'water']));
    const ends = marks.filter(({ kind }) => kind === 'end').map(({ at }) => at);
    expect(new Set(ends).size).toBe(4);
  });

  it('only close what several defences of one element reach together', () => {
    const marks = layReaches([fire, { ...fire, at: 26_000 }]);
    expect(marks.filter(({ kind }) => kind === 'end').map(({ at }) => at)).toEqual([
      53_000, 14_000,
    ]);
  });

  it('are as strong as the strongest of the same element, and never mix players', () => {
    const marks = layReaches([{ ...fire, strength: 0.25 }, fire, { ...fire, player: 1 }]);
    expect(marks.every(({ strength }) => strength === 1)).toBe(true);
    const [own, theirs] = [0, 1].map((player) => marks.filter((one) => one.player === player));
    expect(own).toHaveLength(theirs?.length ?? 0);
  });
});
