import { describe, expect, it } from 'vitest';
import { beatLength, beatsAt, DrumPlan, ROUND } from '../../src/render/sound/drumPlan';
import { APART, Mixer, MOST } from '../../src/render/sound/mixer';
import { SOUND_NAMES, SOUNDS } from '../../src/render/sound/sounds';
import { type Cue, SoundPlan } from '../../src/render/sound/soundPlan';
import {
  type Command,
  createSim as createMatch,
  DEFAULT_RULES,
  type Growth,
  LANE_LENGTH,
  type SimState,
  step,
  viewFor,
} from '../../src/sim';
import { createStarted, makeUnit, withUnits } from '../sim/helpers';

/** Plays a tick of the match, or only what `change` does. */
function listen(state: SimState) {
  const plan = new SoundPlan();
  const look = () => plan.record(viewFor(state, 0), DEFAULT_RULES);
  look();
  return {
    after: (change: () => void) => {
      change();
      return look();
    },
  };
}

const names = (cues: readonly Cue[]) => cues.map(({ sound }) => sound);

describe('which sound plays when', () => {
  it('blows the horn when the match begins, and is quiet before', () => {
    const state = createMatch(1);
    state.countdown = 2;
    const { after } = listen(state);
    const tick = () => {
      step(state, [], DEFAULT_RULES);
    };
    expect(after(tick)).toEqual([]);
    expect(names(after(tick))).toEqual(['matchStart']);
    expect(after(tick)).toEqual([]);
  });

  it('answers what you decide', () => {
    const state = createStarted(1);
    const [you] = state.players;
    you.gatherersBought = 9;
    const { after } = listen(state);
    const order = (command: Command) =>
      names(
        after(() => {
          step(state, [{ tick: state.tick, player: 0, command }], DEFAULT_RULES);
        }),
      );
    expect(order({ type: 'moveGatherer', gatherer: 0, to: 'water' })).toEqual(['gathererSent']);
    you.resources = { fire: 900, water: 900, earth: 900, air: 900 };
    after(() => undefined);
    expect(order({ type: 'build', building: 'melee', slot: 0 })).toEqual(['built']);
    expect(order({ type: 'levelUp', slot: 0, infusion: 'water' })).toEqual(['infusedWater']);
    expect(order({ type: 'levelUp', slot: 0, infusion: null })).toEqual(['levelled']);
    expect(order({ type: 'build', building: 'watchfire', slot: 1 })).toEqual(['built']);
    expect(order({ type: 'infuse', slot: 1, element: 'air' })).toEqual(['infusedAir']);
    expect(order({ type: 'sell', slot: 0 })).toEqual(['sold']);
  });

  it('gives an ordinary hit the voice of whoever struck, and a double one a larger sound', () => {
    const at = LANE_LENGTH / 2;
    const meet = (yours: 'melee' | 'ranged', theirs: 'melee' | 'ranged', youStrike: boolean) => {
      const state = withUnits(
        [makeUnit(yours, { id: 1, progress: at, ticksUntilAttack: youStrike ? 0 : 999 })],
        [makeUnit(theirs, { id: 1, progress: at, ticksUntilAttack: youStrike ? 999 : 0 })],
      );
      return listen(state).after(() => {
        step(state, [], DEFAULT_RULES);
      });
    };
    expect(meet('melee', 'melee', true)).toEqual([{ sound: 'fireTick', theirs: false, at: 0.5 }]);
    expect(meet('melee', 'melee', false)).toEqual([{ sound: 'fireTick', theirs: true, at: 0.5 }]);
    // Fire beats Air.
    expect(names(meet('melee', 'ranged', true))).toEqual(['fireCounter']);
  });

  it('hears a full blaze, a Gust, and stone that closes and breaks off', () => {
    const yours = makeUnit('melee', { id: 1, infusion: 'earth', level: 2 });
    const plain = makeUnit('melee', { id: 3 });
    const theirs = makeUnit('ranged', { id: 2 });
    const { after } = listen(withUnits([yours, plain], [theirs]));
    const burn = (count: number) => () => {
      theirs.embers = { count, heat: 100, ticksLeft: 80 };
    };
    expect(after(burn(4))).toEqual([]);
    expect(after(burn(5))).toMatchObject([{ sound: 'blaze', theirs: false }]);
    expect(after(burn(5))).toEqual([]);
    expect(after(() => (theirs.gust = 80))).toMatchObject([{ sound: 'gustStarts', theirs: true }]);
    expect(after(() => (theirs.gust = 79))).toEqual([]);
    const stand = (ticks: number) => () => {
      yours.stood = ticks;
      plain.stood = ticks;
    };
    expect(after(stand(119))).toEqual([]);
    expect(names(after(stand(120)))).toEqual(['stoneCloses']);
    expect(names(after(stand(0)))).toEqual(['stoneBreaks']);
    after(stand(20));
    expect(after(stand(0))).toEqual([]);
  });

  it('hears great buds, fruit and the storm seed', () => {
    const state = withUnits([makeUnit('melee', { id: 1 })], [makeUnit('melee', { id: 2 })]);
    const [you, they] = state.players;
    you.tree.fruit = [{ bud: 'highTide', ripensIn: 1, waitsFor: 9, picked: false }];
    const { after } = listen(state);
    const grow = (bud: Growth) => names(after(() => you.tree.grown.push(bud)));
    expect(grow('frenzy')).toEqual(['budOpens']);
    expect(grow('bloodlust')).toEqual(['greatBudOpens']);
    expect(grow('stormcaller')).toEqual(['stormSeed']);
    const ripe = after(() => {
      for (const fruit of you.tree.fruit) fruit.ripensIn = 0;
    });
    expect(names(ripe)).toEqual(['fruitRipe']);
    const used = after(() => {
      they.tree.atWork.wallOfAncestors = 50;
    });
    expect(used).toEqual([{ sound: 'wallRises', theirs: true, at: 0.9 }]);
    const struck = after(() => {
      you.tree.lightning = { clock: 9, struck: [2] };
    });
    expect(names(struck)).toEqual(['lightning']);
  });

  it('hears who falls, champions most', () => {
    const state = withUnits(
      [makeUnit('champion', { id: 1 })],
      [makeUnit('melee', { id: 2 }), makeUnit('melee', { id: 3 })],
    );
    const { after } = listen(state);
    const cues = after(() => {
      state.players[0].units = [];
      state.players[1].units.pop();
    });
    expect(names(cues)).toEqual(['championFalls', 'unitFalls']);
  });

  it('hears each stage of a castle once, and its fall', () => {
    const state = createStarted(1);
    const { after } = listen(state);
    const [you] = state.players;
    const hurt = (share: number) => () => {
      you.baseHealth = DEFAULT_RULES.baseHealth * share;
    };
    expect(names(after(hurt(0.9)))).toEqual(['castleHit']);
    expect(names(after(hurt(0.7)))).toEqual(['castleBreaks', 'castleHit']);
    const last = after(() => {
      hurt(0)();
      state.result = { winner: 1, reason: 'base' };
    });
    expect(names(last)).toContain('castleFalls');
    expect(names(last)).not.toContain('castleBreaks');
  });

  it('follows an Ascension', () => {
    const state = createStarted(1);
    state.clock = (DEFAULT_RULES.ascensions.times[0] ?? 0) - 1;
    const { after } = listen(state);
    const heard: string[] = [];
    for (let i = 0; i < 400 && (i < 5 || state.choice !== null); i++) {
      const command = { type: 'choosePower', kind: 'order' } as const;
      heard.push(
        ...names(
          after(() => {
            step(state, [{ tick: state.tick, player: 0, command }], DEFAULT_RULES);
          }),
        ),
      );
    }
    const big = heard.filter((name) => ['clash', 'powerChosen', 'powersShown'].includes(name));
    expect(big).toEqual(['clash', 'powerChosen', 'powersShown']);
  });
});

describe('how many sounds play', () => {
  const cue = (sound: Cue['sound'], theirs = false): Cue => ({ sound, theirs, at: 0.5 });

  it('never starts the same one twice at almost the same time', () => {
    const mixer = new Mixer();
    expect(mixer.admit(cue('fireTick'), 1, 0.5)).not.toBeNull();
    expect(mixer.admit(cue('fireTick'), 1 + APART / 2, 0.5)).toBeNull();
    expect(mixer.admit(cue('waterTick'), 1 + APART / 2, 0.5)).not.toBeNull();
    expect(mixer.admit(cue('fireTick'), 1 + APART * 1.1, 0.5)).not.toBeNull();
  });

  it('lets the least important one give way', () => {
    const mixer = new Mixer();
    const first = mixer.admit(cue('unitFalls', true), 0, 0.5);
    for (let i = 1; i < MOST; i++) mixer.admit(cue('unitFalls'), i * 0.061, 0.5);
    const now = 0.56;
    const horn = mixer.admit(cue('matchStart'), now, 0.5);
    expect(horn?.instead).toBe(first?.id);
    expect(mixer.count).toBe(MOST);
    // Nothing is small enough to give way for a small one of the enemy.
    expect(mixer.admit(cue('fireTick', true), now, 0.5)).toBeNull();
  });

  it('makes the enemy quieter, and varies the tone only a little', () => {
    const mixer = new Mixer();
    const yours = mixer.admit(cue('fireCounter'), 0, 1);
    const theirs = mixer.admit(cue('fireCounter', true), 1, 0);
    expect(theirs?.gain ?? 1).toBeLessThan(yours?.gain ?? 0);
    expect(yours?.pitch).toBeLessThan(1.1);
    expect(theirs?.pitch).toBeGreaterThan(0.9);
  });
});

describe('the drums', () => {
  const fight = (count: number, progress: number) => {
    const units = () =>
      Array.from({ length: count }, (_, id) =>
        makeUnit('melee', { id, progress, health: 1_000_000 }),
      );
    const foes = units().map((unit) => ({ ...unit, progress: LANE_LENGTH - progress }));
    const state = withUnits(units(), foes);
    const sounds = new SoundPlan();
    const drums = new DrumPlan();
    for (let i = 0; i < 60; i++) {
      step(state, [], DEFAULT_RULES);
      const view = viewFor(state, 0);
      sounds.record(view, DEFAULT_RULES);
      drums.record(view, sounds.moments);
    }
    return { state, drums };
  };

  it('are silent without a large fight, and grow with it and near a castle', () => {
    expect(fight(1, LANE_LENGTH / 2).drums.tension).toBe(0);
    const small = fight(4, LANE_LENGTH / 2).drums.tension;
    const large = fight(11, LANE_LENGTH / 2).drums.tension;
    expect(small).toBeGreaterThan(0);
    expect(large).toBeGreaterThan(small);
    expect(fight(4, LANE_LENGTH * 0.85).drums.tension).toBeGreaterThan(small);
  });

  it('calm down step by step, and stop at once for an Ascension', () => {
    const { state, drums } = fight(11, LANE_LENGTH / 2);
    const before = drums.tension;
    for (const player of state.players) player.units = [];
    for (let i = 0; i < 400; i++) {
      step(state, [], DEFAULT_RULES);
      drums.record(viewFor(state, 0), []);
    }
    expect(before).toBeGreaterThan(0);
    expect(drums.tension).toBe(0);
  });

  it('add a layer with every step, and never lose the heartbeat', () => {
    const count = (tension: 0 | 1 | 2 | 3 | 4) =>
      Array.from({ length: ROUND }, (_, beat) => beatsAt(beat, tension)).flat().length;
    const counts = ([0, 1, 2, 3, 4] as const).map(count);
    expect(counts).toEqual([...counts].sort((a, b) => a - b));
    expect(new Set(counts).size).toBe(5);
    expect(beatsAt(ROUND, 4)[0]?.sound).toBe('heartLow');
    expect(beatLength(4)).toBeLessThan(beatLength(1));
  });
});

it('every sound has a place where it plays', () => {
  for (const name of SOUND_NAMES) expect(SOUNDS[name].about).not.toBe('');
});
