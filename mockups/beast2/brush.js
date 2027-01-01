/* global Path2D, DOMMatrix */
// Drawing tools for the second version of Beast Cloaks. Still flat shapes without outlines, but with a soft turn from
// light to shadow, details that stay inside their shape, fur, and light from the fire.
import { blob, css, disc, line, mix, Pen, poly, tube } from '../../src/render/drawings/draw.ts';

export { blob, css, disc, line, mix, poly, tube };
export const TAU = Math.PI * 2;
export const GLOW = ['#fff0b0', '#ffb02c', '#ff5410'];
export const DARK = '#0b0713';
export const wave = (time, k = 0) => Math.sin(time * Math.PI + k);
export const cycle = (time, k = 0) => (((time + k) % 1) + 1) % 1;
/** The same "random" numbers every time. */
export const luck = (i) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;

/** Points along a smooth line, closed or open. */
export function curve(points, steps = 6, closed = false) {
  const n = points.length;
  const at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const one = (d) =>
        0.5 *
        (2 * a[d] +
          (b[d] - p[d]) * t +
          (2 * p[d] - 5 * a[d] + 4 * b[d] - q[d]) * t * t +
          (3 * a[d] - p[d] - 3 * b[d] + q[d]) * t * t * t);
      out.push([one(0), one(1)]);
    }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
}

/** A smooth closed shape whose edge is made of tufts. They are swept by `sweep`, and go around clockwise. */
export function furry(points, long, sweep = [0, 0.5], steps = 3) {
  const edge = curve(points, steps, true);
  const n = edge.length;
  const path = new Path2D();
  path.moveTo(...edge[0]);
  for (let i = 0; i < n; i++) {
    const [a, b] = [edge[i], edge[(i + 1) % n]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const far = Math.hypot(dx, dy) || 1;
    const size = long * (0.65 + 0.6 * luck(i));
    const tip = [
      (a[0] + b[0]) / 2 + (dy / far + sweep[0]) * size,
      (a[1] + b[1]) / 2 + (-dx / far + sweep[1]) * size,
    ];
    path.quadraticCurveTo(
      a[0] + (tip[0] - a[0]) * 0.4 + dy * 0.12,
      a[1] + (tip[1] - a[1]) * 0.4 - dx * 0.12,
      ...tip,
    );
    path.quadraticCurveTo(b[0] + (tip[0] - b[0]) * 0.25, b[1] + (tip[1] - b[1]) * 0.25, ...b);
  }
  path.closePath();
  return path;
}

export class Brush {
  constructor(g, { shadow = '#2a1c48', light = '#fff3cf', shade = 0.42, rim = 0.7 } = {}) {
    this.g = g;
    this.look = { shadow, light, shade, rim };
    this.pen = new Pen(g);
    g.lineJoin = g.lineCap = 'round';
  }

  /** A gradient from one colour to another between two points. */
  blend([x0, y0, x1, y1], ...colors) {
    const made = this.g.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((c, i) => made.addColorStop(i / (colors.length - 1), css(c)));
    return made;
  }

  /**
   * `to` and `axis` turn the colour into another one along the way. `inside` paints details that can't leave the shape.
   * `size` makes the edges of light and shadow wider or thinner.
   */
  fill(path, color, { to, axis, glow = false, inside, shade, rim, size = 1, warm } = {}) {
    const { g, look } = this;
    g.fillStyle = to ? this.blend(axis, color, to) : css(color);
    g.fill(path);
    if (glow && !inside) return;
    g.save();
    g.clip(path);
    inside?.();
    if (!glow) {
      const crescent = (dx, dy, fill) => {
        const outside = new Path2D();
        outside.rect(-3000, -3000, 6000, 6000);
        outside.addPath(path, new DOMMatrix([1, 0, 0, 1, dx * size, dy * size]));
        g.fillStyle = fill;
        g.fill(outside, 'evenodd');
      };
      const k = shade ?? look.shade;
      // Two steps, so that round things look round.
      crescent(12, -9, css(look.shadow, k * 0.55));
      crescent(6, -5, css(look.shadow, k * 0.8));
      if (warm) crescent(warm[0], warm[1], css(GLOW[1], 0.75));
      crescent(-2.2, 2, css(mix(color, look.light, 0.5), rim ?? look.rim));
    }
    g.restore();
  }

  stroke(points, color, width, alpha = 1) {
    const { g } = this;
    g.lineWidth = width;
    g.strokeStyle = css(color, alpha);
    g.stroke(line(points));
  }

  at(place, turn, paint, scale = 1) {
    this.pen.at(place, turn, paint, scale);
  }

  /** Light in the air around something that burns. */
  halo(x, y, r, alpha = 0.4, color = '#ff9a2a') {
    const { g } = this;
    const made = g.createRadialGradient(x, y, 0, x, y, r);
    made.addColorStop(0, css(color, alpha));
    made.addColorStop(0.5, css(color, alpha * 0.35));
    made.addColorStop(1, css(color, 0));
    g.fillStyle = made;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  /** A fire of tongues that rise and curl, with sparks. Repeats every second. */
  fire(x, y, w, h, time, lean = 0, { sparks = 3, light = 0.4 } = {}) {
    if (light) this.halo(x + lean * 0.4, y - h * 0.4, h * 0.95, light);
    const tongue = (dx, size, k, color, tall = 1) => {
      const beat = time * TAU + k;
      const high = h * size * tall * (1 + 0.1 * Math.sin(beat * 2));
      const half = w * size * 0.5;
      const bend = (q) =>
        dx * (1 - q * 0.4) + lean * q * q * size + Math.sin(beat - q * 4.2) * w * 0.13 * q;
      const spine = [0, 0.2, 0.45, 0.72, 1].map((q) => [x + bend(q), y - high * q]);
      const wide = [0.72, 1.06, 0.84, 0.4, 0].map((k2) => Math.max(0.6, half * 2 * k2));
      this.g.fillStyle = color;
      this.g.fill(tube(spine, wide));
    };
    tongue(-w * 0.3, 0.6, 2, GLOW[2], 0.95);
    tongue(w * 0.3, 0.56, 4.2, GLOW[2], 0.86);
    tongue(0, 1, 0, GLOW[2]);
    tongue(-w * 0.2, 0.36, 2.4, GLOW[1], 1.05);
    tongue(w * 0.03, 0.68, 0.5, GLOW[1]);
    tongue(0, 0.38, 1, GLOW[0]);
    for (let i = 0; i < sparks; i++) {
      const up = cycle(time, i / sparks);
      const r = w * 0.07 * (1 - up);
      const side = (luck(i) - 0.5) * w * 0.9;
      this.fill(disc(x + side + lean * up * 1.3, y - h * (0.65 + up * 0.75), r, r * 1.4), GLOW[1], {
        glow: true,
      });
    }
  }

  /** A tooth or claw that bends. */
  fang(x, y, w, long, bend = -0.35, color = '#fbf0d8', dark = '#c79d6c') {
    const path = new Path2D();
    path.moveTo(x - w, y);
    path.quadraticCurveTo(x - w * 0.9, y + long * 0.6, x + bend * w * 2, y + long);
    path.quadraticCurveTo(x + w * 1.1, y + long * 0.5, x + w, y);
    path.closePath();
    this.fill(path, dark, { to: color, axis: [0, y, 0, y + long * 0.8], shade: 0.3, size: 0.35 });
  }

  /** Eyes that glow in the dark of a hood: [x, y, width], where a width below 0 turns it around. */
  eyes(list, tall, size = 1) {
    for (const [x, y, w] of list) {
      this.halo(x, y, 20 * size, 0.55, '#ff6a18');
      this.at([x, y], Math.sign(w) * 0.32, () => {
        [
          [1, GLOW[2]],
          [0.7, GLOW[1]],
          [0.36, GLOW[0]],
        ].forEach(([k, color]) => {
          const [a, b] = [w * k * size, tall * k * size];
          this.fill(
            poly([
              [-a, -b * 0.55],
              [a, b * 0.1],
              [a * 0.5, b * 0.8],
              [-a * 0.75, b * 0.6],
            ]),
            color,
            { glow: true },
          );
        });
      });
    }
  }
}
