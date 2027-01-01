// Where the gifts go on the four basic units. `wearing.ts` draws them.
import type { Limb } from '../draw';
import type { Build } from '../drawFigure';
import type { Look } from '../levels';
import type { LevelledUnit, Moving } from '../levelUnits';
import { between, type Point } from './brush';
import type { Places } from './wearing';

/** What a gift has to know about whoever wears it. */
export interface Wearer {
  type: LevelledUnit;
  level: Look;
  /** In seconds. Every movement lasts one or two of them. */
  time: number;
  pose: Moving;
  b: Build;
  lean: number;
  local: (x: number, y: number) => Point;
  near: Limb;
  far: Limb;
  legs: readonly Limb[];
}

/** Where the weapons hit. Fists are weapons too. */
function tips({ type, level, pose, b, near: { end: near }, far: { end: far } }: Wearer): Point[] {
  if (type === 'antiArmor') return [between(near, far, (b.arm * ([1.45, 1.75, 1.95] as const)[level - 1 as 0 | 1 | 2] + 34) / Math.max(1, Math.hypot(far[0] - near[0], far[1] - near[1])))];
  if (type !== 'melee') return [near, far];
  const long = level === 1 ? 36 : 50;
  return ([[near, pose.nearTurn], [far, pose.farTurn]] as const).map(([[x, y], turn]) => [x + Math.cos(turn) * long, y + Math.sin(turn) * long]);
}

export function placesOn(one: Wearer): Places {
  const { local, b, level, time, lean, legs } = one;
  return {
    time, lean, tips: tips(one), size: level === 3 ? 1.25 : 1,
    waist: local(0, -b.torso * 0.3), round: b.shoulders * 0.92 + (level === 3 ? 44 : 28),
    back: local(-b.shoulders * 0.3, -b.torso * 0.72), feet: legs.map(({ end }) => end),
  };
}
