// Marks on the land and symbols for the building menu, the same in every style. Like all signs, yours are smooth and
// the enemy's jagged, so that nobody has to rely on colour. In game pixels, around the middle.
import type { ElementType } from '../../sim';
import { blob, type Color, css, disc, line, mix, Pen, type Point, poly, tube } from './draw';
import { PALETTES } from './drawFigure';

type G = CanvasRenderingContext2D;
/** From light to dark. */
type Paints = readonly [light: string, main: string, deep: string];

const EDGE = '#14161c';
const BONE = '#fbf0d8';
const both = (paint: (side: -1 | 1) => void): void => { paint(-1); paint(1); };
const GOLD: Paints = ['#fff3c4', '#f0c04a', '#a86a14'];

/** Gold while it isn't about one element. */
function paintsOf(element: ElementType | null): Paints {
  if (element === null) return GOLD;
  const { main, soft, glow } = PALETTES[element];
  if (element === 'air') return ['#ffffff', '#d9f7ee', '#67a5a5'];
  return [glow[0], element === 'fire' ? glow[2] : soft, main];
}

/** A dark edge, then the shape in one colour. */
function cut(g: G, path: Path2D, color: Color, edge = 3): void {
  g.lineJoin = g.lineCap = 'round';
  g.lineWidth = edge;
  g.strokeStyle = EDGE;
  g.stroke(path);
  g.fillStyle = css(color);
  g.fill(path);
}

function fill(g: G, path: Path2D, color: Color, alpha = 1): void {
  g.fillStyle = css(color, alpha);
  g.fill(path);
}

/** One of many along the edge of the road, which runs from left to right. The road is below it. */
export function drawReachMark(g: G, player: 0 | 1, element: ElementType | null): void {
  const [light, main, deep] = paintsOf(element);
  if (player === 0) {
    // A river stone with a lit top.
    cut(g, blob([[-6.5, 0.5], [-3.5, -4], [2.5, -4.4], [6.6, -0.6], [4, 3.8], [-3.6, 4]]), deep);
    fill(g, blob([[-5.6, -0.4], [-3, -3.8], [2.4, -4], [5.6, -0.8], [2.6, 1.6], [-3, 1.8]]), main);
    fill(g, disc(-1, -2, 2.8, 1.1), light);
    return;
  }
  // A fang that points at the road.
  cut(g, poly([[-6, -6], [6, -6], [1.2, 8]]), deep);
  fill(g, poly([[-6, -6], [2.4, -6], [1.2, 8]]), main);
  fill(g, poly([[-4.6, -5.4], [-1.6, -5.4], [-0.6, 1]]), light);
}

/** Half of how far the mark at an end reaches across the road. */
const ACROSS = 41;

/** Painted across the road, which runs from left to right, where the reach ends. */
export function drawReachEnd(g: G, player: 0 | 1, element: ElementType | null): void {
  const [light, main, deep] = paintsOf(element);
  const count = player === 0 ? 24 : 8;
  const points = Array.from({ length: count + 1 }, (_, i): Point => {
    const y = -ACROSS + (2 * ACROSS * i) / count;
    return [player === 0 ? Math.sin((i / count) * Math.PI * 4) * 3.4 : i % 2 === 0 ? -4.5 : 4.5, y];
  });
  g.lineCap = 'round';
  g.lineJoin = player === 0 ? 'round' : 'miter';
  for (const [width, color, alpha] of [[9, EDGE, 0.55], [5.5, main, 1], [1.8, light, 0.9]] as const) {
    g.lineWidth = width;
    g.strokeStyle = css(color, alpha);
    g.stroke(line(points));
  }
  // A larger stone or fang closes each side.
  both((side) => {
    const y = side * (ACROSS + 3);
    if (player === 0) {
      cut(g, disc(0, y, 8, 7), deep);
      fill(g, disc(-0.6, y - 1.2, 6.8, 5.4), main);
      fill(g, disc(-2, y - 3, 3, 1.5), light);
    } else {
      cut(g, poly([[-8, y + side * 6], [8, y + side * 6], [0, y - side * 12]]), deep);
      fill(g, poly([[-8, y + side * 6], [2, y + side * 6], [0, y - side * 12]]), main);
    }
  });
}

/** The corners of a frame around a plot whose building would be helped. Claws that hold it. */
export function drawNeighbour(g: G, element: ElementType | null): void {
  const [light, main] = paintsOf(element);
  const glow = g.createRadialGradient(0, 0, 20, 0, 0, 74);
  glow.addColorStop(0, css(main, 0.34));
  glow.addColorStop(1, css(main, 0));
  g.fillStyle = glow;
  g.fillRect(-74, -74, 148, 148);
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const at = (x: number, y: number): Point => [x * sx, y * sy];
      const claw = tube([at(18, 65), at(42, 65), at(57, 56), at(60, 42), at(56, 24)], [1, 7, 10, 7, 1]);
      cut(g, claw, main, 5);
      fill(g, tube([at(26, 66), at(43, 65), at(56, 57)], [0.5, 2.6, 2]), light);
    }
  }
}

/** One of a row that runs to the neighbour, to the right. */
export function drawNeighbourLink(g: G, element: ElementType | null): void {
  const [light, main] = paintsOf(element);
  cut(g, poly([[-8, -12], [0, -12], [9, 0], [0, 12], [-8, 12], [0, 0]]), main, 4);
  fill(g, poly([[-5, -10.6], [-0.8, -10.6], [6, -1.2], [2.6, -1.2]]), light);
}

/** About 52 tall. Each has an outline of its own. */
export function drawTabIcon(g: G, tab: 'units' | 'special' | 'defence' | 'village'): void {
  const pen = new Pen(g);
  const shape = (path: Path2D, color: Color) => { cut(g, path, color, 5); };
  if (tab === 'units') {
    // The mask of a beast, with horns.
    both((side) => {
      shape(tube([[side * 9, -8], [side * 20, -14], [side * 23, -27]], [11, 8, 1]), '#d9b483');
      shape(poly([[side * 12, -4], [side * 27, -5], [side * 15, 6]]), '#8a5638');
    });
    const face = blob([[-15, -9], [0, -14], [15, -9], [15, 4], [8, 13], [6, 23], [0, 26], [-6, 23], [-8, 13], [-15, 4]], 7);
    shape(face, BONE);
    g.save();
    g.clip(face);
    fill(g, poly([[4, -20], [30, -20], [30, 30], [3, 30], [7, 8]]), '#b98c62', 0.5);
    // War paint down the nose.
    fill(g, poly([[-3.4, -16], [3.4, -16], [1.6, 9], [-1.6, 9]]), '#e4482a');
    g.restore();
    both((side) => {
      fill(g, poly([[side * 3.6, 3], [side * 12.4, -3.6], [side * 11, 4.4], [side * 6, 6.4]]), EDGE);
      fill(g, disc(side * 8.3, 1.8, 2.3, 2), '#ffb02c');
      fill(g, disc(side * 2.6, 17, 1.3, 2.2), EDGE);
    });
    return;
  }
  if (tab === 'special') {
    // A claw mark of four elements.
    for (const [i, color] of (['#ff8a3a', '#62d4ff', '#b4e84e', '#d6fff5'] as const).entries()) {
      const x = -20 + i * 13;
      shape(tube([[x + 9, -22 + Math.abs(i - 1.5) * 4], [x + 2, 2], [x - 7, 24 - Math.abs(i - 1.5) * 3]], [2, 9, 1]), color);
    }
    return;
  }
  if (tab === 'defence') {
    // A hide shield with a rim of fangs.
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      const at = (r: number, turn: number): Point => [Math.cos(angle + turn) * r, Math.sin(angle + turn) * r];
      shape(poly([at(18, -0.24), at(27, 0), at(18, 0.24)]), BONE);
    }
    shape(disc(0, 0, 20), '#6b3d26');
    fill(g, disc(-0.8, 0.8, 16.5), '#a5693f');
    // Painted in quarters, like the four elements around the boss.
    fill(g, poly([[0, 0], [-16, 2], [-12, -11], [-2, -16]]), '#e0b070', 0.9);
    fill(g, poly([[0, 0], [16, -2], [12, 11], [2, 16]]), '#7b452b', 0.9);
    pen.stroke([[-15, 6], [15, -6]], EDGE, 2.4);
    pen.stroke([[-6, -15], [6, 15]], EDGE, 2.4);
    shape(disc(0, 0, 7), '#f0c04a');
    fill(g, disc(-1.6, -2, 3, 2.4), '#fff3c4');
    return;
  }
  // A tent of hides with its poles, and someone at home.
  both((side) => {
    pen.stroke([[side * -7, -27], [side * 5, -8]], EDGE, 7);
    pen.stroke([[side * -7, -27], [side * 5, -8]], '#d9b483', 3);
  });
  const tent = blob([[0, -18], [7, -8], [16, 9], [27, 23], [0, 26], [-27, 23], [-16, 9], [-7, -8]], 9);
  shape(tent, '#e0b070');
  g.save();
  g.clip(tent);
  fill(g, poly([[2, -22], [30, -22], [34, 30], [14, 30]]), '#8f5a34', 0.75);
  for (const y of [-5, 5]) pen.stroke(Array.from({ length: 9 }, (_, i): Point => [-24 + i * 6, y + (i % 2) * 5]), '#b5341f', 3);
  g.restore();
  shape(blob([[0, 2], [6, 12], [9, 25], [-9, 25], [-6, 12]], 9), mix('#ff5410', '#ffb02c', 0.55));
  fill(g, blob([[0, 10], [3, 17], [4, 25], [-4, 25], [-3, 17]], 9), '#fff0b0');
}
