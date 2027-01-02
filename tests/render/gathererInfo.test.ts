import { describe, expect, it } from 'vitest';
import { gathererInfo } from '../../src/render/gathererInfo';
import { BASKETS, GUEST, tapsOffering } from '../../src/render/gathererTaps';
import { SITES, TREE } from '../../src/render/map';
import { offering } from '../../src/render/offering';
import {
  BUD_IDS,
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

  it('says what it brings in, and shows one ring with a part for each element', () => {
    const info = infoOf({ experience });
    expect(info.gains).toEqual([{ element: 'fire', text: '+2.2' }]);
    expect(info.ring).toEqual({
      parts: [
        { element: 'fire', share: 0.5 },
        { element: 'water', share: 0.125 },
      ],
      text: '62/100',
    });
  });

  it('says which seed comes next and when, and how fast it works', () => {
    expect(infoOf({}).lines).toEqual(['Fire seed in 100 seconds', 'Gathers 10% faster at 50']);
    expect(infoOf({ experience }).lines).toEqual([
      'Fire seed in 38 seconds',
      'Gathers 10% faster now',
    ]);
  });

  it('says what to do with a seed, or what it waits for', () => {
    const { own, view } = start();
    const gatherer = { ...createGatherer(0, 'fire'), experience: { ...experience, water: 5_000 } };
    own.gatherers = [{ ...gatherer, lastLearned: 'water' }];
    const lines = () => gathererInfo(own.gatherers[0] ?? gatherer, view(), DEFAULT_RULES).lines;
    expect(lines()).toEqual(['Carries a Water seed', 'Tap the tree to plant it']);
    own.tree.ticksUntilReady = 630;
    expect(lines()[1]).toBe('The tree is ready in 32 s');
    // What it learned for a finished bough turns grey, and work there teaches nothing.
    own.tree.grown = ['frenzy', 'spoils', 'bloodlust'];
    expect(lines()).toEqual([
      'This bough is finished:',
      'learns only elsewhere',
      'Gathers 20% faster now',
    ]);
    const info = gathererInfo({ ...gatherer, at: 'air' }, view(), DEFAULT_RULES);
    expect(info.ring?.parts).toEqual([
      { element: 'water', share: 0.5 },
      { element: null, share: 0.5 },
    ]);
    expect(info.lines.slice(0, 2)).toEqual([
      'Air seed in 50 seconds',
      'Grey: its bough is finished',
    ]);
    own.tree.grown = [...BUD_IDS];
    expect(lines()[0]).toBe('All boughs are finished');
  });

  it('brings in nothing on the way, while planting or while helping', () => {
    const away: Partial<Gatherer>[] = [
      { at: null },
      { walking: { from: 'water', ticksLeft: 3 } },
      { planting: { bud: 'frenzy', ticksLeft: 9 } },
      { fortifying: { slot: 2, walkTicksLeft: 0, arrived: true } },
    ];
    for (const changes of away) {
      const info = infoOf(changes);
      expect(info.gains).toEqual([]);
      expect(info.lines.length).toBeLessThanOrEqual(3);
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

describe('a tap on the offering', () => {
  const baskets = { x: BASKETS.x + 50, y: 690 };
  const guest = { x: GUEST.x, y: GUEST.y - 25 };

  it('means the baskets until they are full, and then whoever waves', () => {
    expect(tapsOffering(baskets, false, [])).toBe('baskets');
    expect(tapsOffering(guest, false, [])).toBeNull();
    expect(tapsOffering(baskets, true, [])).toBe('guest');
    expect(tapsOffering(guest, true, [])).toBe('guest');
  });

  it('means your own gatherers if they are closer, and never the middle of a site', () => {
    const near = { id: 1, x: GUEST.x + 20, y: GUEST.y - 30, site: 'fire' } as const;
    expect(tapsOffering({ x: near.x, y: near.y - 25 }, true, [near])).toBeNull();
    expect(tapsOffering(guest, true, [near])).toBe('guest');
    for (const site of Object.values(SITES)) expect(tapsOffering(site, true, [])).toBeNull();
    expect(tapsOffering(TREE, true, [])).toBeNull();
  });
});
