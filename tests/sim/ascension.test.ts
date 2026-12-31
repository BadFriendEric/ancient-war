import { describe, expect, it } from 'vitest';
import {
  canApply,
  type Command,
  createGatherer,
  DEFAULT_RULES,
  eachElement,
  ELEMENTS,
  type Elements,
  type ElementType,
  FORMS,
  type PlayerId,
  type Power,
  POWER_KINDS,
  type PowerKind,
  type SimState,
  step,
  viewFor,
  WILD_CARDS,
  withStats,
} from '../../src/sim';
import { createSim, makeUnit } from './helpers';

const { ascensions: rules, champion, devotions } = DEFAULT_RULES;
const FIRST = 0;
const SECOND = 1;
const THIRD = 2;

const choose = (kind: PowerKind): Command => ({ type: 'choosePower', kind });

function send(state: SimState, ...commands: [PlayerId, Command][]): void {
  step(
    state,
    commands.map(([player, command]) => ({ tick: state.tick, player, command })),
  );
}

/** At the start of the clash, with nothing having happened before. */
function clashAt(ascension: number): SimState {
  const state = createSim(1);
  state.clock = (rules.times[ascension] ?? 0) - 1;
  // Keep champions out of it.
  for (const { champion } of state.players) champion.ticksUntilReturn = Infinity;
  step(state, []);
  return state;
}

/** Runs ticks without commands. */
function run(state: SimState, ticks: number): void {
  for (let i = 0; i < ticks; i++) step(state, []);
}

/** Right after the clash, when choosing starts. */
function stoppedAt(ascension: number): SimState {
  const state = clashAt(ascension);
  run(state, rules.clashTicks);
  return state;
}

function finish(state: SimState): void {
  while (state.choice !== null) step(state, []);
}

/** The state after both players chose this. */
function chosen(ascension: number, kind: PowerKind, setup?: (state: SimState) => void) {
  const state = stoppedAt(ascension);
  setup?.(state);
  const before = structuredClone(state);
  send(state, [0, choose(kind)], [1, choose(kind)]);
  finish(state);
  return { state, before };
}

const possible = (state: SimState, command: Command) =>
  canApply(viewFor(state, 0), command, DEFAULT_RULES);

describe('the choice', () => {
  it('has one time for each Ascension', () => {
    expect(rules.times).toHaveLength(WILD_CARDS.length);
  });

  it.each([FIRST, SECOND, THIRD])('stops the match, and only choosing is possible (%i)', (i) => {
    const state = clashAt(i);
    state.players[0].resources = eachElement(() => 1000);
    const before = structuredClone(state.players);
    expect(viewFor(state, 0).choice).toMatchObject({
      ascension: i,
      offered: { wildCard: { card: WILD_CARDS[i] } },
    });

    send(state, [0, { type: 'build', building: 'melee', slot: 0 }]);
    run(state, rules.clashTicks - 2);
    expect(state.choice).toMatchObject({ phase: 'clash', ticksLeft: 1 });
    run(state, 1);
    expect(state.choice).toMatchObject({ phase: 'choosing', ticksLeft: rules.choiceTicks });
    run(state, rules.choiceTicks - 1);
    expect(state.clock).toBe(rules.times[i]);
    expect(state.players).toEqual(before);
    expect(state.choice).toMatchObject({ phase: 'choosing', ticksLeft: 1 });
  });

  it('cannot be made during the clash', () => {
    const state = clashAt(FIRST);
    expect(viewFor(state, 0).choice).toMatchObject({ phase: 'clash', own: null, enemy: null });
    expect(possible(state, choose('devotion'))).toBe(false);
    send(state, [0, choose('devotion')], [1, choose('wildCard')]);
    expect(state.choice?.picks).toEqual([null, null]);
  });

  it('starts at once without a clash', () => {
    const state = createSim(1);
    state.clock = (rules.times[FIRST] ?? 0) - 1;
    step(state, [], withStats(DEFAULT_RULES, { 'ascensions.clashTicks': 0 }));
    expect(state.choice).toMatchObject({ phase: 'choosing', ticksLeft: rules.choiceTicks });
  });

  it('picks for players who run out of time, then reveals', () => {
    const state = stoppedAt(FIRST);
    run(state, rules.choiceTicks);
    expect(state.choice?.phase).toBe('reveal');
    for (const pick of state.choice?.picks ?? []) {
      expect(POWER_KINDS).toContain(pick);
    }
    run(state, rules.revealTicks - 1);
    expect(state.choice).not.toBeNull();
    step(state, []);
    expect(state.choice).toBeNull();
    expect(state.clock).toBe(rules.times[FIRST]);
    step(state, []);
    expect(state.clock).toBe((rules.times[FIRST] ?? 0) + 1);
  });

  it('can be changed until time runs out, and the last one counts', () => {
    const state = stoppedAt(FIRST);
    send(state, [0, choose('devotion')], [1, choose('order')]);
    expect(viewFor(state, 0).choice).toMatchObject({
      phase: 'choosing',
      own: { kind: 'devotion' },
    });
    expect(possible(state, choose('devotion'))).toBe(false);
    expect(possible(state, choose('wildCard'))).toBe(true);

    run(state, rules.choiceTicks - 2);
    expect(state.choice).toMatchObject({ phase: 'choosing', ticksLeft: 1 });
    send(state, [0, choose('wildCard')]);
    expect(viewFor(state, 1).choice).toMatchObject({
      phase: 'reveal',
      own: { kind: 'order' },
      enemy: { kind: 'wildCard' },
    });
    expect(possible(state, choose('devotion'))).toBe(false);
  });

  it('never tells the enemy that you have chosen, before the reveal', () => {
    const [chose, waited] = [stoppedAt(FIRST), stoppedAt(FIRST)];
    send(chose, [0, choose('devotion')]);
    step(waited, []);
    for (let tick = 1; tick < rules.choiceTicks; tick++) {
      expect(viewFor(chose, 1)).toEqual(viewFor(waited, 1));
      if (tick === 5) send(chose, [0, choose('wildCard')]);
      else step(chose, []);
      step(waited, []);
    }
    expect(viewFor(chose, 1).choice).toMatchObject({
      phase: 'reveal',
      enemy: { kind: 'wildCard' },
    });
  });

  it('gives a random power only to the player without a choice', () => {
    const state = stoppedAt(FIRST);
    const { rng } = structuredClone(state.players[0]);
    send(state, [0, choose('wildCard')]);
    run(state, rules.choiceTicks - 1);
    expect(state.choice?.phase).toBe('reveal');
    expect(state.choice?.picks[0]).toBe('wildCard');
    expect(POWER_KINDS).toContain(state.choice?.picks[1]);
    expect(state.players[0].rng).toEqual(rng);
  });

  it('treats both players the same', () => {
    const play = (first: PlayerId) => {
      const state = clashAt(SECOND);
      const second = first === 0 ? 1 : 0;
      run(state, rules.clashTicks);
      send(state, [first, choose('devotion')]);
      send(state, [second, choose('order')], [first, choose('wildCard')]);
      finish(state);
      return state;
    };
    const [state, mirrored] = [play(0), play(1)];
    // Luck differs between players, but nobody needed any here.
    const withoutLuck = ({ players }: SimState) => players.map((player) => ({ ...player, rng: 0 }));
    expect(withoutLuck(mirrored)).toEqual(withoutLuck(state).reverse());
  });

  it('is only possible while choosing', () => {
    expect(possible(createSim(1), choose('order'))).toBe(false);
    expect(possible(stoppedAt(SECOND), choose('order'))).toBe(true);
  });
});

describe('what is offered', () => {
  /** What both players are offered after gathering this much. */
  function offers(ascension: number, own: Partial<Elements>, enemy: Partial<Elements>, seed = 1) {
    const state = createSim(seed);
    state.clock = (rules.times[ascension] ?? 0) - 1;
    [own, enemy].forEach((gathered, i) => {
      const player = state.players[i as PlayerId];
      player.gatherers = [];
      Object.assign(player.gathered, gathered);
    });
    step(state, []);
    const offered = state.choice?.offered;
    if (offered === undefined) throw new Error('No choice');
    return { state, offered };
  }

  it('follows the element that each player gathered most, and is the same otherwise', () => {
    for (const ascension of [FIRST, SECOND, THIRD]) {
      const { state, offered } = offers(ascension, { water: 9, fire: 8 }, { earth: 1 });
      const form = state.draw.forms[ascension];
      const card = WILD_CARDS[ascension];
      expect(offered).toEqual(
        (['water', 'earth'] as const).map((element) => ({
          devotion: { kind: 'devotion', form, element },
          order: { kind: 'order', element },
          wildCard: { kind: 'wildCard', card },
        })),
      );
    }
  });

  it('offers the order of the next element to whoever has the first already', () => {
    const state = createSim(1);
    state.clock = (rules.times[SECOND] ?? 0) - 1;
    const [player] = state.players;
    Object.assign(player.gathered, { fire: 900, earth: 500, air: 400 });
    player.orders.push({ element: 'fire', ticksUntilReady: 0 });
    step(state, []);
    expect(state.choice?.offered[0]).toMatchObject({
      devotion: { element: 'fire' },
      order: { element: 'earth' },
    });
  });

  it('decides by chance between equal elements, alike for both players', () => {
    const seen = new Set<ElementType>();
    for (let seed = 0; seed < 30; seed++) {
      const { state, offered } = offers(FIRST, { fire: 5, air: 5 }, { fire: 5, air: 5 }, seed);
      expect(offered[0]).toEqual(offered[1]);
      expect(state.players[0].rng).toEqual(createSim(seed).players[0].rng);
      const { devotion } = offered[0];
      if (devotion.kind === 'devotion') seen.add(devotion.element);
    }
    expect([...seen].sort()).toEqual(['air', 'fire']);
  });

  it('brings every form of a Devotion once, in an order that can be fixed', () => {
    const orders = new Set<string>();
    for (let seed = 0; seed < 100; seed++) {
      const { forms } = createSim(seed).draw;
      expect([...forms].sort()).toEqual([...FORMS].sort());
      orders.add(forms.join());
    }
    expect(orders.size).toBe(6);
    const fixed = [1, 2, 3, 4, 5, 6].map((formOrder) => {
      const draws = [1, 2, 3].map(
        (seed) =>
          createSim(seed, withStats(DEFAULT_RULES, { 'ascensions.formOrder': formOrder })).draw,
      );
      expect(new Set(draws.map(({ forms }) => forms.join())).size).toBe(1);
      return draws[0]?.forms.join();
    });
    expect(new Set(fixed).size).toBe(6);
  });

  it('counts only what gatherers bring in', () => {
    const state = createSim(1);
    state.players[0].gatherers = [createGatherer(0, 'air')];
    run(state, 100);
    const [player] = state.players;
    expect(player.gathered.air).toBeGreaterThan(0);
    for (const element of ELEMENTS) {
      if (element !== 'air') expect(player.gathered[element]).toBe(0);
    }
  });

  it('keeps the element of the enemy secret until the reveal', () => {
    const { state } = offers(FIRST, { water: 9 }, { earth: 9 });
    expect(JSON.stringify(viewFor(state, 0))).not.toContain('"element":"earth"');
  });
});

describe('what an Ascension gives', () => {
  it('lets the champion grow every time but the first, whatever was chosen', () => {
    const growth = [FIRST, SECOND, THIRD].map((i) =>
      chosen(i, 'wildCard').state.players.map((player) => player.champion.growth),
    );
    expect(growth).toEqual([
      [0, 0],
      [1, 1],
      [1, 1],
    ]);
  });

  it('gives what was offered, and an order that is ready', () => {
    for (const kind of POWER_KINDS) {
      const { state, before } = chosen(SECOND, kind);
      state.players.forEach((player, i) => {
        const power = before.choice?.offered[i as PlayerId][kind];
        expect(player.champion.powers).toEqual([power]);
        expect(player.orders).toEqual(
          power?.kind === 'order' ? [{ element: power.element, ticksUntilReady: 0 }] : [],
        );
        // Nothing here gives elements or health at once.
        expect(player.resources).toEqual(before.players[i as PlayerId].resources);
      });
    }
  });

  it('adds the new health of a champion on the road, without healing its wounds', () => {
    const { state } = chosen(SECOND, 'wildCard', ({ players }) => {
      players[0].units = [makeUnit('champion', { health: 100 })];
    });
    const added = (champion.stats.health * champion.growthHealthPercent) / 100;
    expect(state.players[0].units[0]?.health).toBe(100 + added);
  });

  it('lets units on the road keep their share of health', () => {
    const unbowed: Power = { kind: 'devotion', form: 'unbowed', element: 'fire' };
    const { health } = DEFAULT_RULES.units.melee;
    const { state } = chosen(FIRST, 'devotion', ({ players, choice }) => {
      players[0].units = [makeUnit('melee', { health: health / 2 }), makeUnit('ranged', { id: 1 })];
      if (choice) choice.offered[0].devotion = unbowed;
    });
    const full = Math.floor((health * (100 + devotions.unbowedHealthPercent)) / 100);
    const [melee, ranged] = state.players[0].units;
    expect(Math.abs((melee?.health ?? 0) - full / 2)).toBeLessThanOrEqual(1);
    expect(ranged?.health).toBe(DEFAULT_RULES.units.ranged.health);
  });
});
