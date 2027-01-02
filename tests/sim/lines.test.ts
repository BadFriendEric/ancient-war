import { describe, expect, it } from 'vitest';
import {
  checkStat,
  DEFAULT_RULES,
  EARLIER_NUMBERS,
  LANE_LENGTH,
  LINES,
  readStat,
  step,
  type Unit,
  UNIT_TYPES,
} from '../../src/sim';
import { march } from '../../src/sim/combat';
import { makeUnit, withUnits } from './helpers';

const { lines, units } = DEFAULT_RULES;
const middle = LANE_LENGTH / 2;

/** Only moves units, for so many ticks. */
function walk(own: Unit[], enemies: Unit[], ticks: number): void {
  const { players } = withUnits(own, enemies);
  for (let i = 0; i < ticks; i++) march(players, DEFAULT_RULES);
}

describe('the lines of an army', () => {
  it('stay apart while marching, at the speed of the front', () => {
    const front = makeUnit('armored', { id: 0, progress: 18_000 });
    const spear = makeUnit('antiArmor', { id: 1, progress: 2_000 });
    const slinger = makeUnit('ranged', { id: 2, progress: 1_000 });
    walk([front, spear, slinger], [], 400);
    expect(front.progress).toBe(18_000 + 400 * units.armored.speed);
    expect(front.progress - spear.progress).toBe(lines.middle);
    expect(front.progress - slinger.progress).toBe(lines.back);
  });

  it('only wait for a front line that is a little way ahead', () => {
    const { speed } = units.ranged;
    const alone = makeUnit('ranged');
    walk([alone], [], 10);
    expect(alone.progress).toBe(10 * speed);
    const far = makeUnit('ranged');
    walk([far, makeUnit('armored', { id: 1, progress: lines.follow + 10_000 })], [], 10);
    expect(far.progress).toBe(10 * speed);
  });

  it('let someone who charges go, and stay with the others', () => {
    const bearer = makeUnit('armored', { id: 0, progress: 20_000 });
    const spear = makeUnit('antiArmor', { id: 1, progress: 15_000 });
    const dancer = makeUnit('melee', { id: 2, progress: 15_000 });
    walk([bearer, spear, dancer], [], 200);
    expect(dancer.progress).toBe(15_000 + 200 * units.melee.speed);
    walk([bearer, spear], [], 100);
    expect(bearer.progress - spear.progress).toBe(lines.middle);
  });

  it('form again after a push, without anyone walking back', () => {
    const front = makeUnit('armored', { id: 0, progress: 26_000 });
    const spear = makeUnit('antiArmor', { id: 1, progress: 25_000 });
    let last = spear.progress;
    for (let i = 0; i < 200; i++) {
      walk([front, spear], [], 1);
      expect(spear.progress).toBeGreaterThanOrEqual(last);
      last = spear.progress;
    }
    expect(front.progress - spear.progress).toBe(lines.middle);
  });

  it('stand where their reach ends in a fight, in order', () => {
    const own = [
      makeUnit('ranged', { id: 0 }),
      makeUnit('antiArmor', { id: 1 }),
      makeUnit('armored', { id: 2 }),
    ];
    const wall = makeUnit('armored', { progress: middle });
    for (let i = 0; i < 2_000; i++) {
      walk(own, [wall], 1);
      wall.progress = middle;
    }
    const gaps = own.map(({ type, progress }) => {
      if (type === 'champion' || type === 'beast') throw new Error('No giants here');
      const gap = middle - progress;
      expect(gap).toBeLessThanOrEqual(units[type].range);
      expect(gap).toBeGreaterThan(units[type].range - 1_000);
      return gap;
    });
    expect([...gaps].sort((a, b) => b - a)).toEqual(gaps);
  });
});

describe('the reach of the lines', () => {
  it('is clearly different from one line to the next', () => {
    const reach = (line: string) =>
      UNIT_TYPES.filter((type) => LINES[type] === line).map((type) => units[type].range);
    expect(Math.min(...reach('middle'))).toBeGreaterThanOrEqual(5 * Math.max(...reach('front')));
    expect(Math.min(...reach('back'))).toBeGreaterThan(Math.max(...reach('middle')));
  });

  it('is further than the gaps while marching, so that everyone fights once the front does', () => {
    for (const type of UNIT_TYPES) {
      const line = LINES[type];
      if (line !== 'middle' && line !== 'back') continue;
      expect(units[type].range, type).toBeGreaterThan(lines[line]);
      expect(lines.follow).toBeGreaterThan(lines[line]);
    }
  });
});

describe('an enemy behind a unit', () => {
  it('is attacked like any other, and the closest one comes first', () => {
    const own = makeUnit('ranged', { progress: middle });
    const behind = makeUnit('armored', { id: 0, progress: middle + 2_000 });
    const ahead = makeUnit('armored', { id: 1, progress: middle - 3_000 });
    step(withUnits([own], [ahead, behind]), []);
    expect(behind.health).toBeLessThan(units.armored.health);
    expect(ahead.health).toBe(units.armored.health);
  });

  it('holds a unit as long as it is within reach', () => {
    const { range, speed } = units.melee;
    const after = (distance: number) => {
      const own = makeUnit('melee', { progress: middle });
      walk([own], [makeUnit('armored', { progress: middle + distance })], 1);
      return own.progress - middle;
    };
    expect(after(range)).toBe(0);
    expect(after(range + 1)).toBe(speed);
  });
});

describe('a new lodge', () => {
  it('sends out its first unit after a third of its time', () => {
    const state = withUnits([], []);
    state.players[0].resources = { fire: 500, water: 0, earth: 0, air: 0 };
    const command = { type: 'build', building: 'melee', slot: 0 } as const;
    step(state, [{ tick: state.tick, player: 0, command }]);
    const share = Math.ceil((units.melee.spawnInterval * DEFAULT_RULES.firstUnitPercent) / 100);
    // This tick already counted.
    expect(state.players[0].buildings[0]?.ticksUntilDone).toBe(share - 1);
  });
});

describe('the earlier numbers', () => {
  it('are all allowed, and different from now', () => {
    for (const [path, value] of Object.entries(EARLIER_NUMBERS)) {
      expect(checkStat(path, value), path).toBeNull();
      expect(readStat(DEFAULT_RULES, path), path).not.toBe(value);
    }
  });
});

it('gives every unit a line', () => {
  expect(UNIT_TYPES.map((type) => LINES[type])).toEqual([
    'front',
    'back',
    'front',
    'middle',
    'middle',
    'front',
    'back',
    'none',
    'none',
  ]);
});
