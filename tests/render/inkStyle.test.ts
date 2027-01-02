import { describe, expect, it } from 'vitest';
import { ELEMENTS, FORMS, type Gift, GIFTS, type Power, powerId, WILD_CARDS } from '../../src/sim';
import type { Folder } from '../../src/render/artSets';
import { USUAL_CLASH } from '../../src/render/drawings/clash';
import { frameAround } from '../../src/render/bake';
import { EXTENTS } from '../../src/render/drawings/ink/extents';
import { INK_GIFT_EFFECTS } from '../../src/render/drawings/ink/giftEffects';
import { INK, INK_OWN, wearsGifts } from '../../src/render/drawings/ink/set';
import { GIFT_EFFECTS } from '../../src/render/drawings/fine/giftEffects';
import { FINE } from '../../src/render/drawings/fine/set';
import { INK_PICTURES } from '../../src/render/drawings/ink/sparks';
import { PICTURES, SHARPNESS } from '../../src/render/drawings/sparks';
import { fileSheet, useDrawnStyle } from '../../src/render/fileArt';
import { pack } from '../../src/render/packing';
import type { Look } from '../../src/render/drawings/levels';

/** The widest and tallest texture that phones support. */
const LARGEST = 4096;
const OWN_GIFT: Partial<Record<string, Gift>> = {
  'ash-hound': 'embers',
  'spirit-healer': 'wellspring',
  beast: 'embers',
  'hawk-rider': 'gust',
  'ram-bearer': 'rooted',
};
const own = INK_OWN.map((id) => {
  const [folder, level] = id.split('/');
  return { id, folder: folder as Folder, level: Number(level) as Look };
});

describe('Beast Cloaks 3', () => {
  it('has a moving picture on the card of every power, which fits into a texture', () => {
    const relics = INK.relics;
    if (relics === undefined) throw new Error('There are no cards.');
    const { width, height } = frameAround(relics.extent, 1.5);
    const powers: Power[] = [
      ...FORMS.map((form) => ({ kind: 'devotion', form, element: 'fire' }) as const),
      ...ELEMENTS.map((element) => ({ kind: 'order', element }) as const),
      ...WILD_CARDS.map((card) => ({ kind: 'wildCard', card }) as const),
    ];
    for (const power of powers) {
      const { count } = relics.picture(powerId(power), power.kind, null);
      expect(count).toBeGreaterThan(1);
      expect(Math.ceil(count / Math.floor(LARGEST / width)) * height).toBeLessThan(LARGEST);
    }
  });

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

  it('only replaces pieces of effects that exist', () => {
    const names = PICTURES.map(({ name }) => name);
    for (const { name } of INK_PICTURES) expect(names).toContain(name);
    expect(new Set(INK_PICTURES.map(({ name }) => name)).size).toBe(INK_PICTURES.length);
  });

  it('has every effect of a gift, with as many pictures', () => {
    const list = (effects: typeof GIFT_EFFECTS) =>
      effects.map(({ name, count }) => `${name} ${count}`).sort();
    expect(list(INK_GIFT_EFFECTS)).toEqual(list(GIFT_EFFECTS));
  });

  it('puts all pieces of effects into one texture', () => {
    const own = new Map(INK_PICTURES.map((picture) => [picture.name, picture]));
    const pictures = PICTURES.map((usual) => own.get(usual.name) ?? usual);
    for (const all of [PICTURES, pictures]) {
      const { width, height } = pack(
        all.map((one) => ({
          left: 0,
          top: 0,
          width: Math.ceil(one.width * SHARPNESS),
          height: Math.ceil(one.height * SHARPNESS),
        })),
      );
      expect(Math.max(width, height)).toBeLessThanOrEqual(LARGEST);
    }
  });

  it('has every part of the clash that version 2 has', () => {
    const names = (pieces: readonly { name: string }[]) => pieces.map(({ name }) => name);
    const own = INK.clash;
    for (const player of [0, 1] as const) {
      // Its mane is in three layers.
      const usual = names(USUAL_CLASH.champion(player)).filter((name) => name !== 'mane');
      const made = names(own?.champion(player) ?? []);
      expect(made).toEqual(expect.arrayContaining(usual));
      expect(new Set(made).size).toBe(made.length);
    }
    expect(names(own?.lights ?? [])).toEqual(expect.arrayContaining(names(USUAL_CLASH.lights)));
    expect(names(own?.place ?? [])).toEqual(names(USUAL_CLASH.place));
  });

  it('borrows from version 2 what it lacks', () => {
    expect(INK.artOf('wind-market', 1)?.extent).toEqual(FINE.artOf('wind-market', 1)?.extent);
  });

  it('shows every gift on the units that it draws itself', () => {
    for (const { folder, level, id } of own.filter((one) => wearsGifts(one.id)))
      for (const gift of Object.values(GIFTS)) {
        // Nobody of a great bud gets the gift of their own element.
        if (OWN_GIFT[folder.replace('-enemy', '')] === gift) continue;
        expect(EXTENTS).toHaveProperty([`${id}/${gift}`]);
        const names = INK.artOf(folder, level, gift)?.movements.map(({ name }) => name);
        expect(names).toEqual(INK.artOf(folder, level)?.movements.map(({ name }) => name));
      }
  });
});
