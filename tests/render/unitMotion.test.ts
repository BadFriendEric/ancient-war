import { describe, expect, it } from 'vitest';
import { STRIKE } from '../../src/render/drawings/poses';
import {
  attackTicks,
  type Motion,
  movementOf as anyMovementOf,
  recordMotion,
  slideOf,
  swayOf,
} from '../../src/render/unitMotion';
import { createEffects, UNIT_TYPES } from '../../src/sim';

const unit = {
  id: 1,
  type: 'melee',
  level: 1,
  infusion: null,
  health: 10,
  progress: 100,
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
} as const;
const STRIDE = 1000;

/** For a melee unit that attacks once a second. */
const movementOf = (motion: Motion, alpha: number, stride: number) =>
  anyMovementOf(motion, alpha, stride, { type: 'melee', attackInterval: 20 });

/** Plays one tick for each countdown to the next attack, standing still. */
function fight(countdowns: number[]): Motion {
  let motion = recordMotion(unit, undefined);
  for (const ticksUntilAttack of countdowns) {
    motion = recordMotion({ ...unit, ticksUntilAttack }, motion);
  }
  return motion;
}

describe('unit movement', () => {
  it('walks while its position changes', () => {
    const motion = recordMotion({ ...unit, progress: 300 }, recordMotion(unit, undefined));
    expect(movementOf(motion, 0.5, STRIDE)).toEqual({ action: 'walk', phase: 0.2 });
  });

  it('slides from where it stood when it is driven back, without walking', () => {
    let motion = recordMotion({ ...unit, progress: 40 }, recordMotion(unit, undefined));
    const drawn = (alpha: number) => {
      const { previous, current } = motion;
      return previous + (current - previous) * alpha + slideOf(motion, alpha).ahead;
    };
    expect(drawn(0)).toBe(100);
    expect(movementOf(motion, 0.5, STRIDE)).toBeNull();
    let last = 100;
    for (let tick = 0; tick < 20; tick++) {
      expect(drawn(1)).toBeLessThanOrEqual(last);
      last = drawn(1);
      motion = recordMotion({ ...unit, progress: 40 }, motion);
    }
    expect(last).toBe(40);
    expect(motion.shove).toBeNull();
  });

  it('stands still when it has nobody to fight', () => {
    expect(movementOf(fight([0, 0]), 0, STRIDE)).toBeNull();
  });

  it('lands the blow on the tick of the attack', () => {
    expect(movementOf(fight([20]), 0, STRIDE)).toEqual({ action: 'attack', phase: STRIKE });
  });

  it('draws back before the next blow, without a jump', () => {
    const countdown = Array.from({ length: 20 }, (_, i) => 20 - i);
    const phases = countdown.map(
      (_, i) => movementOf(fight(countdown.slice(0, i + 1)), 0, STRIDE)?.phase ?? null,
    );
    const drawingBack = phases.filter((phase) => phase !== null && phase < STRIKE);
    expect(drawingBack.length).toBeGreaterThan(5);
    expect(movementOf(fight(countdown), 1, STRIDE)?.phase).toBe(STRIKE);
  });

  it('always fits one attack in before the next', () => {
    for (const type of [...UNIT_TYPES, 'champion'] as const) {
      for (const interval of [1, 10, 20, 60, 200]) {
        expect(attackTicks(type, interval)).toBeLessThanOrEqual(interval);
        expect(attackTicks(type, interval)).toBeGreaterThan(0);
      }
    }
    // Heavy units take their time when they have it.
    expect(attackTicks('antiArmor', 60)).toBeGreaterThan(attackTicks('melee', 60));
  });

  it('moves through slow attacks without a jump, and strikes when they land', () => {
    const slow = { type: 'antiArmor', attackInterval: 60 } as const;
    const countdown = [...Array.from({ length: 60 }, (_, i) => 60 - i), 60];
    const phases = countdown.map(
      (_, i) => anyMovementOf(fight(countdown.slice(0, i + 1)), 0, STRIDE, slow)?.phase ?? 0,
    );
    expect(phases[0]).toBe(STRIKE);
    expect(phases.at(-1)).toBe(STRIKE);
    // Coils up for most of a second first.
    const coiling = phases.slice(1, -1).filter((phase) => phase > 0 && phase < STRIKE);
    expect(coiling.length).toBeGreaterThan(15);
    phases.slice(1).forEach((phase, i) => {
      const step = phase - (phases[i] ?? 0);
      // From the end of one attack to its rest is the only step back.
      if (step > 0) expect(step).toBeLessThan(0.06);
    });
  });

  it('rests once the fight is over', () => {
    expect(movementOf(fight([20, ...Array.from({ length: 50 }, () => 0)]), 0, STRIDE)).toBeNull();
  });

  it('sways only a little, repeats without a jump, and never moves an attack', () => {
    for (const action of ['idle', 'walk', 'attack'] as const) {
      const { stretch, tilt } = swayOf(action, 0);
      expect(swayOf(action, 1).stretch).toBeCloseTo(stretch);
      expect(swayOf(action, 1).tilt).toBeCloseTo(tilt);
      for (let phase = 0; phase < 1; phase += 0.05) {
        expect(Math.abs(swayOf(action, phase).stretch - 1)).toBeLessThan(0.03);
        expect(Math.abs(swayOf(action, phase).tilt)).toBeLessThan(2);
      }
    }
    expect(swayOf('attack', 0.3)).toEqual({ stretch: 1, tilt: 0 });
  });
});
