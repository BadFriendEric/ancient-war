import { describe, expect, it } from 'vitest';
import {
  canApply,
  type Command,
  DEFAULT_RULES,
  type ElementType,
  LANE_LENGTH,
  type PlayerId,
  type SimState,
  spotDamage,
  step,
  TICK_RATE,
  type Unit,
  viewFor,
  withStats,
} from '../../src/sim';
import { makeUnit, withUnits } from './helpers';

const { orders: rules, champion, units } = DEFAULT_RULES;
const [firstAscension = 0] = DEFAULT_RULES.ascensions.times;
/** Most tests are about where spots land, not when. */
const AT_ONCE = withStats(DEFAULT_RULES, { 'orders.landTicks': 0, 'orders.spacingTicks': 0 });
const middle = LANE_LENGTH / 2;

function send(state: SimState, ...commands: [PlayerId, Command][]): void {
  step(
    state,
    commands.map(([player, command]) => ({ tick: state.tick, player, command })),
    AT_ONCE,
  );
}

const give = (element: ElementType): Command => ({ type: 'giveOrder', element });
const place = (at: number): Command => ({ type: 'placeSpot', at });

/** This player owns the order and has just given it. */
function placing(state: SimState, player: PlayerId, element: ElementType): void {
  state.players[player].orders.push({ element, ticksUntilReady: 0 });
  state.players[player].placing = {
    element,
    spotsLeft: rules.spots,
    ticksLeft: rules.placeTicks,
    nextLanding: 0,
  };
}

const possible = (state: SimState, command: Command) =>
  canApply(viewFor(state, 0), command, DEFAULT_RULES);

/** A unit that will not attack during the test. */
const idle = (type: Unit['type'], overrides: Partial<Unit> = {}): Unit =>
  makeUnit(type, { ticksUntilAttack: 9999, ...overrides });

/** What enemies this far from the middle lose to one spot in the middle. */
function strike(element: ElementType, distances: number[], type: Unit['type'] = 'armored') {
  const enemies = distances.map((distance, id) =>
    idle(type, { id, progress: middle + distance, health: 9999 }),
  );
  const state = withUnits([], enemies);
  placing(state, 0, element);
  send(state, [0, place(middle)]);
  return { state, enemies, lost: enemies.map(({ health }) => 9999 - health) };
}

const damageOf = (element: ElementType, growth = 0) =>
  spotDamage(element, { growth, powers: [] }, DEFAULT_RULES);

describe('spots', () => {
  it.each([
    ['fire', rules.eruptionPercent],
    ['earth', rules.stampedePercent],
    ['air', rules.lightningPercent],
  ] as const)('of %s hurt enemies they reach, whatever their element', (element, percent) => {
    const damage = (champion.stats.attack * percent) / 100;
    expect(damageOf(element)).toBe(damage);
    expect(damageOf(element, 1)).toBe((damage * (100 + champion.growthAttackPercent)) / 100);
    const { reach } = rules;
    for (const type of ['melee', 'ranged', 'armored', 'champion'] as const) {
      expect(strike(element, [-reach - 1, -reach, reach, reach + 1], type).lost).toEqual([
        0,
        damage,
        damage,
        0,
      ]);
    }
  });

  it('never hurt a castle', () => {
    const state = withUnits([], [idle('melee')]);
    placing(state, 0, 'fire');
    send(state, [0, place(LANE_LENGTH)]);
    expect(state.players[1].units[0]?.health).toBeLessThan(units.melee.health);
    expect(state.players[1].baseHealth).toBe(DEFAULT_RULES.baseHealth);
  });

  it('of air reach only the closest few', () => {
    const { lost } = strike('air', [400, -300, 200, 100]);
    expect(lost).toEqual([0, damageOf('air'), damageOf('air'), damageOf('air')]);
  });

  it('of earth push enemies back, but no further than their castle', () => {
    const { enemies } = strike('earth', [0]);
    // They march a little on the same tick.
    expect(enemies[0]?.progress).toBe(middle - rules.stampedePush + units.armored.speed);
    const state = withUnits([], [idle('armored', { progress: 1000 })]);
    placing(state, 0, 'earth');
    send(state, [0, place(LANE_LENGTH - 1000)]);
    expect(state.players[1].units[0]?.progress).toBe(units.armored.speed);
  });

  it('land for both players on the same tick, even if everyone dies', () => {
    const dying = () => idle('champion', { progress: middle, health: 1 });
    const state = withUnits([dying()], [dying()]);
    placing(state, 0, 'fire');
    placing(state, 1, 'earth');
    send(state, [0, place(middle)], [1, place(middle)]);
    for (const player of state.players) {
      expect(player.units).toEqual([]);
      expect(player.champion.ticksUntilReturn).toBe(champion.returnTicks - 1);
    }
  });

  it('give an exact mirror image when the players swap', () => {
    const army = (type: 'melee' | 'armored') => [
      idle(type, { progress: middle + 2000 }),
      idle(type, { id: 1, progress: middle - 3000 }),
    ];
    const play = (swap: boolean) => {
      const [a, b] = [army('melee'), army('armored')];
      const state = swap ? withUnits(b, a) : withUnits(a, b);
      const [first, second] = swap ? ([1, 0] as const) : ([0, 1] as const);
      placing(state, first, 'earth');
      placing(state, second, 'air');
      send(state, [0, place(middle)], [1, place(middle)]);
      for (let i = 0; i < rules.placeTicks; i++) step(state, [], AT_ONCE);
      const seen = state.players.map(({ units, spots, placing }) => ({ units, spots, placing }));
      return swap ? seen.reverse() : seen;
    };
    expect(play(true)).toEqual(play(false));
  });
});

describe('the time a spot takes', () => {
  /** How long after the first tick each spot lands, with these taps and the normal rules. */
  function landings(taps: number[]): number[] {
    const state = withUnits([], [idle('armored', { progress: middle, health: 9999 })]);
    placing(state, 0, 'air');
    const landed: number[] = [];
    const [target] = state.players[1].units;
    for (let tick = 0; tick < rules.placeTicks + 60; tick++) {
      const before = target?.health ?? 0;
      const tapped = taps.includes(tick);
      const enemy = target?.progress ?? 0;
      const command = place(LANE_LENGTH - enemy);
      step(state, tapped ? [{ tick: state.tick, player: 0, command }] : []);
      if ((target?.health ?? 0) < before) landed.push(tick);
    }
    return landed;
  }
  const { landTicks, spacingTicks, placeTicks } = rules;

  it('is always long enough to see it coming, and keeps them apart', () => {
    const [first, second] = [landTicks, landTicks + spacingTicks];
    expect(landings([0, 1, 2])).toEqual([first, second, second + spacingTicks]);
    expect(landings([0, 30, 60])).toEqual([0, 30, 60].map((tap) => tap + landTicks));
  });

  it('is the same for those that nobody placed', () => {
    const last = placeTicks - 1 + landTicks;
    expect(landings([0, placeTicks - 1])).toEqual([landTicks, last, last + spacingTicks]);
  });

  it('shows both players what is coming, and where', () => {
    const state = withUnits([], [idle('armored')]);
    placing(state, 0, 'fire');
    step(state, [{ tick: state.tick, player: 0, command: place(5) }]);
    const spots = [{ element: 'fire', at: 5, landsAt: landTicks }];
    expect(viewFor(state, 0).own.spots).toEqual(spots);
    expect(viewFor(state, 1).enemy.spots).toEqual(spots);
  });
});

describe('a spring', () => {
  it('heals own units there once a second while it flows, but not the champion', () => {
    const { health: full } = units.armored;
    const own = [
      idle('armored', { health: 10, progress: middle }),
      idle('champion', { id: 1, health: 10, progress: middle }),
      idle('armored', { id: 2, health: 10, progress: middle - 3 * rules.reach }),
    ];
    const state = withUnits(own, []);
    placing(state, 0, 'water');
    // Several in one place heal no more than one.
    send(state, [0, place(middle)]);
    send(state, [0, place(middle)]);
    for (let i = 0; i < rules.springTicks + 5 * TICK_RATE; i++) {
      for (const unit of own) unit.progress = unit.id === 2 ? 0 : middle;
      state.players[0].placing = null;
      step(state, [], AT_ONCE);
    }
    const once = Math.floor((full * rules.springPercent) / 100);
    const times = rules.springTicks / TICK_RATE;
    expect(own.map(({ health }) => health)).toEqual([Math.min(full, 10 + once * times), 10, 10]);
    expect(state.players[0].spots).toEqual([]);
  });
});

describe('giving an order', () => {
  const ready = (element: ElementType, own: Unit[], enemies: Unit[]) => {
    const state = withUnits(own, enemies);
    state.players[0].orders.push({ element, ticksUntilReady: 0 });
    return state;
  };

  it('needs the order, and someone it would reach', () => {
    const state = ready('fire', [], []);
    expect(possible(state, give('fire'))).toBe(false);
    state.players[1].units = [idle('melee')];
    expect(possible(state, give('fire'))).toBe(true);
    expect(possible(state, give('earth'))).toBe(false);
    expect(possible(ready('water', [idle('champion')], [idle('melee')]), give('water'))).toBe(
      false,
    );
    expect(possible(ready('water', [idle('melee')], []), give('water'))).toBe(true);
  });

  it('gives a number of spots, and no more', () => {
    const state = ready('fire', [], [idle('melee')]);
    expect(possible(state, place(5))).toBe(false);
    send(state, [0, give('fire')]);
    expect(possible(state, give('fire'))).toBe(false);
    for (let i = 0; i < rules.spots; i++) {
      expect(possible(state, place(5))).toBe(true);
      send(state, [0, place(5)]);
    }
    expect(possible(state, place(5))).toBe(false);
    expect(state.players[0].placing).toBeNull();
  });

  it('accepts only places on the road', () => {
    const state = withUnits([], []);
    placing(state, 0, 'fire');
    expect([0, LANE_LENGTH].every((at) => possible(state, place(at)))).toBe(true);
    for (const at of [-1, LANE_LENGTH + 1, 0.5, NaN]) {
      expect(possible(state, place(at))).toBe(false);
    }
  });

  it('is ready again at the same time, however fast the spots were placed', () => {
    const waiting = (places: number[]) => {
      const state = ready('fire', [], [idle('armored', { health: 9999, progress: 0 })]);
      send(state, [0, give('fire')]);
      let ticks = 1;
      while ((state.players[0].orders[0]?.ticksUntilReady ?? 0) > 0) {
        send(state, ...(places.includes(ticks) ? [[0, place(5)] as [PlayerId, Command]] : []));
        ticks += state.choice === null ? 1 : 0;
        while (state.choice !== null) step(state, [], AT_ONCE);
      }
      return state.clock;
    };
    const total = rules.placeTicks + rules.cooldownTicks;
    expect([waiting([]), waiting([1, 2, 3]), waiting([50, 190])]).toEqual([total, total, total]);
  });

  it('waits while the match is stopped', () => {
    const state = ready('fire', [], [idle('armored', { health: 9999 })]);
    state.clock = firstAscension - 1;
    send(state, [0, give('fire')]);
    const before = structuredClone(state.players[0]);
    expect(state.choice).not.toBeNull();
    expect(possible(state, place(5))).toBe(false);
    for (let i = 0; i < 100; i++) step(state, [], AT_ONCE);
    expect(state.players[0].placing).toEqual(before.placing);
    expect(state.players[0].orders).toEqual(before.orders);
  });
});

describe('spots that are not used', () => {
  /** Where they landed, when time ran out after placing this many. */
  function leftOver(element: ElementType, own: Unit[], enemies: Unit[], used = 0): number[] {
    const state = withUnits(own, enemies);
    placing(state, 0, element);
    const { placing: now } = state.players[0];
    if (now) Object.assign(now, { ticksLeft: 1, spotsLeft: rules.spots - used });
    step(state, [], AT_ONCE);
    expect(state.players[0].placing).toBeNull();
    return state.players[0].spots.map(({ at }) => at);
  }
  const wide = 2 * rules.reach;

  it('land side by side, from the foremost enemy towards their castle', () => {
    const enemies = () => [30_000, 10_000].map((progress, id) => idle('melee', { id, progress }));
    const from = LANE_LENGTH - 30_000;
    expect(leftOver('fire', [], enemies())).toEqual([from, from + wide, from + 2 * wide]);
    expect(leftOver('air', [], enemies(), 2)).toEqual([from]);
  });

  it('land at the own front if they heal, and stay on the road', () => {
    const own = [idle('melee', { progress: 15_000 }), idle('melee', { id: 1, progress: 100 })];
    expect(leftOver('water', own, [])).toEqual([15_000, 15_000 - wide, 0]);
    expect(leftOver('earth', own, [])).toEqual([LANE_LENGTH, LANE_LENGTH, LANE_LENGTH]);
  });
});
