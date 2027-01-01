import { describe, expect, it } from 'vitest';
import {
  BUD_IDS,
  type BudId,
  BUDS,
  canApply,
  type Command,
  createGatherer,
  DEFAULT_RULES,
  ELEMENTS,
  type Elements,
  type ElementType,
  type Gatherer,
  gatherPercent,
  LANE_LENGTH,
  marchSpeed,
  greyOf,
  nextSeed,
  openBuds,
  recipe,
  seedOf,
  type SimState,
  step,
  TICK_RATE,
  type Unit,
  UNIT_TYPES,
  unitStats,
  viewFor,
  withStats,
} from '../../src/sim';
import { createPlayers, playMatch } from '../../balance/scenarios';
import { TUNABLES } from '../../src/sim/data/tunables';
import { createSim, hut, makeUnit, mirrored, stepWithoutGifts } from './helpers';

const { gathererWalkTicks: walk, tree, gatherers: learning, units, tricks } = DEFAULT_RULES;

/** With these parts of its ring, in whole experience. */
const withRing = (id: number, at: ElementType | null, ring: Partial<Elements>): Gatherer => ({
  ...createGatherer(id, at),
  experience: recipe(
    Object.fromEntries(Object.entries(ring).map(([element, part]) => [element, part * 100])),
  ),
});

function village(gatherers: Gatherer[], grown: BudId[] = []): SimState {
  const state = createSim(1);
  state.players[0].gatherers = gatherers;
  state.players[0].tree.grown = [...grown];
  return state;
}

/** Units that stand where nobody else is, with these buds open. */
function army(grown: BudId[], own: Unit[], enemies: Unit[] = []): SimState {
  const state = village([], grown);
  state.players[0].units = own;
  state.players[1].units = enemies;
  return state;
}

const send = (state: SimState, command: Command) => {
  step(state, [{ tick: state.tick, player: 0, command }]);
};
const run = (state: SimState, ticks: number) => {
  const end = state.clock + ticks;
  while (state.clock < end) stepWithoutGifts(state);
};
const plant = (gatherer: number, bud: BudId): Command => ({ type: 'plant', gatherer, bud });
const possible = (state: SimState, command: Command) =>
  canApply(viewFor(state, 0), command, DEFAULT_RULES);
const find = (state: SimState, id: number): Gatherer => {
  const found = state.players[0].gatherers.find((gatherer) => gatherer.id === id);
  if (found === undefined) throw new Error(`There is no gatherer ${id}`);
  return found;
};
const seed = (ring: Partial<Elements>, lastLearned: ElementType | null, grown: BudId[] = []) => {
  const gatherer = { ...withRing(0, 'fire', ring), lastLearned };
  return seedOf(gatherer, village([gatherer], grown).players[0], DEFAULT_RULES);
};

describe('the ring of a gatherer', () => {
  it('has a part for each element, which together are never more than full', () => {
    const state = village([withRing(0, 'air', { fire: 60, water: 39 })]);
    run(state, 5 * learning.experienceInterval);
    expect(find(state, 0).experience).toEqual(recipe({ fire: 6_000, water: 3_900, air: 100 }));
  });

  it('makes gathering faster as a whole, wherever the gatherer works', () => {
    const percent = (ring: Partial<Elements>) =>
      gatherPercent(withRing(0, 'air', ring), DEFAULT_RULES);
    expect(percent({ fire: 49 })).toBe(100);
    expect(percent({ fire: 25, water: 25 })).toBe(100 + learning.skilledPercent);
    expect(percent({ fire: 50, water: 50 })).toBe(100 + learning.learnedPercent);
  });

  it('becomes a seed of its largest part, or of the one gathered last', () => {
    expect(seed({ fire: 99 }, 'fire')).toBeNull();
    expect(seed({ fire: 60, water: 40 }, 'water')).toBe('fire');
    expect(seed({ fire: 50, water: 50 }, 'water')).toBe('water');
    expect(seed({ fire: 50, water: 50 }, 'fire')).toBe('fire');
  });

  it('needs a full ring of work on boughs that still have a bud left', () => {
    const fire: BudId[] = ['frenzy', 'spoils', 'bloodlust'];
    expect(seed({ fire: 60, water: 30, air: 10 }, 'fire', fire)).toBeNull();
    expect(seed({ water: 60, air: 40 }, 'fire', fire)).toBe('water');
    // Only a great bud finishes a bough.
    expect(seed({ fire: 100 }, 'fire', ['frenzy', 'spoils'])).toBe('fire');
  });

  it('only changes once its bough is finished, and then the old work makes room first', () => {
    const full = () => [withRing(0, 'air', { fire: 100 })];
    const kept = village(full());
    run(kept, 10 * learning.experienceInterval);
    expect(find(kept, 0).experience).toEqual(recipe({ fire: 10_000 }));
    const changed = village(full(), ['frenzy', 'spoils', 'burningDrums']);
    const [player] = changed.players;
    run(changed, 99 * learning.experienceInterval);
    expect(find(changed, 0).experience).toEqual(recipe({ fire: 100, air: 9_900 }));
    expect(greyOf(find(changed, 0), player)).toBe(100);
    expect(gatherPercent(find(changed, 0), DEFAULT_RULES)).toBe(100 + learning.learnedPercent);
    expect(seedOf(find(changed, 0), player, DEFAULT_RULES)).toBeNull();
    run(changed, learning.experienceInterval);
    expect(seedOf(find(changed, 0), player, DEFAULT_RULES)).toBe('air');
  });

  it('teaches nothing at a site whose bough is finished', () => {
    const state = village([withRing(0, 'fire', { water: 50 })], ['frenzy', 'spoils', 'bloodlust']);
    run(state, 5 * learning.experienceInterval);
    expect(find(state, 0).experience).toEqual(recipe({ water: 5_000 }));
    const next = nextSeed(find(state, 0), state.players[0], DEFAULT_RULES);
    expect(next).toEqual({ seed: null, ticks: 0 });
  });

  it('is a storm seed with enough Fire and Air, until the Stormcaller is unlocked', () => {
    const { stormPercent } = tree;
    const rest = 100 - 2 * stormPercent;
    const parts = { fire: stormPercent, air: stormPercent, water: rest };
    expect(seed(parts, 'water')).toBe('storm');
    expect(seed({ ...parts, fire: stormPercent - 1, water: rest + 1 }, 'water')).toBe('air');
    const [player] = village([withRing(0, 'air', parts)]).players;
    player.tree.grown = ['stormcaller'];
    const [gatherer] = player.gatherers;
    expect(gatherer && seedOf(gatherer, player, DEFAULT_RULES)).toBe('fire');
    // Grey work counts for nothing.
    expect(seed(parts, 'air', ['tailwind', 'eaglesEye', 'thunder'])).toBeNull();
  });

  it('knows which seed comes next, and when', () => {
    const state = village([withRing(0, 'water', { fire: 45, water: 35 })]);
    const next = nextSeed(find(state, 0), state.players[0], DEFAULT_RULES);
    expect(next).toEqual({ seed: 'water', ticks: 20 * learning.experienceInterval });
  });
});

describe('planting', () => {
  const ripe = (id: number, element: ElementType = 'fire') =>
    withRing(id, element, { [element]: 100 });

  it('takes a walk, opens the bud, empties the ring and sends the gatherer back', () => {
    const state = village([ripe(0)]);
    const [player] = state.players;
    send(state, plant(0, 'frenzy'));
    run(state, walk - 1);
    expect(player.tree.grown).toEqual([]);
    run(state, 1);
    expect(player.tree).toMatchObject({ grown: ['frenzy'], ticksUntilReady: tree.growTicks });
    expect(find(state, 0)).toMatchObject({
      at: 'fire',
      planting: null,
      experience: recipe({}),
      walking: { from: 'tree' },
    });
    run(state, walk + 1);
    expect(find(state, 0).walking).toBeNull();
  });

  it('needs a seed of the right element, and a bud that is still closed', () => {
    const state = village([ripe(0), withRing(1, 'fire', { fire: 99 })], ['spoils']);
    expect(possible(state, plant(0, 'frenzy'))).toBe(true);
    expect(possible(state, plant(0, 'spoils'))).toBe(false);
    expect(possible(state, plant(0, 'thickHides'))).toBe(false);
    expect(possible(state, plant(1, 'frenzy'))).toBe(false);
  });

  it('happens one at a time, and then the tree has to grow', () => {
    const state = village([ripe(0), ripe(1, 'water')]);
    const next = plant(1, 'calmBlood');
    send(state, plant(0, 'frenzy'));
    expect(possible(state, next)).toBe(false);
    run(state, walk);
    run(state, tree.growTicks - 1);
    expect(possible(state, next)).toBe(false);
    run(state, 1);
    expect(possible(state, next)).toBe(true);
  });

  it('cannot be cancelled, but the gatherer can be told where to go afterwards', () => {
    const state = village([ripe(0)]);
    send(state, plant(0, 'frenzy'));
    send(state, { type: 'moveGatherer', gatherer: 0, to: 'air' });
    expect(find(state, 0)).toMatchObject({ at: 'air', planting: { bud: 'frenzy' } });
    run(state, 2 * walk + 2);
    expect(find(state, 0)).toMatchObject({ at: 'air', walking: null, planting: null });
  });

  it('shows the enemy only how many buds each bough has', () => {
    const state = village([], ['frenzy', 'spoils', 'tailwind']);
    const { enemy } = viewFor(state, 1);
    expect(enemy.boughs).toEqual(recipe({ fire: 2, air: 1 }));
    expect(JSON.stringify(enemy)).not.toContain('frenzy');
    expect(Object.keys(enemy)).not.toContain('tree');
  });

  it('shows the enemy what units on the road show anyway, and nothing about the village', () => {
    const state = village([], [...BUD_IDS]);
    state.players[0].units = [makeUnit('champion')];
    expect(viewFor(state, 1).enemy.budsAtWork).toEqual([]);
    state.players[0].units.push(makeUnit('melee', { id: 1 }));
    expect(viewFor(state, 1).enemy.budsAtWork).toEqual(BUD_IDS.filter((id) => BUDS[id].seen));
  });

  it('takes no time in the sandbox, where a ring fills in seconds', () => {
    const rules = withStats(DEFAULT_RULES, { sandbox: 1 });
    const state = createSim(1, rules);
    state.players[0].gatherers = [createGatherer(0, 'earth')];
    for (let i = 0; i < learning.sandboxRingTicks; i++) step(state, [], rules);
    expect(seedOf(find(state, 0), state.players[0], rules)).toBe('earth');
  });

  it('has a small bud for the army and the village on each bough', () => {
    for (const element of ELEMENTS) {
      const twigs = openBuds(village([]).players[0], element).map((id) => BUDS[id].twig);
      expect(twigs.sort()).toEqual(['army', 'village']);
    }
  });
});

describe('the buds', () => {
  const kind = { type: 'melee', level: 1, infusion: null } as const;

  it('Frenzy: more damage for each other unit nearby, up to a limit', () => {
    /** Average damage to the enemy castle by one unit with so many others. */
    const damage = (others: number, grown: BudId[]) => {
      let sum = 0;
      for (let i = 0; i < 40; i++) {
        const at = { progress: LANE_LENGTH - 500, ticksUntilAttack: 99 };
        const crowd = Array.from({ length: others }, (_, id) =>
          makeUnit('melee', { id: id + 1, ...at }),
        );
        const state = army(grown, [makeUnit('melee', { ...at, ticksUntilAttack: 0 }), ...crowd]);
        state.players[0].rng = createSim(i).players[0].rng;
        const { baseHealth } = state.players[1];
        step(state, []);
        sum += baseHealth - state.players[1].baseHealth;
      }
      return sum / 40;
    };
    const plain = damage(5, []);
    expect(damage(0, ['frenzy'])).toBeCloseTo(plain, 5);
    expect(damage(5, ['frenzy']) / plain).toBeCloseTo(1 + (5 * tree.frenzyPercent) / 100, 1);
    expect(damage(30, ['frenzy']) / plain).toBeCloseTo(1 + tree.frenzyMostPercent / 100, 1);
  });

  it('Spoils: every enemy who falls brings Fire, also to a storm', () => {
    const fallen = [1, 2, 3].map((id) => makeUnit('melee', { id, health: 1, progress: 50_000 }));
    const state = army(['spoils'], [], fallen);
    state.players[0].buildings[2] = hut('thunderhead');
    const { fire } = state.players[0].resources;
    for (let i = 0; i < DEFAULT_RULES.huts.thunderhead.crossTicks; i++) step(state, []);
    expect(state.players[1].units).toEqual([]);
    const gained = state.players[0].resources.fire - fire;
    expect(gained).toBeGreaterThanOrEqual(3 * tree.spoilsAmount);
    expect(gained).toBeLessThan(5 * tree.spoilsAmount);
  });

  it('Calm Blood: heals those who do not fight, but not champions or copies', () => {
    const hurt = { health: 10, progress: 10_000 };
    const own = [
      makeUnit('armored', { id: 0, ...hurt }),
      makeUnit('armored', { id: 1, ...hurt, copy: true }),
      makeUnit('champion', { id: 2, ...hurt }),
      makeUnit('armored', { id: 3, ...hurt, ticksUntilAttack: 1_000 }),
    ];
    const state = army(['calmBlood'], own);
    state.players[0].champion.ticksUntilReturn = null;
    for (let i = 0; i < 2 * TICK_RATE; i++) step(state, []);
    const healed = Math.floor((units.armored.health * tree.calmBloodPercent * 2) / 100);
    expect(own.map(({ health }) => health)).toEqual([10 + healed, 10, 10, 10]);
  });

  it('Flowing Wisdom: gatherers learn faster', () => {
    const learned = (grown: BudId[]) => {
      const state = village([createGatherer(0, 'air')], grown);
      run(state, 10 * learning.experienceInterval);
      return find(state, 0).experience.air;
    };
    expect(learned(['flowingWisdom'])).toBe(
      (learned([]) * (100 + tree.flowingWisdomPercent)) / 100,
    );
  });

  it('Thick Hides: more health at once, and everyone keeps their share of it', () => {
    const state = village([withRing(0, 'earth', { earth: 100 })]);
    const [player] = state.players;
    const { health } = units.melee;
    player.units = [makeUnit('melee', { health: health / 2 }), makeUnit('champion', { id: 9 })];
    player.champion.ticksUntilReturn = null;
    send(state, plant(0, 'thickHides'));
    run(state, walk);
    expect(player.tree.grown).toEqual(['thickHides']);
    const more = (100 + tree.thickHidesPercent) / 100;
    expect(unitStats(kind, player, DEFAULT_RULES).health).toBe(Math.floor(health * more));
    expect(unitStats({ ...kind, copy: true }, player, DEFAULT_RULES).health).toBe(health);
    expect(player.units.map((unit) => unit.health)).toEqual([
      Math.floor((health / 2) * more),
      makeUnit('champion').health,
    ]);
  });

  it('Long Arms: defences reach further, and the enemy sees that', () => {
    const reach = DEFAULT_RULES.huts.watchfire.reach ?? 0;
    const burnt = (grown: BudId[]) => {
      const enemy = makeUnit('armored', { progress: LANE_LENGTH - 30_000 - reach * 1.3 });
      const state = army(grown, [], [enemy]);
      state.players[0].buildings[2] = hut('watchfire');
      // Everyone stands still, so that only the reach decides.
      for (const unit of state.players[1].units) unit.ticksUntilAttack = 0;
      const full = enemy.health;
      step(state, []);
      return { lost: full - enemy.health, seen: viewFor(state, 1).enemy.huts[0]?.longArms };
    };
    expect(burnt([]).seen).toBe(false);
    expect(burnt(['longArms']).seen).toBe(true);
  });

  it('Tailwind: units run until their first fight, and never so fast that two pass', () => {
    const fresh = makeUnit('melee');
    const state = army(['tailwind'], [fresh]);
    const [player] = state.players;
    const speed = (unit: Unit, rules = DEFAULT_RULES) => marchSpeed(unit, player, rules);
    expect(speed(fresh)).toBe((units.melee.speed * (100 + tree.tailwindPercent)) / 100);
    expect(speed({ ...fresh, attacks: 1 })).toBe(units.melee.speed);
    expect(speed({ ...fresh, copy: true })).toBe(units.melee.speed);
    const limit = (path: string, end: 'min' | 'max') =>
      TUNABLES.find((one) => one.path === path)?.[end] ?? 0;
    for (const type of UNIT_TYPES) {
      const fastest = withStats(DEFAULT_RULES, {
        [`units.${type}.speed`]: limit(`units.${type}.speed`, 'max'),
        'tree.tailwindPercent': limit('tree.tailwindPercent', 'max'),
      });
      const top = marchSpeed({ ...fresh, type }, player, fastest);
      expect(2 * top).toBeLessThan(limit(`units.${type}.range`, 'min'));
    }
  });

  it("Eagle's Eye: shows all the enemy's buildings, and nothing else shows them", () => {
    const seen = (grown: BudId[]) => {
      const state = village([], grown);
      state.players[1].buildings[1] = hut('warDrums');
      state.players[1].buildings[3] = {
        type: 'ranged',
        level: 2,
        infusion: 'fire',
        paid: recipe({}),
        ticksUntilDone: 9,
        sent: 0,
      };
      const { huts, lodges } = viewFor(state, 0).enemy;
      return { huts: huts.map(({ type }) => type), lodges };
    };
    expect(seen([])).toEqual({ huts: [], lodges: [] });
    expect(seen(['eaglesEye'])).toEqual({
      huts: ['warDrums'],
      lodges: [{ type: 'ranged', level: 2, infusion: 'fire', slot: 3 }],
    });
  });

  it('treat both players the same, with all of them open', () => {
    const names = ['adapter', 'adapter'] as const;
    for (let at = 0; at < 2; at++) {
      const start = () => {
        const state = createSim(at);
        for (const player of state.players) player.tree.grown = [...BUD_IDS];
        return state;
      };
      const [first, second] = createPlayers(names, at);
      const { state } = playMatch(start(), [first, second]);
      const [third, fourth] = createPlayers(names, at);
      const swapped = playMatch(mirrored(start()), [fourth, third]);
      expect(mirrored(swapped.state)).toEqual(state);
    }
  });
});

it('everyone nearby counts within the same distance as for the great tricks', () => {
  expect(tricks.nearby).toBe(9_000);
});
