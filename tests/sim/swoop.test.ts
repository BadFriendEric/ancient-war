import { describe, expect, it } from 'vitest';
import {
  DEFAULT_RULES,
  frontOf,
  isHeld,
  isSwooping,
  LANE_LENGTH,
  type SimState,
  step,
  type Unit,
  withStats,
} from '../../src/sim';
import { hut, makeUnit, mirrored, withUnits } from './helpers';

const { hawkRider, ranged, antiArmor } = DEFAULT_RULES.units;
const swoop = hawkRider.swoop ?? { reach: 0, ticks: 0 };
const middle = LANE_LENGTH / 2;
/** Where someone stands who is this far ahead of a unit in the middle of the road. */
const ahead = (distance: number) => middle - distance;

function army(): Unit[] {
  return [
    makeUnit('armored', { id: 0, progress: ahead(8_000) }),
    makeUnit('antiArmor', { id: 1, progress: ahead(16_000) }),
    makeUnit('ranged', { id: 2, progress: ahead(24_000) }),
  ];
}

const hawk = (changes: Partial<Unit> = {}) =>
  makeUnit('hawkRider', { progress: middle, ...changes });

function run(state: SimState, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(state, []);
}

describe('Hawk Riders', () => {
  it('fly over the front and land in front of the closest unit behind it', () => {
    const own = hawk();
    const enemies = army();
    const state = withUnits([own], enemies);
    step(state, []);
    expect(own.swoop).toMatchObject({ target: 1, ticksLeft: swoop.ticks - 1 });
    run(state, swoop.ticks - 1);
    expect(isSwooping(own)).toBe(false);
    const spear = enemies[1]?.progress ?? 0;
    expect(Math.abs(LANE_LENGTH - own.progress - spear - hawkRider.range)).toBeLessThan(
      2 * antiArmor.speed,
    );
  });

  it('do not attack in the air, but can be hit, and strike once they land', () => {
    const own = hawk();
    const [target] = [makeUnit('ranged', { progress: ahead(20_000) })];
    const state = withUnits([own], [target]);
    run(state, swoop.ticks);
    expect(target.health).toBe(ranged.health);
    expect(own.health).toBeLessThan(hawkRider.health);
    step(state, []);
    expect(target.health).toBeLessThan(ranged.health);
  });

  it('stay and fight there, and only then go on to the castle', () => {
    const own = hawk({ health: 3_000 });
    const target = makeUnit('ranged', { progress: ahead(20_000), health: 3_000 });
    const state = withUnits([own], [target]);
    run(state, swoop.ticks + 1);
    const landed = own.progress;
    run(state, 40);
    expect(own.progress).toBe(landed);
    state.players[1].units = [];
    run(state, 10);
    expect(own.progress).toBe(landed + 10 * hawkRider.speed);
  });

  it('follow whom they chose, and land where that one fell', () => {
    const own = hawk({ health: 3_000 });
    const target = makeUnit('ranged', { progress: ahead(25_000) });
    const state = withUnits([own], [target]);
    run(state, 10);
    target.progress += 2_000;
    step(state, []);
    const to = LANE_LENGTH - target.progress - hawkRider.range;
    expect(own.swoop?.to).toBe(to);
    state.players[1].units = [];
    run(state, swoop.ticks - 11);
    expect(own.progress).toBe(to);
  });

  it('fly only once, and only if someone stands behind the front', () => {
    const alone = hawk();
    run(withUnits([alone], [makeUnit('armored', { progress: ahead(10_000) })]), 5);
    expect(alone.swoop).toBeNull();

    const landed = hawk({ swoop: { target: 9, to: middle, ticksLeft: 0 } });
    run(withUnits([landed], [makeUnit('antiArmor', { progress: ahead(20_000) })]), 1);
    expect(landed.progress).toBe(middle + hawkRider.speed);
  });

  it('land after a throw before they take off themselves', () => {
    const thrown = hawk({ landsIn: 5 });
    const state = withUnits([thrown], army());
    run(state, 3);
    expect(thrown.swoop).toBeNull();
    run(state, 3);
    expect(thrown.swoop).not.toBeNull();
  });

  it('are attacked by those around them, who stop for them', () => {
    const own = hawk({ health: 3_000, swoop: { target: 1, to: middle, ticksLeft: 0 } });
    const passed = makeUnit('antiArmor', { progress: middle + 8_000 });
    const state = withUnits([own], [passed]);
    step(state, []);
    expect(own.health).toBeLessThan(3_000);
    expect(passed.progress).toBe(middle + 8_000);
  });

  it('give the same match if the players swap', () => {
    const build = () =>
      withUnits(
        [hawk({ id: 0, progress: 20_000 }), makeUnit('ranged', { id: 1, progress: 5_000 })],
        [hawk({ id: 0, progress: 30_000 }), makeUnit('antiArmor', { id: 1, progress: 20_000 })],
      );
    const [state, other] = [build(), mirrored(build())];
    for (let i = 0; i < 400; i++) {
      step(state, []);
      step(other, []);
      expect(other).toEqual(mirrored(state));
    }
    expect(state.players[0].units[0]?.swoop ?? state.players[1].units[0]?.swoop).not.toBeNull();
  });

  it('spend less time in the air when testing mode shortens it', () => {
    const own = hawk();
    const state = withUnits([own], army());
    step(state, []);
    const command = { type: 'tune', stat: 'units.hawkRider.swoop.ticks', value: 5 } as const;
    step(state, [{ tick: state.tick, player: null, command }]);
    expect(own.swoop?.ticksLeft).toBe(4);
  });
});

describe('the front of an army', () => {
  const raider = hawk({ id: 7, progress: 80_000, swoop: { target: 0, to: 80_000, ticksLeft: 0 } });
  const walker = makeUnit('armored', { id: 8, progress: 30_000 });

  it('leaves out those who flew over the enemy', () => {
    expect(frontOf([raider, walker])).toBe(30_000);
    expect(frontOf([raider])).toBe(0);
    expect(isHeld(7, [raider])).toBe(isHeld(7, []));
  });

  it('is where a Sky Sling throws new units', () => {
    const rules = withStats(DEFAULT_RULES, {});
    const thrown = (units: Unit[]) => {
      const state = withUnits(units, []);
      const [own] = state.players;
      own.buildings[0] = hut('skySling');
      own.buildings[1] = {
        ...{ type: 'melee', level: 1, infusion: null, ticksUntilDone: 0, sent: 0 },
        paid: { fire: 0, water: 0, earth: 0, air: 0 },
      };
      step(state, [], rules);
      return own.units.find(({ type }) => type === 'melee');
    };
    const near = thrown([{ ...raider }, { ...walker }]);
    expect(near?.landsIn).not.toBeNull();
    expect(near?.progress).toBeLessThan(31_000);
    // With nobody else on the road, they walk.
    expect(thrown([{ ...raider }])?.landsIn).toBeNull();
  });
});
