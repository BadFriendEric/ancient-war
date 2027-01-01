import { describe, expect, it } from 'vitest';
import { gathererInfo } from '../../src/render/gathererInfo';
import { offering } from '../../src/render/offering';
import {
  createGatherer,
  createSim,
  DEFAULT_RULES,
  eachElement,
  type Gatherer,
  viewFor,
} from '../../src/sim';

const start = () => {
  const state = createSim(1);
  return { own: state.players[0], view: () => viewFor(state, 0) };
};

describe('everything about a gatherer', () => {
  const infoOf = (changes: Partial<Gatherer>) => {
    const { own, view } = start();
    const gatherer = { ...createGatherer(0, 'fire'), ...changes };
    own.gatherers = [gatherer];
    return gathererInfo(gatherer, view(), DEFAULT_RULES);
  };
  const experience = { ...eachElement(() => 0), fire: 5_000, water: 1_250 };

  it('says what it brings in and has learned of every element', () => {
    const info = infoOf({ experience });
    expect(info.gains).toEqual([{ element: 'fire', text: '+2.2' }]);
    expect(info.bars).toEqual([
      { element: 'fire', text: '50', share: 0.5 },
      { element: 'water', text: '12', share: 0.12 },
      { element: 'earth', text: '0', share: 0 },
      { element: 'air', text: '0', share: 0 },
    ]);
  });

  it('says what learning more brings', () => {
    expect(infoOf({}).lines.join(' ')).toBe('Learns Fire: 10% faster at 50, and 20% faster at 100');
    expect(infoOf({ experience }).lines.join(' ')).toBe(
      'Learns Fire, now 10% faster and 20% faster at 100',
    );
    expect(infoOf({ learned: ['fire'] }).lines.join(' ')).toContain('20% faster');
  });

  it('brings in nothing on the way, while evolving or while helping', () => {
    const away: Partial<Gatherer>[] = [
      { at: null },
      { walking: { from: 'water', ticksLeft: 3 } },
      { evolving: { upgrade: 'health', walkTicksLeft: 0, ticksLeft: 9 } },
      { fortifying: { slot: 2, walkTicksLeft: 0, arrived: true } },
    ];
    for (const changes of away) {
      const info = infoOf(changes);
      expect(info.gains).toEqual([]);
      expect(info.lines.every((line) => line.length <= 28)).toBe(true);
    }
  });
});

describe('the offering', () => {
  it('fills one basket for each element, and names what is missing most', () => {
    const { own, view } = start();
    own.resources = { fire: 15, water: 75, earth: 500, air: 30 };
    const state = offering(view(), DEFAULT_RULES);
    expect(state).toMatchObject({ full: false, missing: { element: 'fire', have: 15, need: 75 } });
    expect(state?.baskets.map(({ share }) => share)).toEqual([0.2, 1, 1, 0.4]);
  });

  it('is full as soon as you can call someone, and gone once there is no room', () => {
    const { own, view } = start();
    own.resources = eachElement(() => 75);
    expect(offering(view(), DEFAULT_RULES)).toMatchObject({ full: true, missing: null });
    own.resources = eachElement(() => 0);
    own.freeGatherers = 1;
    expect(offering(view(), DEFAULT_RULES)?.full).toBe(true);
    own.gatherers = [0, 1, 2, 3, 4].map((id) => createGatherer(id, 'air'));
    expect(offering(view(), DEFAULT_RULES)).toBeNull();
  });
});
