import { describe, expect, it } from 'vitest';
import {
  type ChampionPath,
  combatStats,
  createSim,
  DEFAULT_RULES,
  eachElement,
  LANE_LENGTH,
  type SimState,
  step,
  UNIT_TYPES,
} from '../../src/sim';
import { counterPercent } from '../../src/sim/combat';
import { makeUnit, withUnits } from './helpers';

const { champion: rules } = DEFAULT_RULES;
const NO_LUCK = { ...DEFAULT_RULES, damageVariancePercent: 0 };
const middle = LANE_LENGTH / 2;

const championOf = (state: SimState) =>
  state.players[0].units.find((unit) => unit.type === 'champion');

function upgrade(state: SimState, path: ChampionPath): void {
  step(state, [{ tick: state.tick, player: 0, command: { type: 'upgradeChampion', path } }]);
}

function rich(state = createSim(1)): SimState {
  state.players[0].resources = eachElement(() => 1000);
  state.players[0].favor = 1000;
  return state;
}

describe('arrival', () => {
  it('joins after the return time', () => {
    const state = createSim(1);
    while (state.clock < rules.returnTicks) step(state, []);
    // It waits until both players have chosen an ability.
    while (state.choice !== null) step(state, []);
    expect(championOf(state)).toBeUndefined();
    step(state, []);
    expect(championOf(state)?.health).toBe(rules.stats.health);
    expect(state.players[0].champion.ticksUntilReturn).toBeNull();
  });

  it('returns after dying, with its upgrades and full health', () => {
    const state = withUnits(
      [makeUnit('champion', { health: 1, progress: middle })],
      [makeUnit('ranged', { progress: middle })],
    );
    state.players[0].champion.levels = { fighter: 2, commander: 1 };
    step(state, []);
    expect(championOf(state)).toBeUndefined();

    state.players[1].units = [];
    while (state.clock < rules.returnTicks || state.choice !== null) step(state, []);
    expect(championOf(state)).toBeUndefined();
    step(state, []);
    const levels = { fighter: 2, commander: 1 };
    expect(state.players[0].champion.levels).toEqual(levels);
    expect(championOf(state)?.health).toBe(combatStats('champion', levels, DEFAULT_RULES).health);
  });
});

describe('upgrades', () => {
  it('cost the exact amount and stop at the last level', () => {
    const state = rich();
    const [player] = state.players;
    const { resources, champion } = player;
    let favor = player.favor;
    for (const cost of rules.upgradeCosts) {
      upgrade(state, 'commander');
      favor -= cost;
      expect(player.favor).toBe(favor);
    }
    upgrade(state, 'commander');
    expect(player.favor).toBe(favor);
    expect(resources).toEqual(eachElement(() => 1000));
    expect(champion.levels).toEqual({ fighter: 0, commander: rules.upgradeCosts.length });
  });

  it('fighter raises health and attack, and heals by the added health', () => {
    const state = rich(withUnits([makeUnit('champion', { health: 100 })], []));
    upgrade(state, 'fighter');
    const stats = combatStats('champion', state.players[0].champion.levels, DEFAULT_RULES);
    const added = (rules.stats.health * rules.fighterHealthPercent) / 100;
    expect(stats.health).toBe(rules.stats.health + added);
    expect(stats.attack).toBe(rules.stats.attack * (1 + rules.fighterAttackPercent / 100));
    expect(championOf(state)?.health).toBe(100 + added);
  });
});

describe('commander', () => {
  /** Health the armored target loses to one melee hit, with a champion this far behind. */
  function damageDealt(distance: number | null, commander: number): number {
    const attacker = makeUnit('melee', { progress: middle });
    const champion = makeUnit('champion', {
      id: 1,
      progress: middle - (distance ?? 0),
      ticksUntilAttack: 99,
    });
    const target = makeUnit('armored', { progress: middle, ticksUntilAttack: 99 });
    const state = withUnits(distance === null ? [attacker] : [attacker, champion], [target]);
    state.players[0].champion.levels.commander = commander;
    step(state, [], NO_LUCK);
    return DEFAULT_RULES.units.armored.health - target.health;
  }

  it('raises the damage of units in range only, and only while the champion lives', () => {
    const { attack } = DEFAULT_RULES.units.melee;
    const boosted = attack * (1 + (2 * rules.commanderDamagePercent) / 100);
    expect(damageDealt(rules.commanderRange, 2)).toBe(boosted);
    expect(damageDealt(rules.commanderRange + 1, 2)).toBe(attack);
    expect(damageDealt(rules.commanderRange, 0)).toBe(attack);
    expect(damageDealt(null, 2)).toBe(attack);
  });

  it('makes nearby units tougher, but not the champion itself', () => {
    const damageTaken = (type: 'armored' | 'champion', commander: number): number => {
      const target = makeUnit(type, { progress: middle, ticksUntilAttack: 99 });
      const champion = makeUnit('champion', { id: 1, progress: middle - 1, ticksUntilAttack: 99 });
      const units = type === 'champion' ? [target] : [target, champion];
      const state = withUnits(units, [makeUnit('armored', { progress: middle })]);
      state.players[0].champion.levels.commander = commander;
      const before = target.health;
      step(state, [], NO_LUCK);
      return before - target.health;
    };
    const { attack } = DEFAULT_RULES.units.armored;
    const toughness = 1 + (2 * rules.commanderToughnessPercent) / 100;
    expect(damageTaken('armored', 0)).toBe(attack);
    expect(damageTaken('armored', 2)).toBe(Math.ceil(attack / toughness));
    expect(damageTaken('champion', 2)).toBe(attack);
  });
});

it('has no counters in either direction', () => {
  for (const type of UNIT_TYPES) {
    expect(counterPercent(type, 'champion', DEFAULT_RULES)).toBe(100);
    expect(counterPercent('champion', type, DEFAULT_RULES)).toBe(100);
  }
});
