import { describe, expect, it } from 'vitest';
import {
  giftDetails,
  infusionDetails,
  infusionLine,
  infusionName,
} from '../../src/render/infusionInfo';
import { infusionNumbers } from '../../src/render/infusionNumbers';
import { wrapText } from '../../src/render/wrapText';
import {
  type BuildingType,
  DEFAULT_RULES,
  ELEMENTS,
  HUT_TYPES,
  infusionsFor,
  isHutType,
  UNIT_TYPES,
} from '../../src/sim';

const numbers = infusionNumbers(DEFAULT_RULES);
const TYPES: readonly BuildingType[] = [...UNIT_TYPES, ...HUT_TYPES];
const ownOf = (type: BuildingType) =>
  (isHutType(type) ? DEFAULT_RULES.huts[type] : DEFAULT_RULES.units[type]).element;
const PAIRS = TYPES.flatMap((type) =>
  ELEMENTS.filter((element) => element !== ownOf(type)).map((element) => ({ type, element })),
);

describe('every infusion of every building', () => {
  it.each(PAIRS)('says what $element does for $type, short enough for its card', (pair) => {
    const { type, element } = pair;
    const line = infusionLine(type, element, numbers);
    expect(line).not.toBe('');
    expect(line.split(' ').length, line).toBeLessThanOrEqual(8);
    // On the card to choose it, and on the panel of the building afterwards.
    expect(wrapText(line, 27).length, line).toBeLessThanOrEqual(2);
    expect(wrapText(line, 17).length, line).toBeLessThanOrEqual(3);
    expect(infusionName(type, element).length).toBeLessThanOrEqual(20);
  });

  it.each(PAIRS)('explains $element for $type in plain numbers', ({ type, element }) => {
    const details = infusionDetails(type, element, numbers);
    expect(wrapText(details, 60).length, details).toBeLessThanOrEqual(4);
    expect(details).toMatch(type === 'sleepingGiant' && element === 'air' ? /twice/ : /\d/);
  });

  it.each(PAIRS)('never judges $element for $type', ({ type, element }) => {
    const words = `${infusionLine(type, element, numbers)} ${infusionDetails(type, element, numbers)}`;
    expect(words).not.toMatch(/\b(best|good|great|strong|weak|ideal|perfect|recommend\w*)\b/i);
  });
});

describe('what a gift does', () => {
  it('follows the rules, also when testing mode changes them', () => {
    const { huts, tricks } = DEFAULT_RULES;
    const changed = infusionNumbers({
      ...DEFAULT_RULES,
      tricks: { ...tricks, gustPercent: 150, rootedSteps: 5, emberTicks: 100 },
      huts: { ...huts, thunderhead: { ...huts.thunderhead, embers: 2 } },
    });
    expect(infusionLine('ranged', 'earth', changed)).toContain('Wind Slingers');
    expect(giftDetails('air', changed)).toContain('1.5 times as fast');
    expect(giftDetails('earth', changed)).toContain('up to 40%');
    expect(giftDetails('fire', changed)).toContain('5 s after');
    expect(infusionLine('thunderhead', 'fire', changed)).toContain('2 embers');
  });

  it('names how embers ramp up, and how little a beast heals', () => {
    expect(giftDetails('fire', numbers)).toContain('2, 5, 9, 14 or 20');
    expect(giftDetails('water', numbers)).toContain('3%');
    expect(giftDetails('water', numbers, true)).toContain('0.6%');
    expect(infusionDetails('beastNest', 'water', numbers)).toContain('0.6%');
  });

  it('only names a gift where somebody gets one', () => {
    expect(infusionName('watchfire', 'water')).toBe('Water');
    expect(infusionName('healingPool', 'air')).toBe('Air: Gust');
    expect(infusionName('thunderhead', 'fire')).toBe('Fire: Embers');
  });

  it('is open to all buildings but one', () => {
    const closed = TYPES.filter((type) => infusionsFor(type, DEFAULT_RULES).length === 0);
    expect(closed).toContain('stormcaller');
  });
});
