import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES, GIFTS, infusionsFor } from '../../src/sim';
import { type Folder, FOLDERS } from '../../src/render/artSets';
import { EXTENTS } from '../../src/render/drawings/fine/extents';
import { FINE } from '../../src/render/drawings/fine/set';
import { villageSheet } from '../../src/render/villageSheet';
import {
  drawnStyle,
  fileSheet,
  giftedSheet,
  landFile,
  useDrawnStyle,
} from '../../src/render/fileArt';

/**
 * Gatherers are drawn for each element instead, and marks are the same in every style. A champion
 * that has awakened stays as it was in all but the newest style.
 */
const NOT_NEEDED: readonly string[] = [
  'gatherer',
  'champion-awake',
  'champion-awake-enemy',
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

describe('Beast Cloaks 2', () => {
  it('has everything that a set can replace, at every level', () => {
    for (const { folder, level, movements } of everything) {
      const names = FINE.artOf(folder, level)?.movements.map(({ name }) => name) ?? [];
      // Only light wakes the face of the Spirit Tree, so it needs no other pictures.
      const needed = folder === 'spirit-face' ? ['idle'] : movements;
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

  it('lets every unit wear the gift of each infusion, from level 2 on', () => {
    useDrawnStyle(FINE);
    const units = [
      ['melee', 'ember-dancer'],
      ['ranged', 'wind-slinger'],
      ['armored', 'stone-bearer'],
      ['antiArmor', 'tide-spear'],
    ] as const;
    for (const [type, folder] of units) {
      for (const gift of infusionsFor(type, DEFAULT_RULES).map((element) => GIFTS[element])) {
        for (const level of [2, 3] as const) {
          expect(EXTENTS).toHaveProperty([`${folder}/${level}/${gift}`]);
          const sheet = giftedSheet(folder, level, gift);
          expect(sheet?.key).not.toBe(fileSheet([folder], level)?.key);
          const { width, height } = sheet?.frame ?? { width: LARGEST, height: LARGEST };
          const count = sheet?.movements().reduce((sum, one) => sum + one.count, 0) ?? 0;
          expect(Math.ceil(count / Math.floor(LARGEST / width)) * height).toBeLessThanOrEqual(
            LARGEST,
          );
        }
      }
    }
  });

  it('lets special units and beasts wear theirs too, in the cloth of each tribe', () => {
    useDrawnStyle(FINE);
    const worn = (['ashHound', 'spiritHealer', 'hawkRider', 'ramBearer', 'beastNest'] as const).map(
      (type) => infusionsFor(type, DEFAULT_RULES).map((element) => GIFTS[element]),
    );
    const folders = ['ash-hound', 'spirit-healer', 'hawk-rider', 'ram-bearer', 'beast'] as const;
    folders.forEach((folder, i) => {
      expect(worn[i]).toHaveLength(3);
      for (const gift of worn[i] ?? []) {
        for (const one of [folder, `${folder}-enemy`] as const) {
          expect(EXTENTS).toHaveProperty([`${one}/1/${gift}`]);
          expect(giftedSheet(one, 1, gift)?.has('fall')).toBe(true);
        }
      }
    });
  });

  it('makes way for version 1', () => {
    useDrawnStyle(null);
    expect(drawnStyle()).toBeNull();
    expect(fileSheet(['stone-bearer'], 3)).toBeNull();
    expect(giftedSheet('stone-bearer', 3, 'embers')).toBeNull();
  });

  it('lends the tree and the creatures to every other style', () => {
    useDrawnStyle(null);
    for (const folder of ['spirit-tree', 'spirit-face-enemy', 'moss-goat'] as const) {
      expect(villageSheet(folder).pictureOf('idle', 0)).toBe('idle0');
    }
  });
});
