import { describe, expect, it } from 'vitest';
import {
  ABILITIES,
  type Ability,
  canApply,
  type Command,
  createSim,
  DEFAULT_RULES,
  eachElement,
  LANE_LENGTH,
  type PlayerId,
  type SimState,
  step,
  type Unit,
  viewFor,
} from '../../src/sim';
import { makeUnit, withUnits } from './helpers';

const { abilities: rules, champion, units } = DEFAULT_RULES;
const [firstMilestone = 0, secondMilestone = 0] = rules.milestones;
const middle = LANE_LENGTH / 2;

function send(state: SimState, ...commands: [PlayerId, Command][]): void {
  step(
    state,
    commands.map(([player, command]) => ({ tick: state.tick, player, command })),
  );
}

const choose = (ability: Ability): Command => ({ type: 'chooseAbility', ability });
const use = (ability: Ability): Command => ({ type: 'useAbility', ability });

function atMilestone(clock = firstMilestone): SimState {
  const state = createSim(1);
  state.clock = clock - 1;
  step(state, []);
  return state;
}

function own(state: SimState, player: PlayerId, ability: Ability): void {
  const { abilities } = state.players[player].champion;
  abilities.push({ type: ability, ticksUntilReady: 0, lastUsed: null });
}

const possible = (state: SimState, command: Command) =>
  canApply(viewFor(state, 0), command, DEFAULT_RULES);

/** A unit that will not attack during the test. */
const idle = (type: Unit['type'], overrides: Partial<Unit> = {}): Unit =>
  makeUnit(type, { ticksUntilAttack: 99, ...overrides });

describe('the choice', () => {
  it.each(rules.milestones)('stops the match at %i, and only choosing is possible', (milestone) => {
    const state = atMilestone(milestone);
    state.players[0].resources = eachElement(() => 1000);
    const before = structuredClone(state.players);
    expect(state.choice?.phase).toBe('choosing');

    send(state, [0, { type: 'build', building: 'melee', slot: 0 }]);
    for (let i = 2; i < rules.choiceTicks; i++) step(state, []);
    expect(state.clock).toBe(milestone);
    expect(state.players).toEqual(before);
    expect(state.choice?.phase).toBe('choosing');
  });

  it('picks for players who run out of time, then reveals and hands out', () => {
    const state = atMilestone();
    for (let i = 0; i < rules.choiceTicks; i++) step(state, []);
    const picks = state.choice?.picks;
    expect(state.choice?.phase).toBe('reveal');
    for (const pick of picks ?? []) expect(ABILITIES).toContain(pick);

    for (let i = 1; i < rules.revealTicks; i++) step(state, []);
    expect(state.choice).not.toBeNull();
    step(state, []);
    expect(state.choice).toBeNull();
    expect(state.clock).toBe(firstMilestone);
    const owned = state.players.map((player) => player.champion.abilities.map(({ type }) => type));
    expect(owned).toEqual([[picks?.[0]], [picks?.[1]]]);
    step(state, []);
    expect(state.clock).toBe(firstMilestone + 1);
  });

  it('moves on as soon as both players have chosen, and hides choices until then', () => {
    const state = atMilestone();
    send(state, [0, choose('rally')]);
    expect(viewFor(state, 0).choice).toMatchObject({ phase: 'choosing', own: 'rally' });
    expect(viewFor(state, 1).choice).toMatchObject({ own: null, enemy: null });

    // The first choice is final.
    send(state, [0, choose('warChest')], [1, choose('heavyStrike')]);
    expect(viewFor(state, 1).choice).toMatchObject({
      phase: 'reveal',
      own: 'heavyStrike',
      enemy: 'rally',
    });
    expect(possible(state, choose('warChest'))).toBe(false);
  });

  it('offers only abilities you do not have', () => {
    const state = createSim(1);
    own(state, 0, 'rally');
    own(state, 1, 'warChest');
    state.clock = secondMilestone - 1;
    step(state, []);
    expect(viewFor(state, 0).choice?.offered).toEqual(['heavyStrike', 'warChest']);
    expect(possible(state, choose('rally'))).toBe(false);
    expect(possible(state, choose('warChest'))).toBe(true);
  });

  it('is only possible while the match is stopped for it', () => {
    expect(possible(createSim(1), choose('rally'))).toBe(false);
  });
});

describe('heavy strike', () => {
  const { attack } = champion.stats;

  /** Health one enemy armored unit loses, with the champion this far away. */
  function damage(distance: number, fighter = 0, enemyCommander = 0): number {
    const target = idle('armored', { progress: middle, health: 9999 });
    const theirs = [target, idle('champion', { id: 1, progress: middle - 1 })];
    const state = withUnits([idle('champion', { progress: middle - distance })], theirs);
    state.players[0].champion.levels.fighter = fighter;
    state.players[1].champion.levels.commander = enemyCommander;
    own(state, 0, 'heavyStrike');
    send(state, [0, use('heavyStrike')]);
    return 9999 - target.health;
  }

  it('hits in range only, and grows with fighter levels', () => {
    const expected = (attack * rules.heavyStrikePercent) / 100;
    expect(damage(rules.range)).toBe(expected);
    expect(damage(rules.range + 2)).toBe(0);
    expect(damage(rules.range, 2)).toBe(expected * (1 + (2 * champion.fighterAttackPercent) / 100));
    const toughness = 1 + (2 * champion.commanderToughnessPercent) / 100;
    expect(damage(rules.range, 0, 2)).toBe(Math.ceil(expected / toughness));
  });

  it('hits every enemy in range, but not the base', () => {
    const enemies = [0, 1, 2].map((id) => idle('armored', { id, progress: 9000 }));
    const state = withUnits([idle('champion', { progress: LANE_LENGTH - 9000 })], enemies);
    own(state, 0, 'heavyStrike');
    send(state, [0, use('heavyStrike')]);
    for (const { health } of enemies) expect(health).toBeLessThan(units.armored.health);
    expect(state.players[1].baseHealth).toBe(DEFAULT_RULES.baseHealth);
  });

  it('lands for both players on the same tick, even if both champions die', () => {
    const dying = () => idle('champion', { progress: middle, health: 1 });
    const state = withUnits([dying()], [dying()]);
    own(state, 0, 'heavyStrike');
    own(state, 1, 'heavyStrike');
    send(state, [0, use('heavyStrike')], [1, use('heavyStrike')]);
    for (const player of state.players) {
      expect(player.units).toEqual([]);
      expect(player.champion.ticksUntilReturn).toBe(champion.returnTicks - 1);
    }
  });
});

describe('rally', () => {
  /** Health after a rally of a melee unit this far from its champion. */
  function healed(distance: number, health: number, commander = 0): number {
    const unit = idle('melee', { progress: middle - distance, health });
    const state = withUnits([idle('champion', { id: 1, progress: middle }), unit], []);
    state.players[0].champion.levels.commander = commander;
    own(state, 0, 'rally');
    send(state, [0, use('rally')]);
    return unit.health;
  }
  const full = units.melee.health;

  it('heals in range only, up to full health, and grows with commander levels', () => {
    expect(healed(rules.range, 10)).toBe(10 + (full * rules.rallyPercent) / 100);
    expect(healed(rules.range + 1, 10)).toBe(10);
    expect(healed(0, full - 1)).toBe(full);
    const upgraded = rules.rallyPercent + rules.rallyPercentPerCommanderLevel;
    expect(healed(0, 10, 1)).toBe(10 + (full * upgraded) / 100);
  });

  it('does not heal the champion', () => {
    const state = withUnits([idle('champion', { progress: middle, health: 5 })], []);
    own(state, 0, 'rally');
    expect(possible(state, use('rally'))).toBe(false);
  });
});

it('war chest pays the exact amount, even without a champion on the lane', () => {
  const state = createSim(1);
  own(state, 0, 'warChest');
  const before = { ...state.players[0].resources };
  send(state, [0, use('warChest')]);
  expect(state.players[0].resources).toEqual(
    eachElement((element) => before[element] + rules.warChest[element]),
  );
});

describe('using abilities', () => {
  it('needs the ability, and something for it to do', () => {
    const state = withUnits([idle('champion', { progress: middle })], []);
    expect(possible(state, use('warChest'))).toBe(false);
    own(state, 0, 'heavyStrike');
    expect(possible(state, use('heavyStrike'))).toBe(false);
    state.players[1].units = [idle('melee', { progress: middle })];
    expect(possible(state, use('heavyStrike'))).toBe(true);
    state.players[0].units = [];
    expect(possible(state, use('heavyStrike'))).toBe(false);
  });

  it('is possible again after the cooldown, which does not run while the match is stopped', () => {
    const state = createSim(1);
    own(state, 0, 'warChest');
    state.clock = firstMilestone - 1;
    send(state, [0, use('warChest')]);
    const [ability] = state.players[0].champion.abilities;
    const waiting = ability?.ticksUntilReady;
    expect(waiting).toBe(rules.cooldownTicks - 1);
    while (state.choice !== null) step(state, []);
    expect(ability?.ticksUntilReady).toBe(waiting);

    while (state.clock < firstMilestone - 1 + rules.cooldownTicks) {
      expect(possible(state, use('warChest'))).toBe(false);
      step(state, []);
    }
    expect(possible(state, use('warChest'))).toBe(true);
  });

  it('shows the enemy which abilities you have, but not that you used a war chest', () => {
    const state = withUnits(
      [idle('champion', { progress: middle })],
      [idle('armored', { progress: middle })],
    );
    own(state, 0, 'heavyStrike');
    own(state, 0, 'warChest');
    send(state, [0, use('heavyStrike')], [0, use('warChest')]);
    expect(viewFor(state, 1).enemy.abilities).toEqual([
      { type: 'heavyStrike', lastUsed: 0 },
      { type: 'warChest', lastUsed: null },
    ]);
  });
});
