// The brush of Inked Beasts. It paints every animal twice: first a thick dark outline around the whole of it, and then the
// drawing itself, with a thinner line around every part.
import { blob, Brush, type Color, DARK, disc, type Glow, type Point, tube } from '../fine/brush';

export type G = CanvasRenderingContext2D;
type Fill = NonNullable<Parameters<Brush['fill']>[2]>;

export const INK = '#33182c';
const EMBER_INK = '#8c2413';
/** How thick the line around an animal is, around each of its parts, and around what burns. */
export const LINES = { outer: 11, part: 5.5, ember: 6 };

export class InkBrush extends Brush {
  /** Whether it paints the thick outline now. Light, details and fire have none. */
  outer = false;

  override fill(path: Path2D, color: Color, options: Fill = {}): void {
    const { g } = this;
    if (options.glow === true) {
      if (!this.outer) super.fill(path, color, options);
      return;
    }
    g.lineWidth = this.outer ? LINES.outer : LINES.part;
    g.strokeStyle = INK;
    g.stroke(path);
    if (!this.outer) super.fill(path, color, options);
  }

  /** What burns has a line of a dark ember. */
  ember(path: Path2D, color: Color): void {
    if (this.outer) return;
    const { g } = this;
    g.lineWidth = LINES.ember;
    g.strokeStyle = EMBER_INK;
    g.stroke(path);
    super.fill(path, color, { glow: true });
  }

  override halo(x: number, y: number, r: number, alpha: number, color: Color): void {
    if (!this.outer) super.halo(x, y, r, alpha, color);
  }

  override stroke(points: readonly Point[], color: Color, width: number, alpha = 1): void {
    if (!this.outer) super.stroke(points, color, width, alpha);
  }
}

/** Paints an animal: its outline first, and then everything else on top. */
export function inked(brush: InkBrush, paint: () => void): void {
  brush.outer = true;
  paint();
  brush.outer = false;
  paint();
}

// ---------- What several animals share ----------

/** A point with a third and fourth number has a large tuft there, which leans that way. */
export type Tuft = readonly [x: number, y: number] | readonly [x: number, y: number, dx: number, dy: number];

/** A soft closed shape with a few large tufts. */
export function tufted(points: readonly Tuft[]): Path2D {
  return blob(points.flatMap((point, i): Point[] => {
    const [x, y, dx, dy] = point;
    if (dx === undefined || dy === undefined) return [[x, y]];
    const [nx, ny] = points[(i + 1) % points.length] ?? point;
    return [[x, y], [x + dx, y + dy], [x * 0.45 + nx * 0.55, y * 0.45 + ny * 0.55]];
  }), 6.4);
}

/** Paint on a skull: a few bold lines that are thin at both ends. */
export type Mark = readonly [points: readonly Point[], width: number, color: string];
export function marks(brush: InkBrush, list: readonly Mark[], lit: Glow | null = null): void {
  for (const [points, w, color] of list) {
    const widths = (k: number) => points.map((_, i) => w * k * (i === 0 || i === points.length - 1 ? 0.4 : 1));
    brush.light(tube(points, widths(1)), lit === null ? color : lit[2]);
    if (lit !== null) brush.light(tube(points, widths(0.5)), lit[1]);
  }
}

/** The empty eye of a skull, or one with light in it. */
export function socket(brush: InkBrush, [x, y]: Point, r: number, lit: Glow | null = null): void {
  brush.light(disc(x + 1, y - 1, r * 1.24, r * 1.18), '#cfa474');
  brush.light(disc(x, y, r, r * 0.94), DARK);
  if (lit === null) {
    brush.light(disc(x - r * 0.33, y - r * 0.33, r * 0.2), '#6a587c');
    return;
  }
  brush.halo(x, y, r * 1.7, 0.6, lit[1]);
  brush.light(disc(x, y, r * 0.52), lit[1]);
  brush.light(disc(x - r * 0.13, y - r * 0.15, r * 0.2), '#ffffff');
}

/** A tooth that hangs from the upper jaw of a skull. */
export function jawTooth(brush: InkBrush, [x, y]: Point, w: number, long: number): void {
  brush.fill(blob([[x - w, y - 4], [x + w, y - 4], [x + w * 0.7, y + long * 0.6], [x - w * 0.3, y + long], [x - w * 0.8, y + long * 0.6]], 5.5), '#fdf3dc', { size: 0.35 });
}

/** Lifts the front of an upper jaw while it opens. */
export const opened = (gape: number, over: number) => (list: readonly Point[]): Point[] => list.map(([x, y]) => [x, y - (gape * Math.max(0, x)) / over]);

/** Round lights that squint when it is angry. */
export function eye(brush: InkBrush, { glow, halo }: { glow: Glow; halo: string }, [x, y]: Point, r: number, angry: number, turn: number): void {
  brush.halo(x, y, r * 2.3, 0.5, halo);
  brush.at([x, y], turn * (0.4 + angry), () => {
    const t = r * (1.1 - angry * 0.35);
    brush.light(disc(0, 0, r, t), glow[2]);
    brush.light(disc(0, 0, r * 0.74, t * 0.74), glow[1]);
    brush.light(disc(r * 0.18, -t * 0.2, r * 0.35, t * 0.36), '#ffffff');
  });
}
