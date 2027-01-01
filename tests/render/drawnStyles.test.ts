import { describe, expect, it } from 'vitest';
import { DRAWN_STYLES } from '../../src/dev/drawnStyles';
import { SET_NAMES } from '../../src/dev/artFiles';
import { type Folder, FOLDERS } from '../../src/render/artSets';
import { EXTENTS } from '../../src/render/drawings/fine/extents';
import { COMBINATIONS } from '../../src/render/evolutions';
import { drawnStyle, fileSheet, landFile, useDrawnStyle } from '../../src/render/fileArt';
import { brewing, roaring, STAGES } from '../../src/render/lodgeMoves';

/** Gatherers are drawn for each element instead, and marks are the same in every style. */
const NOT_NEEDED: readonly string[] = [
  'gatherer',
  'reach-mark',
  'reach-mark-enemy',
  'reach-end',
  'reach-end-enemy',
  'neighbour-mark',
  'neighbour-link',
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

describe.each(DRAWN_STYLES)('the style $id', ({ id, load }) => {
  it('has a name that no set of files uses', () => {
    expect(SET_NAMES).not.toContain(id);
  });

  it('has everything that a set can replace, at every level', async () => {
    const style = await load();
    for (const { folder, level, movements } of everything) {
      const names = style.artOf(folder, level)?.movements.map(({ name }) => name) ?? [];
      // The great lodge has other names, one for each combination of elements.
      const needed = folder === 'great-lodge' ? ['idle'] : movements;
      expect([folder, level, names]).toEqual([folder, level, expect.arrayContaining(needed)]);
    }
  });

  it('fits into the textures of phones', async () => {
    useDrawnStyle(await load());
    for (const { folder, level } of everything) {
      const sheet = fileSheet([folder], level);
      const { width, height } = sheet?.frame ?? { width: 0, height: 0 };
      const count = sheet?.movements().reduce((sum, one) => sum + one.count, 0) ?? 0;
      const rows = Math.ceil(count / Math.floor(LARGEST / width));
      expect(width).toBeGreaterThan(0);
      expect(rows * height, folder).toBeLessThanOrEqual(LARGEST);
    }
  });
});

describe('Beast Cloaks 2', () => {
  it('has a measured size for everything it draws', () => {
    for (const { folder, level } of everything)
      expect(EXTENTS).toHaveProperty(`${folder}/${level}`);
  });

  it('shows pictures that exist, in every movement', async () => {
    const [choice] = DRAWN_STYLES;
    if (choice === undefined) throw new Error('There is no style');
    useDrawnStyle(await choice.load());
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

  it('brews every combination of elements in the great lodge', async () => {
    useDrawnStyle((await DRAWN_STYLES[0]?.load()) ?? { artOf: () => null, paintLand: () => 0 });
    const sheet = fileSheet(['great-lodge']);
    for (const learned of COMBINATIONS) {
      for (const name of [roaring(learned), ...STAGES.map((_, i) => brewing(learned, i))]) {
        expect([name, sheet?.has(name)]).toEqual([name, true]);
      }
    }
  });
});
