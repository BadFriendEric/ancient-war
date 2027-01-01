import { describe, expect, it } from 'vitest';
import { closesWhat } from '../../src/render/budInfo';
import { greatMoments, rememberGreat } from '../../src/render/greatBudMoments';
import { ringParts } from '../../src/render/ringParts';
import { heightOf } from '../../src/render/treePlan';
import { type BudId, DEFAULT_RULES, recipe, type Unit, viewFor } from '../../src/sim';
import { makeUnit, withUnits } from '../sim/helpers';

function start(own: Unit[], enemy: Unit[], buds: BudId[], theirs: BudId[] = []) {
  const state = withUnits(own, enemy);
  const [player, other] = state.players;
  player.tree.grown = buds;
  other.tree.grown = theirs;
  const before = rememberGreat(viewFor(state, 0));
  return { state, player, other, after: () => greatMoments(before, viewFor(state, 0)) };
}

describe('what great buds did', () => {
  it('Bloodlust: everyone who fell, for either player', () => {
    const foe = makeUnit('melee', { id: 4, progress: 900 });
    const { player, other, after } = start(
      [makeUnit('melee', { progress: 300 })],
      [foe, makeUnit('melee', { id: 5 })],
      ['bloodlust'],
      ['bloodlust'],
    );
    expect(after()).toEqual([]);
    other.units.shift();
    player.units = [];
    expect(after()).toEqual([
      { kind: 'hurries', player: 0, fallen: [900] },
      { kind: 'hurries', player: 1, fallen: [300] },
    ]);
  });

  it('Thunder: once each time, also where someone fell from it', () => {
    const foes = [1, 2].map((id) => makeUnit('melee', { id, progress: id * 100 }));
    const { player, other, after } = start([], foes, ['thunder']);
    player.tree.lightning = { clock: 7, struck: [1, 2] };
    other.units.shift();
    expect(after()).toEqual([{ kind: 'strikes', player: 0, struck: [100, 200] }]);
  });

  it('tells giants, and those who stand up again, from others', () => {
    const { player, after } = start([], [], []);
    player.units = [
      makeUnit('melee', { id: 1 }),
      makeUnit('melee', { id: 2, mountain: true, progress: 5 }),
      makeUnit('melee', { id: 3, risen: true, mountain: true, progress: 50 }),
    ];
    expect(after()).toEqual([
      { kind: 'towers', player: 0, at: 5 },
      { kind: 'rises', player: 0, at: 50 },
    ]);
  });

  it('Echo: when a spot comes down', () => {
    const { state, other, after } = start([], [makeUnit('melee')], [], ['echo']);
    other.spots = [{ element: 'air', at: 400, landsAt: state.clock + 1 }];
    const before = rememberGreat(viewFor(state, 0));
    expect(after()).toEqual([]);
    state.clock += 1;
    expect(greatMoments(before, viewFor(state, 0))).toEqual([
      { kind: 'echoes', player: 1, at: 400 },
    ]);
  });

  it('notices fruit that ripens, and fruit that anyone uses', () => {
    const { state, player, other } = start([], [], ['highTide']);
    const fruit = { bud: 'highTide', ripensIn: 1, waitsFor: 9, picked: false } as const;
    player.tree.fruit = [{ ...fruit }];
    const before = rememberGreat(viewFor(state, 0));
    for (const one of player.tree.fruit) one.ripensIn = 0;
    other.tree.atWork.burningDrums = 30;
    expect(greatMoments(before, viewFor(state, 0))).toEqual([
      { kind: 'uses', player: 1, bud: 'burningDrums' },
      { kind: 'ripens', bud: 'highTide' },
    ]);
  });
});

it('says what a great bud closes, until that is decided', () => {
  const { state, player } = start([], [], []);
  const own = () => viewFor(state, 0).own;
  expect(closesWhat('frenzy', own())).toBeNull();
  expect(closesWhat('bloodlust', own())).toBe('closes Burning Drums');
  player.tree.grown = ['spoils', 'burningDrums'];
  expect(closesWhat('bloodlust', own())).toBeNull();
});

it('shows a finished bough in all its height, and its work in grey', () => {
  expect([0, 1, 2, 3].map(heightOf)).toEqual([0, 1, 2, 4]);
  const { state } = start([], [], ['frenzy', 'spoils', 'bloodlust']);
  const experience = recipe({ fire: 2_500, air: 5_000 });
  expect(ringParts(experience, viewFor(state, 0).own, DEFAULT_RULES)).toEqual([
    { element: 'air', share: 0.5 },
    { element: null, share: 0.25 },
  ]);
});
