import { describe, expect, it } from 'vitest';
import {
  type Ascension,
  ASCENSIONS,
  canApply,
  type Command,
  createSim,
  DEFAULT_RULES,
  eachElement,
  type PlayerId,
  type Power,
  type SimState,
  step,
  viewFor,
} from '../../src/sim';
import { makeUnit } from './helpers';

const { ascensions: rules, wildCards, baseHealth, champion } = DEFAULT_RULES;
const FIRST = 0;
const SECOND = 1;
const THIRD = 2;

const choose = (power: Power): Command => ({ type: 'choosePower', power });

function send(state: SimState, ...commands: [PlayerId, Command][]): void {
  step(
    state,
    commands.map(([player, command]) => ({ tick: state.tick, player, command })),
  );
}

/** Stopped for this Ascension, with nothing having happened before. */
function stoppedAt(ascension: number): SimState {
  const state = createSim(1);
  state.clock = (rules.times[ascension] ?? 0) - 1;
  // Keep champions out of it.
  for (const { champion } of state.players) champion.ticksUntilReturn = Infinity;
  step(state, []);
  return state;
}

function finish(state: SimState): void {
  while (state.choice !== null) step(state, []);
}

/** The state after both players chose this. */
function chosen(ascension: number, kind: keyof Ascension, setup?: (state: SimState) => void) {
  const state = stoppedAt(ascension);
  setup?.(state);
  const before = structuredClone(state);
  const power = ASCENSIONS[ascension]?.[kind];
  if (power === undefined) throw new Error('No such power');
  send(state, [0, choose(power)], [1, choose(power)]);
  finish(state);
  return { state, before };
}

const possible = (state: SimState, command: Command) =>
  canApply(viewFor(state, 0), command, DEFAULT_RULES);

describe('the choice', () => {
  it('has one time for each Ascension', () => {
    expect(rules.times).toHaveLength(ASCENSIONS.length);
  });

  it.each([FIRST, SECOND, THIRD])('stops the match, and only choosing is possible (%i)', (i) => {
    const state = stoppedAt(i);
    state.players[0].resources = eachElement(() => 1000);
    const before = structuredClone(state.players);
    expect(viewFor(state, 0).choice).toMatchObject({ ascension: i, offered: ASCENSIONS[i] });

    send(state, [0, { type: 'build', building: 'melee', slot: 0 }]);
    for (let tick = 2; tick < rules.choiceTicks; tick++) step(state, []);
    expect(state.clock).toBe(rules.times[i]);
    expect(state.players).toEqual(before);
    expect(state.choice?.phase).toBe('choosing');
  });

  it('picks for players who run out of time, then reveals', () => {
    const state = stoppedAt(FIRST);
    for (let i = 0; i < rules.choiceTicks; i++) step(state, []);
    expect(state.choice?.phase).toBe('reveal');
    for (const pick of state.choice?.picks ?? []) {
      expect(Object.values(ASCENSIONS[FIRST] ?? {})).toContain(pick);
    }
    for (let i = 1; i < rules.revealTicks; i++) step(state, []);
    expect(state.choice).not.toBeNull();
    step(state, []);
    expect(state.choice).toBeNull();
    expect(state.clock).toBe(rules.times[FIRST]);
    step(state, []);
    expect(state.clock).toBe((rules.times[FIRST] ?? 0) + 1);
  });

  it('moves on as soon as both players have chosen, and hides choices until then', () => {
    const state = stoppedAt(FIRST);
    send(state, [0, choose('warleader')]);
    expect(viewFor(state, 0).choice).toMatchObject({ phase: 'choosing', own: 'warleader' });
    expect(viewFor(state, 1).choice).toMatchObject({ own: null, enemy: null });

    // The first choice is final.
    send(state, [0, choose('harvest')], [1, choose('heavyStrike')]);
    expect(viewFor(state, 1).choice).toMatchObject({
      phase: 'reveal',
      own: 'heavyStrike',
      enemy: 'warleader',
    });
    expect(possible(state, choose('harvest'))).toBe(false);
  });

  it('only allows what is offered now', () => {
    expect(possible(createSim(1), choose('heavyStrike'))).toBe(false);
    const state = stoppedAt(SECOND);
    expect(possible(state, choose('heavyStrike'))).toBe(false);
    expect(possible(state, choose('might'))).toBe(true);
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

  it('gives an ability that is ready, or a passive', () => {
    const [active] = chosen(SECOND, 'active').state.players;
    expect(active.champion.abilities).toEqual([
      { type: 'rally', ticksUntilReady: 0, lastUsed: null },
    ]);
    expect(active.champion.passives).toEqual([]);
    const [passive] = chosen(SECOND, 'passive').state.players;
    expect(passive.champion).toMatchObject({ abilities: [], passives: ['might'] });
  });

  it('adds the new health of a champion on the road, without healing its wounds', () => {
    const { state } = chosen(SECOND, 'passive', ({ players }) => {
      players[0].units = [makeUnit('champion', { health: 100 })];
    });
    const { stats, growthHealthPercent, mightHealthPercent } = champion;
    const added = (stats.health * (growthHealthPercent + mightHealthPercent)) / 100;
    expect(state.players[0].units[0]?.health).toBe(100 + added);
  });

  it.each([
    [FIRST, wildCards.harvest],
    [SECOND, wildCards.greatHarvest],
  ])('harvests elements once (%i)', (ascension, amount) => {
    const { state, before } = chosen(ascension, 'wildCard');
    state.players.forEach((player, i) => {
      const { resources } = before.players[i as PlayerId];
      expect(player.resources).toEqual(eachElement((element) => resources[element] + amount));
      expect(player.champion).toMatchObject({ abilities: [], passives: [] });
    });
  });

  it('mends the base, but never above full health', () => {
    const { state } = chosen(THIRD, 'wildCard', ({ players }) => {
      players[0].baseHealth = 1000;
      players[1].baseHealth = baseHealth - 1;
    });
    const healed = (baseHealth * wildCards.mendPercent) / 100;
    expect(state.players.map((player) => player.baseHealth)).toEqual([1000 + healed, baseHealth]);
  });
});
