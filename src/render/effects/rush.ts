import type { ElementType } from '../../sim';
import type { Point } from '../map';
import { isCalm } from './calm';
import type { Pieces } from './Pieces';

/** Elements rush upwards out of something large, with rings on the ground below it. */
export function rush(
  pieces: Pieces,
  elements: readonly ElementType[],
  from: Point,
  ground: Point,
): void {
  const pick = (i: number) => elements[i % elements.length] ?? 'fire';
  for (const [i, size] of [1.5, 1.1].entries()) {
    pieces.add({
      picture: `${pick(i)}-ring`,
      ...ground,
      life: 700,
      delay: i * 140,
      from: 0.2,
      to: size,
      flat: 0.36,
      alpha: 0.85,
      fadesAfter: 0.35,
      ground: true,
    });
  }
  const count = isCalm() ? 6 : 26;
  for (let i = 0; i < count; i++) {
    const angle = -Math.PI * (0.1 + 0.8 * Math.random());
    const speed = 90 + Math.random() * 170;
    pieces.add({
      picture: `${pick(i)}-${i % 3 === 0 ? 'streak' : 'shard'}`,
      ...from,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: 260,
      life: 500 + Math.random() * 500,
      delay: Math.random() * 160,
      from: 1.5,
      to: 0.5,
      aims: true,
    });
  }
}
