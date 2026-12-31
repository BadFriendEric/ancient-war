import { describe, expect, it } from 'vitest';
import {
  buildingStats,
  canApply,
  type Command,
  combatStats,
  createGatherer,
  DEFAULT_RULES,
  eachElement,
  type ElementType,
  type Form,
  gathererCost,
  GIFTS,
  hasTrick,
  type Power,
  recipe,
  type SimState,
  step,
  type UnitType,
  viewFor,
  type WildCard,
} from '../../src/sim';
import { counterPercent } from '../../src/sim/combat';
import { createSim } from './helpers';

const { units, devotions, wildCards, gatherers } = DEFAULT_RULES;

const devoted = (form: Form, element: ElementType) => ({
  growth: 0,
  powers: [{ kind: 'devotion', form, element } satisfies Power],
});

/** The first player owns this wild card. */
function withCard(card: WildCard): SimState {
  const state = createSim(1);
  state.players[0].champion.powers = [{ kind: 'wildCard', card }];
  return state;
}

function send(state: SimState, command: Command): boolean {
  const possible = canApply(viewFor(state, 0), command, DEFAULT_RULES);
  step(state, [{ tick: state.tick, player: 0, command }]);
  return possible;
}

const lodge = (type: UnitType, infusion: ElementType | null = null) => ({
  type,
  level: infusion === null ? 1 : 2,
  infusion,
  paid: recipe({}),
  ticksUntilDone: 100,
  sent: 0,
});

describe('Twin Birth', () => {
  it('sends out a second unit every second time, from lodges of the element only', () => {
    const sent = (type: UnitType) => {
      const state = createSim(1);
      const [player] = state.players;
      player.champion.powers = devoted('twinBirth', 'fire').powers;
      player.buildings[0] = lodge(type);
      const counts: number[] = [];
      for (let i = 0; i < 4; i++) {
        player.units = [];
        player.buildings[0].ticksUntilDone = 0;
        // Never reaches an Ascension.
        step(state, []);
        counts.push(player.units.length);
      }
      return counts;
    };
    expect(devotions.twinEvery).toBe(2);
    expect(sent('melee')).toEqual([1, 2, 1, 2]);
    expect(sent('ranged')).toEqual([1, 1, 1, 1]);
  });
});

describe('Unbowed', () => {
  it('ends the double damage, and adds health, for this element only', () => {
    const fire = devoted('unbowed', 'fire');
    const beats = (target: UnitType, strength: typeof fire) =>
      (['melee', 'ranged', 'armored', 'antiArmor'] as const).map((type) =>
        counterPercent(type, target, strength, DEFAULT_RULES),
      );
    const none = { growth: 0, powers: [] };
    expect(beats('melee', none)).toContain(200);
    expect(beats('melee', fire)).toEqual([100, 100, 100, 100]);
    expect(beats('ranged', fire)).toEqual(beats('ranged', none));

    const health = (type: UnitType) =>
      combatStats({ type, level: 1, infusion: null }, fire, DEFAULT_RULES).health;
    expect(health('ranged')).toBe(units.ranged.health);
    expect(health('melee')).toBe(
      Math.floor((units.melee.health * (100 + devotions.unbowedHealthPercent)) / 100),
    );
  });
});

describe('True Nature', () => {
  it('adds the gift of their own element at every level', () => {
    for (const element of ['fire', 'water', 'earth', 'air'] as const) {
      const strength = devoted('trueNature', element);
      for (const type of ['melee', 'ranged', 'armored', 'antiArmor'] as const) {
        const unit = { type, level: 1, infusion: null };
        expect(hasTrick(unit, strength, GIFTS[element], DEFAULT_RULES)).toBe(
          units[type].element === element,
        );
      }
    }
  });

  it('comes on top of an infusion', () => {
    const unit = { type: 'antiArmor' as const, level: 2, infusion: 'fire' as const };
    const strength = devoted('trueNature', units.antiArmor.element);
    for (const element of ['fire', units.antiArmor.element] as const) {
      expect(hasTrick(unit, strength, GIFTS[element], DEFAULT_RULES)).toBe(true);
    }
    const plain = combatStats(unit, { growth: 0, powers: [] }, DEFAULT_RULES).targets;
    const nature = combatStats(unit, strength, DEFAULT_RULES).targets;
    const more = units.antiArmor.element === 'air' ? DEFAULT_RULES.tricks.twinBladesExtra : 0;
    expect(nature).toBe(plain + more);
  });
});

describe('Early Wisdom', () => {
  it('lets gatherers learn faster', () => {
    const learned = (state: SimState) => {
      state.players[0].gatherers = [createGatherer(0, 'fire')];
      for (let i = 0; i < gatherers.experienceInterval * 3; i++) step(state, []);
      return state.players[0].gatherers[0]?.experience.fire ?? 0;
    };
    const usual = learned(createSim(1));
    expect(usual).toBeGreaterThan(0);
    expect(learned(withCard('earlyWisdom'))).toBe(
      (usual * (100 + wildCards.earlyWisdomPercent)) / 100,
    );
  });
});

describe('Sixth Soul', () => {
  it('makes room for one more, and the next one is free', () => {
    const state = withCard('sixthSoul');
    const [player] = state.players;
    player.freeGatherers = 1;
    player.gatherers = Array.from({ length: gatherers.most - 1 }, (_, id) =>
      createGatherer(id, 'fire'),
    );
    player.gatherersBought = gatherers.most - 2;
    const nothing = eachElement(() => 0);
    player.resources = nothing;
    expect(gathererCost(player, DEFAULT_RULES)).toEqual(nothing);
    expect(send(state, { type: 'buyGatherer' })).toBe(true);
    expect(player.gatherers).toHaveLength(gatherers.most);
    expect(gathererCost(player, DEFAULT_RULES).fire).toBeGreaterThan(0);
    expect(send(state, { type: 'buyGatherer' })).toBe(false);
    player.resources = eachElement(() => 9999);
    expect(send(state, { type: 'buyGatherer' })).toBe(true);
    expect(send(state, { type: 'buyGatherer' })).toBe(false);
    expect(player.gatherers).toHaveLength(gatherers.most + wildCards.sixthSoulGatherers);
  });
});

describe('Reforge', () => {
  const reforge = (to: UnitType, slot = 0): Command => ({ type: 'reforge', slot, to });

  it('turns a lodge into another type, which keeps its level and its progress', () => {
    const state = withCard('reforge');
    const [player] = state.players;
    const { interval } = buildingStats('melee', player, DEFAULT_RULES);
    player.buildings[0] = { ...lodge('melee', 'water'), ticksUntilDone: interval / 2 };
    expect(send(state, reforge('armored'))).toBe(true);
    const { interval: after } = buildingStats('armored', player, DEFAULT_RULES);
    expect(player.buildings[0]).toMatchObject({ type: 'armored', level: 2, infusion: 'water' });
    // One less, because the same tick already counts.
    expect(player.buildings[0].ticksUntilDone).toBe(Math.ceil(after / 2) - 1);
  });

  it('swaps the element with an infusion that is the same', () => {
    const state = withCard('reforge');
    const [player] = state.players;
    const { element } = units.armored;
    player.buildings[0] = lodge('melee', element);
    send(state, reforge('armored'));
    expect(player.buildings[0]).toMatchObject({ type: 'armored', infusion: units.melee.element });
  });

  it('works a few times, on lodges that exist, and never with a rare one', () => {
    const state = createSim(1);
    const [player] = state.players;
    player.buildings[0] = lodge('melee');
    player.buildings[1] = lodge('stormcaller');
    expect(send(state, reforge('armored'))).toBe(false);
    player.champion.powers = [{ kind: 'wildCard', card: 'reforge' }];
    expect(send(state, reforge('melee'))).toBe(false);
    expect(send(state, reforge('stormcaller'))).toBe(false);
    expect(send(state, reforge('melee', 1))).toBe(false);
    expect(send(state, reforge('melee', 2))).toBe(false);
    const types = ['armored', 'ranged', 'melee', 'armored'] as const;
    expect(types.map((type) => send(state, reforge(type)))).toEqual([true, true, true, false]);
    expect(player.buildings[0].type).toBe('melee');
  });
});
