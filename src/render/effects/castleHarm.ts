/** Below each of these shares of its health, a castle looks worse. The last one is its end. */
const STAGES = [0.75, 0.5, 0.25, 0] as const;
export const FALLEN = STAGES.length;

/** How badly a castle is damaged: 0 is unhurt, and `FALLEN` means that it is gone. */
export function harmOf(share: number): number {
  return STAGES.filter((stage) => share <= stage).length;
}

/** What the picture does while a castle falls, at a moment in real milliseconds. */
export interface LastBlow {
  /** How fast everything else moves, compared with normal. */
  speed: number;
  /** How close the picture has come, from 0 to 1. */
  close: number;
  /** How far the castle has collapsed, from 0 to 1. */
  fallen: number;
  /** Then the result appears. */
  isOver: boolean;
}

/** It trembles first, then it falls, and the picture stays on it for a moment. */
const LAST = { near: 350, falls: 450, down: 1_750, back: 2_050, over: 2_400, slow: 0.3 };
/** Without coming closer or slowing down. */
const CALM = { falls: 150, down: 1_050, over: 1_500 };

const share = (age: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (age - from) / (to - from)));
const smooth = (t: number) => t * t * (3 - 2 * t);

export function lastBlowAt(age: number, calm: boolean): LastBlow {
  if (calm) {
    const { falls, down, over } = CALM;
    return { speed: 1, close: 0, fallen: share(age, falls, down), isOver: age >= over };
  }
  const { near, falls, down, back, over, slow } = LAST;
  return {
    speed: age < over ? slow : 1,
    close: smooth(share(age, 0, near)) * (1 - smooth(share(age, back, over))),
    fallen: share(age, falls, down),
    isOver: age >= over,
  };
}
