import { describe, expect, it } from 'vitest';
import { chapterNews } from '../../src/render/chapters';
import { emerging, EMERGES, gathering, shapeFor } from '../../src/render/championShape';
import { fightInfo } from '../../src/render/fightInfo';
import {
  championFacts,
  firstPart,
  FORM_PANEL,
  FORM_TILE,
  formText,
  formTiles,
  lodgePlan,
  tappedForm,
} from '../../src/render/formPlan';
import { mendsIn, patientsIn } from '../../src/render/mends';
import { diveOf } from '../../src/render/overTheFront';
import { payoffs, rememberPayoffs } from '../../src/render/payoffs';
import { SoundPlan } from '../../src/render/sound/soundPlan';
import { recordMotion, slideOf } from '../../src/render/unitMotion';
import { wrapText } from '../../src/render/wrapText';
import {
  CHAMPION_FORMS,
  type ChampionForm,
  DEFAULT_RULES,
  eachElement,
  LANE_LENGTH,
  type PlayerId,
  type SimState,
  step,
  type TakenForm,
  type Unit,
  viewFor,
} from '../../src/sim';
import { makeUnit, withUnits } from '../sim/helpers';

const { forms } = DEFAULT_RULES;
const MIDDLE = LANE_LENGTH / 2;

function open(a: Unit[] = [], b: Unit[] = []): SimState {
  const state = withUnits(a, b);
  state.clock = forms.opensAt;
  for (const player of state.players) player.resources = eachElement(() => 0);
  return state;
}
const view = (state: SimState) => viewFor(state, 0);
const plan = (state: SimState) => lodgePlan(view(state), DEFAULT_RULES);
const buy = (state: SimState, player: PlayerId, form: ChampionForm) => {
  const { tick } = state;
  step(state, [{ tick, player, command: { type: 'takeForm', form } }]);
};
const rich = (state: SimState) => {
  for (const player of state.players) player.resources = eachElement(() => 1_000);
};

describe('the lodge of your champion', () => {
  it('shows what you save for from the start, and opens with the first march', () => {
    const state = open();
    state.players[0].resources.water = forms.relicPrice / 2;
    state.clock = forms.opensAt - 1;
    expect(plan(state)).toMatchObject({ awake: false, canBuy: false });
    expect(plan(state).banners.map(({ share }) => share)).toEqual([0, 0.5, 0, 0]);
    const goal = { words: 'Relic', element: 'water', have: forms.relicPrice / 2 };
    expect(plan(state).goal).toEqual({ ...goal, need: forms.relicPrice });
    state.clock = forms.opensAt;
    expect(plan(state)).toMatchObject({ awake: true, canBuy: false });
    expect(plan(state).banners.map(({ share }) => share)).toEqual([0, 0.5, 0, 0]);
    state.players[0].resources.water = forms.relicPrice;
    expect(plan(state).canBuy).toBe(true);
  });

  it('keeps the banner of your form, and has none after the transformation', () => {
    const state = open();
    const { champion, resources } = state.players[0];
    resources.fire = forms.formPrice - 1;
    champion.form = { type: 'magmaGolem', transformed: false };
    expect(plan(state)).toMatchObject({ step: 1, canBuy: false, shape: null });
    expect(plan(state).goal).toMatchObject({ words: 'Form', need: forms.formPrice });
    expect(plan(state).banners.map(({ form }) => form)).toEqual(['magmaGolem']);
    champion.form.transformed = true;
    resources.fire = 1_000;
    expect(plan(state)).toMatchObject({
      step: 2,
      canBuy: false,
      banners: [],
      goal: null,
      shape: 'magmaGolem',
    });
  });

  it('is announced once, unless you have already found it', () => {
    const state = open();
    expect(chapterNews(view(state), DEFAULT_RULES)[0]).toBe(
      'New: save up for your champion’s relic',
    );
    state.clock += 200;
    expect(chapterNews(view(state), DEFAULT_RULES)).toEqual([]);
    state.clock = forms.opensAt;
    state.players[0].champion.form = { type: 'tideShaman', transformed: false };
    expect(chapterNews(view(state), DEFAULT_RULES)).toEqual([]);
  });

  it('roars once at each step', () => {
    const state = open();
    state.clock = forms.opensAt + 10;
    const sounds = new SoundPlan();
    const roars = () =>
      sounds.record(view(state), DEFAULT_RULES).filter(({ sound }) => sound === 'lodgeRoars')
        .length;
    const { resources, champion } = state.players[0];
    expect(roars()).toBe(0);
    resources.fire = forms.relicPrice;
    expect(roars()).toBe(1);
    resources.fire = 0;
    expect(roars()).toBe(0);
    resources.fire = forms.relicPrice;
    expect(roars()).toBe(0);
    champion.form = { type: 'magmaGolem', transformed: false };
    resources.fire = 0;
    expect(roars()).toBe(0);
    resources.fire = forms.formPrice;
    expect(roars()).toBe(1);
  });
});

describe('the menu of forms', () => {
  const states = (state: SimState) =>
    formTiles(view(state), DEFAULT_RULES).map(({ state: one }) => one);

  it('has a column for each form, with the relic below', () => {
    const tiles = formTiles(view(open()), DEFAULT_RULES);
    expect(tiles).toHaveLength(2 * CHAMPION_FORMS.length);
    for (const tile of tiles) {
      expect(tappedForm(tile, tiles)).toEqual({ form: tile.form, part: tile.part });
      expect(tile.x - FORM_TILE.width / 2).toBeGreaterThan(FORM_PANEL.left);
      expect(tile.y - FORM_TILE.height / 2).toBeGreaterThan(FORM_PANEL.top);
      expect(tile.y + FORM_TILE.height / 2).toBeLessThan(FORM_PANEL.bottom);
    }
    expect(tappedForm({ x: FORM_PANEL.right - 5, y: FORM_PANEL.bottom - 5 }, tiles)).toBeNull();
  });

  it('shows what you can buy, save for, or never have', () => {
    const FREE = ['later', 'saving'];
    const GONE = ['gone', 'gone'];
    const state = open();
    state.players[0].resources.water = forms.relicPrice;
    expect(states(state)).toEqual([...FREE, 'later', 'ready', ...FREE, ...FREE]);
    expect(firstPart(view(state), DEFAULT_RULES)).toEqual({ form: 'tideShaman', part: 'relic' });
    buy(state, 0, 'tideShaman');
    expect(states(state)).toEqual([...GONE, 'saving', 'owned', ...GONE, ...GONE]);
    expect(firstPart(view(state), DEFAULT_RULES)).toEqual({ form: 'tideShaman', part: 'form' });
    rich(state);
    buy(state, 0, 'tideShaman');
    expect(states(state)).toEqual([...GONE, 'owned', 'owned', ...GONE, ...GONE]);
  });

  it('sells only the next step, and says what is missing', () => {
    const state = open();
    const text = (part: 'relic' | 'form') =>
      formText({ form: 'magmaGolem', part }, view(state), DEFAULT_RULES);
    state.clock = forms.opensAt - 40;
    expect(text('relic')).toMatchObject({
      note: `${forms.relicPrice} Fire, opens in 0:02`,
      buy: null,
    });
    state.clock = forms.opensAt;
    expect(text('relic').buy).toMatchObject({ possible: false, have: 0, need: forms.relicPrice });
    expect(text('form')).toMatchObject({ note: 'Needs the Burning Fists', buy: null });
    rich(state);
    expect(text('relic').buy).toMatchObject({ possible: true });
    buy(state, 0, 'magmaGolem');
    expect(text('form').buy).toMatchObject({
      possible: true,
      need: forms.formPrice,
      words: 'Transform',
    });
  });

  it('explains every step in three lines beside the button', () => {
    const state = open();
    for (const form of CHAMPION_FORMS) {
      for (const part of ['relic', 'form'] as const) {
        const { lines } = formText({ form, part }, view(state), DEFAULT_RULES);
        expect(wrapText(lines.join(' '), 48).length, form).toBeLessThanOrEqual(3);
      }
    }
    expect(formText(null, view(state), DEFAULT_RULES).buy).toBeNull();
  });

  it('also says how strong your champion is, and what you gathered', () => {
    const state = open();
    const { own } = view(state);
    expect(championFacts({ ...view(state), own }, DEFAULT_RULES).element).toBe('No element yet');
    state.players[0].gathered = { ...eachElement(() => 0), air: 1000, fire: 500 };
    state.players[0].champion.growth = 1;
    const facts = championFacts(view(state), DEFAULT_RULES);
    expect(facts).toMatchObject({
      element: 'Your element: Air',
      strength: '2400 health, 80 damage',
    });
    expect(facts.gathered).toContainEqual({ element: 'fire', amount: 5, share: 0.5 });
  });
});

describe('a champion with a form', () => {
  it('looks like its relic, until its new form comes out', () => {
    const champion = { growth: 0, powers: [] };
    const look = (transforming: number, form: { transformed: boolean } | null) =>
      shapeFor(
        { type: 'champion', transforming },
        { ...champion, form: form && { type: 'tideShaman', ...form } },
        DEFAULT_RULES,
      );
    expect(look(0, null)).toBe('champion');
    expect(look(0, { transformed: false })).toBe('tideStaff');
    expect(look(EMERGES + 1, { transformed: true })).toBe('tideStaff');
    expect(look(EMERGES, { transformed: true })).toBe('tideShaman');
    expect(shapeFor({ type: 'melee' }, champion, DEFAULT_RULES)).toBe('melee');
    expect(gathering(40, 40, 0)).toBe(0);
    expect(gathering(EMERGES, 40, 0)).toBeNull();
    expect(emerging(EMERGES, 0)).toBe(0);
    expect(emerging(0, 0)).toBeNull();
  });

  it('awakens at the last Ascension, unless it has a form', () => {
    const last = DEFAULT_RULES.ascensions.times.length - 1;
    const look = (growth: number, form: TakenForm | null = null) =>
      shapeFor({ type: 'champion' }, { growth, powers: [], form }, DEFAULT_RULES);
    expect(look(last - 1)).toBe('champion');
    expect(look(last)).toBe('awakened');
    expect(look(last, { type: 'tideShaman', transformed: true })).toBe('tideShaman');
    expect(shapeFor({ type: 'melee' }, { growth: last, powers: [] }, DEFAULT_RULES)).toBe('melee');
  });

  it('has one large moment for each step, for both players', () => {
    for (const player of [0, 1] as const) {
      const champion = () => makeUnit('champion', { id: 9, progress: 20_000 });
      const state = open([champion()], [champion()]);
      rich(state);
      const seen: string[] = [];
      const play = (ticks: number, command = false) => {
        for (let i = 0; i < ticks; i++) {
          const memory = rememberPayoffs(view(state));
          if (command && i === 0) buy(state, player, 'tideShaman');
          else step(state, []);
          for (const one of payoffs(memory, view(state))) {
            expect(one.player).toBe(player);
            seen.push(one.kind);
          }
        }
      };
      play(3, true);
      expect(seen).toEqual(['relic']);
      play(forms.transformTicks + 4, true);
      expect(seen).toEqual(['relic', 'transform', 'formed']);
    }
  });

  it('returns transformed if it was away', () => {
    const state = open();
    rich(state);
    state.players[0].champion = {
      ...state.players[0].champion,
      ticksUntilReturn: 500,
      form: { type: 'magmaGolem', transformed: false },
    };
    const memory = rememberPayoffs(view(state));
    buy(state, 0, 'magmaGolem');
    expect(payoffs(memory, view(state))).toEqual([
      { kind: 'formed', player: 0, form: 'magmaGolem', id: null, at: 0 },
    ]);
  });

  it('shows its wave, and carries units smoothly', () => {
    const shaman = makeUnit('champion', { id: 1, progress: MIDDLE - 20_000 });
    const state = open([shaman], [makeUnit('armored', { id: 2, progress: MIDDLE - 10_000 })]);
    state.players[0].champion.form = { type: 'tideShaman', transformed: true };
    const memory = rememberPayoffs(view(state));
    const before = recordMotion({ ...shaman, progress: 10_000 }, undefined);
    step(state, []);
    expect(payoffs(memory, view(state))).toContainEqual({
      kind: 'wave',
      player: 0,
      at: state.players[0].units[0]?.progress,
    });
    const carried = recordMotion({ ...shaman, progress: 16_000 }, before);
    expect(slideOf(carried, 0).ahead).toBe(-6_000);
    expect(slideOf(carried, 0.5).ahead).toBeGreaterThan(-6_000);
  });

  it('shows where a mammoth runs, and whom a Thunderbird strikes', () => {
    const play = (type: ChampionForm) => {
      const champion = makeUnit('champion', {
        id: 1,
        progress: MIDDLE,
        high: type === 'thunderbird',
      });
      const state = open([champion], [makeUnit('ranged', { id: 2, progress: MIDDLE - 5_000 })]);
      state.players[0].champion.form = { type, transformed: true };
      const memory = rememberPayoffs(view(state));
      step(state, []);
      const [unit] = state.players[0].units;
      if (!unit) throw new Error('It is still there');
      const dive = (alpha: number) => diveOf(unit, state.players[0].champion, DEFAULT_RULES, alpha);
      return { all: payoffs(memory, view(state)), dive };
    };
    const to = MIDDLE + forms.mammothRider.chargeReach;
    const mammoth = play('mammothRider');
    expect(mammoth.all).toContainEqual({ kind: 'charge', player: 0, at: MIDDLE, to });
    expect(mammoth.dive(0.5)).toBe(0);
    const bird = play('thunderbird');
    expect(bird.all).toContainEqual({ kind: 'dive', player: 0, id: 1, at: MIDDLE + 5_000 });
    expect(bird.dive(0)).toBe(0);
    expect(bird.dive(1)).toBeGreaterThan(0.3);
    expect(bird.dive(20)).toBe(0);
  });

  it('shows whom its staff heals', () => {
    const state = open(
      [
        makeUnit('champion', { id: 1, progress: MIDDLE }),
        makeUnit('melee', { id: 2, progress: MIDDLE - 5_000, health: 50 }),
      ],
      [makeUnit('armored', { id: 3, progress: MIDDLE - 3_000 })],
    );
    state.players[0].champion.form = { type: 'tideShaman', transformed: false };
    const before = patientsIn(view(state));
    step(state, []);
    const [mend] = mendsIn(before, view(state), DEFAULT_RULES);
    expect(mend).toMatchObject({ player: 0, healer: 1, friend: 2 });
    expect(mend?.amount).toBeGreaterThan(0);
  });

  it('breaks into small golems, which have a name', () => {
    const state = open([makeUnit('champion', { id: 1, progress: MIDDLE, health: 1 })], []);
    state.players[1].units = [makeUnit('armored', { id: 3, progress: MIDDLE - 3_000 })];
    state.players[0].champion.form = { type: 'magmaGolem', transformed: true };
    const about = (ids: number[]) => fightInfo(0, ids, view(state), DEFAULT_RULES);
    expect(about([1])).toMatchObject({ title: 'Your Magma Golem' });
    const memory = rememberPayoffs(view(state));
    step(state, []);
    expect(payoffs(memory, view(state)).map(({ kind }) => kind)).toEqual(['breaks']);
    const ids = state.players[0].units.map(({ id }) => id);
    expect(about(ids)).toMatchObject({ title: 'Your 3 Small Golems' });
  });
});
