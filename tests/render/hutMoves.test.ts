import { describe, expect, it } from 'vitest';
import {
  ACTS,
  BOLT_MS,
  type HutMoment,
  hutMove,
  WAKE_MS,
  windUpTicks,
} from '../../src/render/hutMoves';
import { HUT_TYPES, TICK_MS } from '../../src/sim';

const quiet: HutMoment = {
  type: 'watchfire',
  stage: 0,
  stageAge: Infinity,
  ready: false,
  acting: null,
  seconds: 0,
  calm: false,
};

describe('movements of huts', () => {
  it('rest in a loop of two seconds until they act, and again afterwards', () => {
    for (const type of HUT_TYPES) {
      expect(hutMove({ ...quiet, type, seconds: 5 })).toEqual({ movement: 'idle', phase: 0.5 });
      const act = ACTS[type];
      if (act === undefined) continue;
      const during = hutMove({ ...quiet, type, acting: act.ms / 2 });
      expect(during).toEqual({ movement: act.movement, phase: 0.5 });
      expect(hutMove({ ...quiet, type, acting: act.ms }).movement).toBe('idle');
    }
  });

  it('let the fire land with its damage', () => {
    const { windUp = 0 } = ACTS.watchfire ?? {};
    expect(BOLT_MS % TICK_MS).toBe(0);
    const early = windUpTicks('watchfire', BOLT_MS) * TICK_MS;
    expect(Math.abs(early - windUp - BOLT_MS)).toBeLessThan(TICK_MS);
  });

  it('wake a giant, let its fists land on whole seconds, and lay it down again', () => {
    const giant = { ...quiet, type: 'sleepingGiant', stage: 1 } as const;
    expect(hutMove({ ...giant, stageAge: 0 })).toEqual({ movement: 'wake', phase: 0 });
    const blows = [4, 5].map((seconds) => hutMove({ ...giant, stageAge: WAKE_MS, seconds }));
    expect(blows.map(({ movement }) => movement)).toEqual(['awake', 'awake']);
    expect(blows[0]?.phase).toBeCloseTo(0.2);
    expect(blows[1]?.phase).toBeCloseTo(0.7);
    const falling = hutMove({ ...giant, stage: 0, stageAge: WAKE_MS * 0.75 });
    expect(falling).toEqual({ movement: 'wake', phase: 0.25 });
  });

  it('crack an egg step by step', () => {
    const shown = [0, 1, 2, 3, 4, 5].map(
      (stage) => hutMove({ ...quiet, type: 'beastNest', stage }).movement,
    );
    expect(shown).toEqual(['idle', 'warm', 'cracked', 'cracked', 'opening', 'opening']);
  });

  it('show whether a pool waits for an enemy', () => {
    expect(hutMove({ ...quiet, type: 'mirrorPool', ready: true }).movement).toBe('ready');
  });

  it('hold still in the calm version, apart from what matters', () => {
    expect(hutMove({ ...quiet, calm: true, seconds: 5 }).phase).toBe(0);
    expect(hutMove({ ...quiet, calm: true, acting: 450 }).movement).toBe('throw');
  });
});
