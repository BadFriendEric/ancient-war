import { describe, expect, it } from 'vitest';
import type { CinematicMoment } from '../../src/render/effects/AscensionCinematic';
import { CHOSEN, type Pose, solve } from '../../src/render/effects/clash/champion';
import { LENGTHS, type Stage, stageOf } from '../../src/render/effects/clash/story';
import { ELEMENTS, FORMS, type Power, powerId, WILD_CARDS } from '../../src/sim';

const WISDOM: Power = { kind: 'wildCard', card: 'earlyWisdom' };
const ERUPTION: Power = { kind: 'order', element: 'fire' };
const POWERS: Power[] = [
  ...FORMS.map((form): Power => ({ kind: 'devotion', form, element: 'earth' })),
  ...ELEMENTS.map((element): Power => ({ kind: 'order', element })),
  ...WILD_CARDS.map((card): Power => ({ kind: 'wildCard', card })),
];
const PHASES = ['clash', 'choosing', 'reveal'] as const;

const at = (
  phase: CinematicMoment['phase'],
  seconds: number,
  more: Partial<CinematicMoment> = {},
) =>
  stageOf({
    phase,
    progress: seconds / LENGTHS[phase],
    ascension: 0,
    own: ERUPTION,
    enemy: phase === 'reveal' ? WISDOM : null,
    champions: [null, null],
    calm: false,
    ...more,
  });

const numbersIn = (value: unknown): number[] => {
  if (typeof value === 'number') return [value];
  return typeof value === 'object' && value !== null ? Object.values(value).flatMap(numbersIn) : [];
};
const handOf = ({ champions: { x, y, poses } }: Stage) => {
  const { nearArm, head } = solve(poses[0]);
  return [x + nearArm.end[0], y[0] + nearArm.end[1], x + head[0], y[0] + head[1]];
};
const farthest = (a: number[], b: number[]) =>
  Math.max(...a.map((value, i) => Math.abs(value - (b[i] ?? NaN))));

describe('the first clash', () => {
  it('can show any moment, in full and calm', () => {
    for (const calm of [false, true]) {
      for (const phase of PHASES) {
        for (let progress = 0; progress <= 1; progress += 0.01) {
          const stage = at(phase, progress * LENGTHS[phase], { calm });
          expect(numbersIn(stage).every(Number.isFinite)).toBe(true);
          for (const share of [stage.dusk, stage.shown, stage.heat, stage.broken]) {
            expect(share).toBeGreaterThanOrEqual(0);
            expect(share).toBeLessThanOrEqual(1);
          }
        }
      }
    }
  });

  it('gives both champions the same pose until the reveal', () => {
    for (const phase of ['clash', 'choosing'] as const) {
      for (let t = 0; t < LENGTHS[phase]; t += 0.05) {
        const { poses, y } = at(phase, t).champions;
        expect(poses[0]).toEqual(poses[1]);
        expect(y[0]).toBe(y[1]);
      }
    }
  });

  it('does not depend on your choice while you can still change it', () => {
    for (const own of [...POWERS, null])
      expect(at('choosing', 3, { own })).toEqual(at('choosing', 3));
  });

  it('goes from one phase to the next without a jump', () => {
    for (const calm of [false, true]) {
      const [end, start] = [at('clash', 3, { calm }), at('choosing', 0, { calm })];
      expect(farthest(handOf(end), handOf(start))).toBeLessThan(1);
      expect(end.camera.zoom).toBeCloseTo(start.camera.zoom);
      expect(end.camera.y).toBeCloseTo(start.camera.y);
      const [last, reveal] = [
        at('choosing', LENGTHS.choosing, { calm }),
        at('reveal', 0, { calm }),
      ];
      expect(farthest(handOf(last), handOf(reveal))).toBeLessThan(12);
    }
  });

  it('moves smoothly from the leap to the crash', () => {
    const step = 1 / 120;
    for (let t = 1.05; t < 3 - step; t += step) {
      expect(farthest(handOf(at('clash', t)), handOf(at('clash', t + step)))).toBeLessThan(45);
    }
  });

  it('is still and dark in the calm version, never bright or shaking', () => {
    for (const phase of PHASES) {
      for (let t = 0; t <= LENGTHS[phase]; t += 0.05) {
        const { camera, cut } = at(phase, t, { calm: true });
        expect(camera.shake).toEqual([0, 0]);
        expect(['calm', 'choosing', 'reveal']).toContain(cut);
      }
    }
  });

  it('has its own picture for the choice of each player, and ends on the road', () => {
    const poseOf = (own: Power, enemy: Power): readonly [Pose, Pose] =>
      at('reveal', 0.9, { own, enemy }).champions.poses;
    for (const power of POWERS) {
      expect(
        farthest(numbersIn(poseOf(power, WISDOM)[0]), numbersIn(CHOSEN[powerId(power)])),
      ).toBeCloseTo(0);
      expect(
        farthest(numbersIn(poseOf(WISDOM, power)[1]), numbersIn(CHOSEN[powerId(power)])),
      ).toBeCloseTo(0);
    }
    expect(at('reveal', 1.5).shown).toBe(0);
  });
});
