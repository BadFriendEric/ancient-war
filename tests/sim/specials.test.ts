import { describe, expect, it } from 'vitest';
import {
  canApply,
  DEFAULT_RULES,
  frontOf,
  LANE_LENGTH,
  SPECIAL_TYPES,
  step,
  type SimState,
  type Unit,
  type UnitType,
  viewFor,
} from '../../src/sim';
import { hut, makeUnit, mirrored, withUnits } from './helpers';

const { ashHound, spiritHealer, ramBearer } = DEFAULT_RULES.units;
const middle = LANE_LENGTH / 2;

function run(state: SimState, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(state, []);
}

const lodge = (type: UnitType, ticksUntilDone = 0) => ({
  ...{ type, level: 1, infusion: null, ticksUntilDone, sent: 0 },
  paid: { fire: 0, water: 0, earth: 0, air: 0 },
});

describe('Ash Hounds', () => {
  it('leave their lodge as a pack', () => {
    const state = withUnits([], []);
    state.players[0].buildings[0] = lodge('ashHound');
    step(state, []);
    const { units } = state.players[0];
    expect(units).toHaveLength(ashHound.pack);
    expect(new Set(units.map(({ id }) => id)).size).toBe(ashHound.pack);
  });

  it('come as a whole pack from War Drums too', () => {
    const state = withUnits([], []);
    // Its timer is far from done, so only the drums send them.
    state.players[0].buildings[0] = lodge('ashHound', 500);
    state.players[0].buildings[1] = hut('warDrums');
    step(state, []);
    const count = ashHound.pack * DEFAULT_RULES.huts.warDrums.units;
    expect(state.players[0].units).toHaveLength(count);
  });
});

describe('the Spirit Healer', () => {
  const healer = (changes: Partial<Unit> = {}) =>
    makeUnit('spiritHealer', { id: 9, progress: 20_000, ...changes });

  it('heals the friend with the smallest share of its health, every 2 seconds', () => {
    // More health than the other, but a smaller share of it.
    const bearer = makeUnit('armored', { id: 0, progress: 30_000, health: 200 });
    const dancer = makeUnit('melee', { id: 1, progress: 30_000, health: 100 });
    const state = withUnits([healer(), bearer, dancer], []);
    step(state, []);
    expect([bearer.health, dancer.health]).toEqual([200 + spiritHealer.attack, 100]);
    run(state, spiritHealer.attackInterval - 1);
    expect(bearer.health).toBe(200 + spiritHealer.attack);
    step(state, []);
    expect(bearer.health).toBe(200 + 2 * spiritHealer.attack);
  });

  it('never heals above full health, itself, champions, or anyone out of reach', () => {
    const own = healer({ health: 10 });
    const dancer = makeUnit('melee', { id: 0, progress: 30_000, health: 140 });
    const champion = makeUnit('champion', { id: 1, progress: 30_000, health: 50 });
    const far = makeUnit('armored', { id: 2, progress: 60_000, health: 50 });
    run(withUnits([own, dancer, champion, far], []), 41);
    expect(dancer.health).toBe(DEFAULT_RULES.units.melee.health);
    expect([own.health, champion.health, far.health]).toEqual([10, 50, 50]);
  });

  it('never attacks', () => {
    const enemy = makeUnit('armored', { progress: middle });
    const state = withUnits([healer({ progress: middle - 5_000 })], [enemy]);
    run(state, 100);
    expect(enemy.health).toBe(DEFAULT_RULES.units.armored.health);
    const atCastle = withUnits([healer({ progress: LANE_LENGTH - 1_000 })], []);
    run(atCastle, 100);
    expect(atCastle.players[1].baseHealth).toBe(DEFAULT_RULES.baseHealth);
  });
});

describe('Ram Bearers', () => {
  it('walk past everyone without a fight, straight to the castle', () => {
    const ram = makeUnit('ramBearer', { progress: middle - 10_000 });
    const wall = makeUnit('armored', { progress: middle });
    const state = withUnits([ram], [wall]);
    run(state, 200);
    expect(ram.progress).toBe(middle - 10_000 + 200 * ramBearer.speed);
    expect(wall.health).toBe(DEFAULT_RULES.units.armored.health);
    expect(ram.health).toBeLessThan(ramBearer.health);
  });

  it('break the castle, even with enemies around them', () => {
    const ram = makeUnit('ramBearer', { progress: LANE_LENGTH - ramBearer.range });
    const state = withUnits([ram], [makeUnit('armored', { progress: 2_000 })]);
    step(state, []);
    expect(state.players[1].baseHealth).toBeLessThan(DEFAULT_RULES.baseHealth);
    expect(state.players[1].units[0]?.health).toBe(DEFAULT_RULES.units.armored.health);
  });

  it('are never the front of their army', () => {
    const ram = makeUnit('ramBearer', { id: 0, progress: 70_000 });
    const slinger = makeUnit('ranged', { id: 1, progress: 10_000 });
    expect(frontOf([ram, slinger])).toBe(10_000);
  });
});

it('gives the same match if the players swap, with every special unit', () => {
  const build = (): SimState => {
    const state = withUnits([], []);
    const [a, b] = state.players;
    SPECIAL_TYPES.forEach((type, slot) => {
      a.buildings[slot] = lodge(type, 20 * slot);
      b.buildings[slot] = lodge(type, 300 - 50 * slot);
    });
    for (const { buildings } of state.players) buildings[4] = lodge('armored', 10);
    return state;
  };
  const [state, other] = [build(), mirrored(build())];
  // Stops before the first Ascension.
  for (let i = 0; i < 390; i++) {
    step(state, []);
    step(other, []);
  }
  for (let i = 390; i < 2_400; i++) {
    for (const match of [state, other]) {
      const choices = ([0, 1] as const).map((player) => ({
        tick: match.tick,
        player,
        command: { type: 'choosePower', kind: 'order' } as const,
      }));
      step(match, match.choice === null ? [] : choices);
    }
  }
  expect(other).toEqual(mirrored(state));
});

it('only reforges lodges that cost the usual price', () => {
  const state = withUnits([], []);
  const [own] = state.players;
  own.buildings[0] = lodge('melee', 50);
  own.champion.powers = [{ kind: 'wildCard', card: 'reforge' }];
  const allowed = SPECIAL_TYPES.filter((to) =>
    canApply(viewFor(state, 0), { type: 'reforge', slot: 0, to }, DEFAULT_RULES),
  );
  expect(allowed).toEqual(['ashHound', 'hawkRider']);
});
