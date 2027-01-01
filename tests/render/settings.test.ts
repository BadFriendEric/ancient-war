import { describe, expect, it } from 'vitest';
import { FIRST_SETTINGS, parseSettings } from '../../src/render/settings';

describe('the settings of the start screen', () => {
  it('begin with a gentle opponent, sound and hints', () => {
    expect(parseSettings(null)).toEqual({
      opponent: 'gentle',
      sound: true,
      drums: true,
      hints: true,
    });
  });

  it('keep what was saved, and ignore what is broken', () => {
    const saved = { opponent: 'usual', sound: false, drums: 'yes', more: 1 };
    expect(parseSettings(JSON.stringify(saved))).toEqual({
      ...FIRST_SETTINGS,
      opponent: 'usual',
      sound: false,
    });
    for (const broken of ['', '{', 'null', '3', '[]']) {
      expect(parseSettings(broken)).toEqual(FIRST_SETTINGS);
    }
  });
});
