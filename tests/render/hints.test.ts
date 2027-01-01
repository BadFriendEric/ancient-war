import { describe, expect, it } from 'vitest';
import { createGentleOpponent } from '../../src/ai/gentle';
import { createOpponent } from '../../src/ai/opponents';
import { type Hint, HINT_IDS, type HintId, HintPlan } from '../../src/render/hints/hintPlan';
import {
  type Command,
  createGatherer,
  createSim as createMatch,
  DEFAULT_RULES,
  type SimState,
  step,
  viewFor,
} from '../../src/sim';
import { createSim, createStarted, makeUnit } from '../sim/helpers';

const FRAME = 50;

/** Shows what comes next, after any rest. */
function watch(state: SimState, plan = new HintPlan()) {
  const look = (ms = FRAME) => {
    let hint: Hint | null = null;
    for (let t = 0; t < ms; t += FRAME) {
      hint = plan.update(viewFor(state, 0), DEFAULT_RULES, FRAME);
    }
    return hint;
  };
  const order = (command: Command) => {
    step(state, [{ tick: state.tick, player: 0, command }], DEFAULT_RULES);
  };
  return { plan, look, order };
}

const textOf = (hint: Hint | null) =>
  hint?.words.map((word) => (typeof word === 'string' ? word : '')).join(' ') ?? '';

describe('hints in the first match', () => {
  it('begin with the gatherer, and go as soon as they have a place', () => {
    const { plan, look, order } = watch(createMatch(1));
    expect(textOf(look())).toBe('Tap your gatherer, then a place to work');
    look(20_000);
    expect(plan.shown).toBe('gatherer');
    order({ type: 'moveGatherer', gatherer: 0, to: 'fire' });
    expect(look()).toBeNull();
  });

  it('explain the first lodge once you can pay for it, with a light on an empty plot', () => {
    const state = createStarted(1);
    const { plan, look, order } = watch(state);
    expect(look(3_000)).toBeNull();
    state.players[0].resources.fire = DEFAULT_RULES.lodgePrice;
    expect(look()?.light).toEqual({ place: 5 });
    expect(plan.shown).toBe('lodge');
    order({ type: 'build', building: 'melee', slot: 0 });
    look(4_000);
    expect(plan.shown).toBeNull();
  });

  it('name what beats the first enemy unit', () => {
    const state = createStarted(1);
    state.players[1].units = [makeUnit('melee', { id: 7 })];
    const { plan, look } = watch(state);
    const hint = look();
    expect(plan.shown).toBe('counter');
    expect(textOf(hint)).toContain('Water beats');
    expect(textOf(hint)).toContain('Tide Spear');
    expect(hint?.words.filter((word) => typeof word !== 'string')).toEqual([
      { symbol: 'water' },
      { symbol: 'fire' },
    ]);
    // It is only worth reading once.
    look(15_000);
    expect(plan.shown).toBeNull();
  });

  it('say when the baskets are full, and when a seed is ready', () => {
    const state = createStarted(1);
    const { plan, look } = watch(state);
    for (const element of ['fire', 'water', 'earth', 'air'] as const) {
      state.players[0].resources[element] = DEFAULT_RULES.gathererPrice;
    }
    look();
    expect(plan.shown).toBe('baskets');
    state.players[0].gatherersBought = 1;
    look();
    expect(plan.shown).toBeNull();
    const [gatherer] = state.players[0].gatherers;
    if (gatherer === undefined) throw new Error('Nobody is there');
    gatherer.experience.fire = DEFAULT_RULES.gatherers.learnedAt * 100;
    look(2_000);
    expect(plan.shown).toBe('seed');
  });

  it('show the first ripe fruit, once it does something, until it is used', () => {
    const state = createStarted(1);
    const [you] = state.players;
    you.tree.fruit = [{ bud: 'burningDrums', ripensIn: 0, waitsFor: 900, picked: false }];
    const { plan, look, order } = watch(state);
    look();
    expect(plan.shown).toBeNull();
    you.resources.fire = DEFAULT_RULES.lodgePrice;
    order({ type: 'build', building: 'melee', slot: 0 });
    expect(look()?.light).toEqual({ fruit: 'burningDrums' });
    order({ type: 'useFruit', bud: 'burningDrums' });
    look(4_000);
    expect(plan.shown).toBeNull();
  });

  it('say once that a lodge can be infused, as soon as you can pay for it', () => {
    const state = createStarted(1);
    const { plan, look, order } = watch(state);
    const [you] = state.players;
    you.resources.fire = DEFAULT_RULES.lodgePrice;
    order({ type: 'build', building: 'melee', slot: 3 });
    look(4_000);
    expect(plan.shown).toBeNull();
    you.resources.water = 100;
    const hint = look();
    expect(textOf(hint)).toBe('Tap a lodge to infuse it with a second element');
    expect(hint?.light).toEqual({ place: 3 });
    order({ type: 'levelUp', slot: 3, infusion: 'water' });
    look(4_000);
    expect(plan.shown).toBeNull();
  });

  it('make way for an Ascension and for an attack on the castle', () => {
    const state = createSim(1);
    state.players[0].gatherers = [createGatherer(0, null)];
    const { plan, look } = watch(state);
    look();
    expect(plan.shown).toBe('gatherer');
    state.players[0].baseHealth -= 1;
    expect(look()?.light).toEqual({ castle: true });
    look(13_000);
    look(2_000);
    expect(plan.shown).toBe('gatherer');
  });

  it('are short, never cover each other, and all come up in matches', () => {
    const seen = new Set<HintId>();
    for (let seed = 0; seed < 6; seed++) {
      const state = createMatch(seed);
      const plan = new HintPlan();
      // Someone slow against the usual opponent, so that their castle is attacked too.
      const players = [createGentleOpponent(seed), createOpponent('adapter', seed)] as const;
      while (state.result === null) {
        const commands = ([0, 1] as const).flatMap((player) => {
          const command = players[player](viewFor(state, player), DEFAULT_RULES);
          return command === null ? [] : [{ tick: state.tick, player, command }];
        });
        step(state, commands, DEFAULT_RULES);
        const hint = plan.update(viewFor(state, 0), DEFAULT_RULES, FRAME);
        if (hint === null || plan.shown === null) continue;
        seen.add(plan.shown);
        const words = textOf(hint).split(/\s+/).filter(Boolean);
        expect(words.length).toBeLessThanOrEqual(12);
      }
      expect(plan.update(viewFor(state, 0), DEFAULT_RULES, FRAME)).toBeNull();
    }
    // The opponents send their gatherer before anyone could read about it.
    // They also use a fruit at once, if they get one at all.
    const others = HINT_IDS.filter((id) => id !== 'gatherer' && id !== 'fruit');
    seen.delete('fruit');
    expect([...seen].sort()).toEqual([...others].sort());
  });
});
