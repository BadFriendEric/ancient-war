import { describe, expect, it } from 'vitest';
import { TREE } from '../../src/render/map';
import { type Bud, budFolder, budPlace, BUDS, climb, fruitPlace } from '../../src/render/treePlan';

const SCALE = 0.4;
const WIDTH = 1280;
const HEIGHT = 720;
const screen = ([x, y]: readonly [number, number]) => ({
  x: TREE.x + x * SCALE,
  y: TREE.y + y * SCALE,
});
const at = (bud: Bud) => screen(budPlace(bud));
const gap = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

describe('the buds of the Spirit Tree', () => {
  it('has 16 with pictures of their own', () => {
    expect(new Set(BUDS.map(budFolder)).size).toBe(16);
  });

  it('keeps the two that are offered together far enough apart to tap', () => {
    for (const army of BUDS.filter(({ twig }) => twig === 'army')) {
      for (const village of BUDS) {
        if (village.twig !== 'village' || village.element !== army.element) continue;
        expect(gap(at(army), at(village))).toBeGreaterThanOrEqual(88);
      }
    }
  });

  it('shows all open ones side by side', () => {
    for (const [i, bud] of BUDS.entries()) {
      for (const other of BUDS.slice(i + 1)) {
        expect(
          gap(at(bud), at(other)),
          `${budFolder(bud)} ${budFolder(other)}`,
        ).toBeGreaterThanOrEqual(24);
      }
    }
  });

  it('keeps ripe fruit far enough apart to tap', () => {
    const fruit = (['fire', 'water', 'earth'] as const).map((one) => screen(fruitPlace(one)));
    for (const [i, one] of fruit.entries()) {
      for (const other of fruit.slice(i + 1)) expect(gap(one, other)).toBeGreaterThanOrEqual(88);
    }
  });

  it('stays on the screen', () => {
    for (const bud of BUDS) {
      const { x, y } = at(bud);
      expect(Math.min(x, y, WIDTH - x, HEIGHT - y)).toBeGreaterThan(44);
    }
  });

  it('ends every climb at the bud', () => {
    for (const bud of BUDS) expect(climb(bud).at(-1)).toEqual(budPlace(bud));
  });
});
