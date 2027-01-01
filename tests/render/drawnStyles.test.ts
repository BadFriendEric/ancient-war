import { describe, expect, it } from 'vitest';
import { type Folder, FOLDERS } from '../../src/render/artSets';
import { EXTENTS } from '../../src/render/drawings/fine/extents';
import { FINE } from '../../src/render/drawings/fine/set';
import { COMBINATIONS } from '../../src/render/evolutions';
import { drawnStyle, fileSheet, landFile, useDrawnStyle } from '../../src/render/fileArt';
import { brewing, roaring, STAGES } from '../../src/render/lodgeMoves';

/**
 * Gatherers are drawn for each element instead, marks are the same in every style, and baskets are
 * only stand-ins so far.
 */
const NOT_NEEDED: readonly string[] = [
  'gatherer',
  'reach-mark',
  'reach-mark-enemy',
  'reach-end',
  'reach-end-enemy',
  'neighbour-mark',
  'neighbour-link',
  'fire-basket',
  'water-basket',
  'earth-basket',
  'air-basket',
];
const everything = Object.entries(FOLDERS).flatMap(([folder, { levels, movements }]) =>
  NOT_NEEDED.includes(folder)
    ? []
    : levels.map((level) => ({
        folder: folder as Folder,
        level,
        movements: [...movements] as string[],
      })),
);
/** The widest and tallest texture that phones support. */
const LARGEST = 4096;

describe('Beast Cloaks 2', () => {
  it('has everything that a set can replace, at every level', () => {
    for (const { folder, level, movements } of everything) {
      const names = FINE.artOf(folder, level)?.movements.map(({ name }) => name) ?? [];
      // The great lodge has other names, one for each combination of elements.
      const needed = folder === 'great-lodge' ? ['idle'] : movements;
      expect([folder, level, names]).toEqual([folder, level, expect.arrayContaining(needed)]);
    }
  });

  it('fits into the textures of phones', () => {
    useDrawnStyle(FINE);
    for (const { folder, level } of everything) {
      const sheet = fileSheet([folder], level);
      const { width, height } = sheet?.frame ?? { width: 0, height: 0 };
      const count = sheet?.movements().reduce((sum, one) => sum + one.count, 0) ?? 0;
      const rows = Math.ceil(count / Math.floor(LARGEST / width));
      expect(width).toBeGreaterThan(0);
      expect(rows * height, folder).toBeLessThanOrEqual(LARGEST);
    }
  });

  it('has a measured size for everything it draws', () => {
    for (const { folder, level } of everything)
      expect(EXTENTS).toHaveProperty(`${folder}/${level}`);
  });

  it('shows pictures that exist, in every movement', () => {
    useDrawnStyle(FINE);
    expect(drawnStyle()).not.toBeNull();
    expect(landFile()).toBeNull();
    const sheet = fileSheet(['stone-bearer'], 3);
    expect(sheet?.pictureOf('attack', 0)).toBe('attack0');
    expect(sheet?.pictureOf('attack', 1)).toBe(`attack${(sheet?.count('attack') ?? 0) - 1}`);
    expect(sheet?.has('dance')).toBe(false);
    expect(sheet?.pictureOf('dance', 0)).toBe('idle0');
    // Without pictures of their own, the enemy's look like yours.
    expect(fileSheet(['champion-enemy', 'champion'])?.key).toContain('champion-enemy');
  });

  it('makes way for version 1', () => {
    useDrawnStyle(null);
    expect(drawnStyle()).toBeNull();
    expect(fileSheet(['stone-bearer'], 3)).toBeNull();
  });

  it('brews every combination of elements in the great lodge', () => {
    useDrawnStyle(FINE);
    const sheet = fileSheet(['great-lodge']);
    for (const learned of COMBINATIONS) {
      for (const name of [roaring(learned), ...STAGES.map((_, i) => brewing(learned, i))]) {
        expect([name, sheet?.has(name)]).toEqual([name, true]);
      }
    }
  });
});
