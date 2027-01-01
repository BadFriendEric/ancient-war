import { describe, expect, it } from 'vitest';
import { powerCorner, powerDetails, powerNow, powerShort } from '../../src/render/powerInfo';
import { wrapText } from '../../src/render/wrapText';
import {
  createSim,
  DEFAULT_RULES,
  ELEMENTS,
  FORMS,
  type Lodge,
  type Power,
  viewFor,
  WILD_CARDS,
} from '../../src/sim';

const EVERY: Power[] = [
  ...ELEMENTS.flatMap((element): Power[] => [
    ...FORMS.map((form) => ({ kind: 'devotion', form, element }) as const),
    { kind: 'order', element },
  ]),
  ...WILD_CARDS.map((card) => ({ kind: 'wildCard', card }) as const),
];
const strongest = { growth: 2, powers: [] };
const lodge = (type: Lodge['type']): Lodge => ({
  type,
  level: 1,
  infusion: null,
  paid: { fire: 0, water: 0, earth: 0, air: 0 },
  ticksUntilDone: 9,
  sent: 0,
});

describe('every power', () => {
  it('says what it does in at most eight words and one line', () => {
    for (const power of EVERY) {
      const short = powerShort(power, DEFAULT_RULES);
      expect(short.split(' ').length, short).toBeLessThanOrEqual(8);
      expect(short.length, short).toBeLessThanOrEqual(32);
    }
  });

  it('fits into the corner and above its card with all its details', () => {
    const { own } = viewFor(createSim(1), 0);
    for (const power of EVERY) {
      const { lines } = powerCorner(
        power,
        { ...own, champion: { ...own.champion, growth: 2 } },
        DEFAULT_RULES,
      );
      expect(lines.length, lines.join(' / ')).toBeLessThanOrEqual(5);
      expect(Math.max(...lines.map(({ length }) => length))).toBeLessThanOrEqual(28);
      const above = wrapText(powerDetails(power, strongest, DEFAULT_RULES), 52);
      expect(above.length).toBeLessThanOrEqual(3);
    }
  });
});

describe('what a power means for you now', () => {
  it('counts the lodges that a Devotion suits', () => {
    const state = createSim(1);
    const now = () =>
      powerNow(
        { kind: 'devotion', form: 'unbowed', element: 'fire' },
        viewFor(state, 0),
        DEFAULT_RULES,
      );
    expect(now()).toBe('You have no Fire lodges yet');
    state.players[0].buildings[0] = lodge('melee');
    state.players[0].buildings[1] = lodge('antiArmor');
    expect(now()).toBe('You have 1 Fire lodge');
    state.players[0].buildings[2] = lodge('melee');
    expect(now()).toBe('You have 2 Fire lodges');
  });

  it('never says anything that the enemy hides', () => {
    const state = createSim(1);
    const all = () => EVERY.map((power) => powerNow(power, viewFor(state, 0), DEFAULT_RULES));
    const before = all();
    state.players[1].buildings[0] = lodge('melee');
    state.players[1].resources.fire = 999;
    state.players[1].gatherers = [];
    expect(all()).toEqual(before);
  });
});
