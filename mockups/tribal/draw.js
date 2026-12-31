/* global Path2D, DOMMatrix */
// Drawing tools shared by the three styles in mockups/tribal.html.

export const TAU = Math.PI * 2;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, low = 0, high = 1) => Math.min(high, Math.max(low, v));

const parsed = new Map();
function rgb(color) {
  if (Array.isArray(color)) return color;
  let value = parsed.get(color);
  if (!value) {
    const n = parseInt(color.slice(1), 16);
    value = [n >> 16, (n >> 8) & 255, n & 255];
    parsed.set(color, value);
  }
  return value;
}
export const mix = (a, b, t) => rgb(a).map((v, i) => lerp(v, rgb(b)[i], t));
export const css = (color, alpha = 1) => `rgba(${rgb(color).map(Math.round).join()},${alpha})`;

/** The same numbers every time, so that a picture does not flicker when it is redrawn. */
export function seeded(seed) {
  return (low = 0, high = 1) => {
    seed = (seed * 16807) % 2147483647;
    return lerp(low, high, seed / 2147483647);
  };
}

/** A smooth closed shape through these points. */
export function blob(points, tightness = 6) {
  const path = new Path2D();
  const n = points.length;
  path.moveTo(...points[0]);
  for (let i = 0; i < n; i++) {
    const [p, a, b, q] = [-1, 0, 1, 2].map((k) => points[(i + k + n) % n]);
    path.bezierCurveTo(a[0] + (b[0] - p[0]) / tightness, a[1] + (b[1] - p[1]) / tightness, b[0] - (q[0] - a[0]) / tightness, b[1] - (q[1] - a[1]) / tightness,...b);
  }
  path.closePath();
  return path;
}

export function poly(points) {
  const path = new Path2D();
  points.forEach((p) => path.lineTo(...p));
  path.closePath();
  return path;
}

export function line(points) {
  const path = new Path2D();
  points.forEach((p) => path.lineTo(...p));
  return path;
}

export function disc(x, y, rx, ry = rx, turn = 0) {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, turn, 0, TAU);
  return path;
}

/** A soft bend through three or more points, thicker or thinner along the way. */
export function tube(points, widths) {
  const spine = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p, a, b, q] = [-1, 0, 1, 2].map((k) => points[clamp(i + k, 0, points.length - 1)]);
    for (let k = 0; k < 6; k++) {
      const t = k / 6;
      const at = (d) =>
        0.5 *
        (2 * a[d] + (b[d] - p[d]) * t + (2 * p[d] - 5 * a[d] + 4 * b[d] - q[d]) * t * t + (3 * a[d] - p[d] - 3 * b[d] + q[d]) * t * t * t);
      spine.push([at(0), at(1), lerp(widths[i], widths[i + 1], t)]);
    }
  }
  spine.push([...points.at(-1), widths.at(-1)]);
  const left = [];
  const right = [];
  spine.forEach(([x, y, w], i) => {
    const [ax, ay] = spine[Math.max(0, i - 1)];
    const [bx, by] = spine[Math.min(spine.length - 1, i + 1)];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    const [nx, ny] = [(-(by - ay) / length) * w * 0.5, ((bx - ax) / length) * w * 0.5];
    left.push([x + nx, y + ny]);
    right.unshift([x - nx, y - ny]);
  });
  const path = new Path2D();
  left.forEach((p) => path.lineTo(...p));
  const [ex, ey, ew] = spine.at(-1);
  const end = Math.atan2(left.at(-1)[1] - ey, left.at(-1)[0] - ex);
  path.arc(ex, ey, ew / 2, end, end - Math.PI, true);
  right.forEach((p) => path.lineTo(...p));
  const [sx, sy, sw] = spine[0];
  const start = Math.atan2(right.at(-1)[1] - sy, right.at(-1)[0] - sx);
  path.arc(sx, sy, sw / 2, start, start - Math.PI, true);
  path.closePath();
  return path;
}

/** Where the elbow or knee goes, and where the hand or foot really ends up. */
export function reach([ax, ay], [tx, ty], upper, lower, side) {
  let [dx, dy] = [tx - ax, ty - ay];
  let d = Math.hypot(dx, dy) || 0.001;
  const longest = (upper + lower) * 0.985;
  if (d > longest) {
    [dx, dy] = [(dx / d) * longest, (dy / d) * longest];
    d = longest;
  }
  const along = clamp((upper * upper - lower * lower + d * d) / (2 * d), -upper, upper);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along)) * side;
  return {
    joint: [ax + (dx / d) * along - (dy / d) * out, ay + (dy / d) * along + (dx / d) * out],
    end: [ax + dx, ay + dy],
  };
}

/** Paints shapes in one style, under one light. */
export class Pen {
  /**
   * look: line, ink, shade, shadeShift, rim, rimShift, deepen, gradient
   * light: ambient, shadow, rim
   */
  constructor(g, look, light, small = false) {
    Object.assign(this, { g, look, light, small });
    g.lineJoin = g.lineCap = 'round';
    this.width = look.line * (small ? 1.55 : 1);
  }

  lit(color) {
    const { deepen, deepColor } = this.look;
    const base = deepen ? mix(color, deepColor, deepen) : rgb(color);
    return base.map((v, i) => Math.min(255, v * this.light.ambient[i]));
  }

  fill(path, color, { glow, ink, line = true, shade = 1, rim = 1, bright } = {}) {
    const { g, look, light } = this;
    const base = glow
      ? rgb(color)
      : bright
        ? rgb(color).map((v, i) => Math.min(255, v * light.ambient[i]))
        : this.lit(color);
    if (line && this.width) {
      g.lineWidth = this.width * 2 * (line === true ? 1 : line);
      g.strokeStyle = css(ink ?? (glow ? mix(color, '#200a08', 0.55) : (look.ink ?? mix(base, '#120a1c', 0.68))));
      g.stroke(path);
    }
    g.fillStyle = css(base);
    g.fill(path);
    if (glow) return;
    g.save();
    g.clip(path);
    if (look.gradient) {
      const wash = g.createLinearGradient(-60, -200, 50, 10);
      wash.addColorStop(0, css('#fff2d0', look.gradient * 0.75));
      wash.addColorStop(0.5, css('#ffffff', 0));
      wash.addColorStop(1, css(light.shadow, look.gradient * 1.5));
      g.fillStyle = wash;
      g.fill(path);
    }
    const crescent = ([dx, dy], fill) => {
      const outside = new Path2D();
      outside.rect(-3000, -3000, 6000, 6000);
      outside.addPath(path, new DOMMatrix([1, 0, 0, 1, dx, dy]));
      g.fillStyle = fill;
      g.fill(outside, 'evenodd');
    };
    if (shade && look.shade) crescent(look.shadeShift, css(light.shadow, look.shade * shade));
    if (rim && look.rim && !(this.small && look.rim < 0.5)) {
      const color2 = look.selfRim ? mix(rgb(color), light.rim, 0.35) : light.rim;
      crescent(look.rimShift, css(color2, look.rim * rim * light.rimPower));
    }
    g.restore();
  }

  stroke(path, color, width, { glow, bright, alpha = 1 } = {}) {
    const { g } = this;
    g.lineWidth = width * (this.small ? 1.35 : 1);
    g.strokeStyle = css(glow ? color : bright ? rgb(color).map((v, i) => v * this.light.ambient[i]) : this.lit(color), alpha);
    g.stroke(path);
  }

  at(x, y, turn, paint, sx = 1, sy = sx) {
    this.g.save();
    this.g.translate(x, y);
    this.g.rotate(turn);
    this.g.scale(sx, sy);
    paint();
    this.g.restore();
  }

  /** A cartoon flame that never quite repeats. Hot colours first. */
  flame(x, y, width, height, time, [hot, warm, deep], lean = 0) {
    const tongue = (w, h, seed) => {
      const s = (k) => Math.sin(time * (7 + k * 1.7) + seed + k * 2.1);
      return blob([[x - w * 0.36, y + h * 0.04], [x - w * 0.52, y - h * 0.24], [x - w * (0.36 + 0.1 * s(1)) + lean * 0.4, y - h * (0.62 + 0.08 * s(2))], [x - w * 0.12 + lean * 0.4, y - h * 0.5], [x + w * 0.12 * s(3) + lean, y - h * (1 + 0.09 * s(4))], [x + w * 0.2 + lean * 0.4, y - h * 0.52], [x + w * (0.42 + 0.1 * s(5)) + lean * 0.5, y - h * (0.7 + 0.08 * s(6))], [x + w * 0.5, y - h * 0.22], [x + w * 0.32, y + h * 0.04]]);
    };
    this.fill(tongue(width, height, 0), deep, { glow: true, ink: mix(deep, '#200505', 0.6) });
    this.fill(tongue(width * 0.72, height * 0.72, 2), warm, { glow: true, line: false });
    if (width > 9)
      this.fill(tongue(width * 0.4, height * 0.42, 4), hot, { glow: true, line: false });
  }
}
