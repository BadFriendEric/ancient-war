import type { Movement } from '../bake';

// Pictures of a unit as if it were made of water, for the copies that a Mirror Pool sends out. Works for every art
// set, because it only changes the pictures: `extent` is how far one reaches up from and below its feet.

const LIGHT = 'rgba(190, 240, 255, 0.9)';
const WATER = [
  [0, 'rgba(140, 222, 255, 0.82)'],
  [0.5, 'rgba(46, 142, 240, 0.82)'],
  [1, 'rgba(14, 62, 168, 0.86)'],
] as const;

export function watery(
  movements: readonly Movement[],
  { up, down }: { up: number; down: number },
): Movement[] {
  return movements.map((movement) => ({
    ...movement,
    paint: (g, phase) => {
      movement.paint(g, phase);
      g.save();
      // Only where the unit already is.
      g.globalCompositeOperation = 'source-atop';
      const blue = g.createLinearGradient(0, -up, 0, down);
      for (const [at, color] of WATER) blue.addColorStop(at, color);
      g.fillStyle = blue;
      g.fillRect(-up * 4, -up * 2, up * 8, up * 4);
      // Ripples run down over it, two rows in each round.
      const gap = up / 6;
      g.lineWidth = gap / 6;
      g.strokeStyle = LIGHT;
      for (let row = -1; row < 9; row++) {
        const y = -up + (row + ((phase * 2) % 1)) * gap;
        g.beginPath();
        for (let x = -up * 2; x <= up * 2; x += gap / 3) {
          g.lineTo(x, y + Math.sin((x / gap) * 2 + row * 2.1) * gap * 0.16);
        }
        g.globalAlpha = row % 2 === 0 ? 0.55 : 0.25;
        g.stroke();
      }
      g.restore();
    },
  }));
}
