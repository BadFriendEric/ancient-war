// Drawing tools for the characters.

export type Point = readonly [x: number, y: number];
type Rgb = readonly [number, number, number];
export type Color = string | Rgb;

const TAU = Math.PI * 2;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, low = 0, high = 1) => Math.min(high, Math.max(low, v));

function rgb(color: Color): Rgb {
  if (typeof color !== 'string') return color;
  const n = parseInt(color.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

export function mix(a: Color, b: Color, t: number): Rgb {
  const [r, g, blue] = rgb(a);
  const [r2, g2, blue2] = rgb(b);
  return [lerp(r, r2, t), lerp(g, g2, t), lerp(blue, blue2, t)];
}

export function css(color: Color, alpha = 1): string {
  return `rgba(${rgb(color).map(Math.round).join()},${alpha})`;
}

/** A smooth closed shape through these points. */
export function blob(points: readonly Point[], tightness = 6): Path2D {
  const path = new Path2D();
  const n = points.length;
  const at = (i: number) => points[(i + n) % n] as Point;
  path.moveTo(...at(0));
  for (let i = 0; i < n; i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    path.bezierCurveTo(
      a[0] + (b[0] - p[0]) / tightness,
      a[1] + (b[1] - p[1]) / tightness,
      b[0] - (q[0] - a[0]) / tightness,
      b[1] - (q[1] - a[1]) / tightness,
      ...b,
    );
  }
  path.closePath();
  return path;
}

export function line(points: readonly Point[]): Path2D {
  const path = new Path2D();
  for (const point of points) path.lineTo(...point);
  return path;
}

export function poly(points: readonly Point[]): Path2D {
  const path = line(points);
  path.closePath();
  return path;
}

export function disc(x: number, y: number, rx: number, ry = rx): Path2D {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, 0, 0, TAU);
  return path;
}

/** A soft bend through three points, thicker or thinner along the way, with round ends. */
export function tube(points: readonly Point[], widths: readonly number[]): Path2D {
  const last = points.length - 1;
  const at = (i: number) => points[clamp(i, 0, last)] as Point;
  const width = (i: number) => widths[clamp(i, 0, last)] ?? 0;
  const spine: (readonly [number, number, number])[] = [];
  for (let i = 0; i < last; i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const curve = (d: 0 | 1) =>
        0.5 *
        (2 * a[d] +
          (b[d] - p[d]) * t +
          (2 * p[d] - 5 * a[d] + 4 * b[d] - q[d]) * t * t +
          (3 * a[d] - p[d] - 3 * b[d] + q[d]) * t * t * t);
      spine.push([curve(0), curve(1), lerp(width(i), width(i + 1), t)]);
    }
  }
  spine.push([...at(last), width(last)]);

  const left: Point[] = [];
  const right: Point[] = [];
  const angles = spine.map(([x, y, w], i) => {
    const [ax, ay] = spine[Math.max(0, i - 1)] ?? [x, y];
    const [bx, by] = spine[Math.min(spine.length - 1, i + 1)] ?? [x, y];
    const angle = Math.atan2(by - ay, bx - ax);
    const [nx, ny] = [-Math.sin(angle) * w * 0.5, Math.cos(angle) * w * 0.5];
    left.push([x + nx, y + ny]);
    right.unshift([x - nx, y - ny]);
    return angle;
  });
  const path = line(left);
  const end = (angles.at(-1) ?? 0) + Math.PI / 2;
  path.arc(...at(last), width(last) / 2, end, end - Math.PI, true);
  for (const point of right) path.lineTo(...point);
  const start = (angles[0] ?? 0) - Math.PI / 2;
  path.arc(...at(0), width(0) / 2, start, start - Math.PI, true);
  path.closePath();
  return path;
}

export interface Limb {
  from: Point;
  joint: Point;
  end: Point;
}

/** Where the elbow or knee goes, and where the hand or foot really ends up. */
export function reach(from: Point, target: Point, length: number, side: number): Limb {
  const [ax, ay] = from;
  let [dx, dy] = [target[0] - ax, target[1] - ay];
  let distance = Math.hypot(dx, dy) || 0.001;
  const longest = length * 2 * 0.985;
  if (distance > longest) {
    [dx, dy] = [(dx / distance) * longest, (dy / distance) * longest];
    distance = longest;
  }
  const along = distance / 2;
  const out = Math.sqrt(Math.max(0, length * length - along * along)) * side;
  return {
    from,
    joint: [ax + dx / 2 - (dy / distance) * out, ay + dy / 2 + (dx / distance) * out],
    end: [ax + dx, ay + dy],
  };
}

interface Look {
  deepen: number;
  deepColor: string;
  shadow: string;
  shade: number;
  shadeShift: Point;
  light: string;
  rim: number;
  rimShift: Point;
}

/** No outlines. Every shape is one flat colour with a dark edge on one side and a lit one on the other. */
const CHARACTERS: Look = {
  deepen: 0.24,
  deepColor: '#171328',
  shadow: '#2c2f5e',
  shade: 0.5,
  shadeShift: [6, -6],
  light: '#fff7d6',
  rim: 0.7,
  rimShift: [-2.4, 1.8],
};

/** Calmer, so that the characters stand out from the land. */
export const LAND_LOOK: Look = { ...CHARACTERS, deepen: 0, shade: 0.3, shadeShift: [4, -4], rim: 0.35 };

interface Fill {
  /** Light of its own: no shading. */
  glow?: boolean;
  /** Keeps its full colour, but is still shaded. */
  bright?: boolean;
}

export class Pen {
  readonly #g: CanvasRenderingContext2D;
  readonly #look: Look;

  constructor(g: CanvasRenderingContext2D, look = CHARACTERS) {
    this.#g = g;
    this.#look = look;
    g.lineJoin = g.lineCap = 'round';
  }

  fill(path: Path2D, color: Color, { glow = false, bright = false }: Fill = {}): void {
    const g = this.#g;
    const look = this.#look;
    g.fillStyle = css(glow || bright ? color : mix(color, look.deepColor, look.deepen));
    g.fill(path);
    if (glow) return;
    g.save();
    g.clip(path);
    // What a shifted copy of the shape leaves uncovered is a crescent along one side.
    const crescent = ([dx, dy]: Point, fill: string) => {
      const outside = new Path2D();
      outside.rect(-3000, -3000, 6000, 6000);
      outside.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dy]));
      g.fillStyle = fill;
      g.fill(outside, 'evenodd');
    };
    crescent(look.shadeShift, css(look.shadow, look.shade));
    crescent(look.rimShift, css(mix(color, look.light, 0.35), look.rim));
    g.restore();
  }

  stroke(points: readonly Point[], color: Color, width: number): void {
    const g = this.#g;
    g.lineWidth = width;
    g.strokeStyle = css(color);
    g.stroke(line(points));
  }

  at([x, y]: Point, turn: number, paint: () => void, scale = 1): void {
    const g = this.#g;
    g.save();
    g.translate(x, y);
    g.rotate(turn);
    g.scale(scale, scale);
    paint();
    g.restore();
  }

  /** A cartoon flame. Its colours go from hot to deep, and it leans by `lean`. */
  flame(
    [x, y]: Point,
    width: number,
    height: number,
    time: number,
    [hot, warm, deep]: readonly [string, string, string],
    lean: number,
  ): void {
    const tongue = (size: number, seed: number) => {
      const [w, h] = [width * size, height * size];
      // Whole turns per second, so that a movement of whole seconds repeats without a jump.
      const s = (k: number) => Math.sin(time * TAU * (1 + (k % 3)) + seed + k * 2.1);
      return blob([
        [x - w * 0.36, y + h * 0.04],
        [x - w * 0.52, y - h * 0.24],
        [x - w * (0.36 + 0.1 * s(1)) + lean * 0.4, y - h * (0.62 + 0.08 * s(2))],
        [x - w * 0.12 + lean * 0.4, y - h * 0.5],
        [x + w * 0.12 * s(3) + lean, y - h * (1 + 0.09 * s(4))],
        [x + w * 0.2 + lean * 0.4, y - h * 0.52],
        [x + w * (0.42 + 0.1 * s(5)) + lean * 0.5, y - h * (0.7 + 0.08 * s(6))],
        [x + w * 0.5, y - h * 0.22],
        [x + w * 0.32, y + h * 0.04],
      ]);
    };
    this.fill(tongue(1, 0), deep, { glow: true });
    this.fill(tongue(0.72, 2), warm, { glow: true });
    this.fill(tongue(0.4, 4), hot, { glow: true });
  }
}
