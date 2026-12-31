import { describe, expect, it } from 'vitest';
import { hasLevelledUp } from '../../src/render/lodgeChanges';

const at = (level: number, type: 'melee' | 'ranged' = 'melee') => ({ type, level });

describe('the moment of an upgrade', () => {
  it('comes when the level of a building goes up', () => {
    expect(hasLevelledUp(at(1), at(2))).toBe(true);
    expect(hasLevelledUp(at(1), at(3))).toBe(true);
  });

  it('does not come for what already stands when a match starts', () => {
    expect(hasLevelledUp(undefined, at(3))).toBe(false);
    expect(hasLevelledUp(undefined, null)).toBe(false);
  });

  it('does not come for new, sold or replaced buildings', () => {
    expect(hasLevelledUp(null, at(1))).toBe(false);
    expect(hasLevelledUp(at(2), null)).toBe(false);
    expect(hasLevelledUp(at(2), at(1))).toBe(false);
    expect(hasLevelledUp(at(1), at(2, 'ranged'))).toBe(false);
    expect(hasLevelledUp(at(2), at(2))).toBe(false);
  });
});
