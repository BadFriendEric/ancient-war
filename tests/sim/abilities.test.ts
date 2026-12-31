import { describe, expect, it } from 'vitest';
import {
  type Ability,
  canApply,
  type Command,
  DEFAULT_RULES,
  LANE_LENGTH,
  type PlayerId,
  type SimState,
  step,
  type Unit,
  viewFor,
} from '../../src/sim';
import { makeUnit, withUnits } from './helpers';

const { abilities: rules, champion, units } = DEFAULT_RULES;
const [firstAscension = 0] = DEFAULT_RULES.ascensions.times;
const middle = LANE_LENGTH / 2;

function send(state: SimState, ...commands: [PlayerId, Command][]): void {
  step(
    state,
    commands.map(([player, command]) => ({ tick: state.tick, player, command })),
  );
}

const use = (ability: Ability): Command => ({ type: 'useAbility', ability });

function own(state: SimState, player: PlayerId, ability: Ability): void {
  const { abilities } = state.players[player].champion;
  abilities.push({ type: ability, ticksUntilReady: 0, lastUsed: null });
}

const possible = (state: SimState, command: Command) =>
  canApply(viewFor(state, 0), command, DEFAULT_RULES);

/** A unit that will not attack during the test. */
const idle = (type: Unit['type'], overrides: Partial<Unit> = {}): Unit =>
  makeUnit(type, { ticksUntilAttack: 99, ...overrides });

describe('heavy strike', () => {
  const { attack } = champion.stats;

  /** Health one enemy armored unit loses, with the champion this far away. */
  function damage(distance: number, growth = 0, enemyLeads = false): number {
    const target = idle('armored', { progress: middle, health: 9999 });
    const theirs = [target, idle('champion', { id: 1, progress: middle - 1 })];
    const state = withUnits([idle('champion', { progress: middle - distance })], theirs);
    state.players[0].champion.growth = growth;
    if (enemyLeads) state.players[1].champion.passives = ['warleader'];
    own(state, 0, 'heavyStrike');
    send(state, [0, use('heavyStrike')]);
    return 9999 - target.health;
  }

  it('hits in range only, and grows with the champion', () => {
    const expected = (attack * rules.heavyStrikePercent) / 100;
    expect(damage(rules.range)).toBe(expected);
    expect(damage(rules.range + 2)).toBe(0);
    expect(damage(rules.range, 2)).toBe(expected * (1 + (2 * champion.growthAttackPercent) / 100));
    const toughness = 1 + champion.warleaderToughnessPercent / 100;
    expect(damage(rules.range, 0, true)).toBe(Math.ceil(expected / toughness));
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
  function healed(distance: number, health: number): number {
    const unit = idle('melee', { progress: middle - distance, health });
    const state = withUnits([idle('champion', { id: 1, progress: middle }), unit], []);
    own(state, 0, 'rally');
    send(state, [0, use('rally')]);
    return unit.health;
  }
  const full = units.melee.health;

  it('heals in range only, up to full health', () => {
    expect(healed(rules.range, 10)).toBe(10 + (full * rules.rallyPercent) / 100);
    expect(healed(rules.range + 1, 10)).toBe(10);
    expect(healed(0, full - 1)).toBe(full);
  });

  it('does not heal the champion', () => {
    const state = withUnits([idle('champion', { progress: middle, health: 5 })], []);
    own(state, 0, 'rally');
    expect(possible(state, use('rally'))).toBe(false);
  });
});

describe('stampede', () => {
  const { stampedePush: push } = rules;

  it('damages enemies in range and pushes them back, but no further than their base', () => {
    const enemies = [
      idle('armored', { progress: middle }),
      idle('melee', { id: 1, progress: middle - rules.range - 1 }),
    ];
    const state = withUnits([idle('champion', { progress: middle })], enemies);
    own(state, 0, 'stampede');
    // Slow units march a little on the same tick.
    send(state, [0, use('stampede')]);
    const [near, far] = enemies;
    expect(near?.health).toBe(
      units.armored.health - (champion.stats.attack * rules.stampedePercent) / 100,
    );
    expect(near?.progress).toBe(middle - push + units.armored.speed);
    expect(far?.health).toBe(units.melee.health);

    const besieging = withUnits(
      [idle('champion', { progress: LANE_LENGTH - 5000 })],
      [idle('armored', { progress: 3000 })],
    );
    own(besieging, 0, 'stampede');
    send(besieging, [0, use('stampede')]);
    expect(besieging.players[1].units[0]?.progress).toBeLessThanOrEqual(units.armored.speed);
  });

  it('reaches both champions when both use it on the same tick', () => {
    const state = withUnits(
      [idle('champion', { progress: middle - rules.range / 2 })],
      [idle('champion', { progress: middle - rules.range / 2 })],
    );
    own(state, 0, 'stampede');
    own(state, 1, 'stampede');
    send(state, [0, use('stampede')], [1, use('stampede')]);
    const [a, b] = state.players.map((player) => player.units[0]);
    expect(a).toEqual(b);
    expect(a?.health).toBeLessThan(champion.stats.health);
    expect(a?.progress).toBeLessThan(middle - rules.range / 2);
  });
});

describe('using abilities', () => {
  it('needs the ability, and something for it to do', () => {
    const state = withUnits([idle('champion', { progress: middle })], []);
    expect(possible(state, use('heavyStrike'))).toBe(false);
    own(state, 0, 'heavyStrike');
    expect(possible(state, use('heavyStrike'))).toBe(false);
    state.players[1].units = [idle('melee', { progress: middle })];
    expect(possible(state, use('heavyStrike'))).toBe(true);
    state.players[0].units = [];
    expect(possible(state, use('heavyStrike'))).toBe(false);
  });

  it('is possible again after the cooldown, which does not run while the match is stopped', () => {
    const state = withUnits(
      [idle('champion', { id: 1, progress: middle }), idle('melee', { progress: middle })],
      [],
    );
    const wounded = () => {
      for (const unit of state.players[0].units)
        Object.assign(unit, { health: 5, progress: middle });
    };
    own(state, 0, 'rally');
    wounded();
    state.clock = firstAscension - 1;
    send(state, [0, use('rally')]);
    const [ability] = state.players[0].champion.abilities;
    const waiting = ability?.ticksUntilReady;
    expect(waiting).toBe(rules.cooldownTicks - 1);
    while (state.choice !== null) step(state, []);
    expect(ability?.ticksUntilReady).toBe(waiting);

    while (state.clock < firstAscension - 1 + rules.cooldownTicks) {
      wounded();
      expect(possible(state, use('rally'))).toBe(false);
      step(state, []);
    }
    wounded();
    expect(possible(state, use('rally'))).toBe(true);
  });

  it('shows the enemy which abilities you have, and when you used them', () => {
    const state = withUnits(
      [idle('champion', { progress: middle })],
      [idle('armored', { progress: middle })],
    );
    own(state, 0, 'heavyStrike');
    own(state, 0, 'rally');
    send(state, [0, use('heavyStrike')]);
    expect(viewFor(state, 1).enemy.abilities).toEqual([
      { type: 'heavyStrike', lastUsed: 0 },
      { type: 'rally', lastUsed: null },
    ]);
  });
});
