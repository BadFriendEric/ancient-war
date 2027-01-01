import { describe, expect, it } from 'vitest';
import { Cheers } from '../../src/render/effects/cheer';
import { battleMoments, snapshot } from '../../src/render/effects/moments';
import { createEffects, createSim, DEFAULT_RULES, type PlayerView, viewFor } from '../../src/sim';

type Unit = PlayerView['own']['units'][number];

const unit = (id: number, progress: number, attacks = 0): Unit => ({
  id,
  type: 'melee',
  level: 1,
  infusion: null,
  progress,
  health: 10,
  ticksUntilAttack: 0,
  attacks,
  burning: null,
  ...createEffects(),
  copy: false,
  mountain: false,
  risen: false,
  landsIn: null,
  beast: null,
  swoop: null,
});

/** Plays ticks, each with these units on both sides, and returns who of yours cheers afterwards. */
function play(ticks: { at: number; own: Unit[]; enemy: Unit[] }[], cheers = new Cheers()) {
  const shots = ticks.map(({ at, own, enemy }) => {
    const state = createSim(1);
    state.clock = at;
    state.players[0].units = own.map((one) => ({ ...one }));
    state.players[1].units = enemy.map((one) => ({ ...one }));
    return snapshot(viewFor(state, 0));
  });
  shots.forEach((after, i) => {
    const before = shots[i - 1];
    if (before) cheers.record(after, before, battleMoments(before, after, DEFAULT_RULES));
  });
  cheers.update(300);
  return {
    cheers,
    who: (ticks.at(-1)?.own ?? []).flatMap(({ id }) =>
      cheers.poseOf(0, id, false) === null ? [] : [id],
    ),
  };
}

const foes = (count: number, from = 0) =>
  Array.from({ length: count }, (_, i) => unit(from + i, 50_000));

describe('the cheer', () => {
  const own = [unit(0, 48_000), unit(1, 45_000), unit(2, 5_000)];

  it('comes when the last of at least three enemies nearby falls, only from those near it', () => {
    const won = play([
      { at: 1, own, enemy: foes(3) },
      { at: 2, own, enemy: foes(1) },
      { at: 3, own, enemy: [] },
    ]);
    expect(won.who).toEqual([0, 1]);
  });

  it('is not for small fights, or while an enemy is still close', () => {
    expect(
      play([
        { at: 1, own, enemy: foes(2) },
        { at: 2, own, enemy: [] },
      ]).who,
    ).toEqual([]);
    expect(
      play([
        { at: 1, own, enemy: foes(4) },
        { at: 2, own, enemy: foes(1) },
      ]).who,
    ).toEqual([]);
  });

  it('comes even if a Moss Ram has already walked past the enemy', () => {
    const ram: Unit = { ...unit(5, 90_000), type: 'ramBearer' };
    const won = play([
      { at: 1, own: [...own, ram], enemy: foes(3) },
      { at: 2, own: [...own, ram], enemy: [unit(9, 20_000)] },
    ]);
    expect(won.who).toEqual([0, 1]);
  });

  it('stops at once when an enemy comes close, and for whoever attacks', () => {
    const won = [
      { at: 1, own, enemy: foes(3) },
      { at: 2, own, enemy: [] },
    ];
    expect(play([...won, { at: 3, own, enemy: [unit(9, 45_000)] }]).who).toEqual([]);
    const busy = [unit(0, 48_000, 1), unit(1, 45_000)];
    expect(play([...won, { at: 3, own: busy, enemy: [] }]).who).toEqual([1]);
  });

  it('stays special: not again within ten seconds', () => {
    const fight = (at: number, from: number) => [
      { at, own, enemy: foes(3, from) },
      { at: at + 1, own, enemy: [] },
    ];
    const { cheers } = play(fight(1, 0));
    cheers.update(5_000);
    expect(play(fight(100, 10), cheers).who).toEqual([]);
    expect(play(fight(300, 20), cheers).who).toEqual([0, 1]);
  });
});
