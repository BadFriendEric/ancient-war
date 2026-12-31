import { describe, expect, it } from 'vitest';
import { changedValues, exportJson, parseSaved } from '../../src/dev/values';
import { DEFAULT_RULES } from '../../src/sim';

const { health } = DEFAULT_RULES.units.melee;

describe('changedValues', () => {
  it('leaves out values equal to their default', () => {
    expect(changedValues({ 'units.melee.health': health, baseHealth: 500 })).toEqual({
      baseHealth: 500,
    });
  });
});

describe('parseSaved', () => {
  it('reads back what was exported', () => {
    const values = { 'units.melee.health': 150, 'champion.upgradeCosts.2': 80 };
    expect(parseSaved(exportJson(values))).toEqual(values);
  });

  it('drops values that are unknown or not allowed, and keeps the rest', () => {
    const saved = { 'units.melee.health': -5, 'units.dragon.health': 50, baseHealth: 500 };
    expect(parseSaved(JSON.stringify(saved))).toEqual({ baseHealth: 500 });
  });

  it.each([null, '', '{', 'null', '5', '[1]'])('gives nothing for %j', (json) => {
    expect(parseSaved(json)).toEqual({});
  });
});
