import { describe, expect, it } from 'vitest';
import { STRIKE } from '../../src/render/drawings/poses';
import { type Motion, movementOf, recordMotion, slideOf } from '../../src/render/unitMotion';

const unit = {
  id: 1,
  type: 'melee',
  level: 1,
  health: 10,
  progress: 100,
  ticksUntilAttack: 0,
  attacks: 0,
  burning: null,
} as const;
const STRIDE = 1000;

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

  it('rests once the fight is over', () => {
    expect(movementOf(fight([20, ...Array.from({ length: 50 }, () => 0)]), 0, STRIDE)).toBeNull();
  });
});
