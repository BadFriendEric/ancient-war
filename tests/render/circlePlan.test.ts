import { describe, expect, it } from 'vitest';
import {
  arrivalPoint,
  callArrow,
  callSpark,
  CIRCLE,
  circleLook,
  circleStatus,
  circleTitle,
  comingText,
  dancePlaces,
  danceStep,
  nextStone,
  STONE_SPOTS,
} from '../../src/render/circlePlan';
import { blowsOf } from '../../src/render/effects/blows';
import { snapshot } from '../../src/render/effects/moments';
import { areaOf } from '../../src/render/map';
import { payoffs, rememberPayoffs } from '../../src/render/payoffs';
import { dancersTitle, placeOptions } from '../../src/render/placeOptions';
import { SoundPlan } from '../../src/render/sound/soundPlan';
import { specialMove } from '../../src/render/specialMoves';
import { SUMMON_LINES, summonDetails } from '../../src/render/summonInfo';
import {
  circleOpensAt,
  createGatherer,
  DEFAULT_RULES,
  ELEMENTS,
  LANE_LENGTH,
  type SimState,
  step,
  STONES,
  SUMMON_TYPES,
  type SummonType,
  TICK_RATE,
  viewFor,
} from '../../src/sim';
import { makeUnit, withUnits } from '../sim/helpers';

const OPEN = circleOpensAt(DEFAULT_RULES);

function open(state: SimState = withUnits([], [])): SimState {
  state.clock = OPEN + 1;
  for (const player of state.players) {
    player.ritual.stones = STONES;
    player.gatherers = [createGatherer(0, 'fire'), createGatherer(1, 'water')];
    for (const element of ELEMENTS) player.resources[element] = 500;
  }
  return state;
}

/** Someone who comes on the next tick. */
function coming(state: SimState, player: 0 | 1, summon: SummonType): void {
  state.players[player].ritual.rite = { summon, danced: 1, comesIn: 1, waited: 0 };
}

describe('the ritual circle on the screen', () => {
  it('has all stones inside the area that reacts to taps', () => {
    const { width, height } = areaOf('circle');
    expect(STONE_SPOTS).toHaveLength(STONES);
    for (const { x, y } of STONE_SPOTS) {
      expect(Math.abs(x)).toBeLessThan(width / 2);
      expect(Math.abs(y)).toBeLessThan(height / 2);
    }
  });

  it('keeps dancers apart, and at their place when others come and go', () => {
    for (const seconds of [0, 1.3, 5]) {
      const [a, b, c] = [0, 1, 2].map((place) => danceStep(place, seconds, false));
      for (const [one, other] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        if (!one || !other) throw new Error('There are three');
        expect(Math.hypot(one.x - other.x, (one.y - other.y) * 2)).toBeGreaterThan(40);
      }
    }
    expect(danceStep(1, 0, true)).toEqual(danceStep(1, 9.4, true));
    const two = dancePlaces(new Map(), [4, 7]);
    const more = dancePlaces(two, [2, 4, 7]);
    expect(more.get(4)).toBe(two.get(4));
    expect(more.get(7)).toBe(two.get(7));
    expect(new Set(more.values()).size).toBe(3);
    expect(dancePlaces(more, [7]).get(7)).toBe(two.get(7));
  });

  it('keeps the secret of the enemy until their circle glows', () => {
    const state = open();
    state.players[1].ritual.rite = { summon: 'sandWorm', danced: 0, comesIn: null, waited: 0 };
    expect(circleLook(viewFor(state, 0), 1)).toMatchObject({ summon: null, comesIn: null });
    expect(circleLook(viewFor(state, 0), 1).light).toBeGreaterThan(0);
    coming(state, 1, 'sandWorm');
    expect(circleLook(viewFor(state, 0), 1)).toMatchObject({ summon: 'sandWorm', comesIn: 1 });
  });

  it('counts whole seconds until someone arrives', () => {
    expect(comingText('sandWorm', 7 * TICK_RATE + 1)).toBe('Sand Worm 7');
    expect(comingText('sandWorm', 2)).toBe('Sand Worm 1');
    expect(comingText('sandWorm', 0)).toBe('Sand Worm');
  });

  it('shows the same place on the road that the rules use, for both players', () => {
    const units = () => [makeUnit('melee', { id: 1, progress: 50_000 })];
    const state = open(withUnits(units(), units()));
    const view = viewFor(state, 0);
    const mine = arrivalPoint(0, 'groveGiant', view, DEFAULT_RULES);
    const theirs = arrivalPoint(1, 'groveGiant', view, DEFAULT_RULES);
    expect((mine?.x ?? 0) + (theirs?.x ?? 0)).toBeCloseTo(1_280, 3);
    expect(arrivalPoint(0, 'sandWorm', viewFor(open(), 0), DEFAULT_RULES)).toBeNull();
  });
});

describe('the cards of the circle', () => {
  const cards = (state: SimState) => placeOptions('circle', viewFor(state, 0), DEFAULT_RULES);

  it('lead to choosing who dances, and pay nothing yet', () => {
    const options = cards(open());
    expect(options.map(({ summon }) => summon?.type)).toEqual([...SUMMON_TYPES]);
    for (const option of options) {
      expect(option).toMatchObject({ command: null, possible: true });
      expect(option.opens).toMatchObject({ kind: 'summon' });
      expect(option.amounts).toHaveLength(2);
    }
    expect(dancersTitle(options[1]?.opens ?? null)).toBe('Tap a gatherer to call the Sand Worm!');
  });

  it('say what is missing', () => {
    const state = open();
    state.players[0].ritual.stones = 2;
    state.players[0].resources.water = 0;
    const [frost, worm, giant] = cards(state);
    expect(frost).toMatchObject({ possible: false, summon: { stones: 2, lit: 2 } });
    expect(frost?.amounts.map(({ missing }) => missing)).toEqual([true, false]);
    expect(worm).toMatchObject({ possible: false, summon: { stones: 3, lit: 2 } });
    expect(giant).toMatchObject({ possible: false });
    expect(circleTitle(viewFor(state, 0), DEFAULT_RULES)).toContain('2 of 6 stones are lit');
  });

  it('say how soon the next stone lights up, before and after the circle opens', () => {
    const { stoneTicks } = DEFAULT_RULES.ritual;
    const state = open();
    expect(nextStone(viewFor(state, 0), DEFAULT_RULES)).toBeNull();
    state.players[0].ritual.stones = 4;
    state.players[0].ritual.nextStoneIn = stoneTicks / 2;
    const look = () => nextStone(viewFor(state, 0), DEFAULT_RULES);
    expect(look()).toEqual({ stone: 4, share: 0.5, ticks: stoneTicks / 2 });
    state.clock = OPEN / 4;
    state.players[0].ritual.stones = 1;
    expect(look()).toEqual({ stone: 1, share: 0.5, ticks: OPEN / 12 });
  });

  it('wait for the circle to open, and for a dance to end', () => {
    const state = open();
    state.clock = OPEN - 20 * TICK_RATE;
    expect(cards(state).every(({ possible }) => !possible)).toBe(true);
    expect(circleTitle(viewFor(state, 0), DEFAULT_RULES)).toContain('0:20');
    coming(open(state), 0, 'groveGiant');
    expect(cards(state)).toEqual([]);
    expect(circleTitle(viewFor(state, 0), DEFAULT_RULES)).toBe('The Grove Giant is coming');
    expect(circleStatus(viewFor(state, 0))).toBe('Grove Giant');
  });

  it('have words that fit, and details with every number', () => {
    for (const summon of SUMMON_TYPES) {
      for (const line of SUMMON_LINES[summon]) expect(line.length).toBeLessThanOrEqual(14);
      const { health, attack } = DEFAULT_RULES.ritual.summons[summon];
      expect(summonDetails(summon, DEFAULT_RULES)).toContain(`${health} health, ${attack} damage`);
    }
  });
});

describe('the call for dancers', () => {
  const feet = { x: 200, y: 640 };

  it('sends sparks from whoever could go to the circle', () => {
    expect(callSpark(feet, 0)).toEqual({ x: 200, y: 610 });
    expect(callSpark(feet, 1)).toEqual({ x: CIRCLE.x, y: CIRCLE.y });
  });

  it('points at a head, or above the seed if there is one', () => {
    for (const seconds of [0, 0.1, 0.3, 1.7]) {
      const { y } = callArrow(feet, false, seconds);
      expect(y).toBeLessThan(feet.y - 60);
      expect(callArrow(feet, true, seconds).y).toBeLessThan(y);
    }
  });
});

describe('an arrival', () => {
  const army = () =>
    [1, 2, 3].map((id) => makeUnit('melee', { id, progress: 40_000 - id * 1_000 }));

  it.each(SUMMON_TYPES)('of the %s is noticed once, by both', (summon) => {
    for (const player of [0, 1] as const) {
      const state = open(withUnits(army(), army()));
      coming(state, player, summon);
      const before = rememberPayoffs(viewFor(state, 0));
      step(state, []);
      const view = viewFor(state, 0);
      expect(payoffs(before, view)).toContainEqual(
        expect.objectContaining({ kind: 'summon', player, summon }),
      );
      expect(payoffs(rememberPayoffs(view), view)).toEqual([]);
    }
  });

  it('of a Sand Worm lands huge blows on everyone near', () => {
    const state = open(withUnits([], army()));
    coming(state, 0, 'sandWorm');
    const before = snapshot(viewFor(state, 0));
    step(state, []);
    const blows = blowsOf(before, snapshot(viewFor(state, 0)), [], DEFAULT_RULES);
    expect(blows).toHaveLength(3);
    for (const blow of blows) expect(blow).toMatchObject({ player: 1, size: 'huge' });
  });

  it('shows how it appears first, and then the usual movements', () => {
    const now = (age: number) =>
      specialMove(makeUnit('groveGiant', { id: 9, progress: LANE_LENGTH / 2 }), {
        rules: DEFAULT_RULES,
        alpha: 0,
        arrival: { kind: 'summon', age },
        foes: [],
        walk: null,
      });
    expect(now(100)?.movement).toBe('arrive');
    expect(now(5_000)).toBeNull();
  });

  it('is heard, after a dance and a warning', () => {
    const state = open(withUnits([], army()));
    const plan = new SoundPlan();
    const heard = () => plan.record(viewFor(state, 0), DEFAULT_RULES).map(({ sound }) => sound);
    heard();
    state.players[0].ritual.rite = { summon: 'sandWorm', danced: 0, comesIn: null, waited: 0 };
    expect(heard()).toContain('danceBegins');
    coming(state, 0, 'sandWorm');
    expect(heard()).toContain('circleGlows');
    step(state, []);
    expect(heard()).toContain('sandWormComes');
  });
});
