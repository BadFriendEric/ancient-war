// Icons for the elements and Favor. Each has its own shape, so that nobody has to rely on colour.
// 28 tall, drawn around the middle.
import type { ElementType } from '../../sim';
import { blob, disc, Pen, poly, tube } from './draw';
import { PALETTES } from './drawFigure';

const EDGE = '#14161c';

/** The signs of the chosen style, if it has its own. They are on banners, baskets and cards too. */
let own: ((g: CanvasRenderingContext2D, element: ElementType) => void) | null = null;
export function useIcons(icons: typeof own): void {
  own = icons;
}

export function drawIcon(g: CanvasRenderingContext2D, icon: ElementType | 'favor'): void {
  if (own !== null && icon !== 'favor') {
    own(g, icon);
    return;
  }
  const pen = new Pen(g);
  /** A dark edge, then the shape with a lighter middle. */
  const shape = (path: Path2D, color: string) => {
    g.lineWidth = 4;
    g.strokeStyle = EDGE;
    g.stroke(path);
    pen.fill(path, color, { glow: true });
  };
  if (icon === 'favor') {
    const star = (r: number) => poly([[0, -r], [r * 0.32, -r * 0.32], [r, 0], [r * 0.32, r * 0.32], [0, r], [-r * 0.32, r * 0.32], [-r, 0], [-r * 0.32, -r * 0.32]]);
    shape(star(14), '#a877f2');
    pen.fill(star(7), '#f0e2ff', { glow: true });
    return;
  }
  const { main, soft, glow } = PALETTES[icon];
  if (icon === 'fire') {
    shape(blob([[-6, 12], [-10, 3], [-7, -4], [-4, -1], [0, -14], [6, -5], [8, -7], [10, 4], [6, 12]], 7), glow[2]);
    pen.fill(blob([[-4, 11], [-5, 4], [0, -4], [5, 4], [4, 11]], 7), glow[1], { glow: true });
    pen.fill(disc(0, 8, 2.4, 3.2), glow[0], { glow: true });
  } else if (icon === 'water') {
    shape(blob([[0, -14], [6, -3], [10, 5], [0, 13], [-10, 5], [-6, -3]], 7), main);
    pen.fill(blob([[-1, -6], [2, 0], [4, 5], [-1, 8], [-6, 5], [-4, 0]], 7), glow[1], { glow: true });
    pen.fill(disc(-3.4, 3, 1.8, 2.6), glow[0], { glow: true });
  } else if (icon === 'earth') {
    shape(poly([[-7, -12], [6, -13], [13, -3], [9, 10], [-8, 11], [-13, -1]]), main);
    pen.fill(poly([[-7, -12], [6, -13], [1, -4], [-13, -1]]), soft, { glow: true });
    pen.stroke([[-4, 6], [1, 1], [5, 6]], '#f4ffc8', 2.6);
  } else {
    const gust = tube([[-13, 5], [-2, 7], [9, 3], [8, -9], [-3, -9], [-4, -1], [3, -2]], [2, 6, 7, 7, 6, 5, 3]);
    shape(gust, '#d9f7ee');
    pen.stroke([[-9, 12], [2, 13], [9, 10]], EDGE, 6);
    pen.stroke([[-9, 12], [2, 13], [9, 10]], glow[2], 3);
  }
}
