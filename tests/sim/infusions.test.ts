import { describe, expect, it } from 'vitest';
import {
  createEffects,
  DEFAULT_RULES,
  ELEMENTS,
  type ElementType,
  giftsOf,
  infusionsFor,
  levelCost,
  SPECIAL_TYPES,
  step,
  type UnitType,
} from '../../src/sim';
import { createStarted, hut, makeUnit, withUnits } from './helpers';

const NEW = { growth: 0, powers: [] };

describe('gifts of a unit', () => {
  const gifts = (...[type, more]: Parameters<typeof makeUnit>) =>
    giftsOf(makeUnit(type, more), NEW, DEFAULT_RULES);

  it('come from its lodge, a second building and what it borrowed, each once', () => {
    const lent = { ...createEffects().lent, water: 5, air: 1 };
    expect(gifts('armored')).toEqual([]);
    expect(gifts('armored', { infusion: 'fire', second: 'fire' })).toEqual(['embers']);
    expect(gifts('armored', { infusion: 'fire', second: 'water', lent })).toEqual([
      'embers',
      'wellspring',
      'gust',
    ]);
  });

  it('never belong to a champion, and come to a beast from its nest', () => {
    expect(gifts('champion', { infusion: 'fire', second: 'air' })).toEqual([]);
    expect(gifts('beast', { second: 'air' })).toEqual(['gust']);
  });
});

describe('infusing a hut', () => {
  const start = () => {
    const state = createStarted(1);
    state.players[0].buildings[0] = hut('healingPool');
    state.players[0].resources = { fire: 150, water: 150, earth: 150, air: 150 };
    return state;
  };

  it('costs the element once, for good', () => {
    const state = start();
    const infuse = (element: 'fire' | 'earth') => {
      step(state, [{ tick: state.tick, player: 0, command: { type: 'infuse', slot: 0, element } }]);
    };
    infuse('fire');
    infuse('earth');
    const [player] = state.players;
    expect(player.buildings[0]).toMatchObject({ infusion: 'fire', paid: { fire: 100, earth: 0 } });
    expect(player.resources.fire).toBeLessThan(60);
    expect(player.resources.earth).toBeGreaterThanOrEqual(150);
  });

  it('is never possible with its own element', () => {
    expect(infusionsFor('healingPool', DEFAULT_RULES)).toEqual(['fire', 'earth', 'air']);
    const state = start();
    const command = { type: 'infuse', slot: 0, element: 'water' } as const;
    step(state, [{ tick: 0, player: 0, command }]);
    expect(state.players[0].buildings[0]).toMatchObject({ infusion: null });
  });
});

describe('the lodges of special units', () => {
  const lodge = (type: UnitType, level = 1, infusion: ElementType | null = null) => ({
    type,
    level,
    infusion,
  });

  it('can be infused once, and have no level after that', () => {
    for (const type of SPECIAL_TYPES) {
      const own = DEFAULT_RULES.units[type].element;
      for (const element of ELEMENTS) {
        const cost = levelCost(lodge(type), element, DEFAULT_RULES);
        expect(cost?.[element] ?? 0).toBe(element === own ? 0 : DEFAULT_RULES.lodgePrice);
      }
      expect(levelCost(lodge(type, 2, 'air'), null, DEFAULT_RULES)).toBeNull();
    }
    expect(infusionsFor('stormcaller', DEFAULT_RULES)).toEqual([]);
  });

  it('let a healer pass its gifts on for a while, but not what it borrowed', () => {
    const wounded = makeUnit('armored', { id: 1, health: 1, progress: 1 });
    const lent = { ...createEffects().lent, air: 50 };
    const state = withUnits(
      [makeUnit('spiritHealer', { level: 2, infusion: 'fire', second: 'earth', lent }), wounded],
      [],
    );
    step(state, []);
    const [, friend = wounded] = state.players[0].units;
    const { passedTicks } = DEFAULT_RULES.tricks;
    expect(friend.lent).toEqual({
      fire: passedTicks - 1,
      water: 0,
      earth: passedTicks - 1,
      air: 0,
    });
    state.players[0].units = [friend];
    for (let i = 0; i < passedTicks; i++) step(state, []);
    expect(friend.lent).toEqual(createEffects().lent);
  });
});
