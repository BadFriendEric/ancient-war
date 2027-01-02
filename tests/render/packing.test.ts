import { describe, expect, it } from 'vitest';
import { type Content, contentOf, pack, WIDEST } from '../../src/render/packing';

/** A picture from text, where only a dot is empty. */
function picture(...rows: string[]): [Uint8ClampedArray, { width: number; height: number }] {
  const text = rows.join('');
  const pixels = new Uint8ClampedArray(text.length * 4);
  // Even the faintest pixel counts.
  for (let i = 0; i < text.length; i++) if (text[i] !== '.') pixels[i * 4 + 3] = 1;
  return [pixels, { width: rows[0]?.length ?? 0, height: rows.length }];
}

const content = (width: number, height: number): Content => ({ left: 0, top: 0, width, height });

describe('contentOf', () => {
  it('keeps one empty pixel around what is there', () => {
    const made = contentOf(...picture('......', '......', '...#..', '..#...', '......', '......'));
    expect(made).toEqual({ left: 1, top: 1, width: 4, height: 4 });
  });

  it('goes over the edge for that, so that full pictures do not bleed into each other', () => {
    const made = contentOf(...picture('#...', '....', '...#'));
    expect(made).toEqual({ left: -1, top: -1, width: 6, height: 5 });
  });

  it('finds the widest row, wherever it is', () => {
    expect(contentOf(...picture('........', '...#....', '..###...', '.....#..'))).toMatchObject({
      left: 1,
      width: 6,
    });
  });

  it('leaves one pixel of an empty picture', () => {
    expect(contentOf(...picture('...', '...'))).toEqual(content(1, 1));
  });
});

describe('pack', () => {
  const many = Array.from({ length: 90 }, (_, i) => content(20 + ((i * 37) % 90), 30 + (i % 70)));

  it('gives every picture a place of its own', () => {
    const { width, height, places } = pack(many);
    const taken = new Set<number>();
    for (const [i, { x, y, ...size }] of places.entries()) {
      expect(size).toEqual(many[i]);
      expect(x + size.width).toBeLessThanOrEqual(width);
      expect(y + size.height).toBeLessThanOrEqual(height);
      for (let py = y; py < y + size.height; py++) {
        for (let px = x; px < x + size.width; px++) taken.add(py * width + px);
      }
    }
    expect(taken.size).toBe(many.reduce((sum, one) => sum + one.width * one.height, 0));
  });

  it('wastes little', () => {
    const { width, height } = pack(many);
    const needed = many.reduce((sum, one) => sum + one.width * one.height, 0);
    expect(needed / (width * height)).toBeGreaterThan(0.85);
  });

  it('stays within what phones support', () => {
    const { width, height } = pack(Array.from({ length: 60 }, () => content(500, 400)));
    expect(width).toBeLessThanOrEqual(WIDEST);
    expect(height).toBeLessThanOrEqual(WIDEST);
  });

  it('works without any pictures', () => {
    expect(pack([]).places).toEqual([]);
  });
});
