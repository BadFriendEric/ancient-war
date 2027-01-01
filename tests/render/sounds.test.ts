import { describe, expect, it } from 'vitest';
import { loudnessOf, peakOf, RATE } from '../../src/render/sound/clip';
import { makeSound, SIZES, SOUND_NAMES, SOUNDS } from '../../src/render/sound/sounds';

const made = new Map(SOUND_NAMES.map((name) => [name, makeSound(name)]));

describe.each(SOUND_NAMES)('the sound %s', (name) => {
  const data = made.get(name) ?? new Float32Array();
  const { size, loops } = SOUNDS[name];

  it('is as loud as its size says, and never cut off', () => {
    expect(data.every(Number.isFinite)).toBe(true);
    expect(peakOf(data)).toBeLessThanOrEqual(0.901);
    const loudness = loudnessOf(data);
    expect(loudness).toBeLessThanOrEqual(SIZES[size] + 0.1);
    // Something short and hard can be a little softer, because its first moment is so strong.
    expect(loudness).toBeGreaterThan(SIZES[size] - 4);
  });

  it('begins and ends without a click', () => {
    if (loops === true) {
      expect(Math.abs((data[0] ?? 0) - (data.at(-1) ?? 0))).toBeLessThan(0.05);
      return;
    }
    expect(Math.abs(data[0] ?? 1)).toBeLessThan(0.08);
    expect(Math.abs(data.at(-1) ?? 1)).toBeLessThan(0.001);
  });

  it('has nothing left that is cut off at its end', () => {
    if (loops === true) return;
    const last = data.slice(-Math.floor(RATE * 0.08), -Math.floor(RATE * 0.03));
    expect(peakOf(last)).toBeLessThan(peakOf(data) * 0.12);
  });
});

describe('all sounds', () => {
  it('are the same every time', () => {
    expect(makeSound('fireCounter')).toEqual(made.get('fireCounter'));
  });
});
