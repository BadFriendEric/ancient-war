/* global document, Path2D, DOMMatrix */
// Painting tools that all four styles share. Shapes know how far they reach, so that soft shading stays cheap.

export const TAU = Math.PI * 2;
const rgbOf = (color) => { if (typeof color !== 'string') return color; const n = parseInt(color.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const mix = (a, b, t) => { const [p, q] = [rgbOf(a), rgbOf(b)]; return p.map((v, i) => v + (q[i] - v) * t); };
export const css = (color, alpha = 1) => `rgba(${rgbOf(color).map(Math.round).join()},${alpha})`;
/** The same "random" number from 0 to 1 every time. */
export const luck = (i) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1;
export const between = ([ax, ay], [bx, by], k) => [ax + (bx - ax) * k, ay + (by - ay) * k];

const boxOf = (points, pad = 0) => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const p of points) {
    if (p[0] < x0) x0 = p[0];
    if (p[0] > x1) x1 = p[0];
    if (p[1] < y0) y0 = p[1];
    if (p[1] > y1) y1 = p[1];
  }
  return [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
};

/** Points along a smooth line. */
export function curve(points, steps = 8) {
  const n = points.length;
  const at = (i) => points[Math.max(0, Math.min(n - 1, i))];
  const out = [];
  for (let i = 0; i < n - 1; i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const made = new Array(a.length);
      for (let d = 0; d < a.length; d++) made[d] = 0.5 * (2 * a[d] + (b[d] - p[d]) * t + (2 * p[d] - 5 * a[d] + 4 * b[d] - q[d]) * t * t + (3 * a[d] - p[d] - 3 * b[d] + q[d]) * t * t * t);
      out.push(made);
    }
  }
  out.push(at(n - 1));
  return out;
}

/** A closed shape. Smooth through each point, except where a third number makes it a corner. */
export function form(points) {
  const path = new Path2D();
  const n = points.length;
  const at = (i) => points[(i + n) % n];
  path.moveTo(at(0)[0], at(0)[1]);
  for (let i = 0; i < n; i++) {
    const [p, a, b, q] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const out = a[2] ? [b[0] - a[0], b[1] - a[1]] : [b[0] - p[0], b[1] - p[1]];
    const into = b[2] ? [b[0] - a[0], b[1] - a[1]] : [q[0] - a[0], q[1] - a[1]];
    path.bezierCurveTo(a[0] + out[0] / 6, a[1] + out[1] / 6, b[0] - into[0] / 6, b[1] - into[1] / 6, b[0], b[1]);
  }
  path.closePath();
  return { path, box: boxOf(points, 8) };
}

export function oval(x, y, rx, ry = rx, turn = 0) {
  const path = new Path2D();
  path.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), turn, 0, TAU);
  const r = Math.max(rx, ry);
  return { path, box: [x - r, y - r, x + r, y + r] };
}

/** A strip along a line, with a width at each point. */
export function ribbon(points, widths, steps = 8) {
  const spine = curve(points.map(([x, y], i) => [x, y, widths[i] ?? widths.at(-1)]), steps);
  const [left, right] = [[], []];
  spine.forEach(([x, y, w], i) => {
    const [a, b] = [spine[Math.max(0, i - 1)], spine[Math.min(spine.length - 1, i + 1)]];
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [(-(b[1] - a[1]) / far) * Math.max(0, w) * 0.5, ((b[0] - a[0]) / far) * Math.max(0, w) * 0.5];
    left.push([x + nx, y + ny]); right.push([x - nx, y - ny]);
  });
  const path = new Path2D();
  const all = left.concat(right.reverse());
  for (const [x, y] of all) path.lineTo(x, y);
  path.closePath();
  return { path, box: boxOf(all, 1) };
}

/** A part of a limb from a to b. Rows are [share of the way, width on one side, width on the other]. */
export function muscle(a, b, rows) {
  const far = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [ux, uy] = [(b[0] - a[0]) / far, (b[1] - a[1]) / far];
  const at = (t, off) => [a[0] + ux * far * t - uy * off, a[1] + uy * far * t + ux * off];
  return form([...rows.map(([t, w]) => at(t, w)), ...[...rows].reverse().map(([t, , w]) => at(t, -w))]);
}

export function inside(g, shape, paint) { g.save(); g.clip(shape.path); paint(); g.restore(); }

/** A linear gradient over colours that are evenly spread. */
export function blendOf(g, [x0, y0, x1, y1], colors) {
  const made = g.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((c, i) => made.addColorStop(i / (colors.length - 1), typeof c === 'string' && c.startsWith('rgba') ? c : css(c)));
  return made;
}

/** Soft light or shadow along the inner edge, on the side that `dx, dy` points away from. The shape must be the clip. */
export function inner(g, { path, box }, dx, dy, blur, color) {
  const m = g.getTransform();
  const k = Math.hypot(m.a, m.b);
  const pad = blur * 2 + Math.abs(dx) + Math.abs(dy) + 4;
  const outside = new Path2D();
  outside.rect(box[0] - pad, box[1] - pad, box[2] - box[0] + pad * 2, box[3] - box[1] + pad * 2);
  outside.addPath(path);
  const away = 3000;
  g.save();
  g.shadowColor = color;
  g.shadowBlur = blur * k;
  // Shadows ignore every transform, so the light always comes from the same side of the screen.
  g.shadowOffsetX = away * m.a + dx * k;
  g.shadowOffsetY = away * m.b + dy * k;
  g.translate(-away, 0);
  g.fillStyle = '#000';
  g.fill(outside, 'evenodd');
  g.restore();
}

/** A hard crescent instead, as in cel shading. */
export function crescent(g, { path }, dx, dy, color) {
  const m = g.getTransform();
  const k = Math.hypot(m.a, m.b);
  const turn = -Math.atan2(m.b, m.a);
  const [x, y] = [dx * Math.cos(turn) - dy * Math.sin(turn), dx * Math.sin(turn) + dy * Math.cos(turn)];
  const outside = new Path2D();
  outside.rect(-900, -900, 1800, 1800);
  outside.addPath(path, new DOMMatrix([1, 0, 0, 1, x, y]));
  g.fillStyle = color;
  if (k > 0) g.fill(outside, 'evenodd');
}

/** A shadow that only falls on what has been painted already. */
export function cast(g, { path }, dx, dy, blur, color) {
  const m = g.getTransform();
  const k = Math.hypot(m.a, m.b);
  const away = 3000;
  g.save();
  g.globalCompositeOperation = 'source-atop';
  g.shadowColor = color;
  g.shadowBlur = blur * k;
  g.shadowOffsetX = away * m.a + dx * k;
  g.shadowOffsetY = away * m.b + dy * k;
  g.translate(-away, 0);
  g.fillStyle = '#000';
  g.fill(path);
  g.restore();
}

export function stroke(g, points, color, width, smooth = true) {
  g.beginPath();
  for (const [x, y] of smooth && points.length > 2 ? curve(points, 6) : points) g.lineTo(x, y);
  g.strokeStyle = typeof color === 'string' && color.startsWith('#') ? color : typeof color === 'string' ? color : css(color);
  g.lineWidth = width;
  g.stroke();
}

/** A stroke of a brush: thin, thick, and thin again. */
export const brushed = (g, points, color, width, taper = 0.5) => {
  const n = points.length - 1;
  g.fillStyle = typeof color === 'string' ? color : css(color);
  g.fill(ribbon(points, points.map((_, i) => width * Math.sin(Math.PI * Math.min(1, Math.max(0, (i + 0.12) / (n + 0.24)))) ** taper), 5).path);
};

export function halo(g, x, y, r, color, alpha = 1) {
  const made = g.createRadialGradient(x, y, 0, x, y, r);
  for (const [k, a] of [[0, 1], [0.25, 0.56], [0.55, 0.18], [1, 0]]) made.addColorStop(k, css(color, a * alpha));
  g.fillStyle = made;
  g.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Something that shines by itself, with light around it. */
export function shine(g, shape, color, glow, blur) {
  const m = g.getTransform();
  g.save();
  g.shadowColor = glow;
  g.shadowBlur = blur * Math.hypot(m.a, m.b);
  g.fillStyle = color;
  g.fill(shape.path);
  g.restore();
}

export function at(g, [x, y], turn, paint, sx = 1, sy = sx) {
  g.save(); g.translate(x, y); g.rotate(turn); g.scale(sx, sy); paint(); g.restore();
}

export function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

const sprites = new Map();
/** Parts that never bend are painted once, with as much detail as we like, and then only moved. */
export function sprite(g, key, [x0, y0, x1, y1], paint, sharp = 3) {
  let made = sprites.get(key);
  if (made === undefined) {
    made = canvas((x1 - x0) * sharp, (y1 - y0) * sharp);
    const s = made.getContext('2d');
    s.lineJoin = s.lineCap = 'round';
    s.scale(sharp, sharp); s.translate(-x0, -y0);
    paint(s);
    sprites.set(key, made);
  }
  g.drawImage(made, x0, y0, x1 - x0, y1 - y0);
}

const tiles = new Map();
/** Strokes of a dry brush, lighter and darker than the middle. For `soft-light` and `overlay`. */
export function bristles(g, { seed = 1, count = 900, long = 46, width = 3, spread = 0.35, alpha = 0.16 } = {}) {
  const key = [seed, count, long, width, spread, alpha].join();
  let made = tiles.get(key);
  if (made === undefined) {
    made = canvas(256, 256);
    const s = made.getContext('2d');
    s.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const [x, y, a] = [luck(i * 3 + seed) * 256, luck(i * 3 + 1 + seed) * 256, (luck(i * 3 + 2 + seed) - 0.5) * spread];
      const l = long * (0.4 + luck(i + seed * 7));
      s.strokeStyle = luck(i * 5 + seed) > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
      s.lineWidth = width * (0.3 + luck(i * 7 + seed));
      for (const ox of [0, -256]) for (const oy of [0, -256]) { s.beginPath(); s.moveTo(x + ox, y + oy); s.lineTo(x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l); s.stroke(); }
    }
    tiles.set(key, made);
  }
  return g.createPattern(made, 'repeat');
}

/** Lays a texture over the clip. It moves with `origin`, so that it sticks to cloth. */
export function textured(g, pattern, { origin = [0, 0], turn = 0, scale = 0.4, mode = 'soft-light', alpha = 1, box = [-400, -400, 400, 400] } = {}) {
  g.save();
  g.globalCompositeOperation = mode;
  g.globalAlpha *= alpha;
  pattern.setTransform(new DOMMatrix().translate(...origin).rotate((turn * 180) / Math.PI).scale(scale));
  g.fillStyle = pattern;
  g.fillRect(box[0], box[1], box[2] - box[0], box[3] - box[1]);
  g.restore();
}
