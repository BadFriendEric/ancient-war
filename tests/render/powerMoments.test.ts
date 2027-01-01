import { describe, expect, it } from 'vitest';
import { powerGlows, remember } from '../../src/render/powerMoments';
import {
  createEffects,
  createGatherer,
  createSim,
  DEFAULT_RULES,
  type Power,
  type SimState,
  type Unit,
  viewFor,
} from '../../src/sim';

const unit = (type: Unit['type'], changes: Partial<Unit> = {}): Unit => ({
  id: 0,
  type,
  level: 1,
  infusion: null,
  health: 50,
  progress: 0,
  ticksUntilAttack: 0,
  attacks: 0,
  burning: null,
  ...createEffects(),
  copy: false,
  mountain: false,
  risen: false,
  landsIn: null,
  swoop: null,
  beast: null,
  ...changes,
});

/** What the only power of a player shows after something changed. */
function glowAfter(
  power: Power,
  before: (state: SimState) => void,
  change: (state: SimState) => void,
) {
  const state = createSim(1);
  state.clock = 1000;
  state.players[0].champion.powers = [power];
  before(state);
  const memory = remember(viewFor(state, 0), DEFAULT_RULES);
  state.clock += 1;
  change(state);
  return powerGlows(memory, viewFor(state, 0), DEFAULT_RULES).map((one) => one?.glow ?? null);
}

describe('the moment in which a power works', () => {
  it('is the second unit of Twin Birth, but not the first', () => {
    const power: Power = { kind: 'devotion', form: 'twinBirth', element: 'fire' };
    const sendOut = (sent: number) => {
      const build = (state: SimState, now: number) => {
        const paid = { fire: 0, water: 0, earth: 0, air: 0 };
        const lodge = { type: 'melee', level: 1, infusion: null, paid, ticksUntilDone: 5 } as const;
        state.players[0].buildings[0] = { ...lodge, sent: now };
      };
      return glowAfter(
        power,
        (state) => {
          build(state, sent - 1);
        },
        (state) => {
          build(state, sent);
        },
      );
    };
    expect(sendOut(1)).toEqual([null]);
    expect(sendOut(2)).toEqual(['flash']);
  });

  it('is a hit on someone Unbowed, while an enemy that used to beat them is there', () => {
    const power: Power = { kind: 'devotion', form: 'unbowed', element: 'fire' };
    const hitBy = (enemy: Unit['type']) =>
      glowAfter(
        power,
        ({ players: [own, other] }) => {
          own.units = [unit('melee')];
          other.units = [unit(enemy)];
        },
        ({ players: [own] }) => {
          own.units = [unit('melee', { health: 40 })];
        },
      );
    expect(hitBy('antiArmor')).toEqual(['soft']);
    expect(hitBy('armored')).toEqual([null]);
  });

  it('is an attack or a healed wound with True Nature, by the gift of the element', () => {
    const after = (element: 'fire' | 'water', type: Unit['type'], change: Partial<Unit>) =>
      glowAfter(
        { kind: 'devotion', form: 'trueNature', element },
        ({ players: [own] }) => {
          own.units = [unit(type)];
        },
        ({ players: [own] }) => {
          own.units = [unit(type, change)];
        },
      );
    expect(after('fire', 'melee', { attacks: 1 })).toEqual(['soft']);
    expect(after('fire', 'melee', { health: 51 })).toEqual([null]);
    expect(after('water', 'antiArmor', { health: 51 })).toEqual(['soft']);
  });

  it('is a spot that lands, and a spring as long as it flows', () => {
    const power: Power = { kind: 'order', element: 'water' };
    const spotAt = (landsAt: number) =>
      glowAfter(
        power,
        () => undefined,
        ({ players: [own] }) => {
          own.spots = [{ element: 'water', at: 9, landsAt }];
        },
      );
    expect(spotAt(1005)).toEqual([null]);
    expect(spotAt(1001)).toEqual(['flash']);
    expect(spotAt(900)).toEqual(['soft']);
  });

  it('is a step of learning with Early Wisdom', () => {
    const learn = (fire: number) =>
      glowAfter(
        { kind: 'wildCard', card: 'earlyWisdom' },
        ({ players: [own] }) => {
          own.gatherers = [createGatherer(0, 'fire')];
        },
        ({ players: [own] }) => {
          const gatherer = createGatherer(0, 'fire');
          own.gatherers = [{ ...gatherer, experience: { ...gatherer.experience, fire } }];
        },
      );
    expect(learn(4_900)).toEqual([null]);
    expect(learn(5_000)).toEqual(['flash']);
  });
});
