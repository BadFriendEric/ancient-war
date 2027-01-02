import { describe, expect, it } from 'vitest';
import { TREE_PANEL } from '../../src/render/map';
import {
  plantings,
  STORM_TILE,
  tappedTile,
  TILE,
  tilePlace,
  treeMenuPlan,
  treeText,
} from '../../src/render/treeMenuPlan';
import {
  BUD_IDS,
  BUDS,
  createGatherer,
  DEFAULT_RULES,
  eachElement,
  type ElementType,
  type Growth,
  rivalOf,
  viewFor,
} from '../../src/sim';
import { createStarted } from '../sim/helpers';

const ALL: readonly Growth[] = [...BUD_IDS, 'stormcaller'];
const FULL = DEFAULT_RULES.gatherers.learnedAt * 100;

const full = (id: number, element: ElementType) => ({
  ...createGatherer(id, element),
  experience: { ...eachElement(() => 0), [element]: FULL },
  lastLearned: element,
});
const stormy = (id: number) => ({
  ...createGatherer(id, 'air'),
  experience: { ...eachElement(() => 0), fire: FULL / 2, air: FULL / 2 },
});

function start() {
  const state = createStarted(1);
  const own = state.players[0];
  const view = () => viewFor(state, 0);
  const plan = (only: number | null = null) => treeMenuPlan(view(), DEFAULT_RULES, only);
  return {
    own,
    plan,
    view,
    stateOf: (id: Growth, only: number | null = null) =>
      plan(only).tiles.find((tile) => tile.id === id)?.state,
    glowing: (only: number | null = null) =>
      plan(only).tiles.flatMap(({ id, state }) => (state === 'glows' ? [id] : [])),
    textOf: (id: Growth | null, only: number | null = null) =>
      treeText(id, view(), DEFAULT_RULES, only),
  };
}

describe('the places', () => {
  it('give everything room inside the picture, large enough for a finger', () => {
    const boxes = ALL.map((id) => {
      const { x, y } = tilePlace(id);
      const { width, height } = id === 'stormcaller' ? STORM_TILE : TILE;
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(88);
      return {
        left: x - width / 2,
        right: x + width / 2,
        top: y - height / 2,
        low: y + height / 2,
      };
    });
    for (const [i, one] of boxes.entries()) {
      expect(one.left).toBeGreaterThanOrEqual(TREE_PANEL.left);
      expect(one.right).toBeLessThanOrEqual(TREE_PANEL.right);
      expect(one.top).toBeGreaterThanOrEqual(TREE_PANEL.top);
      expect(one.low).toBeLessThanOrEqual(TREE_PANEL.bottom);
      for (const other of boxes.slice(i + 1)) {
        const apart =
          one.right <= other.left ||
          other.right <= one.left ||
          one.low <= other.top ||
          other.low <= one.top;
        expect(apart).toBe(true);
      }
    }
  });

  it('put each blossom above its bud, and the storm seed between Fire and Air', () => {
    for (const id of BUD_IDS.filter((one) => BUDS[one].size === 'great')) {
      const { element, twig } = BUDS[id];
      const small = BUD_IDS.find(
        (one) =>
          BUDS[one].element === element && BUDS[one].twig === twig && BUDS[one].size === 'small',
      );
      expect(small && tilePlace(small).x).toBe(tilePlace(id).x);
      expect(small && tilePlace(small).y).toBeGreaterThan(tilePlace(id).y);
    }
    const storm = tilePlace('stormcaller').x;
    expect(storm).toBeGreaterThan(tilePlace('burningDrums').x);
    expect(storm).toBeLessThan(tilePlace('thunder').x);
  });

  it('find what a tap is meant for', () => {
    for (const id of ALL) expect(tappedTile(tilePlace(id))).toBe(id);
    expect(tappedTile({ x: TREE_PANEL.left, y: TREE_PANEL.top })).toBeNull();
  });
});

describe('the picture', () => {
  it('glows where a seed could open something now, and nowhere while the tree grows', () => {
    const { own, glowing, stateOf } = start();
    expect(glowing()).toEqual([]);
    expect(stateOf('frenzy')).toBe('waits');
    expect(stateOf('bloodlust')).toBe('far');
    own.gatherers = [full(3, 'water'), full(4, 'fire'), full(5, 'water')];
    own.tree.grown = ['calmBlood'];
    // The bud below Return of the Tide is open, so it can follow.
    expect(glowing()).toEqual(['frenzy', 'spoils', 'flowingWisdom', 'returnOfTheTide']);
    // Only with the seed of whoever you came with.
    expect(glowing(4)).toEqual(['frenzy', 'spoils']);
    own.tree.ticksUntilReady = 200;
    expect(glowing()).toEqual([]);
  });

  it('sends the first of several gatherers with a fitting seed', () => {
    const { own, view, textOf } = start();
    own.gatherers = [full(3, 'water'), full(5, 'water')];
    expect(plantings(view(), DEFAULT_RULES).get('calmBlood')).toBe(3);
    expect(textOf('calmBlood', 5).plant).toEqual({
      type: 'plant',
      gatherer: 5,
      bud: 'calmBlood',
    });
  });

  it('keeps the line of a bud lit below its blossom, and turns the other blossom grey', () => {
    const { own, plan, stateOf } = start();
    const states = () => plan().lines.map(({ state }) => state);
    expect(states().every((state) => state === 'dark')).toBe(true);
    own.tree.grown = ['frenzy', 'bloodlust'];
    expect(stateOf('frenzy')).toBe('open');
    expect(stateOf('bloodlust')).toBe('open');
    expect(stateOf('burningDrums')).toBe('closed');
    expect(stateOf('spoils')).toBe('waits');
    expect(states().filter((state) => state === 'lit')).toHaveLength(2);
    expect(states().filter((state) => state === 'closed')).toHaveLength(1);
  });

  it('lights both ways to the storm seed', () => {
    const { own, plan, glowing } = start();
    own.gatherers = [stormy(2)];
    expect(glowing()).toEqual(['stormcaller']);
    own.gatherers = [];
    own.tree.grown = ['stormcaller'];
    const lit = plan().lines.filter(({ state }) => state === 'lit');
    expect(lit.map(({ element }) => element).sort()).toEqual(['air', 'fire']);
  });
});

describe('the text', () => {
  it('says of every blossom what stays and what closes', () => {
    const { textOf } = start();
    for (const id of BUD_IDS.filter((one) => BUDS[one].size === 'great')) {
      expect(rivalOf(id)).not.toBeNull();
      expect(textOf(id).lines.at(-1)).toMatch(/^.+ stays\. Closes .+\.$/);
      expect(textOf(id).note).toMatch(/blossom, needs .+ first$/);
    }
    expect(textOf('bloodlust').lines.at(-1)).toBe('Frenzy stays. Closes Burning Drums.');
  });

  it('offers to plant only what glows', () => {
    const { own, textOf } = start();
    expect(textOf('frenzy')).toMatchObject({ plant: null, note: 'Fire bud, needs a Fire seed' });
    own.gatherers = [full(4, 'fire')];
    expect(textOf('frenzy').plant).toEqual({ type: 'plant', gatherer: 4, bud: 'frenzy' });
    expect(textOf('bloodlust').plant).toBeNull();
    own.tree.ticksUntilReady = 200;
    expect(textOf('frenzy')).toMatchObject({
      plant: null,
      note: 'Fire bud, the tree takes a seed in 10 s',
    });
    expect(textOf(null).note).toBe('takes a seed in 10 s');
  });

  it('explains what is open, and what closed it', () => {
    const { own, textOf } = start();
    own.tree.grown = ['frenzy', 'spoils', 'bloodlust'];
    expect(textOf('bloodlust')).toMatchObject({ note: 'Fire blossom, open' });
    expect(textOf('burningDrums').lines.at(-1)).toBe('Bloodlust closed it.');
    expect(textOf('spoils').lines.at(-1)).toBe('Stays for good.');
  });

  it('says that Echo needs a Command', () => {
    const { own, textOf } = start();
    own.tree.grown = ['eaglesEye'];
    expect(textOf('echo').note).toBe('Air blossom, needs a Command first');
    own.champion.powers = [{ kind: 'order', element: 'air' }];
    expect(textOf('echo').note).toBe('Air blossom, needs an Air seed');
  });

  it('fits below the picture', () => {
    const { own, textOf } = start();
    for (const id of [null, ...ALL]) {
      const { title, note, lines } = textOf(id);
      expect(title.length + note.length).toBeLessThanOrEqual(58);
      // Each on one line, also beside the button.
      for (const line of lines) expect(line.length).toBeLessThanOrEqual(id === null ? 60 : 50);
    }
    own.gatherers = [full(0, 'fire'), full(1, 'water'), full(2, 'earth'), full(3, 'air')];
    expect(textOf(null).lines.every((line) => line.length <= 60)).toBe(true);
  });
});
