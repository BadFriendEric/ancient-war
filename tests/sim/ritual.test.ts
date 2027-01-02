import { describe, expect, it } from 'vitest';
import {
  arrivalPlace,
  canApply,
  type Command,
  createGatherer,
  danceEndsIn,
  DEFAULT_RULES,
  eachElement,
  frontLineOf,
  giftsOf,
  LANE_LENGTH,
  type PlayerId,
  type Rules,
  type SimState,
  step,
  STONES,
  SUMMON_ELEMENTS,
  SUMMON_TYPES,
  type SummonType,
  summonCost,
  type Unit,
  viewFor,
  withStats,
} from '../../src/sim';
import { createSim, hut, makeUnit, mirrored } from './helpers';

const { ritual, gathererWalkTicks: WALK, ascensions } = DEFAULT_RULES;
const OPENS = ascensions.times[1] ?? 0;
const [ALONE, PAIR] = ritual.danceTicks;

/** The circle is open, all stones are awake, and both have four gatherers on Fire. */
function ready(a: Unit[] = [], b: Unit[] = []): SimState {
  const state = createSim(1);
  // Between two Ascensions, so that nothing stops the match.
  state.clock = OPENS + 20;
  state.players.forEach((player, i) => {
    player.units = [a, b][i] ?? [];
    player.nextUnitId = 100;
    player.resources = eachElement(() => 1_000);
    player.gatherers = [0, 1, 2, 3].map((id) => createGatherer(id, 'fire'));
    player.champion.ticksUntilReturn = 100_000;
    player.ritual.stones = STONES;
  });
  return state;
}

function send(state: SimState, player: PlayerId, ...commands: Command[]): void {
  const { tick } = state;
  step(
    state,
    commands.map((command) => ({ tick, player, command })),
  );
}

function wait(state: SimState, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(state, []);
}

const summon = (type: SummonType, gatherer = 0) =>
  ({ type: 'summon', summon: type, gatherer }) as const;

/** Lets a creature arrive on the next tick. */
function calls(state: SimState, player: PlayerId, type: SummonType): void {
  state.players[player].ritual.rite = { summon: type, danced: 0, comesIn: 1, waited: 0 };
}

const possible = (state: SimState, command: Command, rules = DEFAULT_RULES) =>
  canApply(viewFor(state, 0), command, rules);

const foe = (at: number, id: number, type: Unit['type'] = 'melee') =>
  makeUnit(type, { id, progress: LANE_LENGTH - at });

describe('the six stones', () => {
  it('are all awake when the circle opens with the second Ascension', () => {
    const state = createSim(1);
    state.clock = OPENS / STONES - 2;
    wait(state, 1);
    expect(state.players[0].ritual.stones).toBe(0);
    wait(state, 1);
    expect(state.players[0].ritual.stones).toBe(1);
    state.clock = OPENS - 1;
    wait(state, 1);
    expect(state.players[0].ritual.stones).toBe(STONES);
  });

  it('do not open the circle any sooner', () => {
    const state = ready();
    expect(possible(state, summon('frostSpirit'))).toBe(true);
    state.clock = OPENS - 1;
    expect(possible(state, summon('frostSpirit'))).toBe(false);
  });

  it('fall asleep for a summon and wake one after the other', () => {
    const state = ready();
    send(state, 0, summon('sandWorm'));
    expect(state.players[0].ritual.stones).toBe(STONES - ritual.summons.sandWorm.stones);
    expect(state.players[1].ritual.stones).toBe(STONES);
    wait(state, ritual.stoneTicks - 2);
    expect(state.players[0].ritual.stones).toBe(3);
    wait(state, 1);
    expect(state.players[0].ritual.stones).toBe(4);
    wait(state, ritual.stoneTicks);
    expect(state.players[0].ritual.stones).toBe(5);
  });

  it('limit what can be called', () => {
    const state = ready();
    state.players[0].ritual.stones = 2;
    const open = SUMMON_TYPES.filter((type) => possible(state, summon(type)));
    expect(open).toEqual(['frostSpirit']);
  });
});

describe('a dance', () => {
  it('costs both elements, and nobody can call two at once', () => {
    const state = ready();
    const before = { ...state.players[0].resources };
    send(state, 0, summon('sandWorm'));
    const cost = summonCost('sandWorm', DEFAULT_RULES);
    expect(cost).toMatchObject({ earth: ritual.summons.sandWorm.price, water: 0 });
    for (const element of ['earth', 'air', 'water'] as const) {
      expect(state.players[0].resources[element]).toBe(before[element] - cost[element]);
    }
    expect(possible(state, summon('frostSpirit', 1))).toBe(false);
  });

  it.each([
    [1, ALONE],
    [2, PAIR],
    [3, ritual.danceTicks[2]],
  ])('with %i takes %i ticks after the walk', (many, ticks) => {
    const state = ready();
    const others = [1, 2]
      .slice(0, many - 1)
      .map((gatherer) => ({ type: 'dance', gatherer }) as const);
    send(state, 0, summon('groveGiant'), ...others);
    wait(state, WALK - 1);
    expect(danceEndsIn(state.players[0], DEFAULT_RULES)).toBe(ticks);
    wait(state, ticks - 1);
    expect(state.players[0].ritual.rite?.comesIn).toBeNull();
    wait(state, 1);
    expect(state.players[0].ritual.rite?.comesIn).toBe(ritual.glowTicks);
  });

  it('goes faster from when someone joins, and keeps what was danced', () => {
    const state = ready();
    send(state, 0, summon('groveGiant'));
    wait(state, WALK - 1 + ALONE / 2 - WALK - 1);
    send(state, 0, { type: 'dance', gatherer: 1 });
    wait(state, WALK - 1);
    expect(danceEndsIn(state.players[0], DEFAULT_RULES)).toBeCloseTo(PAIR / 2, -1);
  });

  it('has room for three', () => {
    const state = ready();
    const dance = (gatherer: number) => ({ type: 'dance', gatherer }) as const;
    expect(possible(state, dance(1))).toBe(false);
    send(state, 0, summon('groveGiant'), dance(1), dance(2));
    expect(possible(state, dance(3))).toBe(false);
  });

  it('stops all gathering and learning, and nobody can be called away', () => {
    const state = ready();
    const [player] = state.players;
    send(state, 0, summon('groveGiant'));
    const dancer = () => player.gatherers.find(({ id }) => id === 0);
    const learned = { ...dancer()?.experience };
    wait(state, 100);
    expect(dancer()?.experience).toEqual(learned);
    expect(possible(state, { type: 'fortify', gatherer: 0, slot: 0 })).toBe(false);
    send(state, 0, { type: 'moveGatherer', gatherer: 0, to: 'water' });
    expect(dancer()).toMatchObject({ at: 'water', walking: null });
    expect(dancer()?.dancing).not.toBeNull();
    wait(state, WALK + ALONE - 101);
    expect(dancer()).toMatchObject({
      at: 'water',
      dancing: null,
      walking: { from: 'circle', ticksLeft: WALK - 1 },
    });
  });

  it('is not for someone who plants a seed', () => {
    const state = ready();
    const [gatherer] = state.players[0].gatherers;
    if (gatherer) gatherer.planting = { bud: 'frenzy', ticksLeft: 9 };
    expect(possible(state, summon('frostSpirit'))).toBe(false);
  });

  it.each([true, false])('sends helpers back to their building, if it is there: %s', (stays) => {
    const state = ready();
    const [player] = state.players;
    player.buildings[2] = hut('beastNest', 4_000);
    const [helper] = player.gatherers;
    if (helper) helper.fortifying = { slot: 2, walkTicksLeft: 0, arrived: true };
    send(state, 0, summon('groveGiant'));
    expect(helper).toMatchObject({ fortifying: null, dancing: { helped: 2 } });
    if (!stays) player.buildings[2] = null;
    wait(state, WALK + ALONE - 1);
    expect(helper).toMatchObject(
      stays
        ? { fortifying: { slot: 2, arrived: false }, walking: null, dancing: null }
        : { fortifying: null, walking: { from: 'circle' }, dancing: null },
    );
  });

  it('only tells the enemy which creature comes once the circle glows', () => {
    const state = ready();
    const seen = () => viewFor(state, 1).enemy.ritual;
    expect(seen()).toEqual({ stones: STONES, dancing: false, coming: null });
    send(state, 0, summon('frostSpirit'));
    expect(seen()).toEqual({ stones: 4, dancing: true, coming: null });
    wait(state, WALK + ALONE - 1);
    const coming = { summon: 'frostSpirit', comesIn: ritual.glowTicks };
    expect(seen()).toMatchObject({ dancing: false, coming });
    wait(state, 10);
    expect(seen().coming?.comesIn).toBe(ritual.glowTicks - 10);
  });
});

describe('summons', () => {
  it('have the gifts of both their elements', () => {
    const strength = { growth: 0, powers: [] };
    const gifts = (type: SummonType) => giftsOf(makeUnit(type), strength, DEFAULT_RULES);
    expect(SUMMON_ELEMENTS.frostSpirit).toEqual(['water', 'air']);
    expect(gifts('frostSpirit').sort()).toEqual(['gust', 'wellspring']);
    expect(gifts('sandWorm').sort()).toEqual(['gust', 'rooted']);
    expect(gifts('groveGiant').sort()).toEqual(['rooted', 'wellspring']);
  });

  it('arrive right behind the front line, or at the castle', () => {
    const own = [
      makeUnit('armored', { progress: 40_000 }),
      makeUnit('ranged', { progress: 9_000 }),
    ];
    const place = (units: Unit[]) => arrivalPlace('groveGiant', units, [], DEFAULT_RULES);
    expect(place(own)).toBe(40_000 - ritual.behind);
    expect(place([])).toBe(0);
  });

  it('arrive after the glow, whatever happened meanwhile', () => {
    const state = ready([makeUnit('armored', { progress: 30_000, health: 9_000 })]);
    send(state, 0, summon('groveGiant'));
    wait(state, WALK + ALONE - 1 + ritual.glowTicks - 1);
    const giant = () => state.players[0].units.find(({ type }) => type === 'groveGiant');
    expect(giant()).toBeUndefined();
    wait(state, 1);
    expect(giant()).toBeDefined();
    expect(state.players[0].ritual.rite).toBeNull();
  });
});

describe('the Frost Spirit', () => {
  it('freezes the front line of the enemy, and nobody behind it', () => {
    const front = foe(50_000, 1, 'armored');
    const close = foe(55_000, 2);
    const back = foe(50_000 + ritual.frostReach + 1, 3, 'ranged');
    const state = ready([makeUnit('armored', { progress: 30_000 })], [front, close, back]);
    calls(state, 0, 'frostSpirit');
    const places = [front, close].map(({ progress }) => progress);
    wait(state, 1);
    expect(back.frozen).toBe(0);
    wait(state, ritual.frostTicks - 1);
    expect([front, close].map(({ progress }) => progress)).toEqual(places);
    expect(front.attacks + close.attacks).toBe(0);
    wait(state, 1);
    expect(close.frozen).toBe(0);
  });

  it('melts away when the ice does, and never counts as fallen', () => {
    const state = ready([], [foe(50_000, 1)]);
    calls(state, 0, 'frostSpirit');
    wait(state, ritual.frostTicks);
    expect(state.players[0].units).toHaveLength(1);
    wait(state, 1);
    expect(state.players[0].units).toHaveLength(0);
  });

  it('only stops giants for a moment', () => {
    const champion = foe(50_000, 1, 'champion');
    const state = ready([], [champion]);
    calls(state, 0, 'frostSpirit');
    wait(state, 1);
    // One tick has passed.
    expect(champion.frozen).toBe((ritual.frostTicks * ritual.giantPercent) / 100 - 1);
  });

  it('waits for an enemy, but not forever', () => {
    const state = ready();
    calls(state, 0, 'frostSpirit');
    wait(state, ritual.waitTicks);
    expect(state.players[0].units).toHaveLength(0);
    state.players[1].units.push(foe(90_000, 1));
    wait(state, 1);
    expect(state.players[0].units).toHaveLength(1);

    const empty = ready();
    calls(empty, 0, 'frostSpirit');
    wait(empty, ritual.waitTicks + 1);
    expect(empty.players[0].units).toHaveLength(1);
  });

  it('leaves those alone who are already past the army', () => {
    const ram = foe(10_000, 1, 'ramBearer');
    const line = foe(60_000, 2);
    expect(frontLineOf([ram, line], DEFAULT_RULES)).toEqual([line]);
  });
});

describe('the Sand Worm', () => {
  it('bursts out where most enemies are and throws everyone back', () => {
    const crowd = [0, 1, 2].map((i) => foe(60_000 + i * 2_000, i, 'armored'));
    const alone = foe(40_000, 9, 'armored');
    const state = ready([], [alone, ...crowd]);
    calls(state, 0, 'sandWorm');
    const before = crowd.map(({ progress }) => progress);
    wait(state, 1);
    expect(alone.progress).toBeGreaterThanOrEqual(60_000);
    crowd.forEach((unit, i) => {
      expect(unit.progress).toBeLessThan((before[i] ?? 0) - ritual.burstPush + 500);
      expect(unit.health).toBeLessThan(900);
    });
  });

  it('digs down again', () => {
    const state = ready([], [foe(60_000, 1, 'armored')]);
    calls(state, 0, 'sandWorm');
    const worms = () => state.players[0].units.length;
    wait(state, ritual.wormTicks);
    expect(worms()).toBe(1);
    wait(state, 1);
    expect(worms()).toBe(0);
  });

  it('does not drag its own army along', () => {
    const own = [makeUnit('sandWorm', { progress: 70_000 })];
    expect(arrivalPlace('groveGiant', own, [], DEFAULT_RULES)).toBe(0);
  });
});

describe('the Grove Giant', () => {
  it('heals friends nearby once a second, and giants much less', () => {
    const at = 50_000;
    const near = makeUnit('armored', { id: 1, progress: at, health: 100 });
    const far = makeUnit('armored', { id: 2, progress: 1_000, health: 100 });
    const champion = makeUnit('champion', { id: 3, progress: at, health: 100 });
    const giant = makeUnit('groveGiant', { id: 4, progress: at });
    const state = ready([near, far, champion, giant]);
    wait(state, 20);
    const { grovePercent, giantPercent } = ritual;
    expect(near.health).toBe(100 + Math.floor((900 * grovePercent) / 100));
    expect(far.health).toBe(100);
    const share = (grovePercent * giantPercent) / 10_000;
    expect(champion.health).toBe(100 + Math.floor(DEFAULT_RULES.champion.stats.health * share));
  });
});

describe('both circles together', () => {
  it.each(SUMMON_TYPES.flatMap((a) => SUMMON_TYPES.map((b) => [a, b] as const)))(
    'treat both players alike: %s against %s',
    (a, b) => {
      const army = () => [
        makeUnit('armored', { id: 0, progress: 47_000 }),
        makeUnit('melee', { id: 1, progress: 46_000 }),
        makeUnit('ranged', { id: 2, progress: 30_000 }),
      ];
      const play = (first: SummonType, second: SummonType) => {
        const state = ready(army(), [...army(), makeUnit('champion', { id: 3, progress: 45_000 })]);
        calls(state, 0, first);
        calls(state, 1, second);
        return state;
      };
      const state = play(a, b);
      const other = mirrored(play(a, b));
      wait(state, 400);
      wait(other, 400);
      expect(other).toEqual(mirrored(state));
    },
  );

  it('are free and always ready in the sandbox', () => {
    const rules = withStats(DEFAULT_RULES, { sandbox: 1 }) as Rules;
    const state = ready();
    state.clock = 50;
    state.players[0].ritual.stones = 0;
    state.players[0].resources = eachElement(() => 0);
    expect(possible(state, summon('groveGiant'), rules)).toBe(true);
  });
});
