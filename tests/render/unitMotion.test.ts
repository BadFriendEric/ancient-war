import { describe, expect, it } from 'vitest';
import { STRIKE } from '../../src/render/drawings/poses';
import { type Motion, movementOf, recordMotion } from '../../src/render/unitMotion';

const unit = { id: 1, type: 'melee', health: 10, progress: 100, ticksUntilAttack: 0 } as const;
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
