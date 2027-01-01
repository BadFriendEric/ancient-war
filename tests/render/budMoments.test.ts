import { describe, expect, it } from 'vitest';
import { budLines, budOnTree } from '../../src/render/budInfo';
import { budMoments, heatOf, ownersOf, rememberBuds } from '../../src/render/budMoments';
import { budFolder } from '../../src/render/treePlan';
import { BUD_IDS, type BudId, DEFAULT_RULES, type Unit, viewFor } from '../../src/sim';
import { makeUnit, withUnits } from '../sim/helpers';

function start(own: Unit[], enemy: Unit[], buds: BudId[], theirs: BudId[] = []) {
  const state = withUnits(own, enemy);
  state.players[0].tree.grown = buds;
  state.players[1].tree.grown = theirs;
  const before = rememberBuds(viewFor(state, 0));
  const after = () => budMoments(before, viewFor(state, 0), DEFAULT_RULES);
  return { state, after };
}

describe('what buds did', () => {
  it('notices buds of your own, and only the bough of theirs', () => {
    const { state, after } = start([], [], ['frenzy']);
    expect(after()).toEqual([]);
    state.players[0].tree.grown.push('tailwind');
    state.players[1].tree.grown.push('spoils');
    expect(after()).toEqual([
      { kind: 'opens', bud: 'tailwind' },
      { kind: 'enemyGrows', element: 'fire' },
    ]);
  });

  it('pays Spoils for everyone who fell, where they were', () => {
    const foes = [makeUnit('melee', { id: 1, progress: 700 }), makeUnit('melee', { id: 2 })];
    const { state, after } = start([makeUnit('melee')], foes, ['spoils']);
    state.players[1].units.shift();
    state.players[0].units = [];
    expect(after()).toEqual([{ kind: 'spoils', player: 0, at: 700 }]);
  });

  it('shows how much Calm Blood healed, but not what came from elsewhere', () => {
    const unit = makeUnit('melee', { health: 10, progress: 50 });
    const { state, after } = start([unit], [], ['calmBlood']);
    const [hurt] = state.players[0].units;
    if (hurt === undefined) throw new Error('Nobody is there');
    hurt.health += 500;
    const { health } = DEFAULT_RULES.units.melee;
    const amount = Math.ceil((health * DEFAULT_RULES.tree.calmBloodPercent) / 100);
    expect(after()).toEqual([{ kind: 'heals', player: 0, id: 0, at: 50, amount }]);
    hurt.ticksUntilAttack = 3;
    expect(after()).toEqual([]);
  });

  it('notices blows on Thick Hides, for both players', () => {
    const units = () => [makeUnit('melee')];
    const { state, after } = start(units(), units(), ['thickHides'], ['thickHides']);
    for (const { units: all } of state.players) for (const unit of all) unit.health -= 1;
    expect(after()).toEqual([
      { kind: 'hit', player: 0, id: 0 },
      { kind: 'hit', player: 1, id: 0 },
    ]);
  });

  it('heats up with the crowd, at most to 1', () => {
    const crowd = (count: number) =>
      Array.from({ length: count }, (_, id) => makeUnit('melee', { id, progress: 100 }));
    const heat = (count: number) => {
      const { state } = start(crowd(count), [], ['frenzy']);
      const [own] = ownersOf(viewFor(state, 0));
      const [first] = own.units;
      return first === undefined ? null : heatOf(first, own, DEFAULT_RULES);
    };
    expect(heat(1)).toBe(0);
    const { frenzyPercent, frenzyMostPercent } = DEFAULT_RULES.tree;
    expect(heat(4)).toBeCloseTo((3 * frenzyPercent) / frenzyMostPercent, 5);
    expect(heat(40)).toBe(1);
  });
});

it('gives every bud its own place on the tree, and short words', () => {
  expect(new Set(BUD_IDS.map((id) => budFolder(budOnTree(id)))).size).toBe(BUD_IDS.length);
  for (const id of BUD_IDS) {
    for (const line of budLines(id, DEFAULT_RULES)) expect(line.length).toBeLessThanOrEqual(24);
  }
});
