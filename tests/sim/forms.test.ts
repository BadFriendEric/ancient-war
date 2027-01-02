import { describe, expect, it } from 'vitest';
import {
  canApply,
  CHAMPION_FORMS,
  type ChampionForm,
  championStats,
  type Command,
  DEFAULT_RULES,
  eachElement,
  FORM_ELEMENTS,
  formCost,
  LANE_LENGTH,
  lineOf,
  type PlayerId,
  type Rules,
  type SimState,
  spotDamage,
  step,
  TICK_RATE,
  type Unit,
  viewFor,
  withStats,
} from '../../src/sim';
import { createSim, makeUnit, mirrored } from './helpers';

const { forms } = DEFAULT_RULES;
const MIDDLE = LANE_LENGTH / 2;
const NEW = { growth: 0, powers: [] };

/** Relics can be bought, and both are rich. */
function ready(a: Unit[] = [], b: Unit[] = []): SimState {
  const state = createSim(1);
  state.clock = forms.opensAt;
  state.players.forEach((player, i) => {
    player.units = [a, b][i] ?? [];
    player.nextUnitId = 100;
    player.resources = eachElement(() => 1_000);
    player.gatherers = [];
    const isThere = player.units.some(({ type }) => type === 'champion');
    player.champion.ticksUntilReturn = isThere ? null : 100_000;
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

const take = (form: ChampionForm): Command => ({ type: 'takeForm', form });
const wait = (state: SimState, ticks: number) => {
  for (let i = 0; i < ticks; i++) step(state, []);
};
const championOf = (state: SimState, player: PlayerId = 0) =>
  state.players[player].units.find(({ type }) => type === 'champion');
const possible = (state: SimState, form: ChampionForm, rules = DEFAULT_RULES) =>
  canApply(viewFor(state, 0), take(form), rules);

/** As if it had transformed long ago. */
function transformed(state: SimState, type: ChampionForm, player: PlayerId = 0): SimState {
  state.players[player].champion.form = { type, transformed: true };
  const unit = championOf(state, player);
  if (unit) unit.high = type === 'thunderbird';
  return state;
}

describe('taking a form', () => {
  it('opens at its time, and costs its own element', () => {
    const state = ready();
    expect(possible(state, 'tideShaman')).toBe(true);
    state.clock = forms.opensAt - 1;
    expect(possible(state, 'tideShaman')).toBe(false);
    state.clock = forms.opensAt;
    state.players[0].resources.water = forms.relicPrice - 1;
    expect(possible(state, 'tideShaman')).toBe(false);
    expect(possible(state, 'magmaGolem')).toBe(true);
  });

  it.each(CHAMPION_FORMS)('goes from the relic to the %s, and then it is final', (form) => {
    const state = ready();
    const element = FORM_ELEMENTS[form];
    const before = state.players[0].resources[element];
    send(state, 0, take(form));
    expect(state.players[0].champion.form).toEqual({ type: form, transformed: false });
    for (const other of CHAMPION_FORMS) expect(possible(state, other)).toBe(other === form);
    expect(formCost(form, state.players[0].champion, DEFAULT_RULES)[element]).toBe(forms.formPrice);
    send(state, 0, take(form));
    expect(state.players[0].champion.form).toEqual({ type: form, transformed: true });
    for (const other of CHAMPION_FORMS) expect(possible(state, other)).toBe(false);
    const paid = forms.relicPrice + forms.formPrice;
    expect(before - state.players[0].resources[element]).toBeLessThanOrEqual(paid);
    expect(before - state.players[0].resources[element]).toBeGreaterThan(paid - 5);
  });

  it('is free and open from the start in the sandbox', () => {
    const state = ready();
    state.clock = 50;
    state.players[0].resources = eachElement(() => 0);
    expect(possible(state, 'magmaGolem', withStats(DEFAULT_RULES, { sandbox: 1 }) as Rules)).toBe(
      true,
    );
  });

  it('shows the enemy the relic and the form', () => {
    const state = ready();
    send(state, 1, take('magmaGolem'));
    const seen = viewFor(state, 0).enemy.champion;
    expect(seen.form).toEqual({ type: 'magmaGolem', transformed: false });
  });
});

describe('the transformation', () => {
  it('heals fully, and nothing hurts the champion meanwhile', () => {
    const foes = [1, 2, 3].map((id) => makeUnit('ranged', { id, progress: MIDDLE - 2_000 }));
    const state = ready([makeUnit('champion', { health: 40, progress: MIDDLE })], foes);
    state.players[0].champion.form = { type: 'magmaGolem', transformed: false };
    send(state, 0, take('magmaGolem'));
    const { health: full } = championStats(state.players[0].champion, DEFAULT_RULES);
    expect(full).toBeGreaterThan(championStats(NEW, DEFAULT_RULES).health);
    wait(state, forms.transformTicks - 1);
    expect(championOf(state)).toMatchObject({ health: full, transforming: 0, attacks: 0 });
    wait(state, 60);
    expect(championOf(state)?.health).toBeLessThan(full);
    expect(championOf(state)?.attacks).toBeGreaterThan(0);
  });

  it('waits for a champion that is away', () => {
    const state = ready();
    state.players[0].champion.ticksUntilReturn = 10;
    send(state, 0, take('tideShaman'));
    send(state, 0, take('tideShaman'));
    wait(state, 10);
    const { health } = championStats(state.players[0].champion, DEFAULT_RULES);
    expect(championOf(state)).toMatchObject({ health, transforming: 0 });
  });

  it('leaves Commands as they are', () => {
    const strength = { growth: 1, powers: [] };
    const golem = { ...strength, form: { type: 'magmaGolem', transformed: true } } as const;
    const rules = withStats(DEFAULT_RULES, { 'forms.magmaGolem.attackPercent': 200 }) as Rules;
    expect(championStats(golem, rules).attack).toBe(2 * championStats(strength, rules).attack);
    expect(spotDamage('fire', golem, rules)).toBe(spotDamage('fire', strength, rules));
  });
});

describe('the Tide Shaman', () => {
  it('heals the most wounded friend with each hit of its staff', () => {
    const friends = [
      makeUnit('armored', { id: 1, progress: MIDDLE - 2_000, health: 300 }),
      makeUnit('armored', { id: 2, progress: MIDDLE - 2_000, health: 600 }),
      makeUnit('armored', { id: 3, progress: MIDDLE - 40_000, health: 10 }),
    ];
    const foe = makeUnit('armored', { id: 1, progress: MIDDLE - 5_000 });
    const { health } = foe;
    const state = ready([makeUnit('champion', { progress: MIDDLE }), ...friends], [foe]);
    state.players[0].champion.form = { type: 'tideShaman', transformed: false };
    step(state, []);
    const [, near, other, far] = state.players[0].units;
    const hit = health - (state.players[1].units[0]?.health ?? 0);
    expect(hit).toBeGreaterThan(0);
    expect(near?.health).toBe(300 + hit);
    expect(other?.health).toBe(600);
    expect(far?.health).toBe(10);
  });

  it('fights from the back once it has transformed', () => {
    expect(lineOf('champion', { ...NEW, form: { type: 'tideShaman', transformed: false } })).toBe(
      'front',
    );
    const friend = makeUnit('armored', { id: 1, progress: MIDDLE });
    const shaman = makeUnit('champion', { progress: MIDDLE - 20_000 });
    const state = transformed(ready([shaman, friend]), 'tideShaman');
    wait(state, 200);
    const [back, front] = state.players[0].units;
    expect((front?.progress ?? 0) - (back?.progress ?? 0)).toBe(DEFAULT_RULES.lines.back);
  });

  it('carries friends forward and washes enemies back, but no giants', () => {
    const own = [
      makeUnit('champion', { progress: MIDDLE - 20_000 }),
      makeUnit('armored', { id: 1, progress: MIDDLE - 10_000 }),
      makeUnit('armored', { id: 2, progress: MIDDLE - 30_000 }),
    ];
    const foes = [
      makeUnit('armored', { id: 1, progress: MIDDLE - 10_000 }),
      makeUnit('beast', { id: 2, progress: MIDDLE - 10_000 }),
      makeUnit('armored', { id: 3, progress: 10_000 }),
    ];
    const state = transformed(ready(own, foes), 'tideShaman');
    step(state, []);
    const { speed } = DEFAULT_RULES.units.armored;
    const at = (player: PlayerId) => state.players[player].units.map(({ progress }) => progress);
    expect(at(0)[1]).toBeGreaterThanOrEqual(MIDDLE - 10_000 + forms.tideShaman.wavePush);
    // Behind the shaman, and out of reach.
    expect(at(0)[2]).toBe(MIDDLE - 30_000 + speed);
    expect(at(1)[0]).toBeLessThanOrEqual(MIDDLE - 10_000 - forms.tideShaman.wavePush + speed);
    expect(at(1)[1]).toBeGreaterThanOrEqual(MIDDLE - 10_000);
    expect(at(1)[2]).toBe(10_000 + speed);
    expect(championOf(state)?.ticksUntilPower).toBe(forms.tideShaman.waveTicks);
  });

  it('waits a moment with its first wave, so that everyone sees the shaman', () => {
    const own = [makeUnit('champion', { progress: MIDDLE - 20_000 })];
    const state = ready(own, [makeUnit('armored', { progress: MIDDLE - 20_000 })]);
    state.players[0].champion.form = { type: 'tideShaman', transformed: false };
    send(state, 0, take('tideShaman'));
    expect(championOf(state)?.ticksUntilPower).toBe(forms.firstPowerTicks);
    wait(state, forms.transformTicks);
    expect(championOf(state)?.ticksUntilPower).toBeGreaterThan(0);
    wait(state, forms.firstPowerTicks);
    expect(championOf(state)?.ticksUntilPower).toBeGreaterThan(forms.firstPowerTicks);
  });

  it('keeps its wave until an enemy is near', () => {
    const state = transformed(ready([makeUnit('champion', { progress: 0 })]), 'tideShaman');
    wait(state, 30);
    expect(championOf(state)?.ticksUntilPower).toBe(0);
  });

  it('never carries anyone past an enemy, also if both call a wave', () => {
    for (const both of [false, true]) {
      const army = (at: number) => [
        makeUnit('champion', { progress: at - 15_000 }),
        makeUnit('melee', { id: 1, progress: at }),
      ];
      const giant = makeUnit('groveGiant', { id: 2, progress: MIDDLE - 5_000 });
      const state = transformed(
        ready(army(MIDDLE), [...army(MIDDLE - 4_000), giant]),
        'tideShaman',
      );
      if (both) transformed(state, 'tideShaman', 1);
      step(state, []);
      const most = (player: PlayerId) =>
        Math.max(...state.players[player].units.map(({ progress }) => progress));
      expect(most(0) + most(1)).toBeLessThan(LANE_LENGTH);
    }
  });
});

describe('the Magma Golem', () => {
  it('leaves embers with every hit, already with the Burning Fists', () => {
    const foe = makeUnit('armored', { progress: MIDDLE - 3_000 });
    const state = ready([makeUnit('champion', { progress: MIDDLE })], [foe]);
    state.players[0].champion.form = { type: 'magmaGolem', transformed: false };
    step(state, []);
    expect(state.players[1].units[0]?.embers?.count).toBe(1);
  });

  it('sets the ground on fire for a while, for enemies only', () => {
    const { groundTicks } = forms.magmaGolem;
    const state = transformed(ready([makeUnit('champion', { progress: MIDDLE })]), 'magmaGolem');
    step(state, []);
    expect(state.players[0].burning).toEqual([{ at: MIDDLE, ticksLeft: groundTicks }]);
    state.players[0].units = [makeUnit('armored', { id: 5, progress: MIDDLE })];
    state.players[1].units = [makeUnit('ramBearer', { id: 6, progress: MIDDLE - 2_000 })];
    wait(state, TICK_RATE);
    expect(state.players[1].units[0]?.embers).not.toBeNull();
    expect(state.players[0].units[0]?.embers).toBeNull();
    wait(state, groundTicks);
    expect(state.players[0].burning).toEqual([]);
  });

  it('breaks into small golems, and only returns after the last of them', () => {
    const foes = [1, 2].map((id) => makeUnit('armored', { id, progress: MIDDLE - 2_000 }));
    const golem = makeUnit('champion', { health: 1, progress: MIDDLE });
    const state = transformed(ready([golem], foes), 'magmaGolem');
    const { health, attack } = championStats(state.players[0].champion, DEFAULT_RULES);
    step(state, []);
    const [own] = state.players;
    const { pieces, piecePercent } = forms.magmaGolem;
    expect(own.units.map(({ type }) => type)).toEqual(Array(pieces).fill('smallGolem'));
    expect(own.units[0]?.health).toBe(Math.floor((health * piecePercent) / 100));
    expect(own.champion.ticksUntilReturn).toBeNull();
    wait(state, 40);
    const hurt = state.players[1].units.some((unit) => unit.embers !== null);
    expect(hurt && attack > 0).toBe(true);
    own.units.length = 1;
    for (const unit of own.units) unit.health = 1;
    while (own.units.length > 0) step(state, []);
    expect(own.champion.ticksUntilReturn).toBe(DEFAULT_RULES.champion.returnTicks - 1);
  });
});

describe('the Mammoth Rider', () => {
  const { mammothRider } = forms;

  it('strikes three enemies with each hit, already with the Great Lance', () => {
    const foes = [1, 2, 3, 4].map((id) => makeUnit('armored', { id, progress: MIDDLE - 3_000 }));
    const full = foes[0]?.health ?? 0;
    const state = ready([makeUnit('champion', { progress: MIDDLE })], foes);
    state.players[0].champion.form = { type: 'mammothRider', transformed: false };
    step(state, []);
    const hurt = state.players[1].units.filter(({ health }) => health < full);
    expect(hurt).toHaveLength(mammothRider.lanceTargets);
  });

  it('throws light enemies in front of it, and takes the closest friends along', () => {
    const own = [
      makeUnit('champion', { progress: MIDDLE }),
      ...[1, 2, 3, 4].map((id) => makeUnit('melee', { id, progress: MIDDLE - id * 1_000 })),
    ];
    const foe = makeUnit('armored', { id: 1, progress: MIDDLE - 5_000 });
    const { health } = foe;
    const state = transformed(ready(own, [foe]), 'mammothRider');
    step(state, []);
    const { chargeReach, chargeTicks, riders } = mammothRider;
    expect(championOf(state)).toMatchObject({
      progress: MIDDLE + chargeReach,
      powerAt: MIDDLE,
      ticksUntilPower: chargeTicks,
    });
    const rode = state.players[0].units.filter(
      ({ id, type, progress }) => type === 'melee' && progress >= MIDDLE - id * 1_000 + chargeReach,
    );
    expect(rode.map(({ id }) => id)).toEqual([1, 2, 3]);
    expect(rode).toHaveLength(riders);
    const [thrown] = state.players[1].units;
    expect(thrown?.health).toBeLessThan(health);
    expect(LANE_LENGTH - (thrown?.progress ?? 0)).toBeGreaterThan(MIDDLE + chargeReach);
  });

  it('stops at a giant, also if that one charges too', () => {
    for (const both of [false, true]) {
      const army = () => [
        makeUnit('champion', { progress: MIDDLE - 3_000 }),
        makeUnit('melee', { id: 1, progress: MIDDLE - 3_000 }),
      ];
      const state = transformed(ready(army(), army()), 'mammothRider');
      if (both) transformed(state, 'mammothRider', 1);
      step(state, []);
      const [a, b] = [championOf(state), championOf(state, 1)];
      expect(a?.powerAt).toBe(MIDDLE - 3_000);
      expect((a?.progress ?? 0) + (b?.progress ?? 0)).toBeLessThan(LANE_LENGTH);
      if (both) expect(a?.progress).toBe(b?.progress);
    }
  });

  it('waits until someone light is near', () => {
    const giant = makeUnit('beast', { id: 1, progress: MIDDLE - 9_000 });
    const state = transformed(
      ready([makeUnit('champion', { progress: MIDDLE })], [giant]),
      'mammothRider',
    );
    step(state, []);
    expect(championOf(state)?.ticksUntilPower).toBe(0);
  });
});

describe('the Thunderbird', () => {
  const { thunderbird } = forms;

  it('throws spears from the middle line, already with the relic', () => {
    const strength = { ...NEW, form: { type: 'thunderbird', transformed: false } } as const;
    expect(lineOf('champion', strength)).toBe('middle');
    expect(championStats(strength, DEFAULT_RULES).range).toBe(thunderbird.spearRange);
    const foe = makeUnit('armored', { progress: MIDDLE - thunderbird.spearRange + 1_000 });
    const { health } = foe;
    const state = ready([makeUnit('champion', { progress: MIDDLE })], [foe]);
    state.players[0].champion.form = strength.form;
    step(state, []);
    expect(state.players[1].units[0]?.health).toBeLessThan(health);
  });

  it('dives at the back line, past everyone in front', () => {
    const foes = [
      makeUnit('armored', { id: 1, progress: MIDDLE - 20_000 }),
      makeUnit('antiArmor', { id: 2, progress: MIDDLE - 26_000 }),
      makeUnit('ranged', { id: 3, progress: MIDDLE - 40_000 }),
    ];
    const full = foes.map(({ health }) => health);
    const state = transformed(
      ready([makeUnit('champion', { progress: MIDDLE })], foes),
      'thunderbird',
    );
    step(state, []);
    const now = state.players[1].units.map(({ health }) => health);
    expect(now.slice(0, 2)).toEqual(full.slice(0, 2));
    expect(now[2]).toBeLessThan(full[2] ?? 0);
    expect(championOf(state)).toMatchObject({
      powerAt: MIDDLE + 40_000,
      ticksUntilPower: thunderbird.diveTicks,
    });
  });

  it('can only be reached by giants and those who strike from afar', () => {
    for (const [type, reaches] of [
      ['melee', false],
      ['armored', false],
      ['ashHound', false],
      ['antiArmor', true],
      ['ranged', true],
      ['champion', true],
    ] as const) {
      const foe = makeUnit(type, { id: 1, progress: MIDDLE - 2_000, health: 9_000 });
      const state = transformed(
        ready([makeUnit('champion', { progress: MIDDLE })], [foe]),
        'thunderbird',
      );
      const health = championOf(state)?.health ?? 0;
      wait(state, 30);
      expect((championOf(state)?.health ?? 0) < health).toBe(reaches);
      // Whoever can't reach it marches on.
      expect((state.players[1].units[0]?.progress ?? 0) > MIDDLE - 2_000).toBe(!reaches);
    }
  });
});

it.each(CHAMPION_FORMS.flatMap((a) => CHAMPION_FORMS.map((b) => [a, b] as const)))(
  '%s against %s is fair to both sides',
  (a, b) => {
    const army = () => [
      makeUnit('champion', { id: 1, progress: 40_000 }),
      makeUnit('armored', { id: 2, progress: 42_000 }),
      makeUnit('melee', { id: 3, progress: 44_000 }),
      makeUnit('ranged', { id: 4, progress: 20_000 }),
    ];
    const play = (one: ChampionForm, other: ChampionForm) => {
      const rules = withStats(DEFAULT_RULES, { damageVariancePercent: 0 });
      const state = ready(army(), army());
      for (let i = 0; i < 1_200; i++) {
        const { tick } = state;
        const isTime = i === 20 || i === 100;
        step(
          state,
          isTime
            ? [
                { tick, player: 0, command: take(one) },
                { tick, player: 1, command: take(other) },
              ]
            : [],
          rules,
        );
      }
      return state;
    };
    const strip = (state: SimState) =>
      state.players.map(({ units, baseHealth, burning, champion }) => ({
        units,
        baseHealth,
        burning,
        champion,
      }));
    expect(strip(play(b, a))).toEqual(strip(mirrored(play(a, b))));
  },
);
