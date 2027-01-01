import { describe, expect, it } from 'vitest';
import type { Folder } from '../../src/render/artSets';
import { EXTENTS } from '../../src/render/drawings/ink/extents';
import { INK, INK_OWN } from '../../src/render/drawings/ink/set';
import { FINE } from '../../src/render/drawings/fine/set';
import { fileSheet, useDrawnStyle } from '../../src/render/fileArt';
import type { Look } from '../../src/render/drawings/levels';

/** The widest and tallest texture that phones support. */
const LARGEST = 4096;
const own = INK_OWN.map((id) => {
  const [folder, level] = id.split('/');
  return { id, folder: folder as Folder, level: Number(level) as Look };
});

describe('Beast Cloaks 3', () => {
  it('has a measured size for everything it draws', () => {
    for (const { id } of own) expect(EXTENTS).toHaveProperty([id]);
  });

  it('has every movement that version 2 has', () => {
    const names = (style: typeof INK, folder: Folder, level: Look) =>
      style.artOf(folder, level)?.movements.map(({ name }) => name) ?? [];
    for (const { folder, level } of own)
      expect(names(INK, folder, level)).toEqual(expect.arrayContaining(names(FINE, folder, level)));
  });

  it('fits into the textures of phones', () => {
    useDrawnStyle(INK);
    for (const { folder, level, id } of own) {
      const sheet = fileSheet([folder], level);
      const { width, height } = sheet?.frame ?? { width: LARGEST, height: LARGEST };
      const count = sheet?.movements().reduce((sum, one) => sum + one.count, 0) ?? 0;
      expect(count).toBeGreaterThan(0);
      const rows = Math.ceil(count / Math.floor(LARGEST / width));
      expect(rows * height, id).toBeLessThanOrEqual(LARGEST);
    }
  });

  it('borrows from version 2 what it lacks, and everything that wears a gift', () => {
    expect(INK.artOf('castle', 1)?.extent).toEqual(FINE.artOf('castle', 1)?.extent);
    expect(INK.artOf('ember-dancer', 2, 'embers')?.extent).toEqual(
      FINE.artOf('ember-dancer', 2, 'embers')?.extent,
    );
  });
});
