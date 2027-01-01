// One simple sign for each power, so that you know it again on its card, in the row with your
// powers and when it works. Stand-ins, drawn around the middle and about 40 wide.
import type { ElementType, PowerId } from '../../sim';
import { blob, disc, line, poly } from './draw';
import { drawIcon } from './icons';
import { at, NIGHT, TAU } from './pieces';
import { glowOf } from './powerPictures';

type Canvas = CanvasRenderingContext2D;
const BONE = '#fff1d6';

export function drawPowerSymbol(g: Canvas, power: PowerId, element: ElementType | null): void {
  const [, warm] = glowOf(element);
  const fill = (path: Path2D, color = BONE) => {
    g.fillStyle = color;
    g.fill(path);
  };
  const stroke = (path: Path2D, width: number, color = BONE) => {
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = color;
    g.stroke(path);
  };
  switch (power) {
    case 'twinBirth':
      // Two of the same.
      for (const [x, color] of [[-8, warm], [8, BONE]] as const) {
        const body = blob([[x, -17], [x + 9, -8], [x + 10, 15], [x - 10, 15], [x - 9, -8]], 6);
        stroke(body, 5, NIGHT);
        fill(body, color);
        fill(disc(x, -3, 5.5, 6), NIGHT);
        for (const side of [-1, 1]) fill(disc(x + side * 2.4, -3, 1.5), color);
      }
      return;
    case 'unbowed':
      fill(poly([[0, -19], [16, -13], [14, 5], [0, 19], [-14, 5], [-16, -13]]));
      stroke(line([[-7, 3], [0, -6], [7, 3]]), 5, NIGHT);
      return;
    case 'trueNature':
      for (let i = 0; i < 8; i++) {
        const turn = (i / 8) * TAU;
        const ray = (r: number, by: number) => [Math.cos(turn + by) * r, Math.sin(turn + by) * r] as const;
        fill(poly([ray(13, -0.22), ray(21, 0), ray(13, 0.22)]));
      }
      if (element !== null) at(g, 0, 0, 0.85, () => { drawIcon(g, element); });
      return;
    case 'eruption':
      for (const [x, y, size] of [[-13, 9, 0.55], [13, 9, 0.55], [0, 0, 1]] as const) {
        fill(blob([[x, y - 19 * size], [x + 10 * size, y], [x + 7 * size, y + 14 * size], [x - 7 * size, y + 14 * size], [x - 10 * size, y]], 6), size === 1 ? BONE : warm);
      }
      fill(disc(0, 7, 3.6, 5.5), NIGHT);
      return;
    case 'sacredSprings':
      fill(blob([[0, -20], [9, -4], [13, 7], [0, 18], [-13, 7], [-9, -4]], 7));
      stroke(line([[0, -1], [0, 11]]), 4.5, NIGHT);
      stroke(line([[-6, 5], [6, 5]]), 4.5, NIGHT);
      return;
    case 'stampede':
      for (const side of [-1, 1]) fill(blob([[side * 6, -7], [side * 16, -8], [side * 19, -19], [side * 21, -4], [side * 9, 2]], 6), warm);
      fill(blob([[-9, -9], [9, -9], [8, 6], [5, 17], [-5, 17], [-8, 6]], 7));
      for (const side of [-1, 1]) {
        stroke(line([[side * 6, -2], [side * 2.5, 1]]), 3, NIGHT);
        fill(disc(side * 2.5, 12, 1.6, 2.2), NIGHT);
      }
      return;
    case 'skysWrath':
      fill(poly([[5, -20], [-12, 3], [-2, 3], [-6, 20], [13, -5], [2, -5]]));
      return;
    case 'earlyWisdom':
      fill(blob([[-19, 5], [0, -8], [19, 5], [0, 17]], 5));
      fill(disc(0, 5, 6.5), NIGHT);
      fill(disc(0, 5, 2.4), warm);
      for (const x of [-12, 0, 12]) stroke(line([[x * 0.9, -12 + Math.abs(x) * 0.25], [x * 1.15, -19 + Math.abs(x) * 0.25]]), 3.6, warm);
      return;
    case 'sixthSoul':
      for (let i = 0; i < 5; i++) {
        const turn = (i / 5) * TAU - TAU / 4;
        fill(disc(Math.cos(turn) * 15, Math.sin(turn) * 15, 4.4), warm);
      }
      stroke(line([[0, -6], [0, 6]]), 5);
      stroke(line([[-6, 0], [6, 0]]), 5);
      return;
    case 'reforge':
      for (const turn of [0, Math.PI]) {
        g.save();
        g.rotate(turn);
        const arc = new Path2D();
        arc.arc(0, 0, 13, Math.PI * 1.08, Math.PI * 1.78);
        stroke(arc, 5.5, turn === 0 ? BONE : warm);
        fill(poly([[6, -5], [18, -6], [15, -17]]), turn === 0 ? BONE : warm);
        g.restore();
      }
  }
}

/** The sign on a dark plate, with a rim in its colours. */
export function drawPowerToken(g: Canvas, power: PowerId, element: ElementType | null, x: number, y: number, r: number): void {
  g.fillStyle = NIGHT;
  g.fill(disc(x, y, r));
  g.strokeStyle = glowOf(element)[1];
  g.lineWidth = 4;
  g.stroke(disc(x, y, r));
  at(g, x, y, r / 29, () => { drawPowerSymbol(g, power, element); });
}
