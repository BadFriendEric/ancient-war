import { afterEach, describe, expect, it } from 'vitest';
import type { Folder } from '../../src/render/artSets';
import { EXTENTS } from '../../src/render/drawings/beasts/extents';
import { BEASTS, BEASTS_OWN } from '../../src/render/drawings/beasts/set';
import { FINE } from '../../src/render/drawings/fine/set';
import type { Look } from '../../src/render/drawings/levels';
import { PICTURES, SHARPNESS } from '../../src/render/drawings/sparks';
import {
  type DrawnStyle,
  fileSheet,
  flightTicks,
  giftedSheet,
  useDrawnStyle,
} from '../../src/render/fileArt';
import { pack } from '../../src/render/packing';
import { FLIGHT_TICKS, movementOf } from '../../src/render/unitMotion';
import { STRIKE } from '../../src/render/drawings/poses';
import { UNIT_TYPES } from '../../src/sim';

/** The widest and tallest texture that phones support. */
const LARGEST = 4096;
const own = BEASTS_OWN.map((id) => {
  const [folder, level] = id.split('/');
  return { id, folder: folder as Folder, level: Number(level) as Look };
});
const isChampion = (folder: Folder) => folder.startsWith('champion');

afterEach(() => {
  useDrawnStyle(null);
});

describe('Inked Beasts', () => {
  it('draws the four basic units at every level, and both champions before and after they awaken', () => {
    expect(own.filter(({ folder }) => !isChampion(folder))).toHaveLength(4 * 3);
    expect(own.filter(({ folder }) => isChampion(folder))).toHaveLength(2 * 2);
  });

  it('has a measured size for everything it draws', () => {
    expect(Object.keys(EXTENTS).sort()).toEqual([...BEASTS_OWN].sort());
  });

  it('has every movement that version 2 has, except for how a champion falls', () => {
    const names = (style: DrawnStyle, folder: Folder, level: Look) =>
      style.artOf(folder, level)?.movements.map(({ name }) => name) ?? [];
    for (const { folder, level } of own) {
      const usual = names(FINE, folder, level).filter((name) => name !== 'fall');
      expect(names(BEASTS, folder, level)).toEqual(expect.arrayContaining(usual));
    }
  });

  it('fits into the textures of phones', () => {
    useDrawnStyle(BEASTS);
    for (const { folder, level, id } of own) {
      const sheet = fileSheet([folder], level);
      const { width, height } = sheet?.frame ?? { width: LARGEST, height: LARGEST };
      const count = sheet?.movements().reduce((sum, one) => sum + one.count, 0) ?? 0;
      expect(count).toBeGreaterThan(0);
      // Nobody fills a whole frame in all pictures, and what is empty is cut off.
      expect(count * width * height * 0.9, id).toBeLessThanOrEqual(LARGEST ** 2);
    }
  });

  it('borrows from version 2 what it lacks', () => {
    for (const folder of ['tide-spear-lodge', 'ash-hound', 'champion-great-lance'] as const)
      expect(BEASTS.artOf(folder, 1)?.extent).toEqual(FINE.artOf(folder, 1)?.extent);
  });

  it('keeps its look when a unit has a gift, so that a sign has to show it', () => {
    useDrawnStyle(BEASTS);
    expect(giftedSheet('ember-dancer', 2, 'gust')).toBeNull();
    // Special units still are those of version 2, which wear it.
    expect(giftedSheet('ash-hound', 1, 'gust')).not.toBeNull();
  });

  it('puts what flies into the texture of all effects', () => {
    const thrown = Object.values(BEASTS.thrown ?? {});
    const names = [...PICTURES, ...thrown.flatMap(({ pictures }) => pictures)];
    expect(new Set(names.map(({ name }) => name)).size).toBe(names.length);
    for (const { pictureOf, frames, streak } of thrown) {
      for (const level of [1, 2, 3, 7]) {
        const name = pictureOf(level);
        expect(names.map((one) => one.name)).toContain(frames === undefined ? name : `${name}0`);
      }
      if (streak !== undefined) expect(names.map(({ name }) => name)).toContain(streak);
    }
    const { width, height } = pack(
      names.map((one) => ({
        left: 0,
        top: 0,
        width: Math.ceil(one.width * SHARPNESS),
        height: Math.ceil(one.height * SHARPNESS),
      })),
    );
    expect(Math.max(width, height)).toBeLessThanOrEqual(LARGEST);
  });

  it('only changes in its own style who throws before the damage', () => {
    const early = () => UNIT_TYPES.filter((type) => flightTicks(type) > 0);
    useDrawnStyle(FINE);
    expect(early()).toEqual(['ranged']);
    expect(flightTicks('ranged')).toBe(FLIGHT_TICKS);
    useDrawnStyle(BEASTS);
    expect(early().sort()).toEqual(['antiArmor', 'ranged']);
    expect(flightTicks('ranged')).toBe(FLIGHT_TICKS);
  });

  it('lets go of the water exactly as long before the damage as it flies', () => {
    useDrawnStyle(BEASTS);
    const flight = flightTicks('antiArmor');
    const before = {
      ...{ previous: 0, current: 0, interval: 60, shove: null },
      ...{ ticksSinceAttack: 60 - flight - 1, ticksUntilAttack: flight + 1 },
    };
    const thrown = movementOf(before, 1, 1, 'antiArmor', flight);
    expect(thrown?.action).toBe('attack');
    expect(thrown?.phase).toBeCloseTo(STRIKE);
  });
});
