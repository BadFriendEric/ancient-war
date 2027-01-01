import { describe, expect, it } from 'vitest';
import {
  createEffects,
  DEFAULT_RULES,
  ELEMENTS,
  type ElementType,
  giftsOf,
  type HutType,
  infusionsFor,
  isLodge,
  LANE_LENGTH,
  levelCost,
  marchSpeed,
  PLOT_PLACES,
  type SimState,
  SPECIAL_TYPES,
  step,
  TICK_RATE,
  type Unit,
  type UnitType,
  viewFor,
} from '../../src/sim';
import { giantAwakeTicks } from '../../src/sim/data/huts';
import { runHuts } from '../../src/sim/huts';
import { landUnits } from '../../src/sim/landings';
import { createStarted, hut, makeUnit, withUnits } from './helpers';

const NEW = { growth: 0, powers: [] };

describe('gifts of a unit', () => {
  const gifts = (...[type, more]: Parameters<typeof makeUnit>) =>
    giftsOf(makeUnit(type, more), NEW, DEFAULT_RULES);

  it('come from its lodge, a second building and what it borrowed, each once', () => {
    const lent = { ...createEffects().lent, water: 5, air: 1 };
    expect(gifts('armored')).toEqual([]);
    expect(gifts('armored', { infusion: 'fire', second: 'fire' })).toEqual(['embers']);
    expect(gifts('armored', { infusion: 'fire', second: 'water', lent })).toEqual([
      'embers',
      'wellspring',
      'gust',
    ]);
  });

  it('never belong to a champion, and come to a beast from its nest', () => {
    expect(gifts('champion', { infusion: 'fire', second: 'air' })).toEqual([]);
    expect(gifts('beast', { second: 'air' })).toEqual(['gust']);
  });
});

describe('infusing a hut', () => {
  const start = () => {
    const state = createStarted(1);
    state.players[0].buildings[0] = hut('healingPool');
    state.players[0].resources = { fire: 150, water: 150, earth: 150, air: 150 };
    return state;
  };

  it('costs the element once, for good', () => {
    const state = start();
    const infuse = (element: 'fire' | 'earth') => {
      step(state, [{ tick: state.tick, player: 0, command: { type: 'infuse', slot: 0, element } }]);
    };
    infuse('fire');
    infuse('earth');
    const [player] = state.players;
    expect(player.buildings[0]).toMatchObject({ infusion: 'fire', paid: { fire: 100, earth: 0 } });
    expect(player.resources.fire).toBeLessThan(60);
    expect(player.resources.earth).toBeGreaterThanOrEqual(150);
  });

  it('is never possible with its own element', () => {
    expect(infusionsFor('healingPool', DEFAULT_RULES)).toEqual(['fire', 'earth', 'air']);
    const state = start();
    const command = { type: 'infuse', slot: 0, element: 'water' } as const;
    step(state, [{ tick: 0, player: 0, command }]);
    expect(state.players[0].buildings[0]).toMatchObject({ infusion: null });
  });
});

describe('the lodges of special units', () => {
  const lodge = (type: UnitType, level = 1, infusion: ElementType | null = null) => ({
    type,
    level,
    infusion,
  });

  it('can be infused once, and have no level after that', () => {
    for (const type of SPECIAL_TYPES) {
      const own = DEFAULT_RULES.units[type].element;
      for (const element of ELEMENTS) {
        const cost = levelCost(lodge(type), element, DEFAULT_RULES);
        expect(cost?.[element] ?? 0).toBe(element === own ? 0 : DEFAULT_RULES.lodgePrice);
      }
      expect(levelCost(lodge(type, 2, 'air'), null, DEFAULT_RULES)).toBeNull();
    }
    expect(infusionsFor('stormcaller', DEFAULT_RULES)).toEqual([]);
  });

  it('let a healer pass its gifts on for a while, but not what it borrowed', () => {
    const wounded = makeUnit('armored', { id: 1, health: 1, progress: 1 });
    const lent = { ...createEffects().lent, air: 50 };
    const state = withUnits(
      [makeUnit('spiritHealer', { level: 2, infusion: 'fire', second: 'earth', lent }), wounded],
      [],
    );
    step(state, []);
    const [, friend = wounded] = state.players[0].units;
    const { passedTicks } = DEFAULT_RULES.tricks;
    expect(friend.lent).toEqual({
      fire: passedTicks - 1,
      water: 0,
      earth: passedTicks - 1,
      air: 0,
    });
    state.players[0].units = [friend];
    for (let i = 0; i < passedTicks; i++) step(state, []);
    expect(friend.lent).toEqual(createEffects().lent);
  });
});

/** Above the road at 30%. */
const MIDDLE = 2;
const AT = PLOT_PLACES[MIDDLE] ?? 0;
const { huts } = DEFAULT_RULES;

/** With this hut, infused with this element, for the first player. */
function withInfused(type: HutType, infusion: ElementType, own: Unit[], enemies: Unit[]) {
  const state = withUnits(own, enemies);
  const [player] = state.players;
  player.buildings[MIDDLE] = { ...hut(type), infusion };
  return state;
}
const run = (state: SimState, ticks: number) => {
  for (let i = 0; i < ticks; i++) step(state, []);
};
const enemyAt = (at: number, type: Unit['type'] = 'armored', id = 0): Unit =>
  makeUnit(type, { id, progress: LANE_LENGTH - at });

describe('buildings that send out units', () => {
  it('War Drums add their gift to that of the lodge', () => {
    const state = withInfused('warDrums', 'water', [], []);
    state.players[0].buildings[MIDDLE - 1] = {
      type: 'melee',
      level: 2,
      infusion: 'air',
      paid: createEffects().lent,
      ticksUntilDone: 900,
      sent: 0,
    };
    run(state, 1);
    const [unit] = state.players[0].units;
    expect(unit).toMatchObject({ type: 'melee', infusion: 'air', second: 'water' });
  });

  it('a Mirror Pool adds its gift to that of the unit it copies', () => {
    const original = { ...enemyAt(AT), level: 2, infusion: 'water' } as const;
    const state = withInfused('mirrorPool', 'earth', [], [original]);
    runHuts(state, DEFAULT_RULES);
    expect(state.players[0].units).toMatchObject([
      { copy: true, infusion: 'water', second: 'earth' },
    ]);
  });

  it('a Beast Nest gives its gift to the beast', () => {
    const state = withInfused('beastNest', 'water', [], []);
    runHuts(state, DEFAULT_RULES);
    const [beast] = state.players[0].units;
    if (!beast) throw new Error('No beast');
    expect(beast).toMatchObject({ type: 'beast', second: 'water' });
    // A fifth of what others would get.
    const full = beast.health;
    beast.health = 1;
    const { wellspringPercent, wellspringGiantPercent } = DEFAULT_RULES.tricks;
    run(state, 5 * TICK_RATE);
    const expected = (full * wellspringPercent * wellspringGiantPercent * 5) / 10_000;
    expect(Math.abs(beast.health - 1 - expected)).toBeLessThanOrEqual(1);
  });

  it('a Sky Sling lends its gift after the landing', () => {
    const thrown = makeUnit('melee', { progress: 10_000, landsIn: 1 });
    const state = withInfused('skySling', 'fire', [thrown], []);
    landUnits(state, DEFAULT_RULES);
    expect(thrown.lent.fire).toBe(huts.skySling.lentTicks);
    expect(giftsOf(thrown, NEW, DEFAULT_RULES)).toEqual(['embers']);
  });
});

describe('a Healing Pool', () => {
  it('lends its gift to units while they are near, but not to champions', () => {
    const own = [
      makeUnit('armored', { progress: AT }),
      makeUnit('armored', { id: 1, progress: AT - 30_000 }),
      makeUnit('champion', { id: 2, progress: AT }),
    ];
    const state = withInfused('healingPool', 'earth', own, [enemyAt(AT + 1_000)]);
    run(state, TICK_RATE);
    for (let i = 0; i < 2 * TICK_RATE; i++) {
      expect(own.map((unit) => giftsOf(unit, NEW, DEFAULT_RULES))).toEqual([['rooted'], [], []]);
      step(state, []);
    }
    state.players[0].buildings[MIDDLE] = null;
    run(state, TICK_RATE);
    expect(own.map((unit) => giftsOf(unit, NEW, DEFAULT_RULES))).toEqual([[], [], []]);
  });
});

describe('buildings that strike', () => {
  const second = (state: SimState) => {
    state.clock = TICK_RATE - 1;
    runHuts(state, DEFAULT_RULES);
  };

  it('a Watchfire also heals, and champions by a fifth of that', () => {
    const own = [
      makeUnit('armored', { progress: AT, health: 100 }),
      makeUnit('champion', { id: 1, progress: AT, health: 100 }),
    ];
    const state = withInfused('watchfire', 'water', own, []);
    second(state);
    const { healPercent, giantPercent } = huts.watchfire;
    const share = (type: Unit['type'], percent: number) =>
      Math.floor((makeUnit(type).health * percent) / 10_000);
    expect(own.map(({ health }) => health - 100)).toEqual([
      share('armored', healPercent * 100),
      share('champion', healPercent * giantPercent),
    ]);
  });

  it('a Watchfire slows only whom it burns, and never a champion', () => {
    const enemies = [enemyAt(AT), enemyAt(AT + 5_000, 'armored', 1)];
    const state = withInfused('watchfire', 'earth', [], enemies);
    second(state);
    expect(enemies.map(({ slowed }) => slowed?.percent ?? 0)).toEqual([
      huts.watchfire.slowPercent,
      0,
    ]);
    const [slow, usual] = enemies;
    const [, owner] = state.players;
    const speed = DEFAULT_RULES.units.armored.speed;
    expect(slow && marchSpeed(slow, owner, DEFAULT_RULES)).toBe(
      Math.ceil((speed * (100 - huts.watchfire.slowPercent)) / 100),
    );
    expect(usual && marchSpeed(usual, owner, DEFAULT_RULES)).toBe(speed);
    const champion = enemyAt(AT, 'champion');
    second(withInfused('watchfire', 'earth', [], [champion]));
    expect(champion.slowed).toBeNull();
  });

  it('a Watchfire blows enemies back again and again, and waits while nobody is near', () => {
    const enemy = enemyAt(AT);
    const state = withInfused('watchfire', 'air', [], []);
    runHuts(state, DEFAULT_RULES);
    state.players[1].units = [enemy];
    const before = enemy.progress;
    const thrown = (ticks: number) => {
      for (let i = 0; i < ticks; i++) runHuts({ ...state, clock: 1 }, DEFAULT_RULES);
      return before - enemy.progress;
    };
    const { gustInterval, gustPush } = huts.watchfire;
    expect(thrown(1)).toBe(gustPush);
    expect(thrown(gustInterval - 1)).toBe(gustPush);
    expect(thrown(1)).toBe(2 * gustPush);
  });

  const blow = (infusion: ElementType, own: Unit[], enemies: Unit[]) => {
    const state = withInfused('sleepingGiant', infusion, own, enemies);
    const [player] = state.players;
    const giant = player.buildings[MIDDLE];
    if (!giant || isLodge(giant)) throw new Error('No giant');
    giant.ticksUntilDone = 900;
    giant.awakeTicks = giantAwakeTicks(huts.sleepingGiant) - huts.sleepingGiant.firstBlowTicks + 1;
    runHuts(state, DEFAULT_RULES);
  };

  it('a Sleeping Giant leaves embers, heals or throws twice as far', () => {
    const { embers, healPercent, push, airPushPercent } = huts.sleepingGiant;
    const burnt = enemyAt(AT);
    blow('fire', [], [burnt]);
    expect(burnt.embers?.count).toBe(embers);
    const thrown = enemyAt(AT);
    const before = thrown.progress;
    blow('air', [], [thrown]);
    expect(before - thrown.progress).toBe((push * airPushPercent) / 100);
    const friend = makeUnit('armored', { progress: AT, health: 1 });
    blow('water', [friend], [enemyAt(AT)]);
    expect(friend.health - 1).toBe(Math.floor((makeUnit('armored').health * healPercent) / 100));
  });

  it('strikes remember what they healed, without counting more than was missing', () => {
    const friend = makeUnit('armored', { progress: AT, health: 1 });
    const state = withInfused('watchfire', 'water', [friend], []);
    const healed = () =>
      state.players[0].buildings.flatMap((one) =>
        one === null || isLodge(one) ? [] : [one.healed],
      );
    second(state);
    expect(healed()).toEqual([friend.health - 1]);
    friend.health = makeUnit('armored').health;
    const before = healed();
    second(state);
    expect(healed()).toEqual(before);
  });

  it('a Thunderhead leaves embers, slows, or rains once on everyone it passes', () => {
    const storm = (infusion: ElementType, own: Unit[], enemies: Unit[]) => {
      const state = withInfused('thunderhead', infusion, own, enemies);
      for (let i = 0; i <= huts.thunderhead.crossTicks; i++) runHuts(state, DEFAULT_RULES);
      return state;
    };
    const { embers, healPercent, giantPercent, slowPercent, slowTicks } = huts.thunderhead;
    const burnt = enemyAt(AT);
    storm('fire', [], [burnt]);
    expect(burnt.embers?.count).toBe(embers);
    const slowed = enemyAt(AT);
    storm('earth', [], [slowed]);
    expect(slowed.slowed).toEqual({ percent: slowPercent, ticksLeft: slowTicks });

    const own = [
      makeUnit('armored', { progress: AT, health: 1 }),
      makeUnit('champion', { id: 1, progress: AT + 9_000, health: 1 }),
    ];
    const state = storm('water', own, [enemyAt(AT)]);
    expect(own.map(({ health }) => health - 1)).toEqual([
      Math.floor((makeUnit('armored').health * healPercent) / 100),
      Math.floor((makeUnit('champion').health * healPercent * giantPercent) / 10_000),
    ]);
    expect(viewFor(state, 1).enemy.huts).toMatchObject([{ infusion: 'water', rained: [0, 1] }]);
  });
});
