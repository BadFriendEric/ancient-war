import { describe, expect, it } from 'vitest';
import {
  type Building,
  type Command,
  canApply,
  CLOUD,
  championStats,
  combatStats,
  createGatherer,
  DEFAULT_RULES,
  eachElement,
  HUT_TYPES,
  type HutType,
  isHeld,
  isLodge,
  LANE_LENGTH,
  neighboursOf,
  PLOT_PLACES,
  type SimState,
  step,
  TICK_RATE,
  type Unit,
  type UnitType,
  unitStats,
  viewFor,
  withStats,
} from '../../src/sim';
import { breatheFire } from '../../src/sim/beasts';
import { runHuts } from '../../src/sim/huts';
import { landUnits } from '../../src/sim/landings';
import { makeUnit, withUnits } from './helpers';

const { huts, evolving, counterPercent } = DEFAULT_RULES;

/** Above the road at 30%. */
const MIDDLE = 2;
/** Across the river. */
const FAR = 4;

export function hut(type: HutType, ticksUntilDone = 0): Building {
  const paid = eachElement(() => 0);
  const rest = { stage: 0, unleashed: false, awakeTicks: 0, struck: [], done: 0 };
  return { type, paid, ticksUntilDone, ...rest };
}

/** An enemy that never moves, at this distance from your castle. */
function enemyAt(at: number, type: Unit['type'] = 'melee', id = 0): Unit {
  return makeUnit(type, { id, progress: LANE_LENGTH - at });
}

function withHut(type: HutType, own: Unit[], enemies: Unit[], slot = MIDDLE): SimState {
  const state = withUnits(own, enemies);
  state.players[0].buildings[slot] = hut(type);
  return state;
}

function run(state: SimState, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(state, []);
}

/** An evolved gatherer who already helps in this slot. */
function helper(slot: number) {
  return {
    ...createGatherer(0, 'fire'),
    evolved: 'gathering' as const,
    fortifying: { slot, walkTicksLeft: 0, arrived: true },
  };
}

describe('huts', () => {
  it('are built, paid for in their element, and sold like lodges', () => {
    for (const type of HUT_TYPES) {
      const state = withUnits([], []);
      const [player] = state.players;
      player.resources = eachElement(() => 500);
      const send = (command: Command) => {
        step(state, [{ tick: state.tick, player: 0, command }]);
      };
      const { element, price } = huts[type];
      send({ type: 'build', building: type, slot: 1 });
      expect(player.buildings[1]).toMatchObject({ type, paid: { [element]: price } });
      expect(player.resources[element]).toBe(500 - price);
      send({ type: 'sell', slot: 1 });
      expect(player.buildings[1]).toBeNull();
      expect(player.resources[element]).toBe(500 - price / 2);
    }
  });

  it('have no levels, infusions or other types', () => {
    const state = withHut('watchfire', [], []);
    state.players[0].resources = eachElement(() => 500);
    state.players[0].champion.powers = [{ kind: 'wildCard', card: 'reforge' }];
    const possible = (command: Command) => canApply(viewFor(state, 0), command, DEFAULT_RULES);
    expect(possible({ type: 'levelUp', slot: MIDDLE, infusion: 'air' })).toBe(false);
    expect(possible({ type: 'reforge', slot: MIDDLE, to: 'melee' })).toBe(false);
  });

  it('show the enemy only what they may see', () => {
    for (const type of HUT_TYPES) {
      const { huts: seen } = viewFor(withHut(type, [], []), 1).enemy;
      if (huts[type].seen) expect(seen).toMatchObject([{ type, slot: MIDDLE }]);
      else expect(seen).toEqual([]);
    }
  });

  it('are neighbours only within their row', () => {
    expect([0, 1, 4, 5, 7].map(neighboursOf)).toEqual([[1], [0, 2], [3], [6], [6]]);
  });

  it('work across the river only while one of your units is further forward', () => {
    const at = PLOT_PLACES[FAR] ?? 0;
    expect(isHeld(MIDDLE, [])).toBe(true);
    expect(isHeld(FAR, [])).toBe(false);
    expect(isHeld(FAR, [makeUnit('melee', { progress: at - 1 })])).toBe(false);
    expect(isHeld(FAR, [makeUnit('melee', { progress: at + 1 })])).toBe(true);
  });
});

describe('a Watchfire', () => {
  const at = PLOT_PLACES[MIDDLE] ?? 0;
  const { percent, giantPercent } = huts.watchfire;
  const reach = huts.watchfire.reach ?? 0;
  /** What the first second does to this enemy, in percent of its health. */
  const burnt = (type: Unit['type'], setup?: (state: SimState) => void): number => {
    const state = withHut('watchfire', [], [enemyAt(at, type)]);
    setup?.(state);
    const [enemy] = state.players[1].units;
    if (!enemy) throw new Error('No enemy');
    const full = enemy.health;
    run(state, TICK_RATE);
    return ((full - enemy.health) * 100) / full;
  };

  it('burns enemies on its stretch of road, and those it beats twice as much', () => {
    expect(burnt('armored')).toBeCloseTo(percent, 0);
    expect(burnt('stormcaller')).toBeCloseTo((percent * counterPercent) / 100, 0);
    expect(burnt('champion')).toBeCloseTo((percent * giantPercent) / 100, 0);
  });

  it('burns half as much again with a helper', () => {
    const more = burnt('armored', ({ players: [player] }) => {
      player.gatherers = [helper(MIDDLE)];
    });
    expect(more).toBeCloseTo((percent * (100 + evolving.fortifyPercent)) / 100, 0);
  });

  it('only burns the closest one, and nobody out of reach', () => {
    const enemies = [
      enemyAt(at + reach / 2, 'armored', 0),
      enemyAt(at + 100, 'armored', 1),
      enemyAt(at + 3 * reach, 'armored', 2),
    ];
    const state = withHut('watchfire', [], enemies);
    const full = enemies.map(({ health }) => health);
    run(state, TICK_RATE);
    expect(enemies.map(({ health }, i) => health < (full[i] ?? 0))).toEqual([false, true, false]);
  });

  it('treats both players the same', () => {
    const state = withHut('watchfire', [enemyAt(at)], [enemyAt(at)]);
    state.players[1].buildings[MIDDLE] = hut('watchfire');
    state.players.forEach(({ rng }) => Object.assign(rng, state.players[0].rng));
    run(state, 5 * TICK_RATE);
    const [a, b] = state.players;
    expect(a.units).toEqual(b.units);
    expect(a.buildings.filter((one) => one && !isLodge(one))).toHaveLength(1);
  });
});

/** A lodge that doesn't send out anyone by itself during a test. */
function lodge(type: UnitType = 'melee', level = 1): Building {
  const paid = eachElement(() => 0);
  return { type, level, infusion: null, paid, ticksUntilDone: 100_000, sent: 0 };
}

describe('a Healing Pool', () => {
  const at = PLOT_PLACES[MIDDLE] ?? 0;
  const { percent } = huts.healingPool;
  /** How much of its health a unit of yours gets back in the first second, in percent. */
  const healed = (type: Unit['type'], place = at, setup?: (state: SimState) => void): number => {
    const unit = makeUnit(type, { progress: place });
    const state = withHut('healingPool', [unit], []);
    const { health: full } = unitStats(unit, state.players[0], DEFAULT_RULES);
    unit.health = Math.floor(full / 2);
    const before = unit.health;
    setup?.(state);
    run(state, TICK_RATE);
    return ((unit.health - before) * 100) / full;
  };

  it('heals your units nearby, but never your champion', () => {
    expect(healed('armored')).toBeCloseTo(percent, 0);
    expect(healed('armored', at + 2 * (huts.healingPool.reach ?? 0))).toBe(0);
    expect(healed('champion')).toBe(0);
  });

  it('adds up with others, and does more with a helper', () => {
    const between = (at + (PLOT_PLACES[MIDDLE - 1] ?? 0)) / 2;
    const two = healed('armored', between, ({ players: [player] }) => {
      player.buildings[MIDDLE - 1] = hut('healingPool');
    });
    expect(two).toBeCloseTo(2 * percent, 0);
    const helped = healed('armored', at, ({ players: [player] }) => {
      player.gatherers = [helper(MIDDLE)];
    });
    expect(helped).toBeCloseTo((percent * (100 + evolving.fortifyPercent)) / 100, 0);
  });

  it('never heals above full health', () => {
    const unit = makeUnit('armored', { progress: at });
    const full = unit.health;
    run(withHut('healingPool', [unit], []), TICK_RATE);
    expect(unit.health).toBe(full);
  });
});

describe('War Drums', () => {
  const beat = (slots: Partial<Record<number, Building>>): SimState => {
    const state = withHut('warDrums', [], []);
    for (const [slot, building] of Object.entries(slots)) {
      state.players[0].buildings[Number(slot)] = building ?? null;
    }
    run(state, 1);
    return state;
  };
  const sent = ({ players: [player] }: SimState) => player.units.map(({ type }) => type).sort();
  const timer = ({ players: [player] }: SimState) => player.buildings[MIDDLE]?.ticksUntilDone;

  it('make only the lodges beside them send out a unit, and start again', () => {
    const state = beat({ 0: lodge('ranged'), 1: lodge('melee'), 3: lodge('armored') });
    expect(sent(state)).toEqual(['armored', 'melee']);
    expect(timer(state)).toBe((huts.warDrums.interval ?? 0) - 1);
  });

  it('add up on both sides of a lodge', () => {
    expect(sent(beat({ 1: lodge(), 0: hut('warDrums') }))).toEqual(['melee', 'melee']);
  });

  it('wait until there is a lodge beside them', () => {
    const state = beat({ 0: lodge() });
    expect(sent(state)).toEqual([]);
    expect(timer(state)).toBe(0);
    state.players[0].buildings[1] = lodge();
    run(state, 1);
    expect(sent(state)).toEqual(['melee']);
  });

  it('beat more often with a helper', () => {
    const state = withHut('warDrums', [], []);
    state.players[0].buildings[1] = lodge();
    state.players[0].gatherers = [helper(MIDDLE)];
    run(state, 1);
    expect(timer(state)).toBeLessThan((huts.warDrums.interval ?? 0) - 1);
  });
});

describe('a Thunderhead', () => {
  const { interval, readyPercent, crossTicks, percent, giantPercent } = huts.thunderhead;
  const grown = interval ?? 0;
  const unleash = { type: 'unleash', slot: MIDDLE } as const;
  /** A cloud that has grown for this share of its time, in percent. */
  const cloud = (share: number, enemies: Unit[]): SimState => {
    const state = withHut('thunderhead', [], enemies);
    state.players[0].buildings[MIDDLE] = hut('thunderhead', grown - (grown * share) / 100);
    return state;
  };
  const stage = (state: SimState) => viewFor(state, 1).enemy.huts[0]?.stage;
  /** Only what huts do, so that nobody walks or fights. */
  const pass = (state: SimState, ticks: number) => {
    for (let i = 0; i < ticks; i++) runHuts(state, DEFAULT_RULES);
  };
  const lost = (unit: Unit, full: number) => full - unit.health;

  it('strikes every enemy on the road exactly once, and champions less', () => {
    const enemies = [
      enemyAt(0, 'armored', 0),
      enemyAt(LANE_LENGTH / 2, 'armored', 1),
      enemyAt(LANE_LENGTH / 2, 'champion', 2),
      enemyAt(LANE_LENGTH, 'armored', 3),
    ];
    const fulls = enemies.map(({ health }) => health);
    const state = cloud(100, enemies);
    pass(state, 1);
    expect(stage(state)).toBe(CLOUD.crossing);
    pass(state, crossTicks / 2);
    const [close, middle, champion, far] = enemies.map((unit, i) => lost(unit, fulls[i] ?? 0));
    const share = (i: number, less = 100) =>
      Math.floor(((fulls[i] ?? 0) * percent * less) / 10_000);
    expect([close, middle, champion, far]).toEqual([share(0), share(1), share(2, giantPercent), 0]);
    pass(state, crossTicks);
    expect(enemies.map((unit, i) => lost(unit, fulls[i] ?? 0))).toEqual([
      share(0),
      share(1),
      share(2, giantPercent),
      share(3),
    ]);
    const building = state.players[0].buildings[MIDDLE];
    expect(building && !isLodge(building) && building.done).toBe(
      share(0) + share(1) + share(2, giantPercent) + share(3),
    );
  });

  it('lets nobody slip through by walking towards it', () => {
    const enemies = Array.from({ length: 12 }, (_, id) =>
      enemyAt(8_000 * id + 3_000, 'armored', id),
    );
    const state = cloud(100, enemies);
    const fulls = enemies.map(({ health }) => health);
    for (let i = 0; i <= crossTicks; i++) {
      pass(state, 1);
      for (const unit of enemies) unit.progress = Math.min(LANE_LENGTH, unit.progress + 400);
    }
    enemies.forEach((unit, i) => {
      const full = fulls[i] ?? 0;
      expect(lost(unit, full)).toBe(Math.floor((full * percent) / 100));
    });
  });

  it('can be released once it has grown enough, but never for nobody', () => {
    const possible = (state: SimState) => canApply(viewFor(state, 0), unleash, DEFAULT_RULES);
    const early = cloud(readyPercent - 5, [enemyAt(50_000)]);
    pass(early, 1);
    expect(possible(early)).toBe(false);
    const empty = cloud(readyPercent, []);
    pass(empty, 1);
    expect(possible(empty)).toBe(false);
    const ready = cloud(readyPercent, [enemyAt(50_000)]);
    pass(ready, 1);
    expect([stage(ready), possible(ready)]).toEqual([CLOUD.ready, true]);
    step(ready, [{ tick: ready.tick, player: 0, command: unleash }]);
    expect([stage(ready), possible(ready)]).toEqual([CLOUD.crossing, false]);
  });

  it('breaks loose by itself, waits for an enemy, and a new cloud grows', () => {
    const state = cloud(100, []);
    pass(state, 5);
    expect(stage(state)).toBe(CLOUD.ready);
    state.players[1].units.push(enemyAt(50_000));
    pass(state, 1);
    expect(stage(state)).toBe(CLOUD.crossing);
    expect(state.players[0].buildings[MIDDLE]?.ticksUntilDone).toBe(grown - 1);
    pass(state, crossTicks);
    expect(stage(state)).toBe(0);
  });

  it('strikes the same units again with its next storm', () => {
    const unit = enemyAt(50_000, 'armored');
    const full = unit.health;
    const state = cloud(100, [unit]);
    pass(state, crossTicks + 1);
    const building = state.players[0].buildings[MIDDLE];
    if (building) building.ticksUntilDone = 0;
    pass(state, crossTicks + 1);
    expect(lost(unit, full)).toBe(2 * Math.floor((full * percent) / 100));
  });
});

describe('a Beast Nest', () => {
  const { interval, healthPercents, attackPercents, roarPush, biteReach } = huts.beastNest;
  const grown = interval ?? 0;
  /** An egg that has grown for this share of its time, in percent. */
  const egg = (percent: number, own: Unit[] = [], enemies: Unit[] = []): SimState => {
    const state = withHut('beastNest', own, enemies);
    state.players[0].buildings[MIDDLE] = hut('beastNest', grown - (grown * percent) / 100);
    run(state, 1);
    return state;
  };
  const send = (state: SimState, command: Command) => {
    step(state, [{ tick: state.tick, player: 0, command }]);
  };
  const unleash = { type: 'unleash', slot: MIDDLE } as const;
  const hatched = (): SimState => {
    const state = withHut('beastNest', [], []);
    run(state, 1);
    return state;
  };

  it('hatches one of three sizes, as strong as the champion is then, times more', () => {
    for (const [i, percent] of [50, 75, 100].entries()) {
      const state = egg(percent - (i === 2 ? 1 : 0));
      const [player] = state.players;
      player.champion.growth = 2;
      if (i === 2) run(state, grown / 100);
      else send(state, unleash);
      const [beast] = player.units;
      if (!beast) throw new Error('No beast');
      const champion = championStats({ growth: 2, powers: [] }, DEFAULT_RULES);
      const health = (champion.health * (healthPercents[i] ?? 0)) / 100;
      const attack = (champion.attack * (attackPercents[i] ?? 0)) / 100;
      expect(beast).toMatchObject({ type: 'beast', health, beast: { size: i + 1 } });
      // It stays as it is when the champion grows.
      player.champion.growth = 3;
      expect(unitStats(beast, player, DEFAULT_RULES)).toMatchObject({ health, attack });
      expect(player.buildings[MIDDLE]?.ticksUntilDone).toBeGreaterThan(grown - 60);
    }
  });

  it('can only be tapped once the egg is large enough', () => {
    const early = egg(40);
    expect(canApply(viewFor(early, 0), unleash, DEFAULT_RULES)).toBe(false);
    send(early, unleash);
    expect(early.players[0].units).toEqual([]);
    const late = egg(50);
    expect(canApply(viewFor(late, 0), unleash, DEFAULT_RULES)).toBe(true);
    const sleeping = withHut('watchfire', [], []);
    expect(canApply(viewFor(sleeping, 0), unleash, DEFAULT_RULES)).toBe(false);
  });

  it('roars all enemies back, but no champions or beasts', () => {
    const enemies = [enemyAt(90_000), enemyAt(40_000, 'champion', 1), enemyAt(98_000, 'melee', 2)];
    const state = egg(50, [], enemies);
    const before = enemies.map(({ progress }) => progress);
    const nest = state.players[0].buildings[MIDDLE];
    if (!nest || isLodge(nest)) throw new Error('No nest');
    nest.unleashed = true;
    runHuts(state, DEFAULT_RULES);
    expect(enemies.map(({ progress }) => progress)).toEqual([
      (before[0] ?? 0) - roarPush,
      before[1],
      0,
    ]);
  });

  it('bites everyone within its reach at once', () => {
    const beast = makeUnit('beast', { progress: 50_000, beast: { size: 1, ticksUntilBreath: 0 } });
    const near = [0, 1, 2].map((id) => enemyAt(50_000 + biteReach - id * 1_000, 'armored', id));
    const far = enemyAt(50_000 + 2 * biteReach, 'armored', 3);
    const full = far.health;
    run(withUnits([beast], [...near, far]), 1);
    expect(near.every(({ health }) => health < full)).toBe(true);
    expect(far.health).toBe(full);
  });

  it('lets only the largest breathe fire, at everyone ahead, and not all the time', () => {
    const { breathPercent, breathInterval, breathReach, giantPercent } = huts.beastNest;
    const burnt = (size: number, ticks: number) => {
      const beast = makeUnit('beast', { progress: 50_000, beast: { size, ticksUntilBreath: 0 } });
      beast.ticksUntilAttack = 100_000;
      const enemies = [
        enemyAt(50_000 + breathReach, 'armored', 0),
        enemyAt(50_000 + breathReach, 'champion', 1),
        enemyAt(50_000 + 2 * breathReach, 'armored', 2),
      ];
      const full = enemies.map(({ health }) => health);
      const state = withUnits([beast], enemies);
      for (let i = 0; i < ticks; i++) breatheFire(state, DEFAULT_RULES);
      return enemies.map(({ health }, i) => ((full[i] ?? 0) - health) / ((full[i] ?? 1) / 100));
    };
    expect(burnt(2, 1)).toEqual([0, 0, 0]);
    const once = [breathPercent, (breathPercent * giantPercent) / 100, 0];
    expect(burnt(3, 1)).toEqual(once);
    expect(burnt(3, breathInterval)).toEqual(once);
    expect(burnt(3, breathInterval + 1)[0]).toBe(2 * breathPercent);
  });

  it('treats both players the same when eggs hatch on the same tick', () => {
    const units = () => [makeUnit('melee', { id: 0, progress: 45_000 })];
    const state = withUnits(units(), units());
    for (const player of state.players) {
      player.buildings[MIDDLE] = hut('beastNest');
      player.nextUnitId = 1;
    }
    Object.assign(state.players[1].rng, state.players[0].rng);
    run(state, 600);
    const [a, b] = state.players;
    expect(a.units.some(({ type }) => type === 'beast')).toBe(true);
    expect(a.units).toEqual(b.units);
  });

  it('sends out a beast that fights, but never returns', () => {
    const state = hatched();
    const [player] = state.players;
    player.champion.ticksUntilReturn = 100_000;
    run(state, 20);
    const [beast] = player.units;
    expect(beast?.progress).toBeGreaterThan(0);
    if (beast) beast.health = 0;
    run(state, 1);
    expect(player.units).toEqual([]);
    expect(player.champion.ticksUntilReturn).toBeGreaterThan(1_000);
  });

  it('shows everyone only how large the egg is', () => {
    const seen = [10, 30, 45, 60, 80, 97].map((percent) => viewFor(egg(percent), 1).enemy.huts);
    expect(seen).toEqual(
      [0, 1, 2, 3, 4, 5].map((stage) => [{ type: 'beastNest', slot: MIDDLE, stage, struck: [] }]),
    );
  });

  it('makes a giant that Watchfires hardly hurt and Healing Pools ignore', () => {
    const at = PLOT_PLACES[MIDDLE] ?? 0;
    const beast = enemyAt(at, 'beast');
    const full = beast.health;
    run(withHut('watchfire', [], [beast]), TICK_RATE);
    const { percent, giantPercent } = huts.watchfire;
    expect(((full - beast.health) * 100) / full).toBeCloseTo((percent * giantPercent) / 100, 0);
    const own = makeUnit('beast', { progress: at, health: 1_000 });
    run(withHut('healingPool', [own], []), TICK_RATE);
    expect(own.health).toBe(1_000);
  });

  it('takes a moment in the sandbox, so that you can watch the egg', () => {
    const rules = withStats(DEFAULT_RULES, { sandbox: 1 });
    const state = withUnits([], []);
    const command = { type: 'build', building: 'beastNest', slot: 0 } as const;
    step(state, [{ tick: 0, player: 0, command }], rules);
    expect(state.players[0].buildings[0]?.ticksUntilDone).toBe(huts.beastNest.sandboxTicks - 1);
  });
});

describe('a Sleeping Giant', () => {
  const at = PLOT_PLACES[MIDDLE] ?? 0;
  const { interval, wakesFor, firstBlowTicks, blowInterval, blows, percent, push, giantPercent } =
    huts.sleepingGiant;
  const giant = ({ players: [player] }: SimState) => player.buildings[MIDDLE];
  const stage = (state: SimState) => viewFor(state, 1).enemy.huts[0]?.stage;
  const unleash = { type: 'unleash', slot: MIDDLE } as const;
  const crowd = (count: number, type: Unit['type'] = 'armored') =>
    Array.from({ length: count }, (_, id) => enemyAt(at + id * 100, type, id));
  /** Only what huts do, so that nobody walks or fights. */
  const pass = (state: SimState, ticks: number) => {
    for (let i = 0; i < ticks; i++) runHuts(state, DEFAULT_RULES);
  };

  it('snores through a few enemies, but wakes for many, or for a champion or beast', () => {
    const wakes = (enemies: Unit[]) => {
      const state = withHut('sleepingGiant', [], enemies);
      pass(state, 1);
      return stage(state) === 1 && giant(state)?.ticksUntilDone === (interval ?? 0) - 1;
    };
    expect(wakes([])).toBe(false);
    expect(wakes(crowd(wakesFor - 1))).toBe(false);
    expect(wakes(crowd(wakesFor))).toBe(true);
    expect(wakes(crowd(1, 'champion'))).toBe(true);
    expect(wakes(crowd(1, 'beast'))).toBe(true);
    const reach = huts.sleepingGiant.reach ?? 0;
    expect(
      wakes(crowd(wakesFor).map((one) => ({ ...one, progress: LANE_LENGTH - at - 3 * reach }))),
    ).toBe(false);
  });

  it('can be woken for a single enemy, but never for nobody', () => {
    const possible = (state: SimState) => canApply(viewFor(state, 0), unleash, DEFAULT_RULES);
    expect(possible(withHut('sleepingGiant', [], []))).toBe(false);
    const state = withHut('sleepingGiant', [], crowd(1));
    expect(possible(state)).toBe(true);
    step(state, [{ tick: state.tick, player: 0, command: unleash }]);
    expect(stage(state)).toBe(1);
    expect(possible(state)).toBe(false);
  });

  it('is ready as soon as it is built', () => {
    const state = withUnits([], []);
    state.players[0].resources = eachElement(() => 500);
    const command = { type: 'build', building: 'sleepingGiant', slot: MIDDLE } as const;
    step(state, [{ tick: state.tick, player: 0, command }]);
    expect(giant(state)?.ticksUntilDone).toBe(0);
  });

  it('strikes all enemies nearby with each blow, throws them back, and sleeps again', () => {
    const enemies = [...crowd(wakesFor), enemyAt(at, 'champion', 9)];
    const [first] = enemies;
    const champion = enemies.at(-1);
    if (!first || !champion) throw new Error('No enemies');
    const [full, place] = [first.health, first.progress];
    const fullChampion = champion.health;
    const state = withHut('sleepingGiant', [], enemies);
    pass(state, 1);
    pass(state, firstBlowTicks - 1);
    expect([stage(state), first.health]).toEqual([1, full]);
    pass(state, 1);
    expect([stage(state), first.progress]).toEqual([2, place - push]);
    expect(full - first.health).toBe(Math.floor((full * percent) / 100));
    expect(champion.progress).toBe(LANE_LENGTH - at);
    const less = (fullChampion * percent * giantPercent) / 10_000;
    expect(fullChampion - champion.health).toBe(Math.floor(less));
    pass(state, (blows - 1) * blowInterval);
    expect(stage(state)).toBe(1 + blows);
    expect(fullChampion - champion.health).toBe(blows * Math.floor(less));
    pass(state, firstBlowTicks);
    expect(stage(state)).toBe(0);
    pass(state, blowInterval);
    expect(fullChampion - champion.health).toBe(blows * Math.floor(less));
    const building = giant(state);
    expect(building && !isLodge(building) && building.done).toBeGreaterThan(0);
  });
});

describe('a Mirror Pool', () => {
  const at = PLOT_PLACES[MIDDLE] ?? 0;
  const { interval, gap } = huts.mirrorPool;
  /** What climbs out of the pool on the first tick. */
  const copied = (enemies: Unit[]) => {
    const state = withHut('mirrorPool', [], enemies);
    // Before anyone moves, so that the place is exact.
    const [player] = state.players;
    runHuts(state, DEFAULT_RULES);
    return { copies: player.units, timer: player.buildings[MIDDLE]?.ticksUntilDone };
  };

  it('copies the strongest enemy nearby, with its level and infusion, at full health', () => {
    const strong = { ...enemyAt(at + 2_000, 'armored', 1), level: 2, infusion: 'fire' as const };
    const { copies, timer } = copied([
      enemyAt(at, 'ranged', 0),
      { ...strong, health: 1 },
      enemyAt(at + 90_000, 'armored', 2),
    ]);
    const kind = { type: 'armored', level: 2, infusion: 'fire' } as const;
    const { health } = combatStats(kind, { growth: 0, powers: [] }, DEFAULT_RULES);
    expect(copies).toMatchObject([{ ...kind, health, copy: true }]);
    expect(timer).toBe((interval ?? 0) - 1);
  });

  it('puts the copy beside the pool, or in front of enemies who have passed it', () => {
    expect(copied([enemyAt(at + 8_000)]).copies[0]?.progress).toBe(at);
    expect(copied([enemyAt(at - 8_000)]).copies[0]?.progress).toBe(at - 8_000 - gap);
    expect(copied([enemyAt(at), enemyAt(500, 'melee', 1)]).copies[0]?.progress).toBe(0);
  });

  it('waits for an enemy that it can copy, which champions and beasts are not', () => {
    for (const enemies of [[], [enemyAt(at, 'champion')], [enemyAt(at, 'beast')]]) {
      expect(copied(enemies)).toEqual({ copies: [], timer: 0 });
    }
  });

  it('treats two pools on the same tick the same', () => {
    const state = withHut('mirrorPool', [enemyAt(at)], [enemyAt(at)]);
    state.players[1].buildings[MIDDLE] = hut('mirrorPool');
    runHuts(state, DEFAULT_RULES);
    const [a, b] = state.players;
    expect(a.units).toHaveLength(2);
    expect(a.units).toEqual(b.units);
  });
});

describe('a Sky Sling', () => {
  /** Where a new unit of a lodge is, after one tick. */
  const thrown = (own: Unit[], setup?: (state: SimState) => void) => {
    const state = withHut('skySling', own, []);
    const [player] = state.players;
    player.nextUnitId = 10;
    player.buildings[MIDDLE - 1] = { ...lodge('armored'), ticksUntilDone: 0 };
    setup?.(state);
    run(state, 1);
    return player.units.filter(({ id }) => id >= 10).map(({ progress }) => progress);
  };
  const walked = DEFAULT_RULES.units.armored.speed;

  it('throws units to your foremost unit, even a champion', () => {
    const own = () => makeUnit('melee', { id: 0, progress: 5_000 });
    expect(thrown([own()])).toEqual([5_000 + walked]);
    const champion = makeUnit('champion', { id: 1, progress: 30_000 });
    expect(thrown([own(), champion])).toEqual([30_000 + walked]);
  });

  it('starts at the castle when nobody is on the road', () => {
    expect(thrown([])).toEqual([walked]);
  });

  it('helps every lodge, wherever it stands', () => {
    const own = [makeUnit('melee', { id: 0, progress: 30_000 })];
    const places = thrown(own, ({ players: [player] }) => {
      player.buildings[MIDDLE - 1] = null;
      player.buildings[MIDDLE + 4] = { ...lodge('armored'), ticksUntilDone: 0 };
    });
    expect(places).toEqual([30_000 + walked]);
  });

  it('lets whoever lands strike every enemy nearby once, more if they beat them', () => {
    const { landReach, landPercent, flightTicks } = huts.skySling;
    const enemies = [
      enemyAt(30_000 + landReach, 'armored', 0),
      // Water beats Fire.
      enemyAt(30_000 + landReach, 'melee', 1),
      enemyAt(30_000 + landReach + 1, 'armored', 2),
    ];
    for (const enemy of enemies) enemy.health = 1_000;
    const unit = makeUnit('antiArmor', { progress: 30_000, landsIn: flightTicks });
    const state = withUnits([unit], enemies);
    const lost = () => enemies.map(({ health }) => 1_000 - health);
    for (let i = 1; i < flightTicks; i++) landUnits(state, DEFAULT_RULES);
    expect(lost()).toEqual([0, 0, 0]);
    for (let i = 0; i < 5; i++) landUnits(state, DEFAULT_RULES);
    const blow = (DEFAULT_RULES.units.antiArmor.attack * landPercent) / 100;
    expect(lost()).toEqual([blow, (blow * counterPercent) / 100, 0]);
  });

  it('counts whom it threw, and a second one changes nothing', () => {
    const state = withHut('skySling', [makeUnit('melee', { progress: 30_000 })], []);
    const [player] = state.players;
    player.nextUnitId = 10;
    player.buildings[MIDDLE + 1] = hut('skySling');
    player.buildings[MIDDLE - 1] = { ...lodge('armored'), ticksUntilDone: 0 };
    run(state, 1);
    expect(player.units).toHaveLength(2);
    expect([MIDDLE, MIDDLE + 1].map((slot) => player.buildings[slot])).toMatchObject([
      { done: 1 },
      { done: 0 },
    ]);
  });

  it('also throws the extra units of War Drums', () => {
    const own = [makeUnit('melee', { id: 0, progress: 30_000 })];
    const places = thrown(own, ({ players: [player] }) => {
      player.buildings[MIDDLE - 1] = lodge('armored');
      player.buildings[MIDDLE - 2] = hut('warDrums');
    });
    expect(places).toEqual([30_000 + walked]);
  });

  it('cannot be fortified', () => {
    const state = withHut('skySling', [], []);
    state.players[0].gatherers = [{ ...createGatherer(0, 'fire'), evolved: 'gathering' }];
    const command = { type: 'fortify', gatherer: 0, slot: MIDDLE } as const;
    expect(canApply(viewFor(state, 0), command, DEFAULT_RULES)).toBe(false);
  });
});

describe('the sandbox', () => {
  const rules = withStats(DEFAULT_RULES, { sandbox: 1 });

  it('makes everything free, unlocked and ready at once', () => {
    const state = withUnits([], []);
    const [player] = state.players;
    player.resources = eachElement(() => 0);
    const send = (command: Command) => {
      step(state, [{ tick: state.tick, player: 0, command }], rules);
    };
    send({ type: 'build', building: 'melee', slot: 0 });
    expect(player.units.map(({ type }) => type)).toEqual(['melee']);
    send({ type: 'build', building: 'warDrums', slot: 1 });
    expect(player.units).toHaveLength(2);
    send({ type: 'levelUp', slot: 0, infusion: 'air' });
    expect(player.buildings[0]).toMatchObject({ level: 2 });
    const { length } = player.gatherers;
    send({ type: 'buyGatherer' });
    expect(player.gatherers).toHaveLength(length + 1);
    send({ type: 'build', building: 'stormcaller', slot: 5 });
    expect(player.buildings[5]).toMatchObject({ type: 'stormcaller' });
    // Selling what was free returns nothing.
    send({ type: 'sell', slot: 0 });
    expect(player.resources).toEqual(eachElement(() => 0));
  });
});

describe('what huts have done', () => {
  const at = PLOT_PLACES[MIDDLE] ?? 0;
  const done = (state: SimState, slot = MIDDLE) => {
    const building = state.players[0].buildings[slot];
    return building && !isLodge(building) ? building.done : null;
  };

  it('is the damage of a Watchfire, but no more than there was health', () => {
    const enemy = enemyAt(at, 'armored');
    const state = withHut('watchfire', [], [enemy]);
    const full = enemy.health;
    run(state, 2 * TICK_RATE);
    expect(done(state)).toBe(full - enemy.health);

    const weak = { ...enemyAt(at, 'armored'), health: 3 };
    const last = withHut('watchfire', [], [weak]);
    last.players[0].buildings[MIDDLE + 4] = hut('watchfire');
    run(last, TICK_RATE);
    expect((done(last) ?? 0) + (done(last, MIDDLE + 4) ?? 0)).toBe(3);
  });

  it('is the health that a Healing Pool really gave back', () => {
    const [hurt, healthy] = [makeUnit('armored'), makeUnit('armored', { id: 1 })];
    for (const unit of [hurt, healthy]) unit.progress = at;
    hurt.health -= 2;
    const state = withHut('healingPool', [hurt, healthy], []);
    run(state, 3 * TICK_RATE);
    expect(done(state)).toBe(2);
  });

  it('is the units of War Drums and the copies of a Mirror Pool', () => {
    const drums = withHut('warDrums', [], []);
    for (const slot of [1, 3]) drums.players[0].buildings[slot] = lodge();
    run(drums, 1);
    expect(done(drums)).toBe(drums.players[0].units.length);
    expect(done(drums)).toBe(2);
    const pool = withHut('mirrorPool', [], [enemyAt(at)]);
    run(pool, 1);
    expect(done(pool)).toBe(1);
  });

  it('stays hidden from the enemy', () => {
    const state = withHut('watchfire', [], [enemyAt(at, 'armored')]);
    const before = JSON.stringify(viewFor(state, 1));
    const fire = state.players[0].buildings[MIDDLE];
    if (!fire || isLodge(fire)) throw new Error('No hut');
    fire.done = 987_654;
    expect(JSON.stringify(viewFor(state, 1))).toBe(before);
    expect(viewFor(state, 0).own.buildings[MIDDLE]).toMatchObject({ done: 987_654 });
  });
});
