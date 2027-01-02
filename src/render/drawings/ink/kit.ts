// The materials of Moonlit ink: shadows of ink with a clear edge, colours that survive the night, light from the moon
// behind, and from whatever burns in front.
import {
  blendOf, bristles, brushed, type Color, crescent, css, type G, inner, inside, luck, mix, oval, type Point, type Shape,
} from './paint';

export interface Material { hi: Color; base: Color; low: Color; deep: Color; /** Bone stays bright at night. */ pale?: boolean; /** On the side that is turned away. */ far?: boolean }

const INK = '#090710';
const SHADE = '#04020a';

export const M = {
  SKIN: { hi: '#a8654c', base: '#5f3033', low: '#351a28', deep: '#160814' },
  HIDE: { hi: '#ff8a48', base: '#cf4425', low: '#7f2029', deep: '#300b1e' },
  LINING: { hi: '#c04a38', base: '#7c2630', low: '#471626', deep: '#170616' },
  LEAF: { hi: '#cfe67c', base: '#6fa83f', low: '#31633a', deep: '#122a2a' },
  BONE: { hi: '#fffaea', base: '#f2e0bb', low: '#c39c70', deep: '#5a3527', pale: true },
  LEATHER: { hi: '#c98a55', base: '#8f5433', low: '#5d3022', deep: '#2a1218' },
  ROPE: { hi: '#f6d898', base: '#cfa25e', low: '#8b6136', deep: '#3f2318' },
  WOOD: { hi: '#d9a46a', base: '#9a643b', low: '#623723', deep: '#28121a' },
  TIDE: { hi: '#62d0ff', base: '#2472bd', low: '#163f80', deep: '#081a3c' },
  DEEP: { hi: '#3fb2b8', base: '#1c6a80', low: '#133f5c', deep: '#07192e' },
  RED: { hi: '#ff8a68', base: '#dc3a3a', low: '#8f1a32', deep: '#2f0818' },
  PLUME: { hi: '#f4fff8', base: '#b4dcd4', low: '#5f97a0', deep: '#1f3a50' },
  CLOUD: { hi: '#8ad6cf', base: '#3f8f96', low: '#235666', deep: '#0c2233' },
  TIP: { hi: '#ffc07a', base: '#ea6430', low: '#9c2f28', deep: '#38101c' },
  BEAK: { hi: '#ffe8ae', base: '#f2aa4a', low: '#c06a32', deep: '#40191f' },
  MOSS: { hi: '#cbe86a', base: '#6d9c3c', low: '#3b6133', deep: '#14281c' },
  STONE: { hi: '#dfe3e2', base: '#979ca3', low: '#5b6070', deep: '#232538' },
  SHAG: { hi: '#cf9a62', base: '#85583a', low: '#52332c', deep: '#20111a' },
  /** Burnt, drowned, blown hard and turned to rock: what is left of cloth and skin at level 3. */
  ABYSS: { hi: '#5f9fd8', base: '#1f4a86', low: '#122c5c', deep: '#060f2a' },
  STORM: { hi: '#7fb6c0', base: '#2f5c6c', low: '#1a3848', deep: '#08161f' },
  CLIFF: { hi: '#b4bcc4', base: '#626a78', low: '#3a4154', deep: '#141828' },
  COAL: { hi: '#6a3a34', base: '#32181f', low: '#1b0c16', deep: '#08030a' },
} as const satisfies Record<string, Material>;
export const FIRE = { dark: '#a3131f', main: '#ff5014', light: '#ffc04a', white: '#fffbe6', glow: '#ff7a1c' } as const;

/** What lights the front of everyone. Set before painting a character, and part of the name of every shared sprite. */
export const light: { color: Color } = { color: '#ffb878' };

export const turnedAway = (m: Material, far: boolean): Material => (far ? { ...m, far } : m);

/** The colour of a detail that is drawn with a brush. Dull dark ones become ink. */
export function ink(color: Color, alpha = 1): string {
  const [r, g, b] = mix(color, color, 0);
  const light = (r * 0.5 + g * 0.4 + b * 0.1) / 255;
  const strong = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
  return css(light < 0.34 && strong < 0.5 ? mix(INK, color, 0.3) : color, alpha);
}

export interface Part { size?: number; paint?: () => void; /** How much it stands off from what is below. */ drop?: number; grain?: number; turn?: number; origin?: Point }

/** One painted form. The light comes from the upper right. */
export function part(g: G, s: Shape, m: Material, { size = 1, paint, drop = 5, grain = 0.6, turn = 1.1, origin }: Part = {}): void {
  const dim = m.far === true ? 0.5 : 1;
  const pale = m.pale === true;
  if (drop > 0) { g.save(); g.globalCompositeOperation = 'source-atop'; g.lineWidth = 2 + 1.4 * Math.min(1, size); g.strokeStyle = '#030208'; g.stroke(s.path); g.restore(); }
  const [x0, y0, x1, y1] = s.box;
  g.fillStyle = blendOf(g, [x1, y0, x0 + (x1 - x0) * 0.15, y1], pale
    ? [m.hi, mix(m.hi, m.base, 0.6), m.base, mix('#8ea3c4', m.low, 0.6)]
    : [mix('#1a2145', m.hi, 0.92 * dim), mix(INK, m.base, 0.95 * dim), mix(m.low, m.base, 0.35 * dim), mix(INK, m.low, 0.75 * dim)]);
  g.fill(s.path);
  inside(g, s, () => {
    bristles(g, s.box, origin ?? [x0, y0], turn, Math.min(1, grain * (pale ? 0.7 : 1.5)));
    paint?.();
    inner(g, s, 8 * size, -5 * size, 8 * size, pale ? css('#3b2c4a', 0.5) : css(SHADE, 0.62));
    crescent(g, s, 2.2 * size, -1.6 * size, css(SHADE, pale ? 0.55 : 0.8));
    crescent(g, s, -3.2 * size, 2.3 * size, css(pale ? '#ffffff' : m.hi, 0.42 * dim));
    crescent(g, s, -1.5 * size, 1.1 * size, css(pale ? '#ffffff' : light.color, 0.8 * dim));
  });
}

/** The ends of cloth dissolve into strokes of a dry brush. `across(q, n)` is a point on the cloth. */
export function tatters(g: G, across: (q: number, n: number) => Point, wide: number, end: number, m: Material, many = 24): void {
  for (let i = 0; i < many; i++) {
    const q = (i / (many - 1)) * wide;
    const [a, b] = [across(q, end - 2), across(q, end)];
    const more = 0.5 + luck(i * 7);
    brushed(g, [across(q, end - 4), a, b, [b[0] + (b[0] - a[0]) * more, b[1] + (b[1] - a[1]) * more]], css(i % 4 === 1 ? m.base : INK, 0.96), 7 + luck(i * 5) * 6, 0.8);
  }
}

/** Hair by hair along an edge. `out` is the direction in which it grows. */
export function furry(g: G, points: readonly Point[], out: (p: Point, i: number) => number, m: Material, { long = 8, wide = 2.4, rows = 2 } = {}): void {
  points.forEach(([x, y], i) => {
    for (let n = 0; n < rows; n++) {
      const k = luck(i * 3 + n);
      const a = out([x, y], i) + (k - 0.5) * 0.8;
      const l = long * (0.65 + luck(i * 5 + n) * 0.7);
      brushed(g, [[x - Math.cos(a) * 3, y - Math.sin(a) * 3], [x + Math.cos(a) * l * 0.6, y + Math.sin(a) * l * 0.6], [x + Math.cos(a + 0.35) * l, y + Math.sin(a + 0.35) * l]],
        ink(mix(m.low, m.hi, Math.min(1, Math.max(0, 0.15 + k * 0.85 - (n === 0 ? 0.4 : 0))))), wide, 0.7);
    }
  });
}

/** A cord wound around a stick that runs along x. */
export function lashing(g: G, x: number, wide: number, thick: number, m: Material): void {
  for (let i = 0; i < wide / 2.8; i++) part(g, oval(x + i * 2.8, 0, 1.7, thick, 0.16), m, { drop: 1, size: 0.16, grain: 0 });
}
