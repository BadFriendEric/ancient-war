// Two ways to paint the same shapes: "Sunpainted" and "Moonlit ink". A character only names its materials and shapes,
// so the same model can be seen in both.
import { at, between, blendOf, bristles, brushed, cast, crescent, css, curve, halo, inner, inside, luck, mix, oval, textured } from './paint.js';

export const M = {
  SKIN: { hi: '#a8654c', base: '#5f3033', low: '#351a28', deep: '#160814' },
  HIDE: { hi: '#ff8a48', base: '#cf4425', low: '#7f2029', deep: '#300b1e' },
  LINING: { hi: '#9c3a34', base: '#5f1d2a', low: '#381223', deep: '#170616' },
  FUR: { hi: '#ffd27a', base: '#ec8c2e', low: '#9c4420', deep: '#3f1420' },
  PELT: { hi: '#ffd07c', base: '#eb9032', low: '#a04a22', deep: '#3a1420' },
  WING: { hi: '#f0623c', base: '#9c2a34', low: '#551730', deep: '#1c071c' },
  LEAF: { hi: '#cfe67c', base: '#6fa83f', low: '#31633a', deep: '#122a2a' },
  BONE: { hi: '#fff6dd', base: '#ecd5a8', low: '#b98f63', deep: '#5a3527', pale: true },
  LEATHER: { hi: '#c98a55', base: '#8f5433', low: '#5d3022', deep: '#2a1218' },
  ROPE: { hi: '#f6d898', base: '#cfa25e', low: '#8b6136', deep: '#3f2318' },
  WOOD: { hi: '#d9a46a', base: '#9a643b', low: '#623723', deep: '#28121a' },
  COAL: { hi: '#6a3a34', base: '#32181f', low: '#1b0c16', deep: '#08030a' },
  SHELL: { hi: '#fff3e6', base: '#f5c8b4', low: '#b9778c', deep: '#4a2450' },
};

const sun = {
  name: 'sun',
  key: () => 'sun',
  /** For details that are drawn with a brush. */
  c: (color, alpha = 1) => css(color, alpha),
  tone: (m, far) => (far ? Object.fromEntries(Object.entries(m).map(([k, c]) => [k, typeof c === 'string' || Array.isArray(c) ? mix(c, '#2a1034', 0.4) : c])) : m),
  part(g, s, m, { size = 1, paint, drop = 5, grain = 0.5, turn = -0.9, origin, glow = 0.85 } = {}) {
    if (drop > 0) cast(g, s, -drop * 0.7, drop, drop * 1.5, 'rgba(26,5,26,0.62)');
    const [x0, y0, x1, y1] = s.box;
    g.fillStyle = blendOf(g, [x1, y0, x0, y1], [m.hi, m.base, m.base, m.low]);
    g.fill(s.path);
    inside(g, s, () => {
      textured(g, bristles(g, { seed: 3, count: 1100, long: 40, width: 3.4, alpha: 0.2 }), { origin: origin ?? [x0, y0], turn, scale: 0.34, mode: 'overlay', alpha: grain, box: [x0, y0, x1, y1] });
      paint?.();
      inner(g, s, 9 * size, -6 * size, 13 * size, css(m.deep, 0.8));
      inner(g, s, 3 * size, -2.4 * size, 4 * size, css(m.deep, 0.5));
      inner(g, s, -3.2 * size, 3 * size, 5 * size, css(m.hi, 0.7 * glow));
      inner(g, s, -1.1 * size, 1.1 * size, 1.1, css('#fff4d2', 0.8 * glow));
    });
  },
  tatters() {},
  flame: [[css('#a81d1c', 0.92), 1, 1], [css('#f25a1b'), 0.78, 0.88], [css('#ffab2b'), 0.52, 0.7], [css('#fff3b4'), 0.27, 0.46]],
  smear: [[css('#e5401c', 0.7), 1], [css('#ffa32b', 0.85), 0.55], [css('#fff3b4'), 0.2]],
  spark: ['#ff6a1c', '#ffe9a0'],
  light: ['#ff9a3c', 0.34],
  rim: [{ x: -2.2, y: 2, color: '#ffe9b0', alpha: 0.7 }],
  outline: [],
  shade: ['rgba(60,14,60,0)', 'rgba(50,12,60,0.24)'],
};

const INK = '#090710';
const NIGHT = '#1a2145';
const moon = {
  name: 'moon',
  /** How much of the colour survives the night, from 0 to 1. */
  colour: 0.7,
  key: () => `moon${moon.colour}`,
  c: (color, alpha = 1) => {
    const [r, g, b] = mix(color, color, 0);
    const light = (r * 0.5 + g * 0.4 + b * 0.1) / 255;
    // Light strokes stay strokes of light. Dark ones become ink.
    const strong = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
    if (light < 0.34 && strong < 0.5) return css(mix(INK, color, moon.colour * 0.3), alpha);
    // Strong colours go dark at night, pale ones go blue.
    const night = strong > 0.35 ? mix(INK, color, 0.5) : mix('#3b4f86', '#a8c6ea', light);
    return css(mix(night, color, 0.3 + moon.colour * 0.68), alpha);
  },
  tone: (m, far) => (far ? { ...m, far: true } : m),
  part(g, s, m, { size = 1, paint, drop = 5, grain = 0.6, turn = 1.1, origin, glow = 0.85 } = {}) {
    const k = moon.colour;
    const dim = m.far ? 0.5 : 1;
    if (drop > 0) { g.save(); g.globalCompositeOperation = 'source-atop'; g.lineWidth = 2 + 1.4 * Math.min(1, size); g.strokeStyle = '#030208'; g.stroke(s.path); g.restore(); }
    const [x0, y0, x1, y1] = s.box;
    const colors = m.pale
      ? [mix('#ffffff', m.hi, k), mix('#d5e3f2', m.base, k * 0.85), mix('#8ea3c4', m.low, k * 0.7), mix('#2a3558', m.deep, k * 0.6)]
      : [mix(NIGHT, m.hi, k * 0.92 * dim), mix(INK, m.base, (0.1 + k * 0.85) * dim), mix(INK, m.low, (0.1 + k * 0.85) * dim), mix(INK, m.low, k * 0.35 * dim)];
    g.fillStyle = blendOf(g, [x1, y0, x0 + (x1 - x0) * 0.15, y1], colors);
    g.fill(s.path);
    inside(g, s, () => {
      textured(g, bristles(g, { seed: 9, count: 700, long: 60, width: 2, alpha: 0.3 }), { origin: origin ?? [x0, y0], turn, scale: 0.35, mode: 'overlay', alpha: Math.min(1, grain * 1.5), box: s.box });
      paint?.();
      // Shadows are cut with a knife, and keep a soft edge only where they end.
      inner(g, s, 8 * size, -5 * size, 8 * size, css('#04020a', 0.8));
      crescent(g, s, 2.2 * size, -1.6 * size, css('#04020a', 0.9));
      crescent(g, s, -3.2 * size, 2.3 * size, css(mix('#3a5c9c', m.pale ? '#ffffff' : m.hi, 0.2 + k * 0.8), 0.5 * dim * glow));
      crescent(g, s, -1.5 * size, 1.1 * size, css(mix('#9ccfff', m.pale ? '#ffffff' : '#ffb878', 0.12 + k * 0.88), 0.95 * dim * glow));
    });
  },
  /** The ends of cloth dissolve into strokes of a dry brush. `across(q, n)` is a point on the cloth. */
  tatters(g, across, wide, last, m, many = 24) {
    for (let i = 0; i < many; i++) {
      const q = (i / (many - 1)) * wide;
      const line = [last - 4, last - 2, last].map((n) => across(q, n));
      const [a, b] = [line[1], line[2]];
      const more = 0.5 + luck(i * 7) * 1;
      line.push([b[0] + (b[0] - a[0]) * more, b[1] + (b[1] - a[1]) * more]);
      g.fillStyle = css(i % 4 === 1 ? mix(INK, m.base, moon.colour) : INK, 0.96);
      brushed(g, line, g.fillStyle, 7 + luck(i * 5) * 6, 0.8);
    }
  },
  flame: [[css('#0d0610', 0.9), 1.16, 1.12], [css('#a3131f'), 0.92, 1], [css('#ff5014'), 0.66, 0.84], [css('#ffc04a'), 0.4, 0.62], [css('#fffbe6'), 0.2, 0.42]],
  smear: [[css('#0d0610', 0.9), 1], [css('#c21a1c'), 0.74], [css('#ff6a1c'), 0.46], [css('#fff0b8'), 0.17]],
  spark: ['#ff4a14', '#ffd98a'],
  light: ['#ff6a24', 0.26],
  // The moon stands behind, and the fire in front.
  rim: [{ x: 1.7, y: 1.5, color: '#8fd4ff', alpha: 0.85 }],
  outline: [{ width: 1.3, color: '#04040b' }],
  shade: null,
};
export const KITS = { sun, moon };

/** Hair by hair along an edge. `out(x, y)` is the direction in which it grows. */
export function furry(K, g, points, out, { m = M.FUR, long = 8, wide = 2.4, seed = 0, rows = 2, far = false } = {}) {
  points.forEach(([x, y], i) => {
    for (let n = 0; n < rows; n++) {
      const k = luck(seed + i * 3 + n);
      const a = out(x, y, i) + (k - 0.5) * 0.8;
      const l = long * (0.65 + luck(seed + i * 5 + n) * 0.7);
      const line = [[x - Math.cos(a) * 3, y - Math.sin(a) * 3], [x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6], [x + Math.cos(a + 0.35) * l, y + Math.sin(a + 0.35) * l]];
      const c = mix(m.low, m.hi, Math.min(1, Math.max(0, 0.15 + k * 0.85 - (n === 0 ? 0.4 : 0))));
      brushed(g, line, K.c(far ? mix(c, '#1a0a20', 0.5) : c), wide, 0.7);
    }
  });
}

/** A cord wound around a stick that runs along x. */
export function lashing(K, s, x, wide, thick, m = M.ROPE) {
  for (let i = 0; i < wide / 2.8; i++) K.part(s, { path: oval(x + i * 2.8, 0, 1.7, thick, 0.16).path, box: [x + i * 2.8 - 2, -thick, x + i * 2.8 + 2, thick] }, m, { drop: 1, size: 0.16, grain: 0 });
}
export { at, between, curve, halo };
