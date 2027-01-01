// Buds, blossoms and fruit of the Spirit Tree. Each stands around 0,0 and is about 60 wide.
import type { ElementType } from '../../../sim';
import type { Bud } from '../../treePlan';
import { blob, BONE, Brush, CLOTHS, type Color, curve, DARK, disc, mix, type Point, poly, TAU, wave } from './brush';
import { STONE } from './parts';

type G = CanvasRenderingContext2D;
const EDGE = '#14161c';
const GOLD = '#f0c04a';

/** A shape with a dark edge, like the symbols on the screen. */
function cut(g: G, path: Path2D, color: string, edge: number): void {
  g.lineJoin = g.lineCap = 'round';
  g.lineWidth = edge;
  g.strokeStyle = EDGE;
  g.stroke(path);
  g.fillStyle = color;
  g.fill(path);
}

interface Petal { colors: readonly [string, string, string]; path: (long: number, wide: number) => Path2D }
/** Each element has petals of its own shape: flames, drops, leaves and feathers. */
const PETALS: Record<ElementType, Petal> = {
  fire: { colors: ['#ffe08a', '#ff8a30', '#cf3a1e'], path: (l, w) => blob([[0, 0], [l * 0.35, -w], [l * 0.7, -w * 0.5], [l, w * 0.15], [l * 0.72, w * 0.5], [l * 0.3, w * 0.9]], 7) },
  water: { colors: ['#d9f8ff', '#55b4f2', '#1f62b8'], path: (l, w) => blob([[0, 0], [l * 0.4, -w * 0.8], [l * 0.82, -w], [l, 0], [l * 0.82, w], [l * 0.4, w * 0.8]], 6) },
  earth: { colors: ['#e6f59a', '#9cc94a', '#4f7a35'], path: (l, w) => poly([[0, 0], [l * 0.3, -w * 0.95], [l * 0.74, -w * 0.8], [l, 0], [l * 0.74, w * 0.8], [l * 0.3, w * 0.95]]) },
  air: { colors: ['#ffffff', '#d6f6ec', '#7cc2bd'], path: (l, w) => blob([[0, 0], [l * 0.4, -w * 0.72], [l * 0.9, -w * 0.5], [l * 1.1, w * 0.1], [l * 0.78, w * 0.5], [l * 0.3, w * 0.62]], 7) },
};

/** A blade of bone for the army, and a hut for the village. */
export function drawTwigSign(g: G, twig: Bud['twig'], size = 1): void {
  g.save();
  g.scale(size, size);
  if (twig === 'army') {
    // Leaning, with a guard and a grip, so that it doesn't look like an arrow up.
    g.rotate(0.7);
    cut(g, poly([[-1.8, 5], [1.8, 5], [1.8, 11], [-1.8, 11]]), '#c98a55', 4);
    cut(g, blob([[-3, 4], [-3.6, -5], [1.4, -13], [3.4, -4], [3, 4]], 9), BONE, 4);
    cut(g, poly([[-6.4, 3], [6.4, 3], [6.4, 6], [-6.4, 6]]), GOLD, 3.4);
  } else {
    cut(g, poly([[0, -9], [9.5, 0], [7, 1], [7, 8], [-7, 8], [-7, 1], [-9.5, 0]]), BONE, 4);
    g.fillStyle = EDGE;
    g.fill(poly([[-2.4, 8], [-2.4, 2], [2.4, 2], [2.4, 8]]));
  }
  g.restore();
}

/** `open` runs from 0, closed, to 1. With `signed`, a closed one shows what it is for. Great ones have a golden band. */
export function drawBud(g: G, { element, twig, great }: Bud, open: number, signed: boolean): void {
  const brush = new Brush(g);
  const { colors: [light, main, dark], path } = PETALS[element];
  const spread = open * open * (3 - 2 * open);
  const rows = great ? [[9, 31, 9.5, 0], [7, 23, 8, 0.4]] as const : [[7, 27, 9.5, 0]] as const;
  const leaf = (at: Point, turn: number, long: number, wide: number, color: Color) => {
    brush.at(at, turn, () => {
      brush.light(blob([[-4, 0], [long * 0.3, -wide - 2], [long + 3, 0], [long * 0.3, wide + 2]], 7), EDGE);
      brush.fill(blob([[-3, 0], [long * 0.3, -wide], [long, 0], [long * 0.3, wide]], 7), color, { to: '#3a5334', axis: [long, 0, 0, 0], size: 0.25 });
    });
  };
  brush.at([0, (1 - spread) * 15], 0, () => {
    // Green leaves that hold it, folded back once it is open.
    for (const side of [-1, 1, 0]) leaf([0, 2], -Math.PI / 2 + side * (0.75 + spread * 1.5), 21 - spread * 5, 6, '#6f8f4a');
    if (spread > 0.04) for (const [count, long, wide, turn] of rows) {
      const petal = (i: number, grow: number, color: Color, to?: Color) => {
        const k = (i / count) * 2 - 1 + 1 / count;
        brush.at([0, 0], -Math.PI / 2 + k * (0.42 + spread * (Math.PI - 0.42)) + turn * spread, () => {
          const shape = path(long * (1.14 - spread * 0.1) + grow, wide + grow * 0.6);
          if (to === undefined) brush.light(shape, color);
          else brush.fill(shape, color, { to, axis: [long, 0, 0, 0], size: 0.3 });
        });
      };
      // From the sides to the middle, so that it looks folded.
      const order = Array.from({ length: count }, (_, i) => i).sort((a, b) => Math.abs(b - (count - 1) / 2) - Math.abs(a - (count - 1) / 2));
      for (const i of order) petal(i, 3.4, EDGE);
      for (const i of order) petal(i, 0, i % 2 ? main : mix(main, light, 0.35), dark);
    }
    // Closed, its petals lie over each other and meet in a point. They fade once the open ones show.
    if (spread < 0.3) brush.faint(1 - spread / 0.3, () => {
      const k = great ? 1.14 : 1;
      const p = (list: readonly Point[]) => list.map(([x, y]): Point => [x * k, y * k]);
      brush.light(blob(p([[0, -43], [9, -28], [18, -12], [14, 4], [0, 9], [-14, 4], [-18, -12], [-9, -28]]), 7), EDGE);
      brush.fill(blob(p([[0, -38], [7, -26], [14.6, -11], [11, 2], [0, 6], [-11, 2], [-14.6, -11], [-7, -26]]), 7), main, {
        to: dark, axis: [0, -38 * k, 0, 6], size: 0.4,
        inside: () => {
          brush.light(blob(p([[0, -40], [-3, -24], [-7, -8], [-4, 8], [-20, 8], [-20, -20]]), 7), mix(main, light, 0.45));
          brush.light(blob(p([[2, -36], [7, -20], [5, -4], [0, 4], [-4, -6], [-3, -22]]), 7), light);
          brush.stroke(curve(p([[1, -38], [9, -20], [6, 6]])), dark, 2.2, 0.8);
        },
      });
    });
    if (spread < 0.5) for (const side of [-1, 1]) leaf([0, 7], -Math.PI / 2 + side * (0.62 + spread * 2), 19.5, 4.6, '#7f9f50');
    if (great && spread < 0.5) { const band = curve([[-14, -1], [0, 5], [14, -1]]); brush.stroke(band, EDGE, 8); brush.stroke(band, GOLD, 4.6); }
  });
  const sign = (y: number, r: number, size: number) => {
    brush.at([0, y], 0, () => {
      brush.light(disc(0, 0, r + 2.5), EDGE);
      brush.light(disc(0, 0, r), great ? '#8a5a1c' : dark);
      if (great) { g.strokeStyle = GOLD; g.lineWidth = 2.6; g.stroke(disc(0, 0, r)); }
      drawTwigSign(g, twig, size);
    });
  };
  if (spread > 0.45) brush.faint((spread - 0.45) / 0.55, () => { sign(0, 12, 0.95); });
  else if (signed) sign(25, 11, 0.8);
}

/** One petal that flies away, pointing to the right. */
export function drawPetal(g: G, element: ElementType): void {
  const { glow: [hot, warm] } = CLOTHS[element];
  new Brush(g).light(PETALS[element].path(11, 3.6), warm, hot, [0, 0, 11, 0]);
}
/** A soft light in the air, 70 in radius. */
export function drawBudHalo(g: G, element: ElementType): void {
  const brush = new Brush(g);
  const { glow: [hot], halo } = CLOTHS[element];
  brush.halo(0, 0, 70, 0.75, halo);
  brush.halo(0, 0, 38, 0.45, hot);
}
/** The light of a seed on its way up, and the sparks around a bud. */
export function drawBudSpark(g: G, element: ElementType): void {
  const brush = new Brush(g);
  const { glow: [hot, warm], halo } = CLOTHS[element];
  brush.halo(0, 0, 15, 0.7, halo);
  brush.light(disc(0, 0, 6.5), warm);
  brush.light(disc(0, 0, 3.6), hot);
}

// ---------- Fruit ----------

/** An unripe fruit is a dull green, whatever it becomes. */
const unripe = (color: string, ripe: number): Color => mix('#8d9a5a', color, ripe);
const SKINS: Record<FruitElement, (brush: Brush, ripe: number, time: number) => void> = {
  /** A drum: hide on top, and lashings with embers between them. */
  fire(brush, ripe, time) {
    const beat = ripe >= 1 ? Math.max(0, Math.sin(time * TAU)) ** 6 : 0;
    brush.light(blob([[-25, -14], [-27, 6], [-14, 25], [14, 25], [27, 6], [25, -14]], 7), EDGE);
    brush.fill(blob([[-21.5, -14], [-23.5, 6], [-12, 21.5], [12, 21.5], [23.5, 6], [21.5, -14]], 7), unripe('#d8431f', ripe), {
      to: unripe('#7c1f22', ripe), axis: [0, -14, 0, 22], size: 0.5,
      inside: () => { if (ripe > 0.5) brush.halo(0, 14, 24, (ripe - 0.5) * 1.5, '#ffb02c'); brush.stroke([[-24, -8], [-14, 14], [-5, -8], [5, 14], [14, -8], [24, 12]], mix('#5f6b3c', '#ffcf6e', ripe), 3.4); },
    });
    brush.light(disc(0, -14 + beat, 24.5, 9.6), EDGE);
    brush.fill(disc(0, -14 + beat, 21.5, 7), unripe('#f4dcae', ripe), { size: 0.3 });
    brush.light(disc(0, -14 + beat, 9, 3), mix('#7a854c', '#e4482a', ripe));
  },
  /** Stones that have grown together like a wall. */
  earth(brush, ripe) {
    brush.light(blob([[-26, 2], [-22, -17], [0, -24], [22, -17], [26, 2], [19, 20], [0, 26], [-19, 20]], 7), EDGE);
    brush.fill(blob([[-22.5, 2], [-19, -15], [0, -20.5], [19, -15], [22.5, 2], [16, 17.5], [0, 22.5], [-16, 17.5]], 7), unripe(STONE.light, ripe), {
      to: unripe(STONE.dark, ripe), axis: [-8, -20, 8, 22], size: 0.5,
      inside: () => {
        for (const line of [[[-30, -6], [30, -7]], [[-30, 8], [30, 7]], [[-7, -24], [-6, -6]], [[12, -7], [11, 8]], [[-13, -6], [-13, 8]], [[1, 8], [0, 26]]] as Point[][]) brush.stroke(line, mix('#5f6b3c', '#3b3d47', ripe), 3.4);
        if (ripe > 0.6) for (const line of [[[-13, -5], [-13, 7]], [[12, -6], [11, 7]], [[1, 9], [0, 20]]] as Point[][]) brush.stroke(line, '#b4e84e', 1.8, (ripe - 0.6) * 2.5);
        brush.light(blob([[-24, -12], [-12, -26], [12, -26], [24, -12], [12, -14], [4, -9], [-5, -14], [-13, -9]], 7), unripe('#9cc94a', ripe));
      },
    });
  },
  /** A drop with a wave that rolls inside. */
  water(brush, ripe, time) {
    const drop = (k: number) => blob([[0, -28 * k], [12 * k, -10 * k], [22 * k, 7 * k], [14 * k, 23 * k], [0, 27 * k], [-14 * k, 23 * k], [-22 * k, 7 * k], [-12 * k, -10 * k]], 6);
    brush.light(drop(1.06), EDGE);
    brush.fill(drop(0.9), unripe('#8fdcff', ripe), {
      to: unripe('#2b78cc', ripe), axis: [0, -24, 0, 24], size: 0.5,
      inside: () => {
        const level = 20 - ripe * 20;
        const roll = (shift: number, y: number) => blob([[-34, 40], [-34, level + y], ...Array.from({ length: 9 }, (_, i): Point => [-28 + i * 7, level + y + Math.sin(i * 1.1 + time * Math.PI + shift) * 3.4]), [34, level + y], [34, 40]], 6);
        brush.light(roll(0, 0), unripe('#1f62b8', ripe));
        brush.light(roll(2, 7), unripe('#14408c', ripe));
        brush.stroke(curve([[-9, level + 9], [-4, level + 1], [5, level], [8, level + 7], [2, level + 9]]), unripe('#e8feff', ripe), 3.2);
        brush.light(disc(-8, -6, 3, 6), '#e8feff');
      },
    });
  },
};
/** Air has no fruit. */
export type FruitElement = Exclude<ElementType, 'air'>;
/** Hangs from a stalk, with its middle on 0,0 once it is ripe. `ripe` runs from 0 to 1. Repeats every two seconds. */
export function drawFruit(g: G, element: FruitElement, ripe: number, time: number): void {
  const brush = new Brush(g);
  const size = 0.42 + 0.58 * ripe ** 0.7;
  brush.at([0, -44], wave(time) * (ripe >= 1 ? 0.09 : 0.03), () => {
    const stalk: Point[] = [[0, 0], [1, 16 + (1 - size) * 10]];
    brush.stroke(stalk, '#4b3038', 6);
    brush.stroke(stalk, '#9a6f52', 3);
    brush.at([0, 16 + 28 * size], 0, () => {
      SKINS[element](brush, ripe, time);
      for (const side of [-1, 1]) brush.at([0, element === 'water' ? -27 : -23], side * 0.6 - Math.PI / 2, () => { brush.light(blob([[0, 0], [8, -6], [18, 0], [8, 6]], 7), DARK); brush.light(blob([[1, 0], [8, -4], [15, 0], [8, 4]], 7), '#8fb84e'); });
    }, size);
  });
}
